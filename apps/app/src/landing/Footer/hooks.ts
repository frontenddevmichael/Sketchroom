import { useEffect, type RefObject } from "react";
import { VB_H, VB_W, CUBE } from "./skyline.data";

/** Runs the loop only while the footer is on screen (CSS reads [data-in]). */
export function useRevealPause(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        const e = entries[0];
        if (!e) return;
        el.dataset.in = e.isIntersecting ? "true" : "false";
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [root]);
}

/** The cube's pupils follow the cursor. Fine pointers only, never under reduced motion. */
export function usePupils(root: RefObject<HTMLElement | null>, sky: RefObject<SVGSVGElement | null>) {
  useEffect(() => {
    const el = root.current;
    const svg = sky.current;
    if (!el || !svg) return;
    if (!matchMedia("(pointer: fine)").matches) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const onMove = (ev: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = svg.getBoundingClientRect();
        const sc = Math.min(r.width / VB_W, r.height / VB_H); // matches preserveAspectRatio "meet"
        const cx = r.left + r.width / 2 + (CUBE.x - VB_W / 2) * sc;
        const cy = r.bottom - (VB_H - (CUBE.baseY - CUBE.size + 6)) * sc; // eye height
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
  }, [root, sky]);
}

/** Scales the wordmark so it spans the ground's content width edge to edge, and crops its descender line. */
export function useFitWordmark(wm: RefObject<HTMLElement | null>, clip: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const word = wm.current;
    const crop = clip.current;
    const ground = crop?.parentElement;
    if (!word || !crop || !ground) return;
    const fit = () => {
      const cs = getComputedStyle(ground);
      const avail = ground.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      word.style.fontSize = "100px";
      const base = word.getBoundingClientRect().width;
      if (!base) return;
      const fs = (100 * avail * 1.02) / base;
      word.style.fontSize = `${fs}px`;
      word.style.marginLeft = `${-fs * 0.02}px`;
      crop.style.height = `${fs * 0.7}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(ground);
    document.fonts?.ready.then(fit);
    return () => ro.disconnect();
  }, [wm, clip]);
}
