import { ArcsIcon, Button, Logo } from "@sketchroom/ui";
import {
  ArrowDown,
  Bot,
  Braces,
  Check,
  FileText,
  Github,
  ListChecks,
  Menu,
  PencilLine,
  Sparkles,
} from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ThemeToggle } from "../app/ThemeToggle";
import { applyTheme } from "../app/theme";
import { DitherField } from "./DitherField";
import { Eyebrow, StepVignette } from "./parts";
import { PixelField } from "./PixelField";
import { SheetPlate } from "./SheetPlate";
import { useLandingMotion, usePointerTilt } from "./useLandingMotion";
import styles from "./landing.module.css";

const INDEX = [
  { id: "method", number: "002", label: "Process" },
  { id: "compiler", number: "003", label: "Compiler" },
  { id: "commit", number: "004", label: "Commit" },
  { id: "questions", number: "005", label: "Questions" },
];

/**
 * The footer skyline: typed blocks standing on the sheet's edge, in a
 * 1440×170 view box cropped by `slice` on narrow screens. Heights/dots are
 * layout, not data; one block stays dashed — proposed, like everything here
 * until a person commits it. The companion block peeks at centre (x 648).
 */
const SKYLINE: {
  x: number;
  w: number;
  h: number;
  ghost?: boolean;
  dots?: [number, number][];
}[] = [
  { x: -10, w: 175, h: 82, dots: [[60, 118], [110, 96]] },
  { x: 178, w: 112, h: 54 },
  { x: 302, w: 192, h: 118, dots: [[350, 92], [420, 122]] },
  { x: 506, w: 122, h: 64, dots: [[560, 140]] },
  { x: 742, w: 152, h: 96, dots: [[800, 116], [850, 132]] },
  { x: 906, w: 182, h: 58 },
  { x: 1100, w: 124, h: 128, ghost: true },
  { x: 1236, w: 174, h: 74, dots: [[1300, 128]] },
  { x: 1422, w: 180, h: 92 },
];

type StepKind = "sketch" | "propose" | "commit" | "compile";

const STEPS: {
  number: string;
  title: string;
  icon: typeof PencilLine;
  vignette: StepKind;
  body: string;
}[] = [
  {
    number: "01",
    title: "Sketch",
    icon: PencilLine,
    vignette: "sketch",
    body: "Place typed blocks and labelled wires on a dotted sheet. Ink is solid because you drew it. Nothing is guessed.",
  },
  {
    number: "02",
    title: "Propose",
    icon: Sparkles,
    vignette: "propose",
    body: "Ask the collaborator for the missing piece. It arrives dashed, tagged proposed, with the cost shown before it runs.",
  },
  {
    number: "03",
    title: "Commit",
    icon: Check,
    vignette: "commit",
    body: "A person accepts it. The dash settles into ink, the drawing becomes a decision, and the spec changes with it.",
  },
  {
    number: "04",
    title: "Compile",
    icon: Braces,
    vignette: "compile",
    body: "Committed blocks compile into plain Markdown. No AI, no lock-in. The same sheet always produces the same brief.",
  },
];

const CODE = [
  "# AGENTS.md",
  "",
  "## Services",
  "- gateway — routes requests",
  "- billing api — charges cards",
  "",
  "## Data",
  "- postgres — the ledger",
  "",
  "## Tasks",
  "1. Route retries from gateway to billing api",
  "2. Store every charge in postgres",
];

const BAND_CARDS = [
  {
    label: "PLAIN MARKDOWN",
    body: "Read it, diff it, paste it. The same sheet produces the same brief.",
    icon: FileText,
  },
  {
    label: "NO AI",
    body: "The compiler is rules, not a model. Nothing is invented.",
    icon: ListChecks,
  },
  {
    label: "ANY AGENT",
    body: "No plugin and no vendor lock. Hand it to the agent you already use.",
    icon: Bot,
  },
];

type WeightState = "dashed" | "solid" | "filled";

