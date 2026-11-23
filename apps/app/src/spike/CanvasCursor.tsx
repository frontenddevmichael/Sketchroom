import { useEffect, useRef } from "react";
import styles from "./canvas-cursor.module.css";

/**
 * The canvas pointer: one drawn arrow that replaces the system cursor inside the
 * canvas, with the person's tag. Position is written straight from the pointer
 * event through a rAF, so the glyph sits exactly under the real pointer with no
 * lag or offset. Text fields keep their caret and hide this arrow.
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
      <svg className={styles.arrow} viewBox="0 0 20 22">
        <path d="M3 2.2 3 19.4 7.5 15.2 10.7 21.6 13.9 20 10.7 13.7 17.1 13.4Z" />
      </svg>
      <span className={styles.tag}>{label}</span>
    </div>
  );
}
