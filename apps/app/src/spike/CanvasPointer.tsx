import { useEffect, useRef } from "react";
import { SPEAR_PATH } from "../room/presence/cursor-shape";
import styles from "./canvas-pointer.module.css";

/**
 * The canvas shows a spearhead under the pointer instead of the browser arrow.
 * Only the plain arrow state is replaced: the engine's crosshair, grab, resize
 * and text cursors keep their native shape, so drawing and resizing still read
 * correctly. Touch devices get no drawn pointer at all.
 */
export function CanvasPointer() {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (matchMedia("(pointer: coarse)").matches) return;

    let hidden: HTMLElement | null = null;
    let frame = 0;
    let x = 0;
    let y = 0;

    const paint = (visible: boolean) => {
      el.style.transform = `translate(${String(x)}px, ${String(y)}px)`;
      el.dataset.visible = visible ? "true" : "false";
    };

    const restore = () => {
      if (!hidden) return;
      // Only undo our own hiding: the engine may have set a tool cursor meanwhile.
      if (hidden.style.cursor === "none") hidden.style.cursor = "";
      hidden = null;
    };

    const clear = () => {
      restore();
      paint(false);
    };

    const measure = (event: PointerEvent) => {
      x = event.clientX;
      y = event.clientY;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const target = event.target instanceof HTMLElement ? event.target : null;
        const cursor = target ? getComputedStyle(target).cursor : "auto";
        // While we hide the arrow ourselves the computed value is `none`.
        const selfHidden = target === hidden && cursor === "none";
        const plain = selfHidden || cursor === "default" || cursor === "auto";
        if (!target?.closest(".excalidraw") || !plain) {
          clear();
          return;
        }
        if (hidden !== target) {
          restore();
          hidden = target;
          target.style.cursor = "none";
        }
        paint(true);
      });
    };

    const leave = () => clear();

    window.addEventListener("pointermove", measure, { passive: true });
    window.addEventListener("pointerdown", measure, { passive: true });
    document.addEventListener("pointerleave", leave);
    window.addEventListener("blur", leave);

    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", measure);
      window.removeEventListener("pointerdown", measure);
      document.removeEventListener("pointerleave", leave);
      window.removeEventListener("blur", leave);
      clear();
    };
  }, []);

  return (
    <div ref={ref} className={styles.pointer} data-visible="false" aria-hidden="true">
      <svg viewBox="0 0 16 16" className={styles.mark}>
        <path
          d={SPEAR_PATH}
          fill="currentColor"
          stroke="var(--surface)"
          strokeWidth="1"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  );
}
