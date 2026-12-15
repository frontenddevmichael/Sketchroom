import { useEffect, type RefObject } from "react";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * The landing's scroll director: one rAF loop writes CSS custom properties and
 * data attributes; no React re-render per frame.
 * - `[data-reveal]` gets `data-revealed` once it enters the viewport.
 * - `--page-progress` 0-1 drives the masthead rule; `data-scrolled` tightens
 *   the masthead hairline.
 * Reduced motion sets every final state and skips the loop.
 */
export function useLandingMotion(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const page = root.current;
    if (!page) return;

    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const reveals = Array.from(page.querySelectorAll<HTMLElement>("[data-reveal]"));

    if (reduced) {
      for (const item of reveals) item.dataset.revealed = "true";
      page.style.setProperty("--page-progress", "0");
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          (entry.target as HTMLElement).dataset.revealed = "true";
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0% 0% -10% 0%", threshold: 0.12 },
    );
    for (const item of reveals) observer.observe(item);

    let frame = 0;

    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      page.style.setProperty("--page-progress", String(max > 0 ? clamp(window.scrollY / max, 0, 1) : 0));
      page.dataset.scrolled = window.scrollY > 32 ? "true" : "false";
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [root]);
}

