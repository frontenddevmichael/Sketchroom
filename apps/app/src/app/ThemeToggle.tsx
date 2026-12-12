import { Moon, Sun } from "lucide-react";
import { setTheme } from "./theme";
import { useTheme } from "./useTheme";
import styles from "./themetoggle.module.css";

/**
 * A switch, not a button, so assistive tech reads the current state. The icon
 * shows the state: sun on paper, moon on ink.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const theme = useTheme();
  const dark = theme === "dark";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Dark theme"
      className={[styles.button, className].filter(Boolean).join(" ")}
      onClick={() => setTheme(dark ? "light" : "dark")}
    >
      <span className={styles.icon} data-dark={dark} aria-hidden="true">
        <Sun size={16} strokeWidth={1.5} className={styles.sun} />
        <Moon size={16} strokeWidth={1.5} className={styles.moon} />
      </span>
    </button>
  );
}
