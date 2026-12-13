(() => {
  const t = (key, subs) => {
    try {
      const value = chrome.i18n.getMessage(key, subs);
      return value || key;
    } catch {
      return key;
    }
  };
  let lang = "en";
  let dir = "ltr";
  try { lang = (chrome.i18n.getUILanguage() || "en").replace("_", "-"); } catch {}
  try { dir = chrome.i18n.getMessage("@@bidi_dir") || "ltr"; } catch {}
  globalThis.igdlI18n = Object.freeze({t, lang, dir});
})();
