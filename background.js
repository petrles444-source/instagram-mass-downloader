importScripts("i18n.js", "media.js");

const {origin, mediaUrl, parsePage, isInDownloadFolder} = globalThis.igdlModel;
const t = igdlI18n.t;
const folderPattern = "(?:Instagram/(?:posts|@[a-z\\d._]{1,30})|@?(?!\\.{1,2}/)[a-z\\d._]{1,30})/";
const filenamePattern = new RegExp(`^${folderPattern}[\\w-]{1,50}\\.(jpg|png|webp|avif|mp4)$`, "i");

function fromInstagram(sender) {
  return sender?.id === chrome.runtime.id && sender.frameId === 0 && sender.url?.startsWith(`${origin}/`);
}

chrome.action.onClicked.addListener(async tab => {
  if (!tab.id || !tab.url?.startsWith(`${origin}/`)) {
    await chrome.tabs.create({url: `${origin}/`});
    return;
  }
  try {
    await chrome.tabs.sendMessage(tab.id, {action: "togglePanel"});
    await chrome.action.setBadgeText({tabId: tab.id, text: ""});
    await chrome.action.setTitle({tabId: tab.id, title: "Instagram Mass Downloader"});
  } catch {
    await chrome.action.setBadgeText({tabId: tab.id, text: "↻"});
    await chrome.action.setTitle({tabId: tab.id, title: t("tabRefresh")});
  }
});

async function handleDownload(message) {
  if (message.action === "startDownload") {
    const url = mediaUrl(message.url);
    if (!url || typeof message.filename !== "string" || !filenamePattern.test(message.filename)) {
      throw new Error(t("invalidTarget"));
    }
    const id = await chrome.downloads.download({url, filename: message.filename, conflictAction: "uniquify", saveAs: false});
    return {id};
  }
  const [item] = await chrome.downloads.search({id: message.id});
  if (!item || item.byExtensionId !== chrome.runtime.id) return {state: "interrupted"};
  return {state: item.state, misplaced: item.state === "complete" && typeof message.filename === "string" &&
    filenamePattern.test(message.filename) && !isInDownloadFolder(item.filename, message.filename)};
}

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (!fromInstagram(sender)) return false;
  if (message?.action !== "startDownload" &&
      !(message?.action === "downloadStatus" && Number.isSafeInteger(message.id) && message.id >= 0)) return false;
  handleDownload(message).then(respond, () => respond({error: t("saveFailed")}));
  return true;
});

chrome.runtime.onConnect.addListener(port => {
  if (port.name !== "igdl-profile-grid" || port.sender?.id !== chrome.runtime.id || port.sender.frameId !== 0) return;
  const {username, code} = parsePage(port.sender.url);
  if (!username || code) return;
  let helperId;
  let disconnected = false;
  let started = false;
  const closeHelper = () => {
    if (helperId) chrome.tabs.remove(helperId).catch(() => {});
    helperId = null;
  };
  port.onDisconnect.addListener(() => {
    disconnected = true;
    closeHelper();
  });
  port.onMessage.addListener(async message => {
    if (started || !["posts", "reels"].includes(message?.section)) return;
    started = true;
    const suffix = message.section === "reels" ? "reels/" : "";
    try {
      const tab = await chrome.tabs.create({url: `${origin}/${username}/${suffix}`, active: false});
      helperId = tab.id;
      if (disconnected) return;
      const request = {action: "scanProfileGrid", username, options: message.options};
      const response = await readHelperGrid(helperId, request, () => disconnected);
      if (!disconnected) port.postMessage(response);
    } catch (error) {
      if (!disconnected) port.postMessage({error: error.message});
    } finally {
      closeHelper();
    }
  });
});

async function readHelperGrid(tabId, request, disconnected) {
  for (let attempt = 0; attempt < 25 && !disconnected(); attempt++) {
    try {
      const response = await chrome.tabs.sendMessage(tabId, request);
      if (response) return response;
    } catch {
      if (disconnected()) break;
    }
    await new Promise(resolve => setTimeout(resolve, 400));
  }
  throw new Error(t("secondTab"));
}

importScripts("archive-bridge.js");
