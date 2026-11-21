import { MARK_DOT, MARK_PATHS } from "../icons/mark-paths";
import { WORDMARKSVG } from "../icons/wordmarkSvg";
import { WORDMARKPLAINSVG } from "../icons/wordmarkPlainSvg";
import styles from "./logo.module.css";

export type LogoProps = {
  variant?: "mark" | "wordmark" | "plain";
  size?: "sm" | "md" | "lg";
  label?: string;
};

export function Mark({ size = 20 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
      className={styles.mark}
    >
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {MARK_PATHS.map((path) => (
          <path
            key={path.d}
            d={path.d}
            strokeDasharray={path.dash ? "1 5.2" : undefined}
          />
        ))}
      </g>
      <circle cx={MARK_DOT.cx} cy={MARK_DOT.cy} r={MARK_DOT.r} fill="currentColor" />
    </svg>
  );
}

export function Logo({ variant = "wordmark", size = "md", label = "Sketchroom" }: LogoProps) {
  if (variant === "mark") {
    return (
      <span role="img" aria-label={label} className={styles.root}>
        <Mark size={size === "lg" ? 32 : size === "sm" ? 18 : 24} />
      </span>
    );
  }

  const svg = variant === "plain" ? WORDMARKPLAINSVG : WORDMARKSVG;

  return (
    <span
      role="img"
      aria-label={label}
      className={[styles.root, styles.wordmark, styles[size]].join(" ")}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
