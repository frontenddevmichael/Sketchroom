/**
 * PixelField (docs/03 section 5): paper cells, ink within a radius of the
 * pointer, each inked cell showing a tiny 0 or 1, decaying over 900 ms. Pauses
 * offscreen, caps at 60 fps, and draws a static dashed-to-solid mask when the
 * visitor prefers reduced motion.
 */

const canvas = document.querySelector<HTMLCanvasElement>("[data-pixel-field]");
const hero = canvas?.closest<HTMLElement>(".hero");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

if (canvas && hero) {
  const context = canvas.getContext("2d");
  const rootStyle = getComputedStyle(document.documentElement);
  const ink = rootStyle.getPropertyValue("--ink").trim();
  const mono =
    rootStyle.getPropertyValue("--font-mono").trim() || "ui-monospace, monospace";
  const radiusRem = 7.5;
  const decayMs = 900;
  const cells = new Map<string, { at: number; digit: string; x: number; y: number }>();
  let cell = 16;
  let width = 0;
  let height = 0;
  let frame = 0;
  let last = 0;
  let visible = true;

  const resize = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = hero.clientWidth;
    height = hero.clientHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context?.setTransform(ratio, 0, 0, ratio, 0, 0);
    cell = Number.parseFloat(rootStyle.fontSize) || 16;
  };

  const font = () => `${Math.round(cell * 0.56)}px ${mono}`;

  const drawStatic = () => {
    if (!context) return;
    context.clearRect(0, 0, width, height);
    context.fillStyle = ink;
    context.font = font();
    const columns = Math.ceil(width / cell);
    const rows = Math.ceil(height / cell);
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const t = column / Math.max(1, columns - 1);
        // Dashed on the left, solid on the right.
        if (t < 0.55 && (column + row) % 2 === 0) continue;
        context.globalAlpha = 0.06 + t * 0.16;
        context.fillText(
          (column * 7 + row * 13) % 3 === 0 ? "1" : "0",
          column * cell + cell / 4,
          row * cell + cell * 0.72,
        );
      }
    }
    context.globalAlpha = 1;
  };

  const paint = (now: number) => {
    frame = requestAnimationFrame(paint);
    if (!context || now - last < 1000 / 60) return;
    last = now;
    for (const [key, entry] of cells) {
      if (now - entry.at > decayMs) cells.delete(key);
    }
    context.clearRect(0, 0, width, height);
    context.fillStyle = ink;
    context.font = font();
    for (const entry of cells.values()) {
      const alpha = 1 - (now - entry.at) / decayMs;
      if (alpha <= 0) continue;
      context.globalAlpha = alpha * 0.8;
      context.fillText(entry.digit, entry.x + cell / 4, entry.y + cell * 0.72);
    }
    context.globalAlpha = 1;
  };

  const inkAt = (x: number, y: number) => {
    const reach = radiusRem * cell;
    const startColumn = Math.max(0, Math.floor((x - reach) / cell));
    const endColumn = Math.min(Math.ceil(width / cell), Math.ceil((x + reach) / cell));
    const startRow = Math.max(0, Math.floor((y - reach) / cell));
    const endRow = Math.min(Math.ceil(height / cell), Math.ceil((y + reach) / cell));
    for (let row = startRow; row < endRow; row += 1) {
      for (let column = startColumn; column < endColumn; column += 1) {
        const cx = column * cell + cell / 2;
        const cy = row * cell + cell / 2;
        const distance = Math.hypot(cx - x, cy - y);
        if (distance > reach) continue;
        // Denser near the pointer: cells further away ink less often.
        if (Math.random() < distance / reach) continue;
        cells.set(`${column}:${row}`, {
          at: performance.now(),
          digit: Math.random() > 0.5 ? "1" : "0",
          x: column * cell,
          y: row * cell,
        });
      }
    }
  };

  const stop = () => {
    if (frame !== 0) cancelAnimationFrame(frame);
    frame = 0;
  };

  const render = () => {
    resize();
    stop();
    if (reduceMotion.matches) {
      drawStatic();
      return;
    }
    cells.clear();
    if (visible) frame = requestAnimationFrame(paint);
  };

  const onPointer = (event: PointerEvent) => {
    if (reduceMotion.matches) return;
    const rect = canvas.getBoundingClientRect();
    inkAt(event.clientX - rect.left, event.clientY - rect.top);
  };

  hero.addEventListener("pointermove", onPointer, { passive: true });
  hero.addEventListener("pointerdown", onPointer, { passive: true });
  new IntersectionObserver((entries) => {
    visible = entries[0]?.isIntersecting ?? true;
    if (visible) render();
    else stop();
  }).observe(hero);
  reduceMotion.addEventListener("change", render);
  window.addEventListener("resize", render, { passive: true });

  render();
}
