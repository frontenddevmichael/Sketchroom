import { useMemo } from "react";
import { useTheme } from "../app/useTheme";
import { MicroSlats } from "./MicroSlats";
import styles from "./auth-backdrop.module.css";

function readToken(name: string): string {
  if (typeof document === "undefined") return "black";
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || "black";
}

/**
 * The page ground behind the account sheet: a monochrome sea of slats painted
 * from theme tokens. Light crests run toward ink on paper; dark crests lift
 * from the black ground. Decorative, so it is hidden from assistive tech and
 * never takes pointer events away from the sheet (`MicroSlats` listens on the
 * window itself).
 */
export function AuthBackdrop() {
  const theme = useTheme();

  const colors = useMemo(
    () => ({
      backgroundColor: readToken("--paper"),
      color: readToken("--fill-4"),
      glintColor: readToken(theme === "dark" ? "--ink" : "--ink-2"),
    }),
    [theme],
  );

  return (
    <div className={styles.backdrop} aria-hidden="true">
      <MicroSlats
        preset="swell"
        {...colors}
        slatWidth={7}
        slatHeight={7}
        gap={3}
        roundness={0.3}
        scale={1.4}
        speed={0.5}
        direction={252}
        chop={0.45}
        stretch={0}
        glint={0.55}
        contrast={1.15}
        perspective={0.5}
        fog={0.55}
        interactive
        cursorStrength={0.8}
        cursorSize={44}
        swirl={0.2}
        trail={1.6}
        lean={0.1}
        intro
        introDuration={1.6}
      />
    </div>
  );
}
