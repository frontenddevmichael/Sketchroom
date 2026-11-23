/**
 * Pixel field canvas: cells ink on pointer movement, drawing tiny 0/1 digits, decaying over 900 ms.
 * Pauses when offscreen. Respects reduced motion with a static pattern.
 */
export function initPixelField(canvas: HTMLCanvasElement): () => void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const computed = getComputedStyle(document.documentElement);
  const inkColor = computed.getPropertyValue("--ink").trim() || "currentColor";
  const monoFont = computed.getPropertyValue("--font-mono").trim() || "monospace";

  let animId = 0;
  let isVisible = true;
  let width = 0;
  let height = 0;
  const cellSize = 16;
  const decayMs = 900;
  const activeCells = new Map<string, { x: number; y: number; time: number; digit: string }>();

  function resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.parentElement?.clientWidth || window.innerWidth;
    height = canvas.parentElement?.clientHeight || window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function inkAt(x: number, y: number, radius = 90): void {
    const now = performance.now();
    const minCol = Math.max(0, Math.floor((x - radius) / cellSize));
    const maxCol = Math.min(Math.floor(width / cellSize), Math.ceil((x + radius) / cellSize));
    const minRow = Math.max(0, Math.floor((y - radius) / cellSize));
    const maxRow = Math.min(Math.floor(height / cellSize), Math.ceil((y + radius) / cellSize));

    for (let c = minCol; c <= maxCol; c += 1) {
      for (let r = minRow; r <= maxRow; r += 1) {
        const cx = c * cellSize + cellSize / 2;
        const cy = r * cellSize + cellSize / 2;
        const dist = Math.hypot(cx - x, cy - y);
        if (dist <= radius) {
          const key = `${c},${r}`;
          if (!activeCells.has(key)) {
            activeCells.set(key, {
              x: c * cellSize,
              y: r * cellSize,
              time: now,
              digit: Math.random() > 0.5 ? "1" : "0",
            });
          }
        }
      }
    }
  }

  function drawStatic(): void {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = inkColor;
    const fs = Math.round(cellSize * 0.55);
    ctx.font = `${fs}px ${monoFont}`; // tokens-check-ignore
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const cols = Math.ceil(width / cellSize);
    const rows = Math.ceil(height / cellSize);
    for (let c = 0; c < cols; c += 2) {
      for (let r = 0; r < rows; r += 2) {
        const t = c / cols;
        if (Math.random() < t * 0.15) {
          ctx.globalAlpha = 0.08 * t;
          ctx.fillText(
            Math.random() > 0.5 ? "1" : "0",
            c * cellSize + cellSize / 2,
            r * cellSize + cellSize / 2
          );
        }
      }
    }
  }

  function loop(now: number): void {
    if (!isVisible || !ctx) {
      animId = requestAnimationFrame(loop);
      return;
    }

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = inkColor;
    const fs = Math.round(cellSize * 0.55);
    ctx.font = `${fs}px ${monoFont}`; // tokens-check-ignore
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    for (const [key, cell] of activeCells.entries()) {
      const elapsed = now - cell.time;
      if (elapsed >= decayMs) {
        activeCells.delete(key);
      } else {
        const alpha = (1 - elapsed / decayMs) * 0.28;
        ctx.globalAlpha = alpha;
        ctx.fillText(cell.digit, cell.x + cellSize / 2, cell.y + cellSize / 2);
      }
    }

    animId = requestAnimationFrame(loop);
  }

  resize();
  window.addEventListener("resize", resize);

  if (reduceMotion) {
    drawStatic();
    return () => {
      window.removeEventListener("resize", resize);
    };
  }

  // Pointer interactions
  const handlePointer = (e: MouseEvent | TouchEvent) => {
    const rect = canvas.getBoundingClientRect();
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    inkAt(clientX - rect.left, clientY - rect.top);
  };

  window.addEventListener("mousemove", handlePointer, { passive: true });
  window.addEventListener("touchmove", handlePointer, { passive: true });

  // Initial ink burst in the right half
  inkAt(width * 0.65, height * 0.45, 120);

  // Visibility observer
  const observer = new IntersectionObserver(([entry]) => {
    isVisible = entry.isIntersecting;
  });
  observer.observe(canvas);

  animId = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(animId);
    window.removeEventListener("resize", resize);
    window.removeEventListener("mousemove", handlePointer);
    window.removeEventListener("touchmove", handlePointer);
    observer.disconnect();
  };
}
