import { useEffect, useRef } from "react";
import styles from "./pointer-trail.module.css";

type Point = { x: number; y: number; at: number };

const LIFE = 460;

/**
 * A short ink trail under the pointer while the Trail mode is on. It is a
 * read-out of movement, not a second cursor: the arrow stays the only cursor,
 * and the trail fades within half a second.
 * Skipped for touch devices and reduced motion.
 */
export function PointerTrail({ active }: { active: boolean }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = ref.current;
    if (!canvas) return;
    if (matchMedia("(pointer: coarse)").matches) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    const points: Point[] = [];
    let frame = 0;
    let width = 0;
    let height = 0;
    let ratio = 1;
    let ink = "";

    const resize = () => {
      const box = canvas.getBoundingClientRect();
      ratio = Math.min(devicePixelRatio || 1, 2);
      width = box.width;
      height = box.height;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    const draw = () => {
      frame = 0;
      context.clearRect(0, 0, width, height);
      const now = performance.now();
      while (points.length > 0 && now - (points[0]?.at ?? 0) > LIFE) points.shift();
      points.forEach((point, index) => {
        const previous = points[index - 1];
        if (!previous) return;
        const age = (now - point.at) / LIFE;
        if (age >= 1) return;
        context.strokeStyle = ink;
        context.globalAlpha = (1 - age) * 0.55;
        context.lineWidth = (1 - age) * 2 + 0.5;
        context.lineCap = "round";
        context.beginPath();
        context.moveTo(previous.x, previous.y);
        context.lineTo(point.x, point.y);
        context.stroke();
      });
      context.globalAlpha = 1;
      if (points.length > 0) frame = requestAnimationFrame(draw);
    };

    const onMove = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Element) || !target.closest(".excalidraw")) return;
      const box = canvas.getBoundingClientRect();
      ink ||= getComputedStyle(document.documentElement).getPropertyValue("--ink").trim();
      const point = { x: event.clientX - box.left, y: event.clientY - box.top, at: performance.now() };
      const last = points[points.length - 1];
      if (last && Math.hypot(point.x - last.x, point.y - last.y) < 2) return;
      points.push(point);
      if (points.length > 64) points.shift();
      if (!frame) frame = requestAnimationFrame(draw);
    };

    resize();
    addEventListener("resize", resize, { passive: true });
    addEventListener("pointermove", onMove, { passive: true });

    return () => {
      if (frame) cancelAnimationFrame(frame);
      removeEventListener("resize", resize);
      removeEventListener("pointermove", onMove);
      points.length = 0;
    };
  }, [active]);

  return <canvas ref={ref} className={styles.trail} aria-hidden="true" />;
}
