(() => {
  const t = globalThis.igdlI18n.t;
  const origin = "https://www.instagram.com";
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  const usernamePattern = /^[a-z\d._]{1,30}$/i;
  const codePattern = /^[\w-]{1,28}$/;
  const reserved = new Set([
    "about", "accounts", "api", "developer", "direct", "explore", "graphql", "legal",
    "p", "privacy", "reel", "reels", "session", "settings", "stories", "tv", "web"
  ]);

  function parsePage(value) {
    try {
      const url = new URL(value, origin);
      if (url.origin !== origin) return {};
      const parts = url.pathname.split("/").filter(Boolean);
      const postPath = /^(p|reels?|tv)$/;
      if (parts.length === 2 && postPath.test(parts[0]) && codePattern.test(parts[1])) {
        return {code: parts[1]};
      }
      const username = parts[0]?.toLowerCase();
      if (!usernamePattern.test(username ?? "") || reserved.has(username)) return {};
      if (parts.length === 3 && postPath.test(parts[1]) && codePattern.test(parts[2])) {
        return {code: parts[2], username};
      }
      if (parts.length === 1 || (parts.length === 2 && /^(reels|tagged)$/.test(parts[1]))) {
        return {username};
      }
    } catch {
      return {};
    }
    return {};
  }

  function idFromCode(code) {
    if (!codePattern.test(code)) throw new Error(t("postNotDetermined"));
    let id = 0n;
    for (const char of code) id = id * 64n + BigInt(alphabet.indexOf(char));
    return id.toString();
  }

  function mediaUrl(value) {
    if (typeof value !== "string") return null;
    try {
      const url = new URL(value);
      const cdn = /(^|\.)(cdninstagram\.com|fbcdn\.net)$/i;
      if (url.protocol === "https:" && !url.port && !url.username && !url.password && cdn.test(url.hostname)) {
        return url.href;
      }
    } catch {
      return null;
    }
    return null;
  }

  function bestUrl(candidates) {
    return candidates
      .map(item => ({url: mediaUrl(item?.url ?? item?.src), size: (item?.width ?? 0) * (item?.height ?? 0)}))
      .filter(item => item.url)
      .sort((left, right) => right.size - left.size)[0]?.url ?? null;
  }

  function mediaItem(raw, index) {
    const video = raw.media_type === 2 || raw.is_video || raw.__typename === "GraphVideo" ||
      Boolean(raw.video_url || raw.video_versions?.length);
    const candidates = video
      ? [...(raw.video_versions ?? []), {url: raw.video_url}]
      : [...(raw.image_versions2?.candidates ?? []), ...(raw.display_resources ?? []), {url: raw.display_url}];
    const poster = video ? bestUrl([...(raw.image_versions2?.candidates ?? []), {url: raw.display_url}]) : null;
    return {kind: video ? "video" : "photo", url: bestUrl(candidates), poster, index};
  }

  function nonnegative(...values) {
    return values.find(value => Number.isSafeInteger(value) && value >= 0) ?? null;
  }

  function normalizePost(raw) {
    const code = raw?.code ?? raw?.shortcode;
    if (typeof code !== "string" || !codePattern.test(code)) return null;
    const owner = raw.user?.username ?? raw.owner?.username ?? "";
    const ownerId = raw.user?.pk ?? raw.owner?.id;
    const children = raw.carousel_media ?? raw.edge_sidecar_to_children?.edges?.map(edge => edge?.node);
    const carousel = raw.media_type === 8 || raw.__typename === "GraphSidecar" || Boolean(children);
    const pinned = raw.timeline_pinned_user_ids?.length || raw.clips_tab_pinned_user_ids?.length || raw.is_pinned;
    const media = carousel ? (children ?? []).flatMap((item, index) => item ? [mediaItem(item, index)] : [])
      : [mediaItem(raw, 0)];
    return {
      code,
      owner: usernamePattern.test(owner) ? owner.toLowerCase() : "",
      ownerId: /^\d+$/.test(ownerId) && (typeof ownerId === "string" || Number.isSafeInteger(ownerId)) ? String(ownerId) : null,
      date: nonnegative(raw.taken_at, raw.taken_at_timestamp),
      likes: nonnegative(raw.like_count, raw.edge_liked_by?.count, raw.edge_media_preview_like?.count),
      pinned: Boolean(pinned),
      mediaIncomplete: carousel && (!media.length || raw.carousel_media_count > media.length || children?.length > media.length),
      media
    };
  }

  function selectMedia(post, type, first) {
    const matches = post.media.filter(item => type === "both" || item.kind === type);
    if (!first) return matches;
    const item = type === "both" ? matches.find(entry => entry.kind === "photo") ?? matches[0] : matches[0];
    return item ? [item] : [];
  }

  function newest(left, right) {
    return (right.date ?? -1) - (left.date ?? -1) || right.code.localeCompare(left.code);
  }

  function rank(posts, options) {
    const compare = options.sort === "likes"
      ? (left, right) => (right.likes ?? -1) - (left.likes ?? -1) || newest(left, right)
      : newest;
    return [...posts].sort(compare).slice(0, options.limit ?? undefined);
  }

  function profileStats(posts, scope, unread) {
    const checked = posts.length + unread;
    let photos = 0;
    let videos = 0;
    for (const post of posts) {
      if (post.mediaIncomplete || !post.media.length) unread++;
      for (const item of post.media) {
        if (item.kind === "photo") photos++;
        if (item.kind === "video") videos++;
      }
    }
    return {posts: checked, photos, videos, scope, unread};
  }

  function archiveName(username) {
    const name = typeof username === "string" && usernamePattern.test(username) ? username.replace(/\.+$/, "_") : "";
    if (!name) return "instagram.zip";
    const reserved = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name);
    return `${reserved ? "@" : ""}${name}.zip`;
  }

  function downloadFolder(username, separateFolder) {
    const name = typeof username === "string" && usernamePattern.test(username) ? username.replace(/\.+$/, "_") : "";
    const reservedName = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name);
    return separateFolder && name ? `${reservedName ? "@" : ""}${name}`
      : `Instagram/${name ? `@${name}` : "posts"}`;
  }

  function downloadPath(post, item, username = post.owner, rankIndex = null, separateFolder = false) {
    const folder = downloadFolder(username, separateFolder);
    const prefix = rankIndex === null ? "" : `${String(rankIndex + 1).padStart(6, "0")}_`;
    const slide = String(item.index + 1).padStart(2, "0");
    const extension = item.kind === "video" ? "mp4" :
      /\.(webp|png|avif)$/i.exec(new URL(item.url).pathname)?.[1]?.toLowerCase() ?? "jpg";
    return `${folder}/${prefix}${post.code}_${slide}.${extension}`;
  }

  function isInDownloadFolder(actual, requested) {
    if (!actual) return true;
    const normalized = actual.replaceAll("\\", "/").toLowerCase();
    const directory = requested.slice(0, requested.lastIndexOf("/")).toLowerCase();
    const actualDirectory = normalized.slice(0, normalized.lastIndexOf("/"));
    return actualDirectory === directory || actualDirectory.endsWith(`/${directory}`);
  }

  globalThis.igdlModel = Object.freeze({
    origin, parsePage, idFromCode, mediaUrl, normalizePost, selectMedia, rank, profileStats, archiveName, downloadPath,
    downloadFolder, isInDownloadFolder
  });
})();
