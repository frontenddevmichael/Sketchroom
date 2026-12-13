import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Logo } from "@sketchroom/ui";
import styles from "./Footer.module.css";
import art from "./port-ink.webp";

export type FooterLink = { label: string; href: string };

const LINKS: FooterLink[] = [
  { label: "How it works", href: "#method" },
  { label: "Pricing", href: "/credits" },
  { label: "Questions", href: "#questions" },
  { label: "Sign in", href: "/signin?next=%2F" },
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
];

/** A gull: two arcs, drifting across the sky over the drawn port. */
function Gull({ top, delay, duration }: { top: string; delay: string; duration: string }) {
  return (
    <svg
      className={styles.gull}
      style={{ top, animationDelay: delay, animationDuration: duration }}
      viewBox="0 0 32 12"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M1 9q7-7.5 14 0 7-7.5 14 0" />
    </svg>
  );
}

/**
 * The closing ground is the port. An ink drawing of the harbour holds the
 * frame; four gulls cross the sky over it and the whole scene breathes. The
 * links and the ask are paper labels laid on the drawing, and the wordmark is
 * printed on the sheet under the frame.
 */
export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className={styles.footer}>
      <div className={styles.scene}>
        <img className={styles.art} src={art} alt="" width={1600} height={637} loading="lazy" />

        <div className={styles.sky} aria-hidden="true">
          <Gull top="14%" delay="0s" duration="34s" />
          <Gull top="24%" delay="-11s" duration="42s" />
          <Gull top="9%" delay="-22s" duration="38s" />
          <Gull top="30%" delay="-30s" duration="46s" />
        </div>

        <p className={styles.srOnly}>
          A drawing of a working container port. Gantry cranes stand over a moored container ship,
          the stacked containers wait along the quay, gulls cross the sky and the water is calm.
        </p>

        <div className={styles.frame}>
          <p className={styles.note}>
            <span className={styles.fig}>Fig. 002 · The quay</span>
            <span className={styles.noteLine}>
              A plan is drawn in ink, questioned in dashes, and committed by a person.
            </span>
          </p>

          <div className={styles.slips}>
            <div className={styles.slip}>
              <p className={styles.slipHead}>
                <span>Index</span>
                <span>01</span>
              </p>
              <nav aria-label="Footer">
                <ul className={styles.linkList} role="list">
                  {LINKS.map((l) => (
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
            </div>

            <div className={styles.slip}>
              <p className={styles.slipHead}>
                <span>Berth</span>
                <span>02</span>
              </p>
              <p className={styles.askLine}>Start with one block.</p>
              <Link className={styles.action} to="/signin?mode=create&next=%2F">
                Start sketching
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className={styles.band}>
        <Link to="/" className={styles.wordmarkLogo} aria-label="Sketchroom home">
          <Logo variant="wordmark" size="lg" />
        </Link>
        <p className={styles.colophon}>&copy; {year} Sketchroom</p>
      </div>
    </footer>
  );
}
