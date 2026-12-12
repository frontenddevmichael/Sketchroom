/** Deterministic halftone cloud. Decoration only: the hero's dithered sides. */
const GRID = 6;

function buildDots(seed: number) {
  const dots: { x: number; y: number; r: number }[] = [];
  for (let y = 0; y <= 224; y += GRID) {
    for (let x = 0; x <= 340; x += GRID) {
      const wave =
        Math.sin(x * 0.045 + seed * 1.7) * Math.cos(y * 0.055 - seed * 0.9) +
        0.55 * Math.sin((x + y) * 0.021 + seed);
      const falloff = 1 - Math.abs(y - 112) / 150;
      const value = wave * falloff;
      if (value < 0.18) continue;
      dots.push({
        x,
        y,
        r: 1 + (value - 0.18) * 2.6,
      });
    }
  }
  return dots;
}

const CACHE = new Map<number, ReturnType<typeof buildDots>>();

export function DitherField({ className, seed = 1 }: { className?: string; seed?: number }) {
  let dots = CACHE.get(seed);
  if (!dots) {
    dots = buildDots(seed);
    CACHE.set(seed, dots);
  }
  return (
    <svg
      className={className}
      viewBox="0 0 340 224"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      {dots.map((dot) => (
        <circle key={`${dot.x}-${dot.y}`} cx={dot.x} cy={dot.y} r={dot.r} fill="currentColor" />
      ))}
    </svg>
  );
}
