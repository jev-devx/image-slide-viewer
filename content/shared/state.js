import { DEFAULT_SETTINGS } from "./settings.js";

export const settings = { ...DEFAULT_SETTINGS };

export const applySettings = (patch) => {
  Object.assign(settings, patch);
};
