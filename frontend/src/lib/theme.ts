/**
 * Theme handling.
 *
 * Three choices: "dark", which is how the page is meant to be met, "light", and
 * "system", which follows the OS.
 * The choice is applied to <html data-theme> before React mounts (see the inline
 * script in index.html) so there is never a flash of the wrong theme.
 */
import { readPreference, writePreference } from "./storage";

export type Theme = "light" | "dark" | "system";

export const THEME_STORAGE_KEY = "portfolio-theme";

export function readStoredTheme(): Theme {
  const stored = readPreference(THEME_STORAGE_KEY);
  return stored === "light" || stored === "system" ? stored : "dark";
}

export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  if (theme === "system") {
    root.removeAttribute("data-theme");
  } else {
    root.setAttribute("data-theme", theme);
  }
  writePreference(THEME_STORAGE_KEY, theme);
}

export function resolveTheme(theme: Theme): "light" | "dark" {
  if (theme !== "system") return theme;
  if (typeof matchMedia === "undefined") return "light";
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
