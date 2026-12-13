import { ArcsIcon, Button, Logo } from "@sketchroom/ui";
import { ArrowDown, Menu } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ThemeToggle } from "../app/ThemeToggle";
import { applyTheme } from "../app/theme";
import { DitherField } from "./DitherField";
import { PixelField } from "./PixelField";
import { SheetPlate } from "./SheetPlate";
import { Story } from "./Story";
import { useLandingMotion, usePointerTilt } from "./useLandingMotion";
import styles from "./landing.module.css";
import { Footer } from "./Footer";

const FOOTER_LINKS = [
  { label: "How it works", href: "#method" },
  { label: "Pricing", href: "/credits" },
  { label: "Questions", href: "#questions" },
  { label: "Sign in", href: "/signin?next=%2F" },
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
];

const INDEX = [
  { id: "method", number: "002", label: "The sheet" },
  { id: "questions", number: "003", label: "Questions" },
];

const QUESTIONS = [
  {
    q: "Does it work without AI?",
    a: "Yes. Drawing, sharing, export and the spec all work without the collaborator.",
  },
  {
    q: "Who can see my plans?",
    a: "Only the people you invite. Owners and editors change the sheet; viewers open it read-only.",
  },
  {
    q: "Which coding agents does it work with?",
    a: "Any. The brief is plain Markdown, so you paste it into the agent you already use.",
  },
  {
    q: "What do credits cover?",
    a: "Collaborator runs only. The cost shows before each run. Drawing, sharing and compiling cost nothing.",
  },
  {
    q: "Can I export the plan?",
    a: "Yes. AGENTS.md, tasks.md and the rest of the pack, ready to read or hand to an agent.",
  },
];

/** A stagger index for the reveal system. */
const step = (index: number) => ({ "--i": index }) as CSSProperties;

