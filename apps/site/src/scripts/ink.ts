/**
 * Ink field: a grid over the hero. Cells under the pointer fill with ink and a
 * binary digit, then fade back to paper. Dashed to solid, at cell scale.
 * Reduced motion gets a settled pattern; touch gets the same static pattern.
 */
export function initInk(canvas: HTMLCanvasElement | null): () => void {
  if (!canvas) return () => {};

  const context = canvas.getContext("2d");
  if (!context) return () => {};

  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarse = matchMedia("(pointer: coarse)").matches;
  const CELL = 18;
  const RADIUS = 3;
  const read = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const ink = read("--ink");
  const paper = read("--paper");
  const digitFont = `${read("--fs-tag")} ui-monospace, monospace`;

  type Cell = { life: number; bit: 0 | 1 };
  const cells = new Map<string, Cell>();
  const key = (cx: number, cy: number) => `${String(cx)}:${String(cy)}`;
  const bitFor = (cx: number, cy: number): 0 | 1 => (((cx * 7 + cy * 13) % 11) % 2 === 0 ? 0 : 1);

  let width = 0;
  let height = 0;
  let ratio = 1;
  let frame = 0;

  const resize = () => {
    const box = canvas.getBoundingClientRect();
    ratio = Math.min(devicePixelRatio || 1, 2);
    width = box.width;
    height = box.height;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
  };

  const paint = () => {
    context.clearRect(0, 0, width, height);
    context.fillStyle = ink;
    context.font = digitFont;

    for (const [id, cell] of cells) {
      if (cell.life <= 0) {
        cells.delete(id);
        continue;
      }
      const [cx = 0, cy = 0] = id.split(":").map(Number);
      const x = cx * CELL;
      const y = cy * CELL;
      context.globalAlpha = Math.min(1, cell.life * 0.8);
      context.fillRect(x + 1, y + 1, CELL - 2, CELL - 2);
      context.globalAlpha = Math.min(1, cell.life);
      context.fillStyle = paper;
      context.fillText(cell.bit === 0 ? "0" : "1", x + 5, y + 13);
      context.fillStyle = ink;
      context.globalAlpha = 1;
    }
  };

  const step = () => {
    frame = 0;
    let alive = false;
    for (const cell of cells.values()) {
      cell.life -= 0.012;
      if (cell.life > 0) alive = true;
    }
    paint();
    if (alive) frame = requestAnimationFrame(step);
  };


  const onPoint = (event: Event) => {
    const detail = (event as CustomEvent<{ x: number; y: number }>).detail;
    if (!detail) return;
    const cx = Math.floor(detail.x / CELL);
    const cy = Math.floor(detail.y / CELL);
    for (let dx = -RADIUS; dx <= RADIUS; dx += 1) {
      for (let dy = -RADIUS; dy <= RADIUS; dy += 1) {
        if (dx * dx + dy * dy > RADIUS * RADIUS) continue;
        const nx = cx + dx;
        const ny = cy + dy;
        cells.set(key(nx, ny), { life: 1 - Math.hypot(dx, dy) / (RADIUS + 1), bit: bitFor(nx, ny) });
      }
    }
    if (!frame) frame = requestAnimationFrame(step);
  };

  // Reduced motion and touch get clean paper: the field only exists under a
  // pointer, so a still page is never a grid of noise.
  resize();
  if (!reduceMotion && !coarse) canvas.addEventListener("ink:point", onPoint);

  const onResize = () => resize();
  addEventListener("resize", onResize, { passive: true });

  return () => {
    if (frame) cancelAnimationFrame(frame);
    canvas.removeEventListener("ink:point", onPoint);
    removeEventListener("resize", onResize);
    cells.clear();
  };
}
