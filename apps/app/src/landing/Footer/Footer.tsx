import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Logo } from "@sketchroom/ui";
import styles from "./Footer.module.css";
import { Skyline } from "./Skyline";
import { BEATS, LOOP_SECONDS } from "./skyline.data";

export type FooterLink = { label: string; href: string };

const DEFAULT_LINKS: FooterLink[] = [
  { label: "How it works", href: "#method" },
  { label: "Pricing", href: "/credits" },
  { label: "Questions", href: "#questions" },
  { label: "Sign in", href: "/signin?next=%2F" },
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
];

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");

export function Footer({ links = DEFAULT_LINKS }: { links?: FooterLink[] }) {
  const year = new Date().getFullYear();
  const revision = typeof __BUILD_REV__ === "string" ? __BUILD_REV__ : "dev";

  return (
    <footer className={styles.footer} style={{ "--T": `${LOOP_SECONDS}s` } as CSSProperties}>
      <Skyline />

      <p className={styles.caption}>
        <span className={styles.fig}>Fig. 002</span>
        <span className={styles.beats} aria-hidden="true">
          {BEATS.map((beat, i) => (
            <span key={beat.word} className={cx(styles.beat, styles[`beat${i}`])}>
              {beat.word}
            </span>
          ))}
        </span>
        <span className={styles.rev}>Rev {revision}</span>
      </p>
      <span className={styles.srOnly}>
        A skyline drawn as a diagram, one tower per block type. The copilot proposes the whole plan in
        dashed lines; a person commits it, the ink runs across every tower, one block is filled to mark
        it decided, and presence arcs show who is in the room. The plan reopens and the proposal
        returns.
      </span>

      <div className={styles.ground}>
        <div className={styles.index}>
          <nav aria-label="Footer">
            <ul className={styles.linkList} role="list">
              {links.map((l) => (
                <li key={l.href}>
                  {l.href.startsWith("#") ? (
                    <a className={styles.link} href={l.href}>
                      {l.label}
                    </a>
                  ) : (
                    <Link className={styles.link} to={l.href}>
                      {l.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
          <p className={styles.colophon}>&copy; {year} Sketchroom</p>
        </div>

        <div className={styles.ask}>
          <p className={styles.askLine}>Plan it together before you build it.</p>
          <Link className={styles.action} to="/signin?mode=create&next=%2F">
            Start sketching
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className={styles.wordmarkClip}>
        <span className={styles.wordmarkLogo} aria-hidden="true">
          <Logo variant="wordmark" size="lg" />
        </span>
      </div>
    </footer>
  );
}
