import { useEffect, type RefObject } from "react";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * The landing's scroll director: one rAF loop writes CSS custom properties and
 * data attributes; no React re-render per frame.
 * - `[data-reveal]` gets `data-revealed` once it enters the viewport.
 * - `[data-parallax="0.12"]` gets `--shift`, from its distance to the viewport
 *   centre, so layers move at different speeds.
 * - `[data-method]` gets `data-stage` 0-2 and `--method-progress` while the
 *   pinned method section passes.
 * - `--page-progress` 0-1 drives the masthead rule.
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

    const layers = Array.from(page.querySelectorAll<HTMLElement>("[data-parallax]"));
    const method = page.querySelector<HTMLElement>("[data-method]");
    const timeline = page.querySelector<HTMLElement>("[data-timeline]");
    const timelineSteps = timeline?.querySelectorAll("[data-step]").length ?? 0;
    let frame = 0;

    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      page.style.setProperty("--page-progress", String(max > 0 ? clamp(window.scrollY / max, 0, 1) : 0));
      page.dataset.scrolled = window.scrollY > 32 ? "true" : "false";

      for (const layer of layers) {
        const rect = layer.getBoundingClientRect();
        const distance = rect.top + rect.height / 2 - window.innerHeight / 2;
        const speed = Number(layer.dataset.parallax ?? "0.1");
        layer.style.setProperty("--shift", `${(-distance * speed).toFixed(1)}px`);
      }

      if (method) {
        const rect = method.getBoundingClientRect();
        const travel = rect.height - window.innerHeight;
        const progress = travel > 0 ? clamp(-rect.top / travel, 0, 1) : 0;
        method.style.setProperty("--method-progress", progress.toFixed(3));
        method.dataset.stage = String(Math.min(2, Math.floor(progress * 3)));
      }

      if (timeline && timelineSteps > 0) {
        const rect = timeline.getBoundingClientRect();
        const progress = clamp((window.innerHeight * 0.62 - rect.top) / rect.height, 0, 1);
        timeline.style.setProperty("--line", progress.toFixed(3));
        timeline.dataset.active = String(
          Math.min(timelineSteps - 1, Math.floor(progress * timelineSteps)),
        );
      }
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

/**
 * A small pointer tilt for the hero plate. Values stay under four degrees so
 * the plate reads as paper on a desk, never as a toy. Off for reduced motion
 * and coarse pointers.
 */
export function usePointerTilt(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      matchMedia("(pointer: coarse)").matches
    ) {
      return;
    }

    let frame = 0;
    let x = 0;
    let y = 0;

    const paint = () => {
      frame = 0;
      node.style.setProperty("--tilt-x", `${(-y * 3.2).toFixed(2)}deg`);
      node.style.setProperty("--tilt-y", `${(x * 4).toFixed(2)}deg`);
      node.style.setProperty("--glow-x", `${((x + 1) * 50).toFixed(1)}%`);
      node.style.setProperty("--glow-y", `${((y + 1) * 50).toFixed(1)}%`);
    };

    const onMove = (event: PointerEvent) => {
      const rect = node.getBoundingClientRect();
      x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
      if (!frame) frame = requestAnimationFrame(paint);
    };

    const onLeave = () => {
      x = 0;
      y = 0;
      if (!frame) frame = requestAnimationFrame(paint);
    };

    node.addEventListener("pointermove", onMove);
    node.addEventListener("pointerleave", onLeave);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      node.removeEventListener("pointermove", onMove);
      node.removeEventListener("pointerleave", onLeave);
    };
  }, [ref]);
}
