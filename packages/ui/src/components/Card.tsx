import type { HTMLAttributes, ReactNode } from "react";
import styles from "./card.module.css";

export type CardProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
  padding?: "none" | "sm" | "md" | "lg";
};

export function Card({ children, padding = "md", className, ...rest }: CardProps) {
  return (
    <div {...rest} className={[styles.card, styles[padding], className].filter(Boolean).join(" ")}>
      {children}
    </div>
  );
}
