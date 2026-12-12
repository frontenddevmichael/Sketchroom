import { useEffect, useRef } from "react";

/**
 * The sheet's ink field (design/SKILL, PixelField). Cells of the paper grid ink
 * with a binary digit where the pointer rests, then fade back. It is decoration:
 * aria-hidden, pointer-events none, and it stops drawing when nothing is inked.
 * Reduced motion and touch get one static patch instead of a loop.
 */
export function PixelField({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !host || !ctx) return;

    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = matchMedia("(pointer: coarse)").matches;

    let ink = "currentColor";
    let paper = "transparent";
    let mono = "monospace";
    const readTokens = () => {
      const style = getComputedStyle(document.documentElement);
      ink = style.getPropertyValue("--ink").trim() || "currentColor";
      paper = style.getPropertyValue("--paper").trim() || "transparent";
      mono = style.getPropertyValue("--font-mono").trim() || "monospace";
    };
    readTokens();

    const CELL = 26;
    let width = 0;
    let height = 0;
    let cols = 0;
    let rows = 0;
    let frame = 0;
    const cells = new Map<number, number>();

    const size = () => {
      const box = host.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      width = box.width;
      height = box.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(width / CELL);
      rows = Math.ceil(height / CELL);
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `500 ${Math.round(CELL * 0.3)}px ${mono}`;
      for (const [index, value] of cells) {
        const x = (index % cols) * CELL;
        const y = Math.floor(index / cols) * CELL;
        ctx.globalAlpha = Math.min(1, value);
        ctx.fillStyle = ink;
        ctx.fillRect(x + 0.5, y + 0.5, CELL - 1, CELL - 1);
        if (value > 0.35) {
          ctx.globalAlpha = Math.min(1, value);
          ctx.fillStyle = paper;
          ctx.fillText(index % 5 === 0 ? "0" : "1", x + CELL / 2, y + CELL / 2);
        }
      }
      ctx.globalAlpha = 1;
    };

    const tick = () => {
      frame = 0;
      let alive = false;
      for (const [index, value] of [...cells]) {
        const next = value - 0.025;
        if (next <= 0) cells.delete(index);
        else {
          cells.set(index, next);
          alive = true;
        }
      }
      draw();
      if (alive) frame = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const mark = (clientX: number, clientY: number) => {
      const box = host.getBoundingClientRect();
      const localX = clientX - box.left;
      const localY = clientY - box.top;
      if (localX < 0 || localY < 0 || localX > width || localY > height) return;
      const reach = 2;
      const col = Math.floor(localX / CELL);
      const row = Math.floor(localY / CELL);
      for (let dy = -reach; dy <= reach; dy += 1) {
        for (let dx = -reach; dx <= reach; dx += 1) {
          const nextCol = col + dx;
          const nextRow = row + dy;
          if (nextCol < 0 || nextRow < 0 || nextCol >= cols || nextRow >= rows) continue;
          if (Math.abs(dx) + Math.abs(dy) > reach) continue;
          cells.set(nextRow * cols + nextCol, 1);
        }
      }
      wake();
    };

    size();
    if (reduced || coarse) {
      // One fixed patch so the field is still present without motion.
      for (let row = 2; row < rows - 2; row += 1) {
        for (let col = 3; col < cols - 3; col += 1) {
          if ((col + row) % 7 === 0) cells.set(row * cols + col, 0.5);
        }
      }
      draw();
      return;
    }

    const onMove = (event: PointerEvent) => mark(event.clientX, event.clientY);
    const onResize = () => {
      size();
      draw();
    };
    const observer = new ResizeObserver(onResize);
    observer.observe(host);
    const themeObserver = new MutationObserver(() => {
      readTokens();
      draw();
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      if (frame) cancelAnimationFrame(frame);
      observer.disconnect();
      themeObserver.disconnect();
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
