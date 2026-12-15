import type { ReactNode } from "react";
import styles from "./icontile.module.css";

export type IconTileProps = {
  icon: ReactNode;
  label?: string;
  active?: boolean;
  /** `ink` renders the solid black tile with a paper glyph (dash 2 feature tiles). */
  tone?: "tile" | "ink";
  onClick?: () => void;
  title?: string;
};

export function IconTile({ icon, label, active = false, tone = "tile", onClick, title }: IconTileProps) {
  const content = (
    <>
      <span className={styles.icon}>{icon}</span>
      {label ? <span className={styles.label}>{label}</span> : null}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        title={title}
        aria-pressed={active}
        onClick={onClick}
        className={[styles.tile, tone === "ink" || active ? styles.active : "", label ? styles.withLabel : ""]
          .filter(Boolean)
          .join(" ")}
      >
        {content}
      </button>
    );
  }

  return (
    <span
      title={title}
      className={[styles.tile, tone === "ink" || active ? styles.active : "", label ? styles.withLabel : ""]
        .filter(Boolean)
        .join(" ")}
    >
      {content}
    </span>
  );
}
