import type { ReactNode } from "react";
import styles from "./statcard.module.css";

export type StatCardProps = {
  label: string;
  value: string;
  unit?: string;
  icon?: ReactNode;
  /** Bottom row: avatar stack, mono caption, or any quiet context. */
  foot?: ReactNode;
  /** When set, a corner arrow chip button appears (whole-card affordance). */
  onOpen?: () => void;
  openLabel?: string;
  className?: string;
};

/**
 * Bento mini-stat: small title, large light numeral with a unit, a quiet
 * footer row, and an optional corner arrow chip (the Skead ref pattern).
 */
export function StatCard({ label, value, unit, icon, foot, onOpen, openLabel, className }: StatCardProps) {
  return (
    <div className={[styles.card, className].filter(Boolean).join(" ")}>
      <div className={styles.head}>
        <p className={styles.label}>{label}</p>
        {icon ? (
          <span className={styles.chip} aria-hidden="true">
            {icon}
          </span>
        ) : null}
        {onOpen ? (
          <button
            type="button"
            className={styles.arrow}
            onClick={onOpen}
            aria-label={openLabel ?? label}
          >
            <svg
              viewBox="0 0 16 16"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={styles.arrowIcon}
            >
              <path d="M3 13L13 3M6 3h7v7" />
            </svg>
          </button>
        ) : null}
      </div>
      <p className={styles.valueRow}>
        <span className={styles.value}>{value}</span>
        {unit ? <span className={styles.unit}>{unit}</span> : null}
      </p>
      {foot ? <div className={styles.foot}>{foot}</div> : null}
    </div>
  );
}
