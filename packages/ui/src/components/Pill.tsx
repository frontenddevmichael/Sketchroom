import type { ReactNode } from "react";
import styles from "./pill.module.css";

export type PillProps = {
  children: ReactNode;
  dashed?: boolean;
  tone?: "tile" | "ink";
};

export function Pill({ children, dashed = false, tone = "tile" }: PillProps) {
  return (
    <span
      className={[styles.pill, dashed ? styles.dashed : "", tone === "ink" ? styles.ink : ""]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </span>
  );
}
