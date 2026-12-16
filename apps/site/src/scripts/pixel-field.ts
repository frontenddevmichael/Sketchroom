/**
 * Pixel ink field (design/SKILL.md, ref 07): cells take ink under the pointer,
 * carry a binary digit, then decay. Canvas only; it never intercepts events.
 * Reduced motion paints one static pattern and stops.
 */
type Cell = { life: number; digit: string };

const CELL = 26;
const GAP = 5;
const DECAY = 900;
const MAX_AREA = 4_500_000;

export function initPixelField(canvas: HTMLCanvasElement): void {
  const context = canvas.getContext("2d");
  if (!context) return;

  const cells = new Map<string, Cell>();
  const query = matchMedia("(prefers-reduced-motion: reduce)");
  let ink = "CanvasText";
  let paper = "Canvas";
  let width = 0;
  let height = 0;
  let dpr = 1;
  let frame = 0;
  let previous = 0;
  let visible = true;
  let rect = canvas.getBoundingClientRect();

  const readColors = () => {
    const styles = getComputedStyle(document.documentElement);
    ink = styles.getPropertyValue("--ink").trim() || "CanvasText";
    paper = styles.getPropertyValue("--paper").trim() || "Canvas";
  };

  const drawStatic = () => {
    context.clearRect(0, 0, width, height);
    for (let x = 0; x < width; x += CELL) {
      for (let y = 0; y < height; y += CELL) {
        if ((x * 7 + y * 13) % 97 > 2) continue;
        context.globalAlpha = 0.16;
        context.fillStyle = ink;
        context.fillRect(x + GAP / 2, y + GAP / 2, CELL - GAP, CELL - GAP);
      }
    }
    context.globalAlpha = 1;
  };

  const draw = (now: number) => {
    const dt = previous ? Math.min(64, now - previous) : 16;
    previous = now;
    context.clearRect(0, 0, width, height);
    let alive = false;

    for (const [key, cell] of cells) {
      cell.life -= dt / DECAY;
      if (cell.life <= 0) {
        cells.delete(key);
        continue;
      }
      alive = true;
      const comma = key.indexOf(",");
      const x = Number(key.slice(0, comma));
      const y = Number(key.slice(comma + 1));
      context.globalAlpha = Math.min(1, cell.life) * 0.84;
      context.fillStyle = ink;
      context.fillRect(x + GAP / 2, y + GAP / 2, CELL - GAP, CELL - GAP);
      if (cell.life > 0.52) {
        context.globalAlpha = Math.min(1, (cell.life - 0.52) * 2.4) * 0.92;
        context.fillStyle = paper;
        context.font = `${Math.round(CELL * 0.42)}px "Geist Mono Variable", monospace`;
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillText(cell.digit, x + CELL / 2, y + CELL / 2 + 0.5);
      }
    }

    context.globalAlpha = 1;
    if (alive) {
      frame = requestAnimationFrame(draw);
    } else {
      frame = 0;
      previous = 0;
    }
  };

  const start = () => {
    if (frame || !visible || query.matches) return;
    previous = 0;
    frame = requestAnimationFrame(draw);
  };

  const inkAt = (px: number, py: number) => {
    const radius = Math.min(190, Math.max(130, width * 0.18));
    const step = CELL;
    const fromX = Math.floor((px - radius) / step) * step;
    const toX = Math.ceil((px + radius) / step) * step;
    const fromY = Math.floor((py - radius) / step) * step;
    const toY = Math.ceil((py + radius) / step) * step;

    for (let x = fromX; x <= toX; x += step) {
      for (let y = fromY; y <= toY; y += step) {
        const distance = Math.hypot(x + step / 2 - px, y + step / 2 - py);
        if (distance > radius) continue;
        const strength = 1 - distance / radius;
        const key = `${x},${y}`;
        const existing = cells.get(key);
        const life = Math.max(existing?.life ?? 0, Math.min(1, strength * 1.6));
        cells.set(key, { life, digit: existing?.digit ?? (Math.random() > 0.5 ? "1" : "0") });
      }
    }
    start();
  };

  const resize = () => {
    rect = canvas.getBoundingClientRect();
    width = Math.max(1, Math.round(rect.width));
    height = Math.max(1, Math.round(rect.height));
    const area = width * height;
    dpr = Math.min(window.devicePixelRatio || 1, area > MAX_AREA ? 1 : 1.5);
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    readColors();
    cells.clear();
    if (query.matches) drawStatic();
  };

  let pointerFrame = 0;
  let pointerX = 0;
  let pointerY = 0;

  window.addEventListener(
    "pointermove",
    (event) => {
      if (query.matches || !visible) return;
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      if (x < 0 || y < 0 || x > width || y > height) return;
      pointerX = x;
      pointerY = y;
      if (pointerFrame) return;
      pointerFrame = requestAnimationFrame(() => {
        pointerFrame = 0;
        inkAt(pointerX, pointerY);
      });
    },
    { passive: true },
  );

  new ResizeObserver(resize).observe(canvas);

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(
      ([entry]) => {
        visible = entry?.isIntersecting ?? false;
        if (!visible) {
          if (frame) cancelAnimationFrame(frame);
          frame = 0;
          cells.clear();
          context.clearRect(0, 0, width, height);
        }
      },
      { rootMargin: "10% 0%" },
    ).observe(canvas);
  }

  new MutationObserver(() => {
    readColors();
    if (query.matches) drawStatic();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  query.addEventListener("change", () => {
    if (query.matches) {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      cells.clear();
      drawStatic();
    } else {
      context.clearRect(0, 0, width, height);
    }
  });

  resize();
}
