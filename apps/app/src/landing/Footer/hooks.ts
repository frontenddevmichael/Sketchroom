import { useEffect, type RefObject } from "react";

/**
 * Runs the loop only while the footer is on screen (CSS reads [data-in]), and
 * reports when the drawing itself is properly in frame ([data-scene-in]) so the
 * masthead can step aside instead of sitting on top of the yard.
 */
export function useRevealPause(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;

    const loop = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        el.dataset.in = entry.isIntersecting ? "true" : "false";
      },
      { threshold: 0.15 },
    );
    loop.observe(el);

    const scene = new IntersectionObserver(
      (entries) => {
        el.dataset.sceneIn = entries.some((e) => e.isIntersecting) ? "true" : "false";
      },
      { threshold: 0.55 },
    );
    el.querySelectorAll("[data-scene]").forEach((s) => scene.observe(s));

    return () => {
      loop.disconnect();
      scene.disconnect();
    };
  }, [root]);
}

/**
 * The cube's pupils follow the pointer. Whichever composition is on screen is
 * asked where its eyes are; fine pointers only, never under reduced motion.
 */
export function usePupils(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (!matchMedia("(pointer: fine)").matches) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    const onMove = (ev: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const svg = Array.from(el.querySelectorAll<SVGSVGElement>("[data-scene]")).find(
          (s) => s.getBoundingClientRect().width > 0,
        );
        if (!svg) return;

        const r = svg.getBoundingClientRect();
        const vbx = Number(svg.dataset.vbx);
        const vby = Number(svg.dataset.vby);
        const vbw = Number(svg.dataset.vbw);
        const vbh = Number(svg.dataset.vbh);
        const eyeX = Number(svg.dataset.eyeX);
        const eyeY = Number(svg.dataset.eyeY);
        if (!vbw || !vbh) return;

        const sc = r.width / vbw; // the svg is laid out at exactly its view's ratio
        const cx = r.left + (eyeX - vbx) * sc;
        const cy = r.top + (eyeY - vby) * sc;
        const dx = ev.clientX - cx;
        const dy = ev.clientY - cy;
        const m = Math.hypot(dx, dy) || 1;
        const reach = Math.min(m / 160, 1) * 2.4;
        el.style.setProperty("--ex", `${(dx / m) * reach}px`);
        el.style.setProperty("--ey", `${(dy / m) * reach}px`);
      });
    };

    addEventListener("pointermove", onMove, { passive: true });
    return () => {
      removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, [root]);
}
