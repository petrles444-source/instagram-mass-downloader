(() => {
  const archivePage = chrome.runtime.getURL("archive.html");
  const archiveFilename = new RegExp(`^${folderPattern}[a-z\\d._@-]{1,40}\\.zip$`, "i");
  const jobs = new Map();
  let opening;

  function openArchivePage() {
    opening ??= (async () => {
      const contexts = await chrome.runtime.getContexts({contextTypes: ["OFFSCREEN_DOCUMENT"], documentUrls: [archivePage]});
      if (contexts.length) return;
      await chrome.offscreen.createDocument({url: "archive.html", reasons: ["BLOBS"],
        justification: "Write the requested ZIP archive to disk and provide it to Chrome as a file URL."});
    })().finally(() => { opening = null; });
    return opening;
  }

  function archiveMessage(action, id, fields = {}) {
    return chrome.runtime.sendMessage({target: "igdl-archive", action, id, ...fields});
  }

  function verifyFiles(files, filename) {
    if (typeof filename !== "string" || !archiveFilename.test(filename) || !Array.isArray(files) || !files.length) {
      throw new Error(t("zipPath"));
    }
    return files.map(file => {
      const url = mediaUrl(file?.url);
      if (!url || typeof file.filename !== "string" || !filenamePattern.test(file.filename)) {
        throw new Error(t("invalidTarget"));
      }
      return {url, name: file.filename.split("/").at(-1)};
    });
  }

  chrome.runtime.onConnect.addListener(port => {
    if (port.name !== "igdl-zip" || !fromInstagram(port.sender)) return;
    const id = crypto.randomUUID();
    const job = {port, filename: null, closed: false, stopped: false, downloadId: null};
    port.onDisconnect.addListener(() => {
      job.closed = true;
      if (jobs.delete(id)) archiveMessage("cancel", id).catch(() => {});
    });
    port.onMessage.addListener(async message => {
      if (message?.action === "finish") {
        job.stopped = true;
        if (jobs.has(id)) archiveMessage("finish", id).catch(() => {});
        return;
      }
      if (message?.action !== "start" || job.filename || job.closed) return;
      try {
        const files = verifyFiles(message.files, message.filename);
        job.filename = message.filename;
        jobs.set(id, job);
        await openArchivePage();
        if (job.closed) return;
        const result = await archiveMessage("start", id, {files, stopped: job.stopped});
        if (!result?.accepted) throw new Error(t("zipStart"));
      } catch (error) {
        jobs.delete(id);
        if (!job.closed) port.postMessage({error: error.message});
      }
    });
  });

  async function handleArchiveEvent(message) {
    const job = jobs.get(message.id);
    if (!job) return {error: t("zipInactive")};
    if (message.action === "archiveProgress") {
      job.port.postMessage({progress: message.progress});
    }
    if (message.action === "archiveDone") {
      jobs.delete(message.id);
      job.port.postMessage(message.error ? {error: message.error} : {result: message.result});
    }
    if (message.action === "archiveDownload") {
      if (typeof message.url !== "string" || !message.url.startsWith(`blob:${chrome.runtime.getURL("")}`) || job.downloadId) {
        return {error: t("zipInvalid")};
      }
      job.downloadId = await chrome.downloads.download({url: message.url, filename: job.filename,
        conflictAction: "uniquify", saveAs: false});
    }
    if (message.action === "archiveState") {
      if (!job.downloadId) return {state: "interrupted"};
      const [item] = await chrome.downloads.search({id: job.downloadId});
      if (item?.byExtensionId !== chrome.runtime.id) return {state: "interrupted"};
      return {state: item.state, misplaced: item.state === "complete" && !isInDownloadFolder(item.filename, job.filename)};
    }
    return {ok: true};
  }

  chrome.runtime.onMessage.addListener((message, sender, respond) => {
    if (sender.id !== chrome.runtime.id || sender.url !== archivePage || message?.target !== "igdl-zip-worker") return false;
    handleArchiveEvent(message).then(respond, () => respond({error: t("zipSaveFailed")}));
    return true;
  });
})();
