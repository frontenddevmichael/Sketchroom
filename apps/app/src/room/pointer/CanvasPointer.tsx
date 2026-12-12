import { useEffect, useRef } from "react";
import { pointerMode, type PointerMode } from "./pointer-mode";
import { SPEAR_PATH, SPEAR_VIEWBOX } from "./spear";
import styles from "./canvas-pointer.module.css";

/**
 * The one room pointer (docs/04 section 9). The room shell hides the system
 * cursor, so this holds the only pointer: our arrowhead at the hot spot, on the
 * canvas and both bars, which gives way to the engine's own cursor on a handle,
 * a tool or a text caret. Position is written from the pointer event in a rAF,
 * so the tip never lags. Mount it as the last child of the room shell.
 */
export function CanvasPointer({ label = "You" }: { label?: string }) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const node = ref.current;
    const surface = node?.parentElement;
    if (!node || !surface) return;
    let frame = 0;
    let x = 0;
    let y = 0;
    let mode: PointerMode = "hidden";

    const paint = () => {
      frame = 0;
      node.dataset.mode = mode;
      node.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };

    const hide = () => {
      mode = "hidden";
      schedule();
    };

    // Only text entry owns the caret. A range, colour or check input keeps the
    // drawn pointer, because the system cursor is hidden on the bars too.
    const isEditable = (target: EventTarget | null) =>
      target instanceof Element &&
      target.closest(
        "textarea, input:not([type='range'], [type='color'], [type='checkbox'], [type='radio'], [type='button'], [type='submit']), [contenteditable='true']",
      ) !== null;

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const target = document.elementFromPoint(event.clientX, event.clientY);
      const box = surface.getBoundingClientRect();
      mode = pointerMode({
        onSurface: target !== null && surface.contains(target),
        editing: isEditable(event.target) || isEditable(document.activeElement),
        cursor: target ? getComputedStyle(target).cursor : "none",
      });
      x = event.clientX - box.left;
      y = event.clientY - box.top;
      schedule();
    };

    /** A text editor or a dialog can take focus while the pointer stands still. */
    const onFocusIn = (event: FocusEvent) => {
      if (isEditable(event.target)) hide();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onMove, { passive: true });
    window.addEventListener("focusin", onFocusIn);
    window.addEventListener("blur", hide);
    window.addEventListener("pointerleave", hide);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onMove);
      window.removeEventListener("focusin", onFocusIn);
      window.removeEventListener("blur", hide);
      window.removeEventListener("pointerleave", hide);
    };
  }, []);

  return (
    <div ref={ref} className={styles.pointer} data-mode="hidden" aria-hidden="true">
      <svg className={styles.glyph} viewBox={SPEAR_VIEWBOX}>
        <path d={SPEAR_PATH} />
      </svg>
      <span className={styles.tag}>{label}</span>
    </div>
  );
}
