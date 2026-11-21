import styles from "./chart.module.css";

export type ChartPoint = { label: string; value: number };

export type ChartProps = {
  actual: ChartPoint[];
  projected?: ChartPoint[];
  label: string;
  height?: number;
};

const W = 640;
const H = 180;
const PAD = 8;

function toPath(points: ChartPoint[], max: number, offset: number, total: number) {
  if (points.length === 0) return "";
  return points
    .map((point, index) => {
      const x = PAD + ((offset + index) / Math.max(total - 1, 1)) * (W - PAD * 2);
      const y = H - PAD - (point.value / max) * (H - PAD * 2);
      return `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
}

export function Chart({ actual, projected = [], label, height }: ChartProps) {
  const all = [...actual, ...projected];
  const max = Math.max(1, ...all.map((point) => point.value));
  const total = all.length;
  const actualPath = toPath(actual, max, 0, total);
  const projectedPath = projected.length
    ? toPath(projected, max, actual.length, total)
    : "";
  const lastActual = actual[actual.length - 1];

  return (
    <figure className={styles.root} style={height ? { height } : undefined}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={label}
        className={styles.svg}
      >
        {[0.25, 0.5, 0.75].map((fraction) => (
          <line
            key={fraction}
            x1={PAD}
            x2={W - PAD}
            y1={H - PAD - fraction * (H - PAD * 2)}
            y2={H - PAD - fraction * (H - PAD * 2)}
            className={styles.grid}
          />
        ))}
        {actualPath ? (
          <>
            <path d={`${actualPath} L${W - PAD} ${H - PAD} L${PAD} ${H - PAD} Z`} className={styles.hatch} />
            <path d={actualPath} className={styles.actual} />
          </>
        ) : null}
        {projectedPath ? <path d={projectedPath} className={styles.projected} /> : null}
        {lastActual && projected.length === 0 ? (
          <circle
            cx={PAD + ((actual.length - 1) / Math.max(total - 1, 1)) * (W - PAD * 2)}
            cy={H - PAD - (lastActual.value / max) * (H - PAD * 2)}
            r="3"
            className={styles.dot}
          />
        ) : null}
      </svg>
      <figcaption className={styles.legend}>
        <span>
          <span className={styles.swatchActual} aria-hidden="true" /> Actual
        </span>
        {projected.length ? (
          <span>
            <span className={styles.swatchProjected} aria-hidden="true" /> Projected
          </span>
        ) : null}
      </figcaption>
    </figure>
  );
}
