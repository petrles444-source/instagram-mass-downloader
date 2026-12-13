(() => {
  const {parsePage, mediaUrl, selectMedia, archiveName, downloadFolder, downloadPath} = globalThis.igdlModel;
  const {collect, getPost} = globalThis.igdlInstagram;
  const {postSelector} = globalThis.igdlGrid;
  const pageState = {panel: null, form: null, status: null, progress: null, job: null, draft: null, scanPending: false, stats: new Map()};
  const t = igdlI18n.t;
  const numberLabel = new Intl.NumberFormat(igdlI18n.lang);
  const postsLabel = new RegExp("^\\s*(\\p{Nd}[\\p{Nd}.,\\u00a0\\u202f ]*(?:\\s*(?:[km]|тыс\\.?|млн\\.?|tsd\\.?|mio\\.?|mln|tys\\.?|ألف|千|万))?)\\s+(?:posts?|публикаци[яий]|beitr[äa]ge?|publications?|pubblicazioni|منشورات|منشور\S*|帖子|貼文)\\s*$", "iu");

  function button(label, className, action) {
    const element = document.createElement("button");
    element.type = "button";
    element.className = className;
    element.title = label;
    element.setAttribute("aria-label", label);
    element.textContent = "↓";
    element.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      action(element);
    });
    return element;
  }

  function notify(message, failed = false) {
    let toast = document.querySelector(".igdl-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.className = "igdl-toast";
      toast.dir = igdlI18n.dir;
      toast.setAttribute("role", "status");
      document.body.append(toast);
    }
    toast.textContent = message;
    toast.classList.toggle("igdl-error", failed);
    clearTimeout(notify.timer);
    notify.timer = setTimeout(() => toast.remove(), failed ? 6500 : 3500);
  }

  function panelMarkup() {
    return `
      <header class="igdl-header">
      <span class="igdl-brand" aria-hidden="true"><svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5.6 7.5h2.1l1.3-2.6h6l1.3 2.6h2.1a3 3 0 0 1 3 3v5.6a3 3 0 0 1-3 3H5.6a3 3 0 0 1-3-3v-5.6a3 3 0 0 1 3-3Z"/><circle cx="12" cy="13.3" r="3.3"/></svg></span>
      <div><h2 id="igdl-title">Instagram</h2><p data-profile>${t("panelSubtitle")}</p></div>
      <button type="button" class="igdl-close" aria-label="${t("closePanel")}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
      </header>
      <p class="igdl-context" data-context hidden>${t("openProfile")}</p>
      <section class="igdl-stats" data-stats aria-label="${t("statsLabel")}" hidden>
      <dl class="igdl-metrics">
      <div><dt>${t("postsInProfile")}</dt><dd data-total-posts>—</dd></div>
      <div><dt>${t("photo")}</dt><dd data-total-photos>—</dd></div>
      <div><dt>${t("video")}</dt><dd data-total-videos>—</dd></div>
      </dl>
      <div class="igdl-stats-footer"><p class="igdl-hint" data-stats-note></p>
      <button type="button" class="igdl-text-button" data-analyze>${t("countAll")}</button></div>
      </section>
      <form class="igdl-form" hidden>
      <label class="igdl-field">${t("modeLabel")}<select name="sort" aria-describedby="igdl-mode-hint">
      <option value="recent">${t("modeRecent")}</option><option value="likes">${t("modeLikes")}</option>
      <option value="recentLikes">${t("modeRecentLikes")}</option>
      </select></label>
      <label class="igdl-check igdl-all" data-all><input name="all" type="checkbox"><span>${t("downloadAll")}</span></label>
      <div class="igdl-options" data-quantities>
      <label class="igdl-field">${t("limitLabel")}<input name="limit" type="number" min="1" step="1" value="100" required></label>
      <label class="igdl-field" data-window hidden>${t("windowLabel")}<input name="window" type="number" min="1" step="1" value="200" required></label>
      <div class="igdl-presets" data-presets role="group" aria-label="${t("presetsLabel")}">
      <button type="button" data-preset="10" aria-label="${t("nPosts", ["10"])}">10</button>
      <button type="button" data-preset="50" aria-label="${t("nPosts", ["50"])}">50</button>
      <button type="button" data-preset="100" aria-label="${t("nPosts", ["100"])}">100</button>
      </div></div>
      <p class="igdl-hint" id="igdl-mode-hint" data-hint></p>
      <fieldset>
      <legend>${t("whatDownload")}</legend>
      <div class="igdl-segments">
      <label><input type="radio" name="type" value="photo" checked><span>${t("photo")}</span></label>
      <label><input type="radio" name="type" value="video"><span>${t("video")}</span></label>
      <label><input type="radio" name="type" value="both"><span>${t("typeBoth")}</span></label>
      </div>
      </fieldset>
      <label class="igdl-check igdl-first"><input name="first" type="checkbox" checked><span data-first>${t("firstPhoto")}</span></label>
      <fieldset>
      <legend>${t("whereSave")}</legend>
      <div class="igdl-save-options">
      <label class="igdl-check"><input name="separateFolder" type="checkbox"><span>${t("separateFolder")}</span></label>
      <label class="igdl-check"><input name="zip" type="checkbox"><span>${t("zipArchive")}</span></label>
      </div></fieldset>
      <details class="igdl-more">
      <summary>${t("more")}</summary>
      <label class="igdl-check" data-exact><input name="exact" type="checkbox"><span>${t("exactDates")}</span></label>
      <button type="button" class="igdl-text-button" data-latest>${t("latestPhoto")}</button>
      </details>
      <div class="igdl-actions">
      <button type="submit" class="igdl-primary">${t("submitSelection")}</button>
      <button type="button" class="igdl-secondary" data-stop hidden>${t("stop")}</button>
      <button type="button" class="igdl-text-button" data-cancel hidden>${t("cancel")}</button>
      </div>
      </form>
      <progress class="igdl-progress" aria-label="${t("progressLabel")}" hidden></progress>
      <p class="igdl-status" role="status" aria-live="polite" hidden></p>
      <button type="button" class="igdl-secondary igdl-retry" data-retry hidden>${t("retryChecked")}</button>
    `;
  }

  function makePanel() {
    const panel = document.createElement("section");
    panel.className = "igdl-panel";
    panel.tabIndex = -1;
    panel.dir = igdlI18n.dir;
    panel.lang = igdlI18n.lang;
    panel.setAttribute("aria-labelledby", "igdl-title");
    panel.innerHTML = panelMarkup();
    document.body.append(panel);
    pageState.panel = panel;
    pageState.form = panel.querySelector("form");
    pageState.status = panel.querySelector(".igdl-status");
    pageState.progress = panel.querySelector("progress");
    panel.querySelector(".igdl-close").addEventListener("click", () => { panel.hidden = true; });
    panel.querySelector("[data-stop]").addEventListener("click", stopJob);
    panel.querySelector("[data-cancel]").addEventListener("click", cancelJob);
    panel.querySelector("[data-latest]").addEventListener("click", () => startJob(true));
    panel.querySelector("[data-analyze]").addEventListener("click", () => startJob(false, true));
    panel.querySelector("[data-retry]").addEventListener("click", retryDraft);
    for (const preset of panel.querySelectorAll("[data-preset]")) {
      preset.addEventListener("click", () => {
        pageState.form.elements.limit.value = preset.dataset.preset;
        syncForm();
      });
    }
    panel.addEventListener("keydown", event => {
      if (event.key === "Escape") panel.hidden = true;
    });
    pageState.form.addEventListener("input", syncForm);
    pageState.form.addEventListener("change", syncForm);
    pageState.form.addEventListener("submit", event => {
      event.preventDefault();
      startJob(false);
    });
  }

  function syncForm() {
    const {panel, form, job} = pageState;
    if (!panel) return;
    const fields = form.elements;
    const username = job?.username ?? profileName();
    const mode = fields.sort.value;
    const windowed = mode === "recentLikes";
    const all = !windowed && fields.all.checked;
    form.hidden = !username;
    panel.querySelector("[data-context]").hidden = Boolean(username);
    panel.querySelector("[data-profile]").textContent = username ? `@${username}` : t("loading");
    for (const element of fields) element.disabled = Boolean(job);
    fields.limit.disabled ||= all;
    fields.window.disabled ||= !windowed;
    fields.all.disabled ||= windowed;
    panel.querySelector("[data-quantities]").classList.toggle("igdl-off", all);
    fields.exact.disabled ||= mode === "likes" || all;
    panel.querySelector("[data-all]").hidden = windowed;
    panel.querySelector("[data-exact]").hidden = mode === "likes" || all;
    panel.querySelector("[data-window]").hidden = !windowed;
    panel.querySelector("[data-presets]").hidden = windowed;
    for (const preset of panel.querySelectorAll("[data-preset]")) {
      preset.disabled ||= all;
      preset.setAttribute("aria-pressed", String(!all && fields.limit.value === preset.dataset.preset));
    }
    fields.limit.setCustomValidity(windowed && fields.limit.valueAsNumber > fields.window.valueAsNumber
      ? t("limitError") : "");
    updateStopButton();
    panel.querySelector("[data-hint]").textContent = modeDescription(mode, all, fields);
    const submit = panel.querySelector(".igdl-primary");
    submit.hidden = Boolean(job);
    submit.textContent = submitLabel(all, fields);
    panel.querySelector("[data-latest]").textContent = {
      photo: t("latestPhoto"),
      video: t("latestVideo"),
      both: t("latestPost")
    }[fields.type.value];
    panel.querySelector("[data-first]").textContent = {
      photo: t("firstPhoto"),
      video: t("firstVideo"),
      both: t("firstBoth")
    }[fields.type.value];
    showStats(username);
    const retry = panel.querySelector("[data-retry]");
    const {draft} = pageState;
    retry.hidden = Boolean(job) || !draft || draft.username !== username;
    if (!retry.hidden) {
      const label = draft.failed ? t("retryDownload") : t("retryChecked");
      retry.textContent = `${label} (${numberLabel.format(draft.queue.length)})`;
    }
  }

  function modeDescription(mode, all, fields) {
    if (mode === "likes") return t("modeLikesAll");
    if (mode === "recentLikes") {
      if (fields.exact.checked) return t("modeLikesExact");
      const count = fields.window.valueAsNumber;
      const limit = fields.limit.valueAsNumber;
      if (count > 0 && limit > 0 && count >= limit) {
        return t("modeLikesWindow", [numberLabel.format(count), numberLabel.format(limit)]);
      }
      return t("modeLikesShort");
    }
    if (all) return t("modeAll");
    if (fields.exact.checked) return t("modeExact");
    return t("modeFast");
  }

  function submitLabel(all, fields) {
    const amount = fields.limit.valueAsNumber;
    if (all) return t("downloadAll");
    if (!Number.isSafeInteger(amount) || amount < 1) return t("submitSelection");
    if (fields.type.value === "photo" && fields.first.checked) return t("submitPhotos", [numberLabel.format(amount)]);
    return t("submitPosts", [numberLabel.format(amount)]);
  }

  function profilePostCount() {
    const main = document.querySelector('main, [role="main"]');
    const header = main?.querySelector("header") ?? main;
    for (const element of header?.querySelectorAll("span, li, [aria-label]") ?? []) {
      const label = element.getAttribute("aria-label") ?? element.textContent;
      if (label.length > 48) continue;
      const match = postsLabel.exec(label);
      if (match) return match[1].trim();
    }
    return null;
  }

  function showStats(username) {
    const {panel, job, stats} = pageState;
    panel.querySelector("[data-stats]").hidden = !username;
    if (!username) return;
    const info = stats.get(username);
    const displayedCount = profileName() === username ? profilePostCount() : null;
    const total = displayedCount ?? (info?.scope === "full" ? numberLabel.format(info.posts) : "—");
    panel.querySelector("[data-total-posts]").textContent = total;
    panel.querySelector("[data-total-photos]").textContent = info ? numberLabel.format(info.photos) : "—";
    panel.querySelector("[data-total-videos]").textContent = info ? numberLabel.format(info.videos) : "—";
    panel.querySelector("[data-analyze]").disabled = Boolean(job);
    panel.querySelector("[data-analyze]").textContent = info?.scope === "full" ? t("countAgain") : t("countAll");
    panel.querySelector("[data-stats-note]").textContent = statsNote(info);
  }

  function statsNote(info) {
    if (!info) return t("statsNote");
    if (info.scope === "full") return t("statsFull");
    const checked = numberLabel.format(info.posts);
    if (info.scope === "window") return t("statsScope", [checked]);
    return t("statsSeen", [checked]);
  }

  function profileName() {
    const page = parsePage(location.href);
    return !page.code ? page.username : null;
  }

  function openPanel(toggle = false) {
    if (!pageState.panel) makePanel();
    else pageState.panel.hidden = toggle && !pageState.panel.hidden;
    syncForm();
    if (!pageState.panel.hidden) pageState.panel.focus({preventScroll: true});
  }

  function status(message, progress = null, failed = false) {
    const {status: label, progress: bar} = pageState;
    label.textContent = message;
    label.hidden = !message;
    label.classList.toggle("igdl-error", failed);
    bar.hidden = !pageState.job;
    if (progress) {
      bar.max = progress.total;
      bar.value = progress.done;
    } else {
      bar.removeAttribute("value");
    }
  }

  function stopStage(job) {
    if (job.phase === "grid" && job.found > 0) return "grid";
    if (job.phase === "inspect" && (job.ready > 0 || (job.analyze && job.checked > 0))) return "inspect";
    return "cancel";
  }

  function updateStopButton() {
    const {panel, job} = pageState;
    const control = panel.querySelector("[data-stop]");
    const cancel = panel.querySelector("[data-cancel]");
    control.hidden = !job;
    cancel.hidden = !job || job.phase === "download" || stopStage(job) === "cancel";
    if (!job) return;
    const stage = stopStage(job);
    cancel.disabled = job.controller.signal.aborted;
    control.disabled = job.controller.signal.aborted || Boolean(job.finish[stage]?.signal.aborted);
    if (job.phase === "download") control.textContent = t("stopDownload");
    else if (stage === "grid") control.textContent = t("stopFound");
    else if (stage === "inspect") control.textContent = job.analyze ? t("finishCount") : t("downloadFound");
    else control.textContent = t("cancel");
  }

  function stopJob() {
    const job = pageState.job;
    if (!job) return;
    const stage = stopStage(job);
    if (stage === "grid") {
      job.finish.grid.abort();
      status(t("stoppingGrid", [numberLabel.format(job.found)]));
    } else if (stage === "inspect") {
      job.finish.inspect.abort();
      status(job.analyze ? t("savingCount") : t("preparingDownload"));
    } else {
      cancelJob();
    }
    updateStopButton();
  }

  function cancelJob() {
    const job = pageState.job;
    if (!job) return;
    job.controller.abort();
    if (job.phase === "download" && job.zip) status(t("closingZip"));
    else status(job.phase === "download" ? t("stoppingQueue") : t("cancelling"));
    updateStopButton();
  }

  function scanProgress(job, count, phase, totals = {}) {
    if (job.controller.signal.aborted) return;
    if (phase === "reset") {
      job.phase = "starting";
      job.found = job.checked = job.ready = 0;
      status(t("readingGrid"));
    } else if (phase === "grid") {
      job.phase = phase;
      job.found = count;
      if (!job.finish.grid.signal.aborted) {
        const checked = job.checked
          ? ` ${t("checkedPhotos", [numberLabel.format(job.checked), numberLabel.format(totals.photos)])}` : "";
        status(`${t("gridFound", [numberLabel.format(count)])}${checked}`);
      }
    } else if (phase === "inspect") {
      job.phase = phase;
      job.checked = count;
      job.ready = totals.ready;
      if (!job.finish.inspect.signal.aborted) {
        const head = totals.total
          ? t("inspectedOf", [numberLabel.format(count), numberLabel.format(totals.total)])
          : t("inspectedCount", [numberLabel.format(count)]);
        const files = job.analyze ? "" : ` ${t("filteredFiles", [numberLabel.format(totals.ready)])}`;
        status(`${head} ${t("photosCount", [numberLabel.format(totals.photos)])} ${t("videosCount", [numberLabel.format(totals.videos)])}${files}`,
          totals.total ? {done: count, total: totals.total} : null);
      }
    }
    updateStopButton();
  }

  function readOptions(latest, analyze) {
    const fields = pageState.form.elements;
    if (analyze) return {type: "both", first: false, sort: "likes", limit: null, analyze: true};
    const save = {separateFolder: fields.separateFolder.checked, zip: fields.zip.checked};
    if (latest) return {type: fields.type.value, first: false, sort: "recent", limit: 1, latest: true, ...save};
    if (!pageState.form.reportValidity()) return null;
    const windowed = fields.sort.value === "recentLikes";
    const window = windowed ? fields.window.valueAsNumber : null;
    const all = !windowed && fields.all.checked;
    if (!all && !Number.isSafeInteger(fields.limit.valueAsNumber)) return null;
    if (windowed && !Number.isSafeInteger(window)) return null;
    return {type: fields.type.value, first: fields.first.checked, sort: windowed ? "likes" : fields.sort.value,
      limit: all ? null : fields.limit.valueAsNumber, window, exact: !fields.exact.disabled && fields.exact.checked, ...save};
  }

  function buildQueue(posts, options, username, latest, folder) {
    const queue = [];
    let missing = 0;
    for (const [index, post] of posts.entries()) {
      const selected = selectMedia(post, options.type, options.first);
      for (const item of latest ? selected.slice(0, 1) : selected) {
        if (item.url) queue.push({url: item.url, filename: downloadPath(post, item, username, latest ? null : index, folder)});
        else missing++;
      }
    }
    return {queue, missing};
  }

  async function send(message) {
    const result = await chrome.runtime.sendMessage(message);
    if (!result || result.error) throw new Error(result?.error ?? t("refreshAfterReload"));
    return result;
  }

  async function download(file, signal) {
    signal?.throwIfAborted();
    const {id} = await send({action: "startDownload", ...file});
    while (!signal?.aborted) {
      const result = await send({action: "downloadStatus", id, filename: file.filename});
      if (result.state !== "in_progress") return result;
      await new Promise(resolve => setTimeout(resolve, 750));
    }
    return {state: "started"};
  }

  async function drainQueue(queue, signal) {
    const count = {saved: 0, failed: 0, started: 0, misplaced: 0, failedNames: []};
    let next = 0;
    async function worker() {
      while (next < queue.length && !signal.aborted) {
        const file = queue[next++];
        const {state, misplaced} = await download(file, signal).catch(() => ({state: "interrupted"}));
        if (state === "complete") {
          count.saved++;
          if (misplaced) count.misplaced++;
        }
        else if (state === "started") count.started++;
        else {
          count.failed++;
          count.failedNames.push(file.filename.split("/").at(-1));
        }
        if (!signal.aborted) status(t("savedOf", [numberLabel.format(count.saved), numberLabel.format(queue.length)]),
          {done: count.saved + count.failed, total: queue.length});
      }
    }
    await Promise.all(Array.from({length: Math.min(3, queue.length)}, worker));
    return count;
  }

  function drainArchive(queue, username, signal) {
    if (!queue.length) return Promise.resolve({saved: 0, failed: 0, started: 0});
    const first = queue[0].filename;
    const filename = `${first.slice(0, first.lastIndexOf("/"))}/${archiveName(username)}`;
    return new Promise((resolve, reject) => {
      signal.throwIfAborted();
      const port = chrome.runtime.connect({name: "igdl-zip"});
      const stop = () => port.postMessage({action: "finish"});
      const disconnected = () => {
        signal.removeEventListener("abort", stop);
        reject(new Error(t("zipAborted")));
      };
      signal.addEventListener("abort", stop, {once: true});
      port.onDisconnect.addListener(disconnected);
      port.onMessage.addListener(message => {
        if (message.progress) {
          if (!signal.aborted) status(t("zipProgress", [numberLabel.format(message.progress.zipped), numberLabel.format(queue.length)]), message.progress);
          return;
        }
        signal.removeEventListener("abort", stop);
        port.onDisconnect.removeListener(disconnected);
        port.disconnect();
        if (message.error) reject(new Error(message.error));
        else resolve(message.result);
      });
      port.postMessage({action: "start", files: queue, filename});
    });
  }

  function summary(count, result, missing, stopped, zip) {
    const parts = [stopped ? t("summaryStopped", [numberLabel.format(count.saved)])
      : t("summarySaved", [numberLabel.format(count.saved)])];
    if (zip && count.saved) parts.push(t("summaryZip"));
    if (count.started) parts.push(t("summaryChrome", [numberLabel.format(count.started)]));
    if (count.failed + missing) parts.push(t("summaryFailed", [numberLabel.format(count.failed + missing)]));
    if (count.misplaced) parts.push(t("summaryMisplaced", [numberLabel.format(count.misplaced)]));
    if (result.unread) parts.push(t("summaryUnread", [numberLabel.format(result.unread)]));
    if (result.missingLikes) parts.push(t("summaryMissingLikes", [numberLabel.format(result.missingLikes)]));
    if (result.missingDates) parts.push(t("summaryMissingDates", [numberLabel.format(result.missingDates)]));
    if (result.limitedByOrder) parts.push(t("summaryDatesOrder"));
    if (result.reelsUnavailable) parts.push(t("summaryReels"));
    if (result.stopped || result.problem) parts.push(t("summaryChecked", [numberLabel.format(result.checked)]));
    return parts.join(" ");
  }

  function makeJob(username, options) {
    const controller = new AbortController();
    const finish = {grid: new AbortController(), inspect: new AbortController()};
    const job = {username, controller, analyze: options.analyze, finish, zip: options.zip,
      phase: "starting", found: 0, checked: 0, ready: 0};
    pageState.job = job;
    syncForm();
    return job;
  }

  function finishJob() {
    pageState.job = null;
    pageState.progress.hidden = true;
    syncForm();
  }

  async function saveDraft(draft, job) {
    const {queue, result, missing, zip} = draft;
    const {signal} = job.controller;
    job.phase = "download";
    updateStopButton();
    status(t("preparedFiles", [numberLabel.format(queue.length)]), queue.length ? {done: 0, total: queue.length} : null);
    try {
      const count = zip ? await drainArchive(queue, draft.username, signal) : await drainQueue(queue, signal);
      if (!signal.aborted && count.failed) {
        const names = new Set(count.failedNames);
        const remaining = !count.saved ? queue : queue.filter(file => names.has(file.filename.split("/").at(-1)));
        if (remaining.length) pageState.draft = {...draft, queue: remaining, missing: 0, failed: true};
      } else if (pageState.draft?.username === job.username) {
        pageState.draft = null;
      }
      status(summary(count, result, missing, signal.aborted, zip), null, !signal.aborted && !count.saved);
    } catch (error) {
      if (!signal.aborted && queue.length) pageState.draft = {...draft, failed: true};
      throw error;
    }
  }

  async function retryDraft() {
    const {draft} = pageState;
    if (!draft || pageState.job || draft.username !== profileName()) return;
    const fields = pageState.form.elements;
    const zip = fields.zip.checked;
    const folder = downloadFolder(draft.username, fields.separateFolder.checked);
    const queue = draft.queue.map(file => ({url: file.url, filename: `${folder}/${file.filename.split("/").at(-1)}`}));
    const job = makeJob(draft.username, {zip});
    try {
      await saveDraft({...draft, zip, queue}, job);
    } catch (error) {
      status(job.controller.signal.aborted ? t("downloadStopped") : errorText(error), null, !job.controller.signal.aborted);
    } finally {
      finishJob();
    }
  }

  async function startJob(latest, analyze = false) {
    const username = profileName();
    const options = readOptions(latest, analyze);
    if (!username || !options || pageState.job) return;
    const job = makeJob(username, options);
    const {signal} = job.controller;
    status(t("readingProfile"));
    try {
      const result = await collect(username, options, (...progress) => scanProgress(job, ...progress), signal,
        {grid: job.finish.grid.signal, inspect: job.finish.inspect.signal});
      signal.throwIfAborted();
      const previousStats = pageState.stats.get(username);
      if (analyze || result.stats.scope === "full" || previousStats?.scope !== "full") {
        pageState.stats.set(username, result.stats);
      }
      showStats(username);
      if (analyze) {
        const message = result.problem ? t("countInterrupted", [result.problem, numberLabel.format(result.checked)])
          : result.stopped ? t("countPartial", [numberLabel.format(result.checked)])
          : result.stats.scope === "full" ? t("statsUpdated")
          : t("statsLimited");
        status(message, null, Boolean(result.problem));
        return;
      }
      const {queue, missing} = buildQueue(result.posts, options, username, latest, options.separateFolder);
      const draft = {username, queue, result, missing, zip: options.zip};
      if (result.problem) {
        if (queue.length) pageState.draft = draft;
        const prepared = queue.length ? ` ${t("readyToDownload", [numberLabel.format(queue.length)])}` : "";
        status(`${t("checkInterrupted", [result.problem, numberLabel.format(result.checked)])}${prepared}`, null, true);
        return;
      }
      if (!result.posts.length) throw new Error(result.stopped ? t("noMediaType")
        : t("noPostsType"));
      await saveDraft(draft, job);
    } catch (error) {
      const stopped = analyze ? t("countStopped") : t("downloadStopped");
      status(signal.aborted ? stopped : errorText(error), null, !signal.aborted);
    } finally {
      finishJob();
    }
  }

  function errorText(error) {
    if (error.name === "TimeoutError") return t("instagramSlow");
    if (error instanceof TypeError) return t("instagramNoData");
    return error.message;
  }

  function visibleArea(element, root) {
    const box = element.getBoundingClientRect();
    if (box.width < 120 || box.height < 120) return 0;
    let left = Math.max(0, box.left);
    let right = Math.min(innerWidth, box.right);
    for (let parent = element; parent && parent !== root.parentElement; parent = parent.parentElement) {
      const style = getComputedStyle(parent);
      if (style.visibility === "hidden" || style.display === "none" || style.opacity === "0" || parent.hidden) return 0;
      if (parent.getAttribute("aria-hidden") === "true") return 0;
      if (parent !== element && /hidden|auto|scroll|clip/.test(style.overflowX)) {
        const boundary = parent.getBoundingClientRect();
        left = Math.max(left, boundary.left);
        right = Math.min(right, boundary.right);
      }
    }
    const height = Math.min(innerHeight, box.bottom) - Math.max(0, box.top);
    return Math.max(0, right - left) * Math.max(0, height);
  }

  function currentMedia(root) {
    const visible = [...root.querySelectorAll("video, img")]
      .map(element => ({element, area: visibleArea(element, root)}))
      .filter(entry => entry.area > 0)
      .sort((left, right) => right.area - left.area || Number(right.element.tagName === "VIDEO") - Number(left.element.tagName === "VIDEO"));
    const element = visible[0]?.element;
    if (!element) return null;
    if (element.tagName === "VIDEO") {
      return {kind: "video", url: mediaUrl(element.currentSrc || element.src || element.querySelector("source")?.src),
        poster: mediaUrl(element.poster)};
    }
    const hiRes = (element.getAttribute("srcset") ?? "").split(/,\s+/).at(-1).trim().split(/\s+/)[0];
    return {kind: "photo", url: mediaUrl(hiRes) ?? mediaUrl(element.currentSrc || element.src)};
  }

  function sameAsset(left, right) {
    const name = url => new URL(url).pathname.split("/").at(-1);
    return left && right && name(left) === name(right);
  }

  function singleItem(post, shown) {
    const first = post.media[0];
    if (!shown) return first;
    const match = post.media.find(item => sameAsset(item.url, shown.url) || sameAsset(item.poster, shown.poster));
    if (match?.url) return match;
    if (post.media.length === 1 && first.kind === shown.kind && first.url) return first;
    if (shown.url) return {...shown, index: match?.index ?? first?.index ?? 0};
    const videos = post.media.filter(item => item.kind === "video");
    return shown.kind === "video" && videos.length === 1 ? videos[0] : null;
  }

  async function downloadOne(code, root, control, grid = false) {
    control.disabled = true;
    const shown = grid ? null : currentMedia(root);
    try {
      let post;
      try {
        const permalink = parsePage(location.href).code === code ? location.href
          : [...root.querySelectorAll(postSelector)].find(link => parsePage(link.href).code === code)?.href;
        post = await getPost(code, undefined, permalink);
      } catch (error) {
        if (!shown?.url) throw error;
        post = {code, owner: "", media: [{...shown, index: 0}]};
      }
      const item = singleItem(post, shown);
      if (!item?.url) throw new Error(t("fileNotDetermined"));
      const separate = Boolean(pageState.form?.elements.separateFolder.checked);
      const username = separate ? parsePage(location.href).username ?? post.owner : post.owner;
      const {state, misplaced} = await download({url: item.url, filename: downloadPath(post, item, username, null, separate)});
      if (state !== "complete") throw new Error(t("saveFailed"));
      notify(misplaced ? t("savedOtherFolder") : item.kind === "photo" ? t("photoSaved") : t("videoSaved"));
    } catch (error) {
      notify(errorText(error), true);
    } finally {
      control.disabled = false;
    }
  }

  function postCode(root) {
    const timestamp = root.querySelector("time")?.closest("a[href]");
    const candidates = [timestamp, ...root.querySelectorAll(postSelector)];
    return candidates.map(link => link && parsePage(link.href).code).find(Boolean);
  }

  function addPostButton(root, code, grid) {
    const toolbar = grid ? root : [...root.querySelectorAll("section")].find(section =>
      !section.querySelector("form") && section.querySelectorAll('button, [role="button"]').length >= 2) ?? root;
    let control = root.querySelector(grid ? ":scope > .igdl-grid-button" : ".igdl-post-button");
    if (control?.dataset.code === code && control.parentElement === toolbar) return;
    control?.remove();
    const label = grid ? t("postFirst") : t("postOpen");
    control = button(label, `igdl-download ${grid ? "igdl-grid-button" : "igdl-post-button"}`,
      target => downloadOne(code, root, target, grid));
    control.dataset.code = code;
    if (grid && getComputedStyle(root).position === "static") root.classList.add("igdl-grid-anchor");
    toolbar.append(control);
  }

  function scan() {
    const page = parsePage(location.href);
    const dialog = [...document.querySelectorAll('[role="dialog"]')].find(element => element.querySelector("img, video"));
    const articles = [...document.querySelectorAll("article")];
    for (const article of articles) {
      const code = (dialog?.contains(article) || articles.length === 1) && page.code || postCode(article);
      if (code && article.querySelector("img, video")) addPostButton(article, code, false);
    }
    if (dialog && page.code && !dialog.querySelector("article")) addPostButton(dialog, page.code, false);
    const main = document.querySelector('main, [role="main"]');
    if (page.code && main && !dialog && !articles.length && main.querySelector("img, video")) {
      addPostButton(main, page.code, false);
    }
    if (!main || !page.username || page.code) return;
    const {panel, job} = pageState;
    if (panel && !panel.hidden && !job && panel.querySelector("[data-total-posts]").textContent === "—") {
      showStats(page.username);
    }
    if (!main.querySelector(":scope > .igdl-profile-button")) {
      const trigger = button(t("openLoader"), "igdl-profile-button", () => openPanel());
      trigger.textContent = t("fromProfile");
      main.prepend(trigger);
    }
    const gridRoots = new Map();
    for (const link of main.querySelectorAll(postSelector)) {
      const code = parsePage(link.href).code;
      if (code && !link.closest('article, [role="dialog"]') && link.querySelector("img, video")) {
        const root = link.parentElement;
        gridRoots.set(root, gridRoots.has(root) ? null : code);
      }
    }
    for (const [root, code] of gridRoots) {
      if (code) addPostButton(root, code, true);
    }
  }

  function scheduleScan() {
    if (pageState.scanPending) return;
    pageState.scanPending = true;
    setTimeout(() => {
      pageState.scanPending = false;
      scan();
    }, 140);
  }

  let pageUrl = location.href;
  function checkLocation() {
    if (pageUrl === location.href) return;
    pageUrl = location.href;
    const currentProfile = profileName();
    if (!currentProfile) document.querySelector(".igdl-profile-button")?.remove();
    if (pageState.panel) {
      if (!pageState.job) status("");
      syncForm();
    }
    scheduleScan();
  }

  chrome.runtime.onMessage.addListener(message => {
    if (message?.action === "togglePanel") openPanel(true);
  });
  new MutationObserver(records => {
    if (records.some(record => !record.target.closest?.(".igdl-panel, .igdl-toast"))) scheduleScan();
  }).observe(document.body, {subtree: true, childList: true});
  setInterval(checkLocation, 450);
  scan();
})();
