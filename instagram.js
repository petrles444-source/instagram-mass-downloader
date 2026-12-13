(() => {
  const {idFromCode, normalizePost, parsePage, rank, selectMedia, profileStats} = globalThis.igdlModel;
  const {readLinks, readOtherGrid, loadPost, wait, waitForStage, stageSignal} = globalThis.igdlGrid;
  const {RequestError, fetchText} = globalThis.igdlTransport;
  const t = globalThis.igdlI18n.t;
  const pageDelay = 650;
  const requestTimeout = 20000;
  const scanCacheTime = 3 * 60 * 1000;
  let fullScanCache;

  async function request(path, signal, {query, body, friendlyName} = {}) {
    const url = new URL(path, location.origin);
    if (query) url.search = new URLSearchParams(query);
    const headers = {"x-ig-app-id": "936619743392459", "x-requested-with": "XMLHttpRequest"};
    if (body) {
      const csrf = document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/)?.[1];
      if (csrf) headers["x-csrftoken"] = csrf;
    }
    if (friendlyName) headers["x-fb-friendly-name"] = friendlyName;
    if (body?.lsd) headers["x-fb-lsd"] = body.lsd;
    const {response, text: payload} = await fetchText(url, {
      method: body ? "POST" : "GET",
      body: body && new URLSearchParams(body),
      headers,
      credentials: "same-origin",
      signal
    }, requestTimeout, "json");
    if (response.status === 429) throw new RequestError(t("rateLimited"), 429);
    if (response.status === 401 || response.status === 403 || new URL(response.url || url).pathname.startsWith("/accounts/")) {
      throw new RequestError(t("signIn"), 403);
    }
    if (!response.ok) throw new Error(t("instagramError", [String(response.status)]));
    if (payload === null) {
      throw new Error(t("noLoginData"));
    }
    const data = JSON.parse(payload);
    if (data.status === "fail") throw new Error(t("noPageData"));
    return data;
  }

  function webFields() {
    const fields = {};
    for (const script of document.querySelectorAll('script[type="application/json"]')) {
      const source = script.textContent;
      fields.fb_dtsg ??= /"DTSGInitialData",\[\],\{[^{}]*"token":"([^"\\]+)"/.exec(source)?.[1];
      fields.lsd ??= /"LSD",\[\],\{[^{}]*"token":"([^"\\]+)"/.exec(source)?.[1];
      fields.av ??= /"IG_USER_EIMU":"?(\d+)/.exec(source)?.[1];
      if (fields.fb_dtsg && fields.lsd && fields.av) break;
    }
    return Object.fromEntries(Object.entries(fields).filter(([, value]) => value));
  }

  async function graphQuery(friendlyName, docId, variables, signal, fields = webFields(), path = "/api/graphql") {
    const body = {...fields, doc_id: docId, variables: JSON.stringify(variables),
      fb_api_req_friendly_name: friendlyName, server_timestamps: "true"};
    const data = await request(path, signal, {body, friendlyName});
    if (!data.data) throw new Error(t("noWebData"));
    return data.data;
  }

  function retryable(error, signal) {
    return !signal?.aborted && !(error instanceof RequestError);
  }

  async function getPost(code, signal, permalink) {
    const check = post => {
      if (post?.code !== code || !post.media.some(entry => entry.url)) {
        throw new Error(t("noPostFiles"));
      }
      return post;
    };
    try {
      const data = await graphQuery("PolarisPostRootQuery", "27128499623469141", {
        shortcode: code,
        __relay_internal__pv__PolarisAIGMMediaWebLabelEnabledrelayprovider: false
      }, signal);
      return check(normalizePost(data.xdt_api__v1__media__shortcode__web_info?.items?.[0]));
    } catch (error) {
      if (!retryable(error, signal)) throw error;
    }
    try {
      const data = await request(`/api/v1/media/${idFromCode(code)}/info/`, signal);
      return check(normalizePost(data.items?.[0]));
    } catch (error) {
      if (!retryable(error, signal)) throw error;
      const link = permalink && parsePage(permalink).code === code ? permalink : `${location.origin}/p/${code}/`;
      return check(await loadPost(link, signal));
    }
  }

  async function getProfile(username, signal) {
    const data = await request("/api/v1/users/web_profile_info/", signal, {query: {username}});
    const user = data.data?.user;
    if (!user || !/^\d+$/.test(user.id)) throw new Error(t("noProfile"));
    if (user.is_private && user.followed_by_viewer === false && !user.is_viewer &&
        !user.edge_owner_to_timeline_media?.edges?.length) {
      throw new Error(t("privateProfile"));
    }
    return user;
  }

  function decodedPage(items, more, marker) {
    if (!Array.isArray(items)) throw new Error(t("changedPostList"));
    if (more && !marker) throw new Error(t("noNextPage"));
    const posts = items.map(item => normalizePost(item?.media ?? item));
    if (posts.some(post => !post)) throw new Error(t("postWithoutId"));
    return {posts, cursor: more === false ? null : marker ?? null};
  }

  async function restPage(id, reels, cursor, signal) {
    const next = cursor ? {max_id: cursor} : {};
    const data = reels
      ? await request("/api/v1/clips/user/", signal, {body: {target_user_id: id, page_size: "30", include_feed_video: "true", ...next}})
      : await request(`/api/v1/feed/user/${id}/`, signal, {query: {count: "30", ...next}});
    return reels ? decodedPage(data.items, data.paging_info?.more_available, data.paging_info?.max_id)
      : decodedPage(data.items, data.more_available, data.next_max_id);
  }

  async function timelinePage(username, cursor, signal, fields) {
    const data = await graphQuery("PolarisProfilePostsTabContentQuery_connection", "29104886249145907", {
      after: cursor, before: null, first: 12, last: null, username, include_multi_captions: true,
      data: {count: 12, include_reel_media_seen_timestamp: true, include_relationship_info: true,
        latest_besties_reel_media: true, latest_reel_media: true},
      __relay_internal__pv__PolarisMultiCaptionCarouselEnabledrelayprovider: true,
      __relay_internal__pv__PolarisShortDramaEnabledrelayprovider: true,
      __relay_internal__pv__PolarisSEOIsCrawlerrelayprovider: false,
      __relay_internal__pv__PolarisThreadsStyleCommentsEnabledrelayprovider: false,
      __relay_internal__pv__PolarisReelsRecoDebugOverlayEnabledrelayprovider: false
    }, signal, fields);
    return graphPage(data.xdt_api__v1__feed__user_timeline_graphql_connection);
  }

  async function reelsPage(id, cursor, signal, fields) {
    const data = await graphQuery("PolarisProfileReelsTabContentQuery_connection", "7845543455542541", {
      after: cursor, data: {page_size: 12, include_feed_video: true, target_user_id: id}
    }, signal, fields, "/graphql/query");
    return graphPage(data.xdt_api__v1__clips__user__connection_v2);
  }

  function graphPage(connection) {
    return decodedPage(connection?.edges?.map(edge => edge.node), connection?.page_info?.has_next_page,
      connection?.page_info?.end_cursor);
  }

  function pageReader(primary, fallback, signal) {
    let read = primary;
    return async cursor => {
      try {
        return await read(cursor);
      } catch (error) {
        if (cursor || read === fallback || !retryable(error, signal)) throw error;
        read = fallback;
        return read(cursor);
      }
    };
  }

  function requiresDetails(post, options) {
    const matches = selectMedia(post, options.type, options.first);
    const selected = options.latest ? matches.slice(0, 1) : matches;
    return post.mediaIncomplete || !post.media.length || selected.some(item => !item.url) ||
      (selected.length > 0 && ((options.sort === "likes" || options.needLikes) && post.likes === null ||
        options.sort === "recent" && post.date === null));
  }

  async function readSource(read, options, posts, report, signal) {
    const cursors = new Set();
    let cursor = null;
    do {
      await wait(signal, pageDelay);
      const page = await read(cursor);
      for (let post of page.posts) {
        if (posts.has(post.code)) continue;
        if (requiresDetails(post, options)) {
          await wait(signal, pageDelay);
          try {
            const details = await getPost(post.code, signal);
            post = {...details, pinned: details.pinned || post.pinned, date: details.date ?? post.date,
              likes: details.likes ?? post.likes, ownerId: details.ownerId ?? post.ownerId};
          } catch (error) {
            if (!retryable(error, signal)) throw error;
          }
        }
        posts.set(post.code, post);
        report(posts.size, "inspect", [post]);
      }
      if (enoughRecent(page.posts, posts, options)) return;
      cursor = page.cursor;
      if (cursor && cursors.has(cursor)) throw new Error(t("repeatedPage"));
      cursors.add(cursor);
    } while (cursor);
  }

  function enoughRecent(page, posts, options) {
    if (options.sort !== "recent" || !options.limit) return false;
    const eligible = [...posts.values()].filter(post => matchesScope(post, options));
    if (eligible.length < options.limit || eligible.some(post => post.date === null)) return false;
    const cutoff = rank(eligible, options).at(-1).date;
    const oldest = page.findLast(post => !post.pinned)?.date;
    return oldest != null && oldest < cutoff;
  }

  function matchesScope(post, options) {
    return options.allPosts || selectMedia(post, options.type, options.first).some(item => item.url);
  }

  async function readProfile(username, options, report, signal, controls) {
    const posts = new Map();
    const requestSignal = stageSignal(signal, controls.inspect);
    const fields = webFields();
    let profileId;
    async function getId() {
      profileId ??= [...posts.values()].find(post => post.owner === username && post.ownerId)?.ownerId;
      profileId ??= (await getProfile(username, requestSignal)).id;
      return profileId;
    }
    const timeline = pageReader(cursor => timelinePage(username, cursor, requestSignal, fields),
      async cursor => restPage(await getId(), false, cursor, requestSignal), requestSignal);
    let reelsUnavailable = false;
    let problem;
    try {
      await readSource(timeline, options, posts, report, requestSignal);
      if (options.type !== "photo") {
        try {
          const id = await getId();
          const reels = pageReader(cursor => reelsPage(id, cursor, requestSignal, fields),
            cursor => restPage(id, true, cursor, requestSignal), requestSignal);
          await readSource(reels, options, posts, report, requestSignal);
        } catch (error) {
          if (!retryable(error, requestSignal)) throw error;
          reelsUnavailable = true;
        }
      }
    } catch (error) {
      signal.throwIfAborted();
      if (!controls.inspect?.aborted) {
        if (!(error instanceof RequestError) || !posts.size) throw error;
        problem = error.message;
      }
    }
    return {posts: [...posts.values()], reelsUnavailable, problem};
  }

  function isSelectedType(link, options) {
    return options.type !== "photo" || !/\/reels?\//.test(new URL(link).pathname);
  }

  async function readGridBatch(tiles, signal, finish) {
    const requestSignal = stageSignal(signal, finish);
    const results = await Promise.all(tiles.map(async tile => {
      try {
        const post = await loadPost(tile.url, requestSignal);
        if (post) post.pinned ||= Boolean(tile.pinned);
        return {post};
      } catch (error) {
        signal.throwIfAborted();
        if (finish?.aborted) return {};
        if (!(error instanceof RequestError)) throw error;
        return {problem: error.message};
      }
    }));
    return {batch: results.filter(result => "post" in result).map(result => result.post),
      problem: results.find(result => result.problem)?.problem};
  }

  async function readRecentGrid(username, options, report, signal, allowEmpty = false, controls = {}) {
    const posts = [];
    let unread = 0;
    let lastDated;
    let datedCount = 0;
    let chronological = true;
    let unknownDates = false;
    let matches = 0;
    let limitedByOrder = false;
    let problem;
    const lookahead = Math.max(4, Math.ceil(options.limit / 4));
    const batchSize = options.limit >= 30 ? 4 : 2;

    async function visit(tiles) {
      const candidates = tiles.filter(tile => isSelectedType(tile.url, options));
      if (candidates.length) report(posts.length + unread, "inspect", []);
      for (let index = 0; index < candidates.length; index += batchSize) {
        if (controls.inspect?.aborted) return true;
        const checked = await readGridBatch(candidates.slice(index, index + batchSize), signal, controls.inspect);
        const {batch} = checked;
        for (const post of batch) {
          if (!post) {
            unread++;
            continue;
          }
          posts.push(post);
          if (matchesScope(post, options)) {
            matches++;
            unknownDates ||= post.date === null;
          }
          if (!post.pinned && post.date !== null) {
            chronological &&= !lastDated || lastDated.date >= post.date;
            lastDated = post;
            datedCount++;
          }
        }
        report(posts.length + unread, "inspect", batch.filter(Boolean));
        if (checked.problem) {
          problem = checked.problem;
          return true;
        }
        if (controls.inspect?.aborted) return true;
        // Check a few unpinned posts before trusting the order of the grid.
        if (chronological && datedCount >= 3 && enoughRecent([lastDated], posts, options)) return true;
        if ((!chronological || unknownDates) && matches >= options.limit + lookahead) {
          limitedByOrder = true;
          return true;
        }
        if (index + batchSize < candidates.length && !await waitForStage(signal, controls.inspect, 200)) return true;
      }
      return false;
    }

    await readLinks(username, signal, count => report(count, "grid"), {allowEmpty, visit,
      finish: controls.grid, stop: controls.inspect});
    return {posts, unread, limitedByOrder, problem};
  }

  async function readRecentProfileGrid(username, options, report, signal, controls) {
    const section = location.pathname.split("/").filter(Boolean)[1];
    const main = section ? await readOtherGrid("posts", signal, options)
      : await readRecentGrid(username, options, report, signal, false, controls);
    if (section) report(main.posts.length + main.unread, "inspect", main.posts);
    if (main.problem || options.type === "photo" || controls.grid?.aborted || controls.inspect?.aborted) return main;

    try {
      const mainCodes = new Set(main.posts.map(post => post.code));
      const reelCounts = (count, phase, batch) => report(main.posts.length + main.unread + count, phase,
        batch?.filter(post => !mainCodes.has(post.code)));
      report(main.posts.length + main.unread, "inspect", []);
      const reels = section === "reels" ? await readRecentGrid(username, options, reelCounts, signal, true, controls)
        : await readOtherGrid("reels", stageSignal(signal, controls.inspect), options);
      if (section !== "reels") reelCounts(reels.posts.length + reels.unread, "inspect", reels.posts);
      const posts = new Map(reels.posts.map(post => [post.code, post]));
      for (const post of main.posts) posts.set(post.code, post);
      return {posts: [...posts.values()], unread: main.unread + reels.unread,
        limitedByOrder: main.limitedByOrder || reels.limitedByOrder, problem: reels.problem};
    } catch (error) {
      signal.throwIfAborted();
      if (controls.inspect?.aborted) return main;
      return {...main, reelsUnavailable: true};
    }
  }

  async function readProfileGrid(username, options, report, signal, controls) {
    if (options.sort === "recent" && options.limit) return readRecentProfileGrid(username, options, report, signal, controls);
    const path = location.pathname.split("/").filter(Boolean);
    const main = path.length === 1
      ? await readLinks(username, signal, count => report(count, "grid"), {finish: controls.grid})
      : await readOtherGrid("posts", signal);
    let reelsUnavailable = false;
    if (options.type !== "photo" && !controls.grid?.aborted) {
      const mainCount = main.length;
      report(mainCount, "grid");
      try {
        const reels = path[1] === "reels" ? await readLinks(username, signal, count => report(mainCount + count, "grid"),
          {allowEmpty: true, finish: controls.grid}) : await readOtherGrid("reels", stageSignal(signal, controls.grid));
        main.push(...reels);
      } catch (error) {
        signal.throwIfAborted();
        reelsUnavailable = !controls.grid?.aborted;
      }
    }
    const links = new Map(main.map(link => [parsePage(link).code, link]));
    const eligible = [...links.values()].filter(link => isSelectedType(link, options)).map(url => ({url}));
    const posts = [];
    let unread = 0;
    let problem;
    report(0, "inspect", [], eligible.length);
    for (let index = 0; index < eligible.length && !controls.inspect?.aborted; index += 2) {
      signal.throwIfAborted();
      const checked = await readGridBatch(eligible.slice(index, index + 2), signal, controls.inspect);
      const {batch} = checked;
      for (const post of batch) {
        if (post) posts.push(post);
        else if (post === null) unread++;
      }
      report(posts.length + unread, "inspect", batch.filter(Boolean), eligible.length);
      if (checked.problem) {
        problem = checked.problem;
        break;
      }
      if (index + 2 < eligible.length && !await waitForStage(signal, controls.inspect, 250)) break;
    }
    return {posts, unread, reelsUnavailable, problem};
  }

  async function scanProfile(username, options, report, signal, controls) {
    try {
      const result = await readProfile(username, options, report, signal, controls);
      if (result.problem || !result.reelsUnavailable || controls.inspect?.aborted) return result;
      try {
        report(0, "reset");
        const grid = await readProfileGrid(username, options, report, signal, controls);
        if (grid.problem && result.posts.length > grid.posts.length) return {...result, problem: grid.problem};
        if (grid.problem || !grid.reelsUnavailable || controls.grid?.aborted || controls.inspect?.aborted) return grid;
      } catch (error) {
        if (!retryable(error, signal)) throw error;
      }
      return result;
    } catch (error) {
      if (!retryable(error, signal)) throw error;
      report(0, "reset");
      return readProfileGrid(username, options, report, signal, controls);
    }
  }

  function countProgress(report, options) {
    let photos = 0;
    let videos = 0;
    let ready = 0;
    return (count, phase, posts = [], total) => {
      if (phase === "reset") photos = videos = ready = 0;
      for (const post of posts) {
        for (const item of post.media) {
          if (item.kind === "photo") photos++;
          if (item.kind === "video") videos++;
        }
        const selected = selectMedia(post, options.type, options.first);
        ready += (options.latest ? selected.slice(0, 1) : selected).filter(item => item.url).length;
      }
      report(count, phase, {photos, videos, ready, total});
    };
  }

  async function collect(username, options, report, signal, controls = {}) {
    const {window, analyze, exact} = options;
    const full = analyze || exact || !options.limit || (options.sort === "likes" && !window);
    const scanOptions = full || window ? {
      ...options, type: "both", first: false, latest: false, sort: window ? "recent" : options.sort,
      limit: full ? null : window, allPosts: Boolean(window), needLikes: Boolean(window)
    } : options;
    const cached = !analyze && fullScanCache?.username === username && fullScanCache.until > Date.now();
    const scan = cached ? fullScanCache.scan : await scanProfile(username, scanOptions, countProgress(report, options), signal, controls);
    const stopped = Boolean(controls.grid?.aborted || controls.inspect?.aborted);
    const readStats = profileStats(scan.posts, full || cached ? "full" : "sample", scan.unread ?? 0);
    if (stopped || scan.problem || (readStats.scope === "full" && (readStats.unread || scan.reelsUnavailable))) readStats.scope = "partial";
    if (!cached && readStats.scope === "full") {
      fullScanCache = {username, until: Date.now() + scanCacheTime, scan};
    }
    const candidates = window ? rank(scan.posts, {sort: "recent", limit: window}) : scan.posts;
    const eligible = candidates.filter(post => matchesScope(post, options));
    const chosen = analyze ? [] : rank(eligible, options);
    const stats = window && !full && !cached && !scan.problem
      ? profileStats(candidates, "window", scan.unread ?? 0) : readStats;
    return {
      posts: chosen, stats, unread: stats.unread, stopped, checked: readStats.posts, problem: scan.problem,
      reelsUnavailable: Boolean(scan.reelsUnavailable),
      limitedByOrder: Boolean(scan.limitedByOrder),
      missingLikes: options.sort === "likes" ? eligible.filter(post => post.likes === null).length : 0,
      missingDates: (options.sort === "recent" || window) ? eligible.filter(post => post.date === null).length : 0
    };
  }

  globalThis.igdlInstagram = Object.freeze({getPost, collect, readRecentGrid});
})();
