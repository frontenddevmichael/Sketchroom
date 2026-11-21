import styles from "./skeleton.module.css";

export type SkeletonProps = {
  /** Hairline wireframe of the real layout, not a grey blob. */
  variant?: "line" | "block" | "card" | "title";
  width?: string;
  label?: string;
};

export function Skeleton({ variant = "line", width, label = "Loading" }: SkeletonProps) {
  return (
    <span
      role="status"
      aria-label={label}
      className={[styles.skeleton, styles[variant]].join(" ")}
      style={width ? { width } : undefined}
    />
  );
}

export function SkeletonCard({ label }: { label?: string }) {
  return (
    <div className={styles.card}>
      <Skeleton variant="title" label={label} />
      <Skeleton variant="line" width="80%" />
      <Skeleton variant="line" width="56%" />
    </div>
  );
}
