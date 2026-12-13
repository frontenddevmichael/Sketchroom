import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Logo } from "@sketchroom/ui";
import styles from "./Footer.module.css";
import { Port } from "./Port";
import { BEATS, LOOP_SECONDS } from "./port.data";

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
      <Port />

      <div className={styles.quay}>
        <p className={styles.caption}>
        <span className={styles.fig}>Fig. 002 · The quay</span>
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
        A port drawn as a diagram. A crane takes a dashed container off a ship, lifts it over the
        quay, and sets it down solid, where it joins the stack.           A person commits the move; the next
          container arrives dashed, and the loop starts again. A second crane sweeps the yard.
        </span>

        <div className={styles.story}>
          <p className={styles.storyLabel}>Fig. 003 · What the quay is for</p>
          <p className={styles.storyLine}>
            A plan is drawn in ink, questioned in dashes, and committed by a person. Then the sheet
            compiles into a brief any agent can build from. What you decided is what gets built.
          </p>
        </div>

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
          <p className={styles.askLine}>Start with one block.</p>
          <Link className={styles.action} to="/signin?mode=create&next=%2F">
            Start sketching
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>

        <div className={styles.wordmarkClip}>
          <Link to="/" className={styles.wordmarkLogo} aria-label="Sketchroom home">
            <Logo variant="wordmark" size="lg" />
          </Link>
        </div>
      </div>
    </footer>
  );
}
