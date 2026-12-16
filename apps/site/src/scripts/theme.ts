/** Light is the product default; a stored choice or `?theme=` overrides it. */
const KEY = "sr-theme";
type Theme = "light" | "dark";

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void) => { finished: Promise<void> };
};

function current(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function syncButtons(theme: Theme) {
  for (const button of document.querySelectorAll<HTMLButtonElement>("[data-theme-toggle]")) {
    button.setAttribute("aria-label", theme === "dark" ? "Switch to light theme" : "Switch to dark theme");
    button.setAttribute("aria-pressed", String(theme === "dark"));
  }
}

function paint(theme: Theme, persist: boolean) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
  if (persist) localStorage.setItem(KEY, theme);
  syncButtons(theme);
}

function toggle() {
  const next: Theme = current() === "dark" ? "light" : "dark";
  const doc = document as ViewTransitionDocument;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (doc.startViewTransition && !reduced) {
    doc.startViewTransition(() => paint(next, true));
  } else {
    paint(next, true);
  }
}

export function initTheme() {
  syncButtons(current());
  for (const button of document.querySelectorAll<HTMLButtonElement>("[data-theme-toggle]")) {
    button.addEventListener("click", toggle);
  }
}
