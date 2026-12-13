import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Logo } from "@sketchroom/ui";
import styles from "./Footer.module.css";

export type FooterLink = { label: string; href: string };

const DEFAULT_LINKS: FooterLink[] = [
  { label: "How it works", href: "#method" },
  { label: "Pricing", href: "/credits" },
  { label: "Questions", href: "#questions" },
  { label: "Sign in", href: "/signin?next=%2F" },
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
];

const KEYS = [
  { name: "Proposed", read: "dashed outline", shape: "dashed" },
  { name: "Committed", read: "solid outline", shape: "solid" },
  { name: "Decided", read: "filled", shape: "filled" },
  { name: "Live presence", read: "concentric arcs", shape: "arcs" },
] as const;

const pad = (n: number) => String(n).padStart(2, "0");

function Key({ shape }: { shape: (typeof KEYS)[number]["shape"] }) {
  return (
    <svg width="28" height="18" viewBox="0 0 28 18" aria-hidden="true" focusable="false">
      {shape === "arcs" ? (
        <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
          <path d="M1 11a6 6 0 0 1 6 6" />
          <path d="M1 6a11 11 0 0 1 11 11" />
          <path d="M1 1a16 16 0 0 1 16 16" />
        </g>
      ) : (
        <rect
          x="1"
          y="1"
          width="26"
          height="16"
          rx="2"
          fill={shape === "filled" ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="1.5"
          strokeDasharray={shape === "dashed" ? "4 3" : undefined}
        />
      )}
    </svg>
  );
}

export function Footer({ links = DEFAULT_LINKS }: { links?: FooterLink[] }) {
  const year = new Date().getFullYear();

  return (
    <footer className={styles.footer}>
      <div className={styles.top}>
        <nav className={styles.index} aria-label="Footer">
          <ol className={styles.entries} role="list">
            {links.map((l, i) => (
              <li key={l.href} className={styles.entry}>
                <span className={styles.num} aria-hidden="true">
                  {pad(i + 1)}
                </span>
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
          </ol>
        </nav>

        <div className={styles.ask}>
          <p className={styles.askLine}>Plan it together before you build it.</p>
          <Link className={styles.action} to="/signin?mode=create&next=%2F">
            Start sketching
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className={styles.bottom}>
        <section className={styles.legend} aria-labelledby="footer-legend">
          <p className={styles.label} id="footer-legend">
            Legend
          </p>
          <ul className={styles.keys} role="list">
            {KEYS.map((k) => (
              <li key={k.name} className={styles.key}>
                <span className={styles.keyMark} aria-hidden="true">
                  <Key shape={k.shape} />
                </span>
                <span className={styles.srOnly}>{k.read}: </span>
                <span className={styles.keyName}>{k.name}</span>
              </li>
            ))}
          </ul>
        </section>

        <dl className={styles.meta}>
          <div>
            <dt>Drawing</dt>
            <dd>SR-001</dd>
          </div>
          <div>
            <dt>Scale</dt>
            <dd>1:1</dd>
          </div>
          <div>
            <dt>Revision</dt>
            <dd>{typeof __BUILD_REV__ === "string" ? __BUILD_REV__ : "dev"}</dd>
          </div>
          <div>
            <dt>Copyright</dt>
            <dd>{year} Sketchroom</dd>
          </div>
        </dl>
      </div>

      <div className={styles.wordmarkClip} aria-hidden="true">
        <span className={styles.wordmarkLogo}>
          <Logo variant="wordmark" size="lg" />
        </span>
      </div>
    </footer>
  );
}
