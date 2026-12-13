(() => {
  const {parsePage, normalizePost} = globalThis.igdlModel;
  const {RequestError, fetchText, wait} = globalThis.igdlTransport;
  const t = globalThis.igdlI18n.t;
  const postSelector = 'a[href*="/p/"], a[href*="/reel/"], a[href*="/reels/"], a[href*="/tv/"]';
  const mediaKey = "xdt_api__v1__media__shortcode__web_info";
  const pinnedLabel = new RegExp("pinned|прикрепл|закрепл|angeheftet|fixiert|épingl|fissat|evidenza|fijad|مثب|置顶", "i");

  function stageSignal(signal, finish) {
    return finish ? AbortSignal.any([signal, finish]) : signal;
  }

  async function waitForStage(signal, finish, delay) {
    try {
      await wait(stageSignal(signal, finish), delay);
      return true;
    } catch (error) {
      signal.throwIfAborted();
      if (!finish?.aborted) throw error;
      return false;
    }
  }

  function tiles() {
    const main = document.querySelector('main, [role="main"]');
    return [...(main?.querySelectorAll(postSelector) ?? [])].filter(link =>
      link.querySelector("img, video") && !link.closest('article, [role="dialog"]') && parsePage(link.href).code);
  }

  function scrollParents(last) {
    const parents = new Set([document.scrollingElement]);
    for (let element = last.parentElement; element; element = element.parentElement) {
      if (element.scrollHeight > element.clientHeight && /auto|scroll/.test(getComputedStyle(element).overflowY)) {
        parents.add(element);
      }
    }
    return [...parents].filter(Boolean).map(element => ({element, top: element.scrollTop, left: element.scrollLeft}));
  }

  function isPinned(link) {
    return [...link.querySelectorAll('svg[aria-label], svg title')].some(icon =>
      pinnedLabel.test(icon.getAttribute("aria-label") ?? icon.textContent));
  }

  async function readLinks(username, signal, report, {allowEmpty = false, visit, finish, stop} = {}) {
    const links = new Map();
    for (let attempt = 0; attempt < 8 && !tiles().length; attempt++) await wait(signal, 400);
    const initial = tiles().at(-1);
    if (!initial && allowEmpty && location.pathname === `/${username}/reels/` && document.querySelector('main, [role="main"]')) return [];
    if (!initial) throw new Error(t("gridMissing"));
    const positions = scrollParents(initial);
    try {
      for (const {element} of positions) element.scrollTo({top: 0, behavior: "instant"});
      await wait(signal, 250);
      let unchanged = 0;
      let previousLast;
      while (unchanged < 4) {
        signal.throwIfAborted();
        if (finish?.aborted || stop?.aborted) break;
        if (parsePage(location.href).username !== username || parsePage(location.href).code) {
          throw new Error(t("profileChanged"));
        }
        const visible = tiles();
        const previousCount = links.size;
        const added = [];
        for (const link of visible) {
          const {code} = parsePage(link.href);
          if (links.has(code)) continue;
          links.set(code, link.href);
          if (visit) added.push({url: link.href, pinned: isPinned(link)});
        }
        const last = visible.at(-1);
        const atEnd = positions.every(({element}) => element.scrollTop + element.clientHeight >= element.scrollHeight - 2);
        unchanged = atEnd && links.size === previousCount && last?.href === previousLast ? unchanged + 1 : 0;
        if (unchanged >= 4) break;
        previousLast = last?.href;
        report(links.size);
        if (added.length && await visit(added)) break;
        if (finish?.aborted || stop?.aborted) break;
        if (visit) report(links.size);
        for (const {element} of positions) {
          element.scrollBy({top: Math.max(100, element.clientHeight * 0.85), behavior: "instant"});
        }
        if (!await waitForStage(signal, finish, atEnd ? 850 : 300)) break;
      }
    } finally {
      for (const {element, top, left} of positions) element.scrollTo({top, left, behavior: "instant"});
    }
    return [...links.values()];
  }

  function readPost(document, code) {
    for (const script of document.querySelectorAll('script[type="application/json"]')) {
      if (!script.textContent.includes(mediaKey)) continue;
      let root;
      try {
        root = JSON.parse(script.textContent);
      } catch {
        continue;
      }
      const pending = [root];
      while (pending.length) {
        const node = pending.pop();
        if (!node || typeof node !== "object") continue;
        const item = node[mediaKey]?.items?.find(candidate => (candidate.code ?? candidate.shortcode) === code);
        if (item) return normalizePost(item);
        for (const child of Object.values(node)) {
          if (child && typeof child === "object") pending.push(child);
        }
      }
    }
    return null;
  }

  async function loadPost(link, signal) {
    const {code} = parsePage(link);
    if (!code) throw new Error(t("postAddress"));
    const {response, text: html} = await fetchText(link, {
      credentials: "same-origin",
      headers: {accept: "text/html"},
      signal
    }, 16000, "text/html");
    if (response.status === 429) throw new RequestError(t("rateLimited"), 429);
    if (response.status === 401 || response.status === 403 || new URL(response.url || link).pathname.startsWith("/accounts/")) {
      throw new RequestError(t("signIn"), 403);
    }
    if (!html?.includes(mediaKey)) return null;
    return readPost(new DOMParser().parseFromString(html, "text/html"), code);
  }

  function readOtherGrid(section, signal, options) {
    return new Promise((resolve, reject) => {
      signal.throwIfAborted();
      const port = chrome.runtime.connect({name: "igdl-profile-grid"});
      const interrupted = () => {
        signal.removeEventListener("abort", cancel);
        reject(new Error(t("secondTabRead")));
      };
      const close = () => {
        signal.removeEventListener("abort", cancel);
        port.onDisconnect.removeListener(interrupted);
        port.disconnect();
      };
      function cancel() {
        reject(signal.reason);
        close();
      }
      port.onDisconnect.addListener(interrupted);
      signal.addEventListener("abort", cancel, {once: true});
      port.onMessage.addListener(response => {
        if (response.error) reject(new Error(response.error));
        else resolve(options ? response.selection : response.links);
        close();
      });
      port.postMessage({section, options});
    });
  }

  chrome.runtime.onMessage.addListener((message, sender, respond) => {
    if (message?.action !== "scanProfileGrid" || sender.id !== chrome.runtime.id) return false;
    const signal = AbortSignal.timeout(90000);
    const read = message.options
      ? globalThis.igdlInstagram.readRecentGrid(message.username, message.options, () => {}, signal, true)
        .then(selection => ({selection}))
      : readLinks(message.username, signal, () => {}, {allowEmpty: true}).then(links => ({links}));
    read.then(respond, error => respond({error: error.message}));
    return true;
  });

  globalThis.igdlGrid = Object.freeze({postSelector, readLinks, readOtherGrid, loadPost, wait, waitForStage, stageSignal});
})();
