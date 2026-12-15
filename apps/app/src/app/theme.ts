/**
 * Theme preference shared by every surface: URL override for evidence runs,
 * then the stored choice, then light. Light is the product default; the OS
 * preference is deliberately not consulted, so a visitor always gets the same
 * sheet on first paint. Account and app chrome expose the toggle.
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

export type MotionPref = "system" | "reduced" | "full";

export const MOTION_STORAGE_KEY = "sr-motion";

/** Pure resolution: stored "reduced"/"full" win; system follows the OS. */
export function resolveMotion(stored: string | null, systemReduced: boolean): "reduced" | "full" {
  if (stored === "reduced") return "reduced";
  if (stored === "full") return "full";
  return systemReduced ? "reduced" : "full";
}

let motionPref: MotionPref = "system";
let motionListenerBound = false;

function paintMotion() {
  const resolved = resolveMotion(
    motionPref === "system" ? null : motionPref,
    matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  if (resolved === "reduced") document.documentElement.dataset.motion = "reduced";
  else delete document.documentElement.dataset.motion;
}

/**
 * Applies the stored motion preference. With no argument it reads storage
 * (app boot); with one it persists the choice (Settings). A single OS
 * listener repaints while the preference is "system".
 */
export function applyMotion(pref?: MotionPref) {
  if (pref) {
    motionPref = pref;
    if (pref === "system") localStorage.removeItem(MOTION_STORAGE_KEY);
    else localStorage.setItem(MOTION_STORAGE_KEY, pref);
  } else {
    const stored = localStorage.getItem(MOTION_STORAGE_KEY);
    motionPref = stored === "reduced" || stored === "full" ? stored : "system";
  }
  paintMotion();
  if (!motionListenerBound) {
    motionListenerBound = true;
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    if (typeof query.addEventListener === "function") {
      query.addEventListener("change", () => {
        if (motionPref === "system") paintMotion();
      });
    }
  }
}

export function getMotionPref(): MotionPref {
  return motionPref;
}

/** Stores and paints an explicit choice. */
export function setTheme(theme: Theme) {
  localStorage.setItem(THEME_STORAGE_KEY, theme);
  paint(theme);
  notify(theme);
}

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void) => { finished: Promise<void> };
};

let transitionId = 0;

/**
 * The same choice, with a circular reveal from the control that asked for it.
 * The new appearance grows out of the toggle; the old one holds still beneath.
 * Reduced motion and browsers without View Transitions get the plain switch.
 */
export function setThemeFrom(theme: Theme, origin?: { x: number; y: number }) {
  const doc = document as ViewTransitionDocument;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!origin || reduced || typeof doc.startViewTransition !== "function") {
    setTheme(theme);
    return;
  }

  const root = document.documentElement;
  const radius = Math.hypot(
    Math.max(origin.x, window.innerWidth - origin.x),
    Math.max(origin.y, window.innerHeight - origin.y),
  );
  root.style.setProperty("--theme-x", `${origin.x}px`);
  root.style.setProperty("--theme-y", `${origin.y}px`);
  root.style.setProperty("--theme-r", `${Math.ceil(radius)}px`);

  // A skipped transition must not clear the vars of the one that replaced it.
  const id = ++transitionId;
  const transition = doc.startViewTransition(() => setTheme(theme));
  transition.finished
    .finally(() => {
      if (id !== transitionId) return;
      root.style.removeProperty("--theme-x");
      root.style.removeProperty("--theme-y");
      root.style.removeProperty("--theme-r");
    })
    .catch(() => {});
}
