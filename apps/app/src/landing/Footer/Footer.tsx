import { useRef, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import styles from "./Footer.module.css";
import { Skyline } from "./Skyline";
import { usePupils, useRevealPause } from "./hooks";
import { Logo } from "@sketchroom/ui";
import { HOOK_DROP, SLOT_1, SLOT_2, TROLLEY_EXIT, TROLLEY_HOME, LOOP_SECONDS } from "./skyline.data";

export type FooterLink = { label: string; href: string };

const DEFAULT_LINKS: FooterLink[] = [
  { label: "How it works", href: "#story" },
  { label: "Pricing", href: "#pricing" },
  { label: "Questions", href: "#questions" },
  { label: "Sign in", href: "/signin?next=%2F" },
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
];

const STAGES = ["Sketch", "Propose", "Commit", "Ship"] as const;

/** Scene geometry handed to the CSS keyframes, so no coordinate is written twice. */
const sceneVars = {
  "--T": `${LOOP_SECONDS}s`,
  "--s1x": `${SLOT_1.x}px`, "--s1y": `${SLOT_1.y}px`, "--s1w": `${SLOT_1.w}px`, "--s1h": `${SLOT_1.h}px`,
  "--s2x": `${SLOT_2.x}px`, "--s2y": `${SLOT_2.y}px`, "--s2w": `${SLOT_2.w}px`, "--s2h": `${SLOT_2.h}px`,
  "--drop": `${HOOK_DROP}px`,
  "--t-home": `${TROLLEY_HOME}px`,
  "--t-out": `${TROLLEY_EXIT}px`,
} as CSSProperties;

export function Footer({ links = DEFAULT_LINKS }: { links?: FooterLink[] }) {
  const root = useRef<HTMLElement>(null);
  const sky = useRef<SVGSVGElement>(null);
  useRevealPause(root);
  usePupils(root, sky);

  const year = new Date().getFullYear();
  const a = styles.anim;

  return (
    <footer ref={root} className={styles.footer} data-in="false" style={sceneVars}>
      <Skyline svgRef={sky} />

      <div className={styles.ground}>
        <div className={styles.grid}>
          <nav aria-label="Footer">
            <h2 className={styles.heading}>Sketchroom</h2>
            <div className={styles.rail}>
              <ul className={styles.tags}>
                {links.map((l) =>
                  l.href.startsWith("#") ? (
                    <li key={l.href}>
                      <a href={l.href}>{l.label}</a>
                    </li>
                  ) : (
                    <li key={l.href}>
                      <Link to={l.href}>{l.label}</Link>
                    </li>
                  ),
                )}
              </ul>
            </div>
          </nav>

          <div className={styles.cta}>
            <p className={styles.ask}>Plan it together before you build it.</p>
            <div className={styles.belt} aria-hidden="true">
              <i className={`${styles.mini} ${a}`} />
            </div>
            <Link className={`${styles.button} ${a}`} to="/signin?mode=create&next=%2F">
              Start sketching
            </Link>
          </div>

          <p className={`${styles.stamp} ${a}`}>
            <b>
              <span className={`${styles.sProp} ${a}`}>Proposed</span>
              <span className={`${styles.sDone} ${a}`}>Committed</span>
            </b>
            <span>&copy; {year} Sketchroom</span>
            <span>Revision 001</span>
          </p>
        </div>

        <div className={styles.track} aria-hidden="true">
          <i className={`${styles.mk} ${a}`} />
          {STAGES.map((s, i) => (
            <span key={s} className={`${styles.st} ${styles[`st${i + 1}` as "st1"]} ${a}`}>{s}</span>
          ))}
        </div>

        <div className={styles.wordmarkClip} aria-hidden="true">
          <span className={styles.wordmarkLogo}>
            <Logo variant="wordmark" size="lg" />
          </span>
        </div>
      </div>
    </footer>
  );
}
