import { useEffect, useRef } from "react";
import { SPEAR_PATH } from "../room/presence/cursor-shape";
import styles from "./canvas-cursor.module.css";

/**
 * The canvas pointer: the same spearhead the collaborators get, drawn once at
 * the real hot spot, with the person's tag. The system cursor is hidden over
 * the canvas, so this is the only pointer; position is written straight from
 * the pointer event through a rAF, so the tip sits exactly under the mouse with
 * no lag or offset. Text fields keep their caret and hide this arrow.
 */
export function CanvasCursor({ label = "You" }: { label?: string }) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const node = ref.current;
    const surface = node?.parentElement;
    if (!node || !surface) return;
    let frame = 0;
    let next: { x: number; y: number } | null = null;

    const place = () => {
      frame = 0;
      if (!next) return;
      node.style.transform = `translate3d(${next.x}px, ${next.y}px, 0)`;
    };

    const hide = () => {
      node.dataset.visible = "false";
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const box = surface.getBoundingClientRect();
      const inside =
        event.clientX >= box.left &&
        event.clientX <= box.right &&
        event.clientY >= box.top &&
        event.clientY <= box.bottom;
      const editable = event.target instanceof Element && event.target.closest("textarea, input");
      if (!inside || editable) {
        hide();
        return;
      }
      node.dataset.visible = "true";
      next = { x: event.clientX - box.left, y: event.clientY - box.top };
      if (!frame) frame = requestAnimationFrame(place);
    };

    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("pointerdown", onMove, { passive: true });
    addEventListener("blur", hide);
    addEventListener("pointerleave", hide);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerdown", onMove);
      removeEventListener("blur", hide);
      removeEventListener("pointerleave", hide);
    };
  }, []);

  return (
    <div ref={ref} className={styles.cursor} data-visible="false" aria-hidden="true">
      <svg className={styles.arrow} viewBox="0 0 16 16">
        <path d={SPEAR_PATH} />
      </svg>
      <span className={styles.tag}>{label}</span>
    </div>
  );
}
