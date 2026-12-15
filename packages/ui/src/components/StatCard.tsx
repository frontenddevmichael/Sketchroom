import type { ReactNode } from "react";
import styles from "./statcard.module.css";

export type StatCardProps = {
  label: string;
  value: string;
  icon?: ReactNode;
  note?: string;
};

/**
 * Premium stat tile: eyebrow label + contained icon chip, large light
 * numeral, quiet note. The icon sits in a squircle chip (Apple-style)
 * rather than as a faint full-bleed watermark.
 */
export function StatCard({ label, value, icon, note }: StatCardProps) {
  return (
    <div className={styles.card}>
      <div className={styles.head}>
        <p className={styles.label}>{label}</p>
        {icon ? (
          <span className={styles.chip} aria-hidden="true">
            {icon}
          </span>
        ) : null}
      </div>
      <p className={styles.value}>{value}</p>
      {note ? <p className={styles.note}>{note}</p> : null}
    </div>
  );
}
