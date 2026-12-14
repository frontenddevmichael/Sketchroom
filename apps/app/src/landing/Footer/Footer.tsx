import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Logo } from "@sketchroom/ui";
import styles from "./Footer.module.css";
import { BRIEF_COLUMNS } from "./brief.data";

export type FooterLink = { label: string; href: string };

const DEFAULT_LINKS: FooterLink[] = [
  { label: "How it works", href: "#method" },
  { label: "Pricing", href: "/credits" },
  { label: "Questions", href: "#questions" },
  { label: "Sign in", href: "/signin?next=%2F" },
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
];

const prefersReduced = () =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The footer is the sheet's last page: it prints.
 *
 * One pass reveals everything at once — the wordmark goes from a dashed
 * proposal to committed ink, the compiled brief runs underneath, the ask and
 * the index set behind it. The pass happens once per load, when the footer
 * comes into view, and then the page is completely still. The mark is the real
 * wordmark; nothing here is drawn by hand or invented.
 */
export function Footer({ links = DEFAULT_LINKS }: { links?: FooterLink[] }) {
  const year = new Date().getFullYear();
  const revision = typeof __BUILD_REV__ === "string" ? __BUILD_REV__ : "dev";
  const ref = useRef<HTMLElement | null>(null);
  const [printed, setPrinted] = useState(prefersReduced);

  useEffect(() => {
    if (printed) return;
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        setPrinted(true);
        observer.disconnect();
      },
      { threshold: 0.35 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [printed]);

  return (
    <footer ref={ref} className={styles.footer} data-printed={printed ? "true" : "false"}>
      <div className={styles.print}>
        <div className={styles.strip}>
          <span>Sheet 006 · Sign-off</span>
          <span>Rev {revision}</span>
        </div>

        <Link className={styles.mark} to="/" aria-label="Sketchroom home">
          <span className={styles.markBox} aria-hidden="true">
            <span className={styles.ghost}>
              <Logo variant="wordmark" size="lg" />
            </span>
            <span className={styles.ink}>
              <Logo variant="wordmark" size="lg" />
            </span>
          </span>
        </Link>

        <p className={styles.motto}>
          Drawn in ink · questioned in dashes · committed by a person
        </p>

        <div className={styles.brief}>
          <p className={styles.briefHead}>
            <span>Compiled · AGENTS.md</span>
            <span>Same sheet · same brief</span>
          </p>
          <div className={styles.briefRun} aria-hidden="true">
            {BRIEF_COLUMNS.map((column) => (
              <div key={column.head} className={styles.briefCol}>
                <span className={styles.briefColHead}>{column.head}</span>
                {column.lines.map((line) => (
                  <span key={line} className={styles.briefLine}>
                    {line}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className={styles.close}>
          <p className={styles.ask}>Plan it together before you build it.</p>
          <Link className={styles.cta} to="/signin?mode=create&next=%2F">
            Start sketching
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>

        <div className={styles.foot}>
          <nav aria-label="Footer">
            <ul className={styles.links}>
              {links.map((link) => (
                <li key={link.href}>
                  {link.href.startsWith("#") ? (
                    <a className={styles.link} href={link.href}>
                      {link.label}
                    </a>
                  ) : (
                    <Link className={styles.link} to={link.href}>
                      {link.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
          <p className={styles.copy}>&copy; {year} Sketchroom</p>
        </div>
      </div>

      <span className={styles.press} aria-hidden="true" />
    </footer>
  );
}