const WEIGHTS: {
  number: string;
  state: WeightState;
  label: string;
  title: string;
  body: string;
}[] = [
  {
    number: "001",
    state: "dashed",
    label: "PROPOSED",
    title: "Dashed",
    body: "A suggestion from the collaborator. It never enters the spec until a person accepts it. Cost is shown before it runs.",
  },
  {
    number: "002",
    state: "solid",
    label: "COMMITTED",
    title: "Solid",
    body: "A decision someone made on purpose. It compiles into the brief, travels to every member, and survives a reload.",
  },
  {
    number: "003",
    state: "filled",
    label: "SELECTED",
    title: "Ink",
    body: "The one thing you are working on, filled solid black so the rest of the sheet stays quiet.",
  },
];

const QUESTIONS = [
  {
    q: "Does it work without AI?",
    a: "Yes. Every drawing tool, the spec panel, export and sharing work without the collaborator. AI only adds proposals you can accept or reject.",
  },
  {
    q: "Who can see my plans?",
    a: "Only the people you invite to a room. An owner or editor can change the sheet; a viewer opens it read-only.",
  },
  {
    q: "Which coding agents does it work with?",
    a: "Any. The export is plain Markdown, so you paste it into the agent you already use.",
  },
  {
    q: "What do credits cover?",
    a: "Collaborator actions only. The cost shows before each run. Drawing, sharing and compiling cost nothing.",
  },
  {
    q: "Can I export the plan?",
    a: "Yes. The compiled pack is plain Markdown: AGENTS.md, tasks.md and the rest of the spec, ready to read or hand to an agent.",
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
  const [weight, setWeight] = useState<WeightState>("dashed");
  const [indexOpen, setIndexOpen] = useState(false);
  const year = new Date().getFullYear();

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
            <Eyebrow number="001" label="OPEN THE SHEET" />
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
              A live canvas where teams draw a system as typed blocks. The collaborator proposes
              in dashes; you commit in ink; the sheet compiles into a brief your agents can build.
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

        <section className={styles.section} id="method" data-tone="paper" aria-labelledby="method-title">
          <div className={styles.splitHead}>
            <div className={styles.splitTitle}>
              <Eyebrow number="002" label="PROCESS" />
              <h2 id="method-title" className={styles.h2} data-reveal style={step(1)}>
                How a plan gets made.
              </h2>
            </div>
            <p className={styles.sectionLead} data-reveal style={step(2)}>
              A line is never just a line. Each step changes the weight of the drawing, so the
              sheet always says what is real and what is only suggested.
            </p>
          </div>

          <ol className={styles.timeline} data-timeline>
            {STEPS.map((item, index) => {
              const Icon = item.icon;
              return (
                <li
                  key={item.number}
                  className={styles.step}
                  data-step={index}
                  data-reveal
                  style={step(index)}
                >
                  <div className={styles.stepText}>
                    <p className={styles.stepMeta}>
                      <span className={styles.stepIcon}>
                        <Icon size={16} strokeWidth={1.25} aria-hidden="true" />
                      </span>
                      <span className={styles.stepNumber}>{item.number}</span>
                      <span className={styles.stepTitle}>{item.title}</span>
                    </p>
                    <p className={styles.stepBody}>{item.body}</p>
                  </div>
                  <StepVignette kind={item.vignette} />
                </li>
              );
            })}
          </ol>
        </section>

        <section className={styles.band} id="compiler" aria-labelledby="compiler-title">
          <div className={styles.bandHead}>
            <div className={styles.splitTitle}>
              <Eyebrow number="003" label="COMPILER" tone="ink" />
              <h2 id="compiler-title" className={styles.bandTitle} data-reveal style={step(1)}>
                <span>The canvas</span>
                <span className={styles.bandMute}>writes the brief.</span>
              </h2>
            </div>
            <p className={styles.bandLead} data-reveal style={step(2)}>
              Committed blocks and connectors compile, without AI, into a deterministic set of
              Markdown files. The same sheet always produces the same brief.
            </p>
          </div>

          <figure className={styles.doc} data-reveal style={step(2)}>
            <div className={styles.docBar}>
              <div className={styles.docTabs} aria-hidden="true">
                <span className={styles.docTab} data-active="true">
                  AGENTS.md
                </span>
                <span className={styles.docTab}>tasks.md</span>
                <span className={styles.docTab}>data.md</span>
              </div>
              <span className={styles.docState}>
                <Check size={12} strokeWidth={2} aria-hidden="true" />
                COMPILED
              </span>
            </div>
            <div className={styles.docBody}>
              <ul className={styles.docTree} aria-hidden="true">
                <li data-active="true">AGENTS.md</li>
                <li>tasks.md</li>
                <li>data.md</li>
                <li>screens.md</li>
                <li>risks.md</li>
              </ul>
              <pre className={styles.code}>
                <code>
                  {CODE.map((line, index) => (
                    <span
                      key={`${index}-${line}`}
                      className={styles.codeLine}
                      data-reveal
                      style={step(index)}
                    >
                      {line || "\u00A0"}
                    </span>
                  ))}
                  <span className={styles.codeCaret} aria-hidden="true" />
                </code>
              </pre>
            </div>
            <figcaption className={styles.docFoot}>
              <span>PLAIN MARKDOWN · NO AI, NO LOCK-IN</span>
              <span>SAME INPUT · SAME BRIEF</span>
            </figcaption>
          </figure>

          <ul className={styles.bandCards}>
            {BAND_CARDS.map((card, index) => {
              const Icon = card.icon;
              return (
                <li className={styles.bandCard} key={card.label} data-reveal style={step(index)}>
                  <span className={styles.bandCardIcon}>
                    <Icon size={20} strokeWidth={1.25} aria-hidden="true" />
                  </span>
                  <div>
                    <p className={styles.bandCardLabel}>{card.label}</p>
                    <p className={styles.bandCardBody}>{card.body}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className={styles.section} id="commit" aria-labelledby="commit-title">
          <div className={styles.splitHead}>
            <div className={styles.splitTitle}>
              <Eyebrow number="004" label="COMMIT" />
              <h2 id="commit-title" className={styles.h2} data-reveal style={step(1)}>
                Nothing is decided
                <br />
                <span className={styles.muted}>by accident.</span>
              </h2>
            </div>
            <p className={styles.sectionLead} data-reveal style={step(2)}>
              Line weight carries the decision, so the sheet can be read at a glance and the
              compiler knows what to trust.
            </p>
          </div>

          <div className={styles.specimen} data-reveal style={step(2)}>
            <div className={styles.specimenStage}>
              <span className={styles.specimenRails} aria-hidden="true">
                SHEET 001 · WIRE WEIGHT
              </span>
              <div className={styles.specimenBoard}>
                <div className={styles.specimenBlock} data-state="solid">
                  <span className={styles.specimenKind}>SERVICE</span>
                  <span className={styles.specimenName}>gateway</span>
                </div>
                <span className={styles.specimenWire} data-state={weight} aria-hidden="true" />
                <div className={styles.specimenBlock} data-state={weight}>
                  <span className={styles.specimenKind}>
                    {weight === "filled" ? "SELECTED" : "QUEUE"}
                  </span>
                  <span className={styles.specimenName}>jobs</span>
                </div>
              </div>
              <p className={styles.specimenNote} aria-live="polite">
                {weight === "dashed"
                  ? "Proposed · not in the brief yet · 2 credits"
                  : weight === "solid"
                    ? "Committed · compiles into the brief"
                    : "Selected · the one thing in hand"}
              </p>
            </div>

            <div className={styles.weights} role="group" aria-label="Line weight">
              {WEIGHTS.map((item) => (
                <button
                  key={item.state}
                  type="button"
                  className={styles.weightOption}
                  data-active={weight === item.state}
                  aria-pressed={weight === item.state}
                  onClick={() => setWeight(item.state)}
                >
                  <span
                    className={styles.weightMark}
                    data-state={item.state}
                    aria-hidden="true"
                  />
                  <span className={styles.weightText}>
                    <span className={styles.weightLabel}>{item.label}</span>
                    <span className={styles.weightTitle}>{item.title}</span>
                    <span className={styles.weightBody}>{item.body}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
          <p className={styles.commitNote} data-reveal>
            Owners and editors commit. Viewers open the sheet read-only and see the same state.
          </p>
        </section>

        <section className={styles.faq} id="questions" aria-labelledby="questions-title">
          <div className={styles.faqGrid}>
            <div className={styles.faqHead}>
              <Eyebrow number="005" label="FAQS" />
              <h2 id="questions-title" className={styles.h2} data-reveal style={step(1)}>
                Common questions
              </h2>
              <p className={styles.faqLead} data-reveal style={step(2)}>
                The short answers. Nothing here needs an AI run.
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
                Have another question? <a href="#commit">Read how commit works</a>
              </p>
            </div>
          </div>
        </section>

        <section className={styles.closing} aria-labelledby="closing-title">
          <div className={styles.closingInner}>
            <span className={styles.closingArcs} aria-hidden="true">
              <ArcsIcon size={44} />
            </span>
            <Eyebrow label="START WITH AN EMPTY SHEET" />
            <h2 id="closing-title" className={styles.closingTitle}>
              The plan
              <br />
              <span className={styles.muted} data-reveal style={step(1)}>
                draws itself.
              </span>
            </h2>
            <p className={styles.closingLead} data-reveal style={step(2)}>
              Name the system, place the first block, and commit. The collaborator can join later.
              Drawing, sharing and compiling stay free.
            </p>
            <div className={styles.closingActions} data-reveal style={step(3)}>
              <span className={styles.ctaGlow}>
                <Button size="lg" arrow onClick={start}>
                  Start sketching
                </Button>
              </span>
              <Link to="/signin?next=%2F" className={styles.closingLink}>
                Sign in
              </Link>
            </div>
          </div>
        </section>

        <footer className={styles.footer}>
          <div className={styles.skyline} aria-hidden="true">
            <svg
              className={styles.skylineSvg}
              viewBox="0 0 1440 170"
              preserveAspectRatio="xMidYMax slice"
            >
              <g>
                <path
                  className={`${styles.skyWire} ${styles.skyWireGhost}`}
                  d="M628 128 C 640 116, 644 108, 650 104"
                />
                <path className={styles.skyWire} d="M736 118 C 742 106, 744 96, 748 88" />
                <circle className={styles.skyDotGhost} cx="640" cy="128" r="4" />
                <circle className={styles.skyDotGhost} cx="744" cy="88" r="4" />
              </g>
              {SKYLINE.map((block, index) => (
                <g
                  key={block.x}
                  data-reveal
                  style={{ "--i": index } as CSSProperties}
                >
                  <rect
                    className={block.ghost ? styles.skyGhost : styles.skyBlock}
                    x={block.x}
                    y={170 - block.h}
                    width={block.w}
                    height={block.h}
                    rx="8"
                  />
                  {block.dots?.map(([cx, cy]) => (
                    <circle key={`${cx}-${cy}`} className={styles.skyDot} cx={cx} cy={cy} r="5" />
                  ))}
                </g>
              ))}
              <g data-reveal style={{ "--i": 4 } as CSSProperties}>
                <rect className={styles.skyBlock} x="648" y="90" width="86" height="80" rx="10" />
                <circle className={styles.skyDot} cx="678" cy="120" r="6" />
                <circle className={styles.skyDot} cx="706" cy="120" r="6" />
              </g>
            </svg>
          </div>

          <div className={styles.footerMain}>
            <nav aria-labelledby="footer-index-title">
              <h3 id="footer-index-title" className={styles.footerLabel}>
                Index
              </h3>
              <ul className={styles.footerList}>
                {INDEX.map((item) => (
                  <li key={item.id}>
                    <a href={`#${item.id}`}>{item.label}</a>
                  </li>
                ))}
                <li>
                  <Link to="/signin?next=%2F">Sign in</Link>
                </li>
              </ul>
            </nav>

            <div className={styles.footerCta} data-reveal>
              <p className={styles.footerCtaTitle}>Draw your first plan.</p>
              <p className={styles.footerCtaBody}>
                Name the system, place the first block, commit.
              </p>
              <Button variant="secondary" size="lg" arrow onClick={start}>
                Start sketching
              </Button>
            </div>

            <div className={styles.footerMeta} data-reveal style={step(1)}>
              <a
                className={styles.footerSocial}
                href="https://github.com/frontenddevmichael/Sketchroom"
                target="_blank"
                rel="noreferrer"
                aria-label="Sketchroom on GitHub"
              >
                <Github size={16} strokeWidth={1.5} aria-hidden="true" />
              </a>
              <p>© {year} Sketchroom</p>
              <p>Lagos, Nigeria</p>
              <p>Revision 001 · Plain Markdown</p>
            </div>
          </div>

          <div className={styles.giantWrap} aria-hidden="true">
            <span className={styles.giant}>sketchroom</span>
          </div>
        </footer>
      </div>
    </main>
  );
}
