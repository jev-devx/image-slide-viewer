import "./styles/content.css";

import { loadSettings, onSettingsChanged } from "./shared/storage.js";
import { OPEN_VIEWER, PING } from "./shared/messages.js";
import { applySettings } from "./shared/state.js";
import {
  openViewer,
  closeViewer,
  isViewerOpen,
  onReverseDirChanged,
  onMetaSettingChanged,
} from "./app/viewer/index.js";

(() => {
  // 初回ロード時に設定を反映
  (async () => {
    applySettings(await loadSettings());
  })();

  // popup からの設定変更を追従
  onSettingsChanged((patch) => {
    applySettings(patch);
    if ("reverseDir" in patch) onReverseDirChanged();
    if ("showAlt" in patch || "showFilename" in patch) onMetaSettingChanged();
  });

  // popup / background からのメッセージを受信
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg?.type === OPEN_VIEWER) {
      // メッセージに設定が同梱されていれば即時反映（ストレージ変更イベントの遅延を回避）
      if (msg.settings) applySettings(msg.settings);
      if (isViewerOpen()) {
        closeViewer();
        sendResponse({ ok: true, action: "closed" });
        return true;
      }
      const opened = openViewer();
      sendResponse(opened ? { ok: true, action: "opened" } : { ok: false, reason: "no-images" });
      return true;
    }

    if (msg?.type === PING) {
      sendResponse({ ok: true });
      return true;
    }
  });
})();
