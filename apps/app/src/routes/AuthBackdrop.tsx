import { useEffect, useMemo, useState } from "react";
import { useTheme } from "../app/useTheme";
import { MicroSlats } from "./MicroSlats";
import styles from "./auth-backdrop.module.css";

/** Idle mark in the slat grid: the locked cube, tucked into the top-left corner. */
const MARK = { width: 120, inset: 6, aspect: 1, gap: 2 } as const;
/** The cube outline spans x 11.6-50.6, y 4.8-47.3 of the 64-unit mark viewBox. */
const MARK_RIGHT = 50.57 / 64;
const MARK_BOTTOM = 47.25 / 64;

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
  const [logoFits, setLogoFits] = useState(false);

  const colors = useMemo(
    () => ({
      backgroundColor: readToken("--paper"),
      color: readToken("--fill-4"),
      glintColor: readToken(theme === "dark" ? "--ink" : "--ink-2"),
    }),
    [theme],
  );

  // Only draw the idle mark when the top-left corner of the viewport is clear
  // of the sheet, so it never collides with the wordmark inside the sheet.
  useEffect(() => {
    const shell = document.querySelector<HTMLElement>("[data-auth-shell]");
    if (!shell) return;
    const measure = () => {
      const rect = shell.getBoundingClientRect();
      const cubeRight = MARK.inset + MARK_RIGHT * MARK.width;
      const cubeBottom = MARK.inset + MARK_BOTTOM * MARK.width;
      setLogoFits(rect.left >= cubeRight + MARK.gap || rect.top >= cubeBottom + MARK.gap);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(shell);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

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
        logo="/auth/mark.svg"
        logoWidth={MARK.width}
        logoInset={MARK.inset}
        logoAspect={MARK.aspect}
        logoMinWidth={640}
        logoVisible={logoFits}
      />
    </div>
  );
}
