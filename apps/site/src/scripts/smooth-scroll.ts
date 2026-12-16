import Lenis from "lenis";

/**
 * Smooth scrolling for the marketing site only. Skipped entirely under
 * reduced motion (and torn down if the preference changes), so the page falls
 * back to native scrolling. The product app keeps native scrolling.
 */
let lenis: Lenis | null = null;
let query: MediaQueryList | null = null;

function create() {
  if (lenis || query?.matches) return;
  lenis = new Lenis({
    autoRaf: true,
    anchors: true,
    duration: 1.1,
    smoothWheel: true,
  });
}

function destroy() {
  lenis?.destroy();
  lenis = null;
}

export function initSmoothScroll() {
  query = matchMedia("(prefers-reduced-motion: reduce)");
  create();
  query.addEventListener("change", () => {
    if (query?.matches) destroy();
    else create();
  });
}

/** The mobile menu is a modal: freeze the page behind it. */
export function stopScroll() {
  lenis?.stop();
}

export function startScroll() {
  lenis?.start();
}
