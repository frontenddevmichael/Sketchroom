import { useRef, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { Logo } from "@sketchroom/ui";
import styles from "./Footer.module.css";
import { Skyline } from "./Skyline";
import { usePupils, useRevealPause } from "./hooks";
import { BEATS, LAYOUTS, LOOP_SECONDS } from "./skyline.data";

export type FooterLink = { label: string; href: string };

const DEFAULT_LINKS: FooterLink[] = [
  { label: "How it works", href: "#method" },
  { label: "Pricing", href: "/credits" },
  { label: "Questions", href: "#questions" },
  { label: "Sign in", href: "/signin?next=%2F" },
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
];

const STAGES = ["Sketch", "Propose", "Commit", "Ship"] as const;

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");

export function Footer({ links = DEFAULT_LINKS }: { links?: FooterLink[] }) {
  const root = useRef<HTMLElement>(null);
  const wide = useRef<SVGSVGElement>(null);
  const medium = useRef<SVGSVGElement>(null);
  const compact = useRef<SVGSVGElement>(null);
  useRevealPause(root);
  usePupils(root);

  const year = new Date().getFullYear();
  const a = styles.anim;

  return (
    <footer
      ref={root}
      className={styles.footer}
      data-in="false"
      data-scene-in="false"
      style={{ "--T": `${LOOP_SECONDS}s` } as CSSProperties}
    >
      <div className={styles.scene}>
        <Skyline layout={LAYOUTS.wide} id="wide" svgRef={wide} className={styles.sceneWide} />
        <Skyline
          layout={LAYOUTS.wide}
          id="mid"
          svgRef={medium}
          className={styles.sceneMedium}
          view={[150, 0, 900, 300]}
        />
        <Skyline layout={LAYOUTS.compact} id="compact" svgRef={compact} className={styles.sceneCompact} />
      </div>

      <div className={styles.ground}>
        <p className={styles.caption}>
          <span className={styles.fig}>Fig. 001</span>
          <span className={styles.beats} aria-hidden="true">
            {BEATS.map((beat, i) => (
              <span key={beat.at} className={cx(styles.beat, styles[`beat${i + 1}`], a)}>
                {beat.text}
              </span>
            ))}
          </span>
          <span className={styles.rev}>Revision 001</span>
        </p>
        <span className={styles.srOnly}>
          A crate is sketched, proposed by the copilot, rejected, then committed and shipped to the call to
          action below.
        </span>

        <div className={styles.grid}>
          <nav aria-label="Footer">
            <ul className={styles.tags}>
              {links.map((l) => (
                <li key={l.href}>
                  {l.href.startsWith("#") ? <a href={l.href}>{l.label}</a> : <Link to={l.href}>{l.label}</Link>}
                </li>
              ))}
            </ul>
          </nav>

          <div className={styles.cta}>
            <p className={styles.ask}>Plan it together before you build it.</p>
            <div className={styles.belt} aria-hidden="true">
              <i className={cx(styles.mini, a)} />
            </div>
            <Link className={cx(styles.button, a)} to="/signin?mode=create&next=%2F">
              Start sketching
            </Link>
          </div>

          <p className={styles.colophon}>&copy; {year} Sketchroom</p>
        </div>

        <div className={styles.track} aria-hidden="true">
          <i className={cx(styles.mk, a)} />
          {STAGES.map((stage, i) => (
            <span key={stage} className={cx(styles.st, styles[`st${i + 1}`], a)}>
              {stage}
            </span>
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
