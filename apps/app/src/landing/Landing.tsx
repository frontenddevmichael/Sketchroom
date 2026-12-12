import { Button, Logo } from "@sketchroom/ui";
import {
  CREDIT_PACKS,
  FREE_CREDITS,
  PRICING_IS_PROVISIONAL,
  formatPrice,
} from "../../../../config/pricing";
import { ArrowDown } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link, useNavigate } from "react-router-dom";
import { applyTheme } from "../app/theme";
import { MethodFigure } from "./MethodFigure";
import { PixelField } from "./PixelField";
import { SheetPlate } from "./SheetPlate";
import { useLandingMotion, usePointerTilt } from "./useLandingMotion";
import styles from "./landing.module.css";

const INDEX = [
  { id: "method", number: "002", label: "Method" },
  { id: "compiler", number: "003", label: "Compiler" },
  { id: "commit", number: "004", label: "Commit" },
  { id: "price", number: "005", label: "Price" },
  { id: "questions", number: "006", label: "Questions" },
];

const TAPE = [
  "Dashed = proposed",
  "Solid = committed",
  "Ink = selected",
  "Arcs = live",
  "Markdown = portable",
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

const WEIGHTS = [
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
      <header className={styles.masthead}>
        <Link to="/" className={styles.brand} aria-label="Sketchroom home">
          <Logo variant="wordmark" size="md" />
        </Link>
        <nav className={styles.indexNav} aria-label="Sheet index">
          {INDEX.map((item) => (
            <a key={item.id} href={`#${item.id}`} className={styles.indexLink}>
              <span className={styles.indexNumber}>{item.number}</span>
              {item.label}
            </a>
          ))}
        </nav>
        <div className={styles.mastheadActions}>
          <Link to="/signin?next=%2F" className={styles.signIn}>
            Sign in
          </Link>
          <Button size="sm" onClick={start}>
            Start sketching
          </Button>
          <button
            type="button"
            className={styles.indexButton}
            aria-expanded={indexOpen}
            aria-controls="landing-index"
            onClick={() => setIndexOpen(!indexOpen)}
          >
            Index
          </button>
        </div>
        <span className={styles.progressRule} aria-hidden="true" />
      </header>

      {indexOpen ? (
        <div className={styles.sheet} id="landing-index">
          <div className={styles.sheetHead}>
            <span className={styles.eyebrow}>/ 000 — INDEX</span>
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
                    <span className={styles.indexNumber}>{item.number}</span>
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
        <div className={styles.heroInner}>
          <p className={styles.eyebrow} data-reveal>
            / 001 — OPEN THE SHEET
          </p>
          <h1 id="hero-title" className={styles.heroTitle}>
            {["Draw the plan", "before you build", "the product."].map((line, index) => (
              <span
                key={line}
                className={styles.titleLine}
                data-reveal
                style={step(index)}
              >
                {line}
              </span>
            ))}
          </h1>
          <div className={styles.heroLower}>
            <div className={styles.heroCopy}>
              <p className={styles.lead} data-reveal style={step(3)}>
                Sketchroom is a live canvas where teams draw a system as typed blocks. An AI
                collaborator proposes the missing pieces in dashed lines. What you commit
                compiles, without AI, into a plain-Markdown brief your agents can build from.
              </p>
              <div className={styles.heroActions} data-reveal style={step(4)}>
                <Button size="lg" arrow onClick={start}>
                  Start sketching
                </Button>
                <a className={styles.scrollLink} href="#method">
                  Scroll the sheet
                  <ArrowDown size={16} strokeWidth={1.5} aria-hidden="true" />
                </a>
              </div>
              <p className={styles.facts} data-reveal style={step(5)}>
                Live planning canvas <span aria-hidden="true">·</span> Plain Markdown{" "}
                <span aria-hidden="true">·</span> No AI required
              </p>
            </div>

            <div className={styles.plateParallax} data-parallax="0.06">
              <div className={styles.plateReveal} data-reveal style={step(2)}>
                <div className={styles.plateTilt} ref={plateRef}>
                  <div className={styles.heroPlate}>
                  <div className={styles.plateGlow} aria-hidden="true" />
                  <div className={styles.plateBar}>
                    <span>Sheet 001 / Plan</span>
                    <span className={styles.plateLive}>Live · 2</span>
                  </div>
                  <div className={styles.plateBody}>
                    <SheetPlate committed={committed} />
                  </div>
                  <div className={styles.plateFoot}>
                    <p className={styles.plateNote} aria-live="polite">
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
              </div>
            </div>
          </div>
        </div>
        <div className={styles.hud}>
          <span>Sheet 001 / Live planning canvas</span>
          <span className={styles.hudRule} aria-hidden="true" />
          <span>Scroll</span>
        </div>
      </section>

      <div className={styles.tape} aria-hidden="true">
        <div className={styles.tapeTrack}>
          {[0, 1].map((run) => (
            <div className={styles.tapeRun} key={run}>
              {TAPE.map((item) => (
                <span key={`${run}-${item}`}>
                  {item}
                  <i className={styles.tapeMark} />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <section
        className={styles.method}
        id="method"
        data-method
        aria-labelledby="method-title"
      >
        <div className={styles.methodTrack}>
          <div className={styles.methodPin}>
            <div className={styles.methodInner}>
              <div className={styles.methodCopy}>
                <p className={styles.eyebrow} data-reveal>
                  / 002 — METHOD
                </p>
                <h2
                  id="method-title"
                  className={styles.sectionTitle}
                  data-reveal
                  style={step(1)}
                >
                  Sketch, propose, commit.
                </h2>
                <ol className={styles.methodList}>
                  <li className={styles.methodStep} data-step="0">
                    <span className={styles.methodNum}>001</span>
                    <h3 className={styles.stepTitle}>Sketch</h3>
                    <p className={styles.stepBody}>
                      Place typed blocks and labelled wires on a dotted sheet. Ink is solid
                      because you drew it. Nothing is guessed.
                    </p>
                  </li>
                  <li className={styles.methodStep} data-step="1">
                    <span className={styles.methodNum}>002</span>
                    <h3 className={styles.stepTitle}>Propose</h3>
                    <p className={styles.stepBody}>
                      Ask the collaborator for the missing piece. It arrives dashed, tagged
                      proposed, with the cost shown before it runs.
                    </p>
                  </li>
                  <li className={styles.methodStep} data-step="2">
                    <span className={styles.methodNum}>003</span>
                    <h3 className={styles.stepTitle}>Commit</h3>
                    <p className={styles.stepBody}>
                      A person accepts it. The dash settles into ink, the drawing becomes a
                      decision, and the spec changes with it.
                    </p>
                  </li>
                </ol>
                <div className={styles.methodProgress} aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
              <div className={styles.methodStage} data-parallax="0.05">
                <MethodFigure />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        className={styles.inkBand}
        data-surface="ink"
        id="compiler"
        aria-labelledby="compiler-title"
      >
        <div className={styles.inner}>
          <div className={styles.twoCol}>
            <div>
              <p className={styles.eyebrowInk} data-reveal>
                / 003 — COMPILER
              </p>
              <h2
                id="compiler-title"
                className={styles.sectionTitle}
                data-reveal
                style={step(1)}
              >
                The canvas writes the brief.
              </h2>
              <p className={styles.bandLead} data-reveal style={step(2)}>
                Committed blocks and connectors compile, without AI, into a deterministic set of
                Markdown files. The same sheet always produces the same brief.
              </p>
              <ul className={styles.metaList} data-reveal style={step(3)}>
                <li>
                  <span>PLAIN MARKDOWN</span>
                  Read it, diff it, paste it.
                </li>
                <li>
                  <span>NO AI</span>
                  The compiler is rules, not a model.
                </li>
                <li>
                  <span>ANY AGENT</span>
                  No plugin, no vendor lock.
                </li>
              </ul>
            </div>
            <figure className={styles.doc} data-reveal style={step(2)}>
              <div className={styles.docBar}>
                <span>AGENTS.md</span>
                <span className={styles.docTab}>tasks.md</span>
                <span className={styles.docState}>Compiled</span>
              </div>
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
                </code>
              </pre>
              <figcaption className={styles.docFoot}>
                Example output · plain Markdown
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section className={styles.section} id="commit" aria-labelledby="commit-title">
        <div className={styles.inner}>
          <div className={styles.sectionHead}>
            <p className={styles.eyebrow} data-reveal>
              / 004 — COMMIT
            </p>
            <h2
              id="commit-title"
              className={styles.sectionTitle}
              data-reveal
              style={step(1)}
            >
              Nothing is decided by accident.
            </h2>
            <p className={styles.sectionLead} data-reveal style={step(2)}>
              Line weight carries the decision, so the sheet can be read at a glance and the
              compiler knows what to trust.
            </p>
          </div>
          <div className={styles.stack}>
            {WEIGHTS.map((weight) => (
              <article className={styles.stackCard} key={weight.title}>
                <div className={styles.stackTop}>
                  <span className={styles.stackNumber}>{weight.number}</span>
                  <span
                    className={styles.stateMark}
                    data-state={weight.state}
                    aria-hidden="true"
                  />
                  <span className={styles.stackLabel}>{weight.label}</span>
                </div>
                <div>
                  <h3 className={styles.stackTitle}>{weight.title}</h3>
                  <p className={styles.stackBody}>{weight.body}</p>
                </div>
                <span className={styles.stackRule} aria-hidden="true" />
              </article>
            ))}
          </div>
          <p className={styles.commitNote}>
            Owners and editors commit. Viewers open the sheet read-only and see the same state.
          </p>
        </div>
      </section>

      <section className={styles.section} id="price" aria-labelledby="price-title">
        <div className={styles.inner}>
          <div className={styles.sectionHead}>
            <p className={styles.eyebrow} data-reveal>
              / 005 — PRICE
            </p>
            <h2 id="price-title" className={styles.sectionTitle} data-reveal style={step(1)}>
              Pay for the collaborator, not the canvas.
            </h2>
            <p className={styles.sectionLead} data-reveal style={step(2)}>
              Drawing, sharing and compiling cost nothing. Credits pay for AI actions, and the
              cost shows before every run.
            </p>
          </div>
          <div className={styles.ledgerWrap} data-reveal>
            <table className={styles.ledger}>
              <caption className={styles.srOnly}>Credit packs</caption>
              <thead>
                <tr>
                  <th scope="col">Pack</th>
                  <th scope="col">Credits</th>
                  <th scope="col">Price</th>
                  <th scope="col">
                    <span className={styles.srOnly}>Buy</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {CREDIT_PACKS.map((pack, index) => (
                  <tr key={pack.id} data-reveal style={step(index + 1)}>
                    <th scope="row">
                      <span className={styles.packName}>{pack.name}</span>
                      <span className={styles.packNote}>{pack.note}</span>
                    </th>
                    <td className={styles.numeral}>{pack.credits}</td>
                    <td className={styles.numeral}>{formatPrice(pack.amount)}</td>
                    <td className={styles.buyCell}>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => navigate("/signin?next=%2Fcredits")}
                      >
                        Buy
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className={styles.priceNotes} data-reveal style={step(2)}>
            <li>{FREE_CREDITS} credits free when you join.</li>
            <li>Credits stay on your account.</li>
            <li>Payments by Paystack.</li>
            {PRICING_IS_PROVISIONAL ? <li>Prices are provisional.</li> : null}
          </ul>
        </div>
      </section>

      <section className={styles.section} id="questions" aria-labelledby="questions-title">
        <div className={styles.inner}>
          <div className={styles.sectionHead}>
            <p className={styles.eyebrow} data-reveal>
              / 006 — QUESTIONS
            </p>
            <h2
              id="questions-title"
              className={styles.sectionTitle}
              data-reveal
              style={step(1)}
            >
              Before you open a sheet.
            </h2>
          </div>
          <div className={styles.questions}>
            {QUESTIONS.map((item, index) => (
              <details
                key={item.q}
                className={styles.question}
                data-reveal
                style={step(index)}
              >
                <summary>
                  <span className={styles.questionNumber}>
                    {String(index + 1).padStart(3, "0")}
                  </span>
                  {item.q}
                </summary>
                <p className={styles.answer}>{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.closing} aria-labelledby="closing-title">
        <div className={styles.inner}>
          <h2 id="closing-title" className={styles.closingTitle}>
            {["The plan", "draws itself."].map((line, index) => (
              <span
                key={line}
                className={styles.closingLine}
                data-reveal
                style={step(index)}
              >
                {line}
              </span>
            ))}
          </h2>
          <p className={styles.closingLead} data-reveal style={step(2)}>
            Open an empty sheet, name the system, and commit the first block. The collaborator can
            join later.
          </p>
          <div className={styles.closingActions} data-reveal style={step(3)}>
            <Button size="lg" arrow onClick={start}>
              Start sketching
            </Button>
            <Link to="/signin?next=%2F" className={styles.closingLink}>
              Sign in
            </Link>
          </div>
        </div>
      </section>

      <footer className={styles.footer}>
        <div className={styles.footerGrid}>
          <div className={styles.footerBrand}>
            <Logo variant="wordmark" size="md" />
            <p className={styles.footerLine}>
              A live planning canvas.
              <br />
              Built in Lagos.
            </p>
          </div>
          <div>
            <h3 className={styles.footerLabel}>Index</h3>
            <ul className={styles.footerList}>
              {INDEX.map((item) => (
                <li key={item.id}>
                  <a href={`#${item.id}`}>{item.label}</a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className={styles.footerLabel}>Account</h3>
            <ul className={styles.footerList}>
              <li>
                <Link to="/signin?next=%2F">Sign in</Link>
              </li>
              <li>
                <Link to="/signin?mode=create&next=%2F">Start sketching</Link>
              </li>
            </ul>
          </div>
          <div>
            <h3 className={styles.footerLabel}>Sheet</h3>
            <ul className={styles.footerList}>
              <li>Revision 001</li>
              <li>© {year} Sketchroom</li>
            </ul>
          </div>
        </div>
      </footer>
    </main>
  );
}
