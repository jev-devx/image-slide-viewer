const log = {
  info: (...a) => console.log("[ISV][SW]", ...a),
  warn: (...a) => console.warn("[ISV][SW]", ...a),
};

chrome.runtime.onInstalled.addListener(({ reason }) => {
  log.info("installed, reason:", reason);
});
