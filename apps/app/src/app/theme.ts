/**
 * Theme preference shared by every surface: URL override for evidence runs,
 * then the stored choice, then light. Light is the product default; the OS
 * preference is deliberately not consulted, so a visitor always gets the same
 * sheet on first paint. The landing exposes the toggle.
 */
export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "sr-theme";

const isTheme = (value: string | null | undefined): value is Theme =>
  value === "light" || value === "dark";

/** Pure so the rule can be tested without a DOM. */
export function resolveTheme(requested: string | null, stored: string | null): Theme {
  if (isTheme(requested)) return requested;
  if (isTheme(stored)) return stored;
  return "light";
}

const listeners = new Set<(theme: Theme) => void>();
let storageBound = false;

function paint(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
}

function notify(theme: Theme) {
  for (const listener of listeners) listener(theme);
}

/** Keeps other tabs on the same sheet. Bound once, on the first subscriber. */
function bindStorage() {
  if (storageBound) return;
  storageBound = true;
  window.addEventListener("storage", (event) => {
    if (event.key !== THEME_STORAGE_KEY || !isTheme(event.newValue)) return;
    paint(event.newValue);
    notify(event.newValue);
  });
}

export function getTheme(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

export function subscribeTheme(listener: (theme: Theme) => void) {
  bindStorage();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Applies the resolved preference to the document. Safe to call more than once. */
export function applyTheme() {
  const requested = new URLSearchParams(window.location.search).get("theme");
  const stored = localStorage.getItem(THEME_STORAGE_KEY);
  paint(resolveTheme(requested, stored));
}

/** Stores and paints an explicit choice. */
export function setTheme(theme: Theme) {
  localStorage.setItem(THEME_STORAGE_KEY, theme);
  paint(theme);
  notify(theme);
}
