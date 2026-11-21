import type { ReactNode } from "react";
import styles from "./tag.module.css";

export type TagProps = {
  children: ReactNode;
  variant?: "plain" | "numbered" | "status";
  tone?: "neutral" | "danger";
};

export function Tag({ children, variant = "plain", tone = "neutral" }: TagProps) {
  return (
    <span
      className={[styles.tag, styles[variant], tone === "danger" ? styles.danger : ""]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </span>
  );
}