/** Public home: the marketing sheet for visitors, the dashboard for a session. */
export function Landing() {
  const navigate = useNavigate();
  const pageRef = useRef<HTMLElement | null>(null);
  const plateRef = useRef<HTMLDivElement | null>(null);
  const [committed, setCommitted] = useState(false);
  const [indexOpen, setIndexOpen] = useState(false);

  useEffect(applyTheme, []);
  useLandingMotion(pageRef);
  usePointerTilt(plateRef);

  useEffect(() => {
    if (!indexOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIndexOpen(false);
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [indexOpen]);

  const start = () => navigate("/signin?mode=create&next=%2F");

  return (
    <main className={styles.page} ref={pageRef}>
      <div className={styles.sheet}>
        <header className={styles.masthead}>
          <Link to="/" className={styles.brand} aria-label="Sketchroom home">
            <Logo variant="wordmark" size="md" />
          </Link>
          <nav className={styles.indexNav} aria-label="Sheet index">
            {INDEX.map((item) => (
              <a key={item.id} href={`#${item.id}`} className={styles.indexLink}>
                <span className={styles.indexNum} aria-hidden="true">
                  {item.number}
                </span>
                {item.label}
              </a>
            ))}
          </nav>
          <div className={styles.mastheadActions}>
            <ThemeToggle />
            <Link to="/signin?next=%2F" className={styles.signIn}>
              Sign in
            </Link>
            <span className={styles.mastheadCta}>
              <Button size="sm" onClick={start}>
                Start sketching
              </Button>
            </span>
            <button
              type="button"
              className={styles.indexButton}
              aria-label="Sheet index"
              aria-expanded={indexOpen}
              aria-controls="landing-index"
              onClick={() => setIndexOpen(!indexOpen)}
            >
              <Menu size={16} strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>
          <span className={styles.progressRule} aria-hidden="true" />
        </header>

        {indexOpen ? (
          <div className={styles.sheetOverlay} id="landing-index">
            <div className={styles.sheetHead}>
              <span className={styles.chip}>000 · INDEX</span>
              <button
                type="button"
                className={styles.sheetClose}
                onClick={() => setIndexOpen(false)}
              >
                Close
              </button>
            </div>
            <nav aria-label="Sheet index">
              <ul className={styles.sheetList}>
                {INDEX.map((item) => (
                  <li key={item.id}>
                    <a href={`#${item.id}`} onClick={() => setIndexOpen(false)}>
                      <span className={styles.stepNumber}>{item.number}</span>
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <div className={styles.sheetActions}>
              <Button onClick={start}>Start sketching</Button>
              <Link to="/signin?next=%2F" className={styles.sheetSignIn}>
                Sign in
              </Link>
            </div>
          </div>
        ) : null}

        <section className={styles.hero} aria-labelledby="hero-title">
          <PixelField className={styles.field} />
          <DitherField className={styles.ditherLeft} seed={1} />
          <DitherField className={styles.ditherRight} seed={2} />

          <div className={styles.heroRails} aria-hidden="true">
            <span>SHEET 001 · PLAN</span>
            <span>SCALE 1:1</span>
            <span>REV 001</span>
          </div>

          <div className={styles.heroInner}>
            <h1 id="hero-title" className={styles.heroTitle}>
              {["Draw the plan", "before you build", "the product."].map((line, index) => (
                <span
                  key={line}
                  className={index === 0 ? styles.titleMuted : styles.titleLine}
                  data-reveal
                  style={step(index)}
                >
                  {line}
                </span>
              ))}
            </h1>
            <p className={styles.heroLead} data-reveal style={step(3)}>
              Type the blocks. Propose in dashes. Commit in ink. The sheet becomes a brief your
              agent can build.
            </p>
            <div className={styles.heroActions} data-reveal style={step(4)}>
              <span className={styles.ctaGlow}>
                <Button size="lg" arrow onClick={start}>
                  Start sketching
                </Button>
              </span>
              <a className={styles.scrollLink} href="#method">
                See how it works
                <ArrowDown size={16} strokeWidth={1.5} aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className={styles.fragments} aria-hidden="true">
            <div className={styles.fragProposed}>
              <span className={styles.fragKind}>QUEUE · PROPOSED</span>
              <span className={styles.fragName}>jobs</span>
              <span className={styles.fragCost}>2 credits · accept to commit</span>
            </div>
            <div className={styles.fragLive}>
              <ArcsIcon size={18} />
              <span className={styles.fragLiveText}>AMARA IS HERE</span>
            </div>
          </div>

          <div className={styles.liveWrap} data-reveal style={step(2)}>
            <div className={styles.live} ref={plateRef} data-committed={committed}>
              <div className={styles.liveBar}>
                <span>SHEET 001 / PLAN</span>
                <div className={styles.liveTools}>
                  <span className={styles.liveState}>
                    <i className={styles.liveDot} aria-hidden="true" />
                    LIVE · 2
                  </span>
                  <span className={styles.liveZoom}>100%</span>
                </div>
              </div>
              <div className={styles.liveBody}>
                <SheetPlate committed={committed} />
              </div>
              <div className={styles.liveFoot}>
                <p className={styles.liveNote} aria-live="polite">
                  {committed
                    ? "Committed. The queue is solid ink and counts in the spec."
                    : "Dashed is proposed. Nothing counts until a person commits it."}
                </p>
                <Button
                  size="sm"
                  variant={committed ? "secondary" : "primary"}
                  onClick={() => setCommitted(!committed)}
                >
                  {committed ? "Reset proposal" : "Commit proposal"}
                </Button>
              </div>
            </div>
          </div>
        </section>

        <Story />

        <section className={styles.faq} id="questions" aria-labelledby="questions-title">
          <div className={styles.faqGrid}>
            <div className={styles.faqHead}>
              <h2 id="questions-title" className={styles.h2} data-reveal style={step(1)}>
                Common questions
              </h2>
              <p className={styles.faqLead} data-reveal style={step(2)}>
                Short answers. Nothing here needs an AI run.
              </p>
            </div>
            <div className={styles.faqList}>
              {QUESTIONS.map((item, index) => (
                <details
                  key={item.q}
                  className={styles.faqItem}
                  name="questions"
                  data-reveal
                  style={step(index)}
                >
                  <summary className={styles.faqSummary}>
                    <span className={styles.faqNum}>{String(index + 1).padStart(2, "0")}</span>
                    <span className={styles.faqQ}>{item.q}</span>
                    <span className={styles.faqToggle} aria-hidden="true">
                      <span />
                      <span />
                    </span>
                  </summary>
                  <div className={styles.faqAnswer}>
                    <p>{item.a}</p>
                  </div>
                </details>
              ))}
              <p className={styles.faqFoot} data-reveal>
                Have another question? <a href="#method">See the sheet in motion</a>
              </p>
            </div>
          </div>
        </section>

        <Footer links={FOOTER_LINKS} />
      </div>
    </main>
  );
}
