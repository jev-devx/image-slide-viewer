import { OPEN_VIEWER } from "../content/shared/messages.js";
import { DEFAULT_SETTINGS } from "../content/shared/settings.js";
import { loadSettings, saveSettings } from "../content/shared/storage.js";

(async () => {
  const reverseDirEl = document.getElementById("reverseDir");
  const minSizeEl = document.getElementById("minSize");
  const minSizeValueEl = document.getElementById("minSize-value");
  const openViewerEl = document.getElementById("openViewer");
  const viewerStatusEl = document.getElementById("viewer-status");
  const resetEl = document.getElementById("reset");
  const keyNextPrimary = document.getElementById("key-next-primary");
  const keyPrevPrimary = document.getElementById("key-prev-primary");
  const dirDesc = document.getElementById("dir-desc");
  const showAltEl = document.getElementById("showAlt");
  const showFilenameEl = document.getElementById("showFilename");

  const render = (s) => {
    reverseDirEl.checked = !!s.reverseDir;
    minSizeEl.value = s.minSize;
    minSizeValueEl.textContent = `${s.minSize}px`;
    showAltEl.checked = !!s.showAlt;
    showFilenameEl.checked = !!s.showFilename;
    if (s.reverseDir) {
      keyNextPrimary.textContent = "→";
      keyPrevPrimary.textContent = "←";
      dirDesc.textContent = "→ / 下スクロール / Space で次へ";
    } else {
      keyNextPrimary.textContent = "←";
      keyPrevPrimary.textContent = "→";
      dirDesc.textContent = "← / 上スクロール / Space で次へ";
    }
  };

  const s = await loadSettings();
  render(s);

  reverseDirEl.addEventListener("change", async () => {
    const next = await saveSettings({ reverseDir: reverseDirEl.checked });
    render(next);
  });

  minSizeEl.addEventListener("input", () => {
    minSizeValueEl.textContent = `${minSizeEl.value}px`;
  });

  minSizeEl.addEventListener("change", async () => {
    const next = await saveSettings({ minSize: Number(minSizeEl.value) });
    render(next);
  });

  showAltEl.addEventListener("change", async () => {
    const next = await saveSettings({ showAlt: showAltEl.checked });
    render(next);
  });

  showFilenameEl.addEventListener("change", async () => {
    const next = await saveSettings({ showFilename: showFilenameEl.checked });
    render(next);
  });

  resetEl.addEventListener("click", async () => {
    const next = await saveSettings(DEFAULT_SETTINGS);
    render(next);
  });

  openViewerEl.addEventListener("click", async () => {
    openViewerEl.disabled = true;
    viewerStatusEl.textContent = "";

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab?.id == null) {
        viewerStatusEl.textContent = "表示中のタブが見つかりません。";
        return;
      }
      const currentSettings = await loadSettings();
      const response = await chrome.tabs.sendMessage(tab.id, {
        type: OPEN_VIEWER,
        settings: currentSettings,
      });
      if (response?.ok) {
        window.close();
      } else if (response?.reason === "no-images") {
        viewerStatusEl.textContent =
          `対象の画像が見つかりませんでした。最小画像サイズ（${currentSettings.minSize}px）を下げて試してください。`;
      } else {
        viewerStatusEl.textContent = "このページではビューアを開けません。";
      }
    } catch {
      viewerStatusEl.textContent = "このページではビューアを開けません。通常のWebページで再読み込みしてお試しください。";
    } finally {
      openViewerEl.disabled = false;
    }
  });
})();
