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
    let last = 0;
    let x = 0;
    let y = 0;

    const paint = (visible: boolean) => {
      el.style.transform = `translate(${String(x)}px, ${String(y)}px)`;
      el.dataset.visible = visible ? "true" : "false";
    };

    // The engine writes its own inline cursor and would overwrite a plain
    // `style.cursor = "none"`. A data attribute plus an !important rule wins,
    // and never touches the engine's value, so tool cursors still read it.
    const restore = () => {
      if (!hidden) return;
      hidden.removeAttribute("data-sr-pointer");
      hidden = null;
    };

    const clear = () => {
      restore();
      paint(false);
    };

    // Time-throttled rather than rAF-throttled: it works in a background tab
    // and keeps the read of computed style off most pointer moves.
    const measure = (event: PointerEvent) => {
      x = event.clientX;
      y = event.clientY;
      if (el.dataset.visible === "true") {
        el.style.transform = `translate(${String(x)}px, ${String(y)}px)`;
      }
      const now = performance.now();
      if (now - last < 16) return;
      last = now;
      const target = event.target instanceof HTMLElement ? event.target : null;
      const inline = target?.style.cursor ?? "";
      const computed = target ? getComputedStyle(target).cursor : "auto";
      const selfHidden = target === hidden && target?.hasAttribute("data-sr-pointer");
      // The engine's inline value is the truth; our `none` only wins while it
      // has not asked for a tool cursor.
      const plain = inline
        ? inline === "default" || inline === "auto"
        : selfHidden || computed === "default" || computed === "auto";
      if (!target?.closest(".excalidraw") || !plain) {
        clear();
        return;
      }
      if (hidden !== target) {
        restore();
        hidden = target;
        target.setAttribute("data-sr-pointer", "true");
      }
      paint(true);
    };

    const leave = () => clear();

    window.addEventListener("pointermove", measure, { passive: true });
    window.addEventListener("pointerdown", measure, { passive: true });
    document.addEventListener("pointerleave", leave);
    window.addEventListener("blur", leave);

    return () => {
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
