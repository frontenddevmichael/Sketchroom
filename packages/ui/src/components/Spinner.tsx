import { MARK_PATHS, MARK_DOT } from "../icons/mark-paths";
import styles from "./spinner.module.css";

export type SpinnerProps = {
  label?: string;
  size?: "sm" | "md";
};

/** SketchIn: the mark's strokes draw in and loop. */
export function Spinner({ label = "Loading", size = "md" }: SpinnerProps) {
  return (
    <span role="status" aria-live="polite" className={[styles.root, styles[size]].join(" ")}>
      <svg viewBox="0 0 64 64" aria-hidden="true" className={styles.mark}>
        <g
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {MARK_PATHS.map((path, index) => (
            <path
              key={path.d}
              d={path.d}
              strokeDasharray={path.dash ? "1 5.2" : undefined}
              className={styles.stroke}
              style={{ animationDelay: `${index * 60}ms` }}
            />
          ))}
        </g>
        <circle cx={MARK_DOT.cx} cy={MARK_DOT.cy} r={MARK_DOT.r} fill="currentColor" />
      </svg>
      <span className="sr-only">{label}</span>
    </span>
  );
}
