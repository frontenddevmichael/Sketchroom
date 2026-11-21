import type { ReactNode } from "react";
import styles from "./emptystate.module.css";

export type EmptyStateProps = {
  title: string;
  help: string;
  action?: ReactNode;
  scene?: ReactNode;
  compact?: boolean;
};

export function EmptyState({ title, help, action, scene, compact = false }: EmptyStateProps) {
  return (
    <div className={[styles.root, compact ? styles.compact : ""].filter(Boolean).join(" ")}>
      {scene ? (
        <div className={styles.scene} aria-hidden="true">
          {scene}
        </div>
      ) : null}
      <p className={styles.title}>{title}</p>
      <p className={styles.help}>{help}</p>
      {action ? <div className={styles.action}>{action}</div> : null}
    </div>
  );
}
