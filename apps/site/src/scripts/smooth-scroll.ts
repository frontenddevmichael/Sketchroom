import Lenis from "lenis";

/**
 * Smooth scrolling for the landing. Lenis runs only when the visitor has not
 * asked for reduced motion; if that preference flips on, it is torn down and
 * the page falls back to native scrolling. The mobile jump-to panel pauses
 * scrolling while it is open, and same-page anchor links scroll through Lenis
 * so the nav offset stays consistent.
 */
export function initSmoothScroll(): void {
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let lenis: Lenis | null = null;
  let menuOpen = false;

  const syncStopped = () => {
    if (!lenis) return;
    if (menuOpen) lenis.stop();
    else lenis.start();
  };

  const onClick = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    const anchor = target.closest<HTMLAnchorElement>("a[href]");
    if (!anchor) return;
    const href = anchor.getAttribute("href");
    if (!href || !href.includes("#")) return;
    const url = new URL(href, window.location.href);
    const here = new URL(window.location.href);
    if (url.origin !== here.origin || url.pathname !== here.pathname || url.search !== here.search) {
      return;
    }
    if (url.hash.length < 2) return;
    const id = decodeURIComponent(url.hash.slice(1));
    const destination = document.getElementById(id);
    if (!destination) return;
    event.preventDefault();
    // Lenis reads CSS scroll-padding-top and scroll-margin-top itself, the
    // same way native anchor scrolling does.
    if (lenis) lenis.scrollTo(destination);
    else destination.scrollIntoView();
    if (anchor.classList.contains("skip-link")) {
      destination.focus({ preventScroll: true });
    }
    if (url.hash !== here.hash) {
      history.pushState(null, "", url.hash);
    }
  };

  const onMenu = (event: Event) => {
    menuOpen = Boolean((event as CustomEvent<boolean>).detail);
    syncStopped();
  };

  const start = () => {
    if (lenis || motion.matches) return;
    lenis = new Lenis({
      autoRaf: true,
      duration: 1.1,
      smoothWheel: true,
      respectReducedMotion: true,
    });
    window.addEventListener("click", onClick);
    syncStopped();
  };

  const stop = () => {
    if (!lenis) return;
    window.removeEventListener("click", onClick);
    lenis.destroy();
    lenis = null;
  };

  document.addEventListener("site:menu", onMenu);
  motion.addEventListener("change", () => {
    if (motion.matches) stop();
    else start();
  });
  start();
}
