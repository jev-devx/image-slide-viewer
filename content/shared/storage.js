import { DEFAULT_SETTINGS } from "./settings.js";

const KEY = "isvSettings";

export const loadSettings = async () => {
  const result = await chrome.storage.sync.get(KEY);
  return { ...DEFAULT_SETTINGS, ...result[KEY] };
};

export const saveSettings = async (patch) => {
  const next = { ...(await loadSettings()), ...patch };
  await chrome.storage.sync.set({ [KEY]: next });
  return next;
};

export const onSettingsChanged = (handler) => {
  const listener = (changes, area) => {
    if (area !== "sync") return;
    if (!changes[KEY]) return;
    handler(changes[KEY].newValue);
  };
  chrome.storage.onChanged.addListener(listener);
  return () => chrome.storage.onChanged.removeListener(listener);
};
