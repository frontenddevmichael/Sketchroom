import type { ReactNode } from "react";
import styles from "./statcard.module.css";

export type StatCardProps = {
  label: string;
  value: string;
  icon?: ReactNode;
  note?: string;
};

export function StatCard({ label, value, icon, note }: StatCardProps) {
  return (
    <div className={styles.card}>
      <div className={styles.text}>
        <p className={styles.label}>{label}</p>
        <p className={styles.value}>{value}</p>
        {note ? <p className={styles.note}>{note}</p> : null}
      </div>
      {icon ? (
        <span className={styles.ghostIcon} aria-hidden="true">
          {icon}
        </span>
      ) : null}
    </div>
  );
}
