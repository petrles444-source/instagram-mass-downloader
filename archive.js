import {BlobReader, ZipWriter} from "./vendor/zip.js";

const {RequestError, temporaryStatus, retryRequest} = globalThis.igdlTransport;
const t = globalThis.igdlI18n.t;
document.documentElement.lang = globalThis.igdlI18n.lang;
document.documentElement.dir = globalThis.igdlI18n.dir;
const jobs = new Map();
const parallelFiles = 3;
let storage;

async function archiveStorage() {
  const root = await navigator.storage.getDirectory();
  const folder = await root.getDirectoryHandle("igdl-zip-work", {create: true});
  for await (const name of folder.keys()) await folder.removeEntry(name).catch(() => {});
  return folder;
}

async function event(action, id, fields = {}) {
  const response = await chrome.runtime.sendMessage({target: "igdl-zip-worker", action, id, ...fields});
  if (response?.error) throw new Error(response.error);
  return response;
}

async function stageFile(url, handle, job) {
  const controller = new AbortController();
  job.entries.add(controller);
  try {
    return await retryRequest(controller.signal, async () => {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(60000)]);
      const response = await fetch(url, {credentials: "omit", redirect: "error", signal});
      if (temporaryStatus(response.status)) throw new RequestError(t("fileServerBusy"), response.status);
      if (!response.ok || !response.body || response.headers.get("content-type")?.includes("text/html")) return null;
      await response.body.pipeTo(await handle.createWritable(), {signal});
      const file = await handle.getFile();
      return file.size ? file : null;
    });
  } catch (error) {
    if (error.name === "QuotaExceededError") throw error;
    return null;
  } finally {
    job.entries.delete(controller);
  }
}

async function prepareEntry(folder, name, url, job) {
  try {
    if (job.stopped) return {name};
    const handle = await folder.getFileHandle(name, {create: true});
    if (job.stopped) return {name};
    return {name, file: await stageFile(url, handle, job)};
  } catch (error) {
    return {name, error};
  }
}

async function writeArchive(id, files, job) {
  storage ??= archiveStorage();
  const folder = await storage;
  const archiveName = `${id}.zip`;
  const count = {saved: 0, failed: 0, started: 0, misplaced: 0, failedNames: []};
  const pending = new Map();
  const prepare = index => {
    if (index >= files.length || job.stopped) return;
    const name = `${id}-${index}.bin`;
    pending.set(index, prepareEntry(folder, name, files[index].url, job));
  };
  let output;
  let blobUrl;
  let zipped = 0;
  try {
    const archive = await folder.getFileHandle(archiveName, {create: true});
    output = await archive.createWritable();
    const zip = new ZipWriter(output, {level: 0, useWebWorkers: false});
    for (let index = 0; index < parallelFiles; index++) prepare(index);
    for (const [index, item] of files.entries()) {
      if (job.stopped) break;
      const {name, file, error} = await pending.get(index);
      pending.delete(index);
      try {
        if (job.stopped) break;
        if (error) throw error;
        if (file) {
          await zip.add(item.name, new BlobReader(file));
          zipped++;
        } else {
          count.failed++;
          count.failedNames.push(item.name);
        }
      } finally {
        await folder.removeEntry(name).catch(() => {});
      }
      prepare(index + parallelFiles);
      await event("archiveProgress", id, {progress: {done: index + 1, total: files.length, zipped}});
    }
    if (job.canceled || !zipped) return count;
    await zip.close();
    output = null;
    if (job.canceled) return count;
    blobUrl = URL.createObjectURL(await archive.getFile());
    await event("archiveDownload", id, {url: blobUrl});
    let download;
    do {
      download = await event("archiveState", id);
      if (download.state === "in_progress") await new Promise(resolve => setTimeout(resolve, 750));
    } while (download.state === "in_progress");
    if (download.state === "complete") {
      count.saved = zipped;
      count.misplaced = download.misplaced ? 1 : 0;
    }
    else count.failed += zipped;
    return count;
  } finally {
    job.stopped = true;
    for (const controller of job.entries) controller.abort();
    const leftovers = await Promise.all(pending.values());
    await Promise.all(leftovers.map(({name}) => folder.removeEntry(name).catch(() => {})));
    if (blobUrl) URL.revokeObjectURL(blobUrl);
    if (output) await output.abort().catch(() => {});
    await folder.removeEntry(archiveName).catch(() => {});
  }
}

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.id !== chrome.runtime.id || sender.tab || message?.target !== "igdl-archive") return false;
  const {id, action} = message;
  if (action === "finish" || action === "cancel") {
    const job = jobs.get(id);
    if (job) {
      job.stopped = true;
      job.canceled ||= action === "cancel";
      for (const controller of job.entries) controller.abort();
    }
    respond({accepted: Boolean(job)});
  } else if (action === "start" && !jobs.has(id)) {
    const job = {stopped: Boolean(message.stopped), canceled: false, entries: new Set()};
    jobs.set(id, job);
    const heartbeat = setInterval(() => { event("archiveHeartbeat", id).catch(() => {}); }, 15000);
    writeArchive(id, message.files, job).then(result => event("archiveDone", id, {result}), error => {
      const message = error.name === "QuotaExceededError" ? t("zipNoSpace")
        : t("zipFailed");
      return event("archiveDone", id, {error: message});
    }).catch(() => {}).finally(() => {
      clearInterval(heartbeat);
      jobs.delete(id);
    });
    respond({accepted: true});
  }
  return false;
});
