import styles from "./landing.module.css";

/**
 * Section eyebrow: a numbered mono chip. One component so every band speaks
 * with the same voice and the dot stays a dot.
 */
export function Eyebrow({
  number,
  label,
  tone = "paper",
}: {
  number?: string;
  label: string;
  tone?: "paper" | "ink";
}) {
  return (
    <p className={tone === "ink" ? styles.bandChip : styles.chip} data-reveal>
      <span className={styles.chipDot} aria-hidden="true" />
      {number ? `${number} · ` : null}
      {label}
    </p>
  );
}

/**
 * The small proof inside each process row: a fragment of the real sheet at that
 * step, not an icon. Decoration with a claim in it, so it stays aria-hidden and
 * the row's text carries the meaning.
 */
export function StepVignette({ kind }: { kind: "sketch" | "propose" | "commit" | "compile" }) {
  if (kind === "compile") {
    return (
      <div className={styles.vignette} aria-hidden="true">
        <div className={styles.vFile}>
          <span className={styles.vFileBar}>AGENTS.md</span>
          <span className={styles.vLine} style={{ width: "70%" }} />
          <span className={styles.vLine} style={{ width: "88%" }} />
          <span className={styles.vLine} style={{ width: "54%" }} />
          <span className={styles.vCaret} />
        </div>
      </div>
    );
  }

  if (kind === "commit") {
    return (
      <div className={styles.vignette} aria-hidden="true">
        <div className={styles.vStack}>
          <div className={styles.vBlock} data-state="solid">
            <span className={styles.vKind}>QUEUE</span>
            <span className={styles.vName}>jobs</span>
          </div>
          <span className={styles.vStamp}>
            <svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor">
              <path d="M2 6.5 4.8 9 10 3.5" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            COMMITTED
          </span>
        </div>
      </div>
    );
  }

  const dashed = kind === "propose";
  return (
    <div className={styles.vignette} aria-hidden="true">
      <div className={styles.vStack}>
        <div className={styles.vRow}>
          <div className={styles.vBlock} data-state="solid">
            <span className={styles.vKind}>{dashed ? "API" : "SERVICE"}</span>
            <span className={styles.vName}>{dashed ? "billing" : "gateway"}</span>
          </div>
          <span className={styles.vWire} data-state={dashed ? "ghost" : "solid"} />
          <div className={styles.vBlock} data-state={dashed ? "ghost" : "solid"}>
            <span className={styles.vKind}>{dashed ? "QUEUE" : "API"}</span>
            <span className={styles.vName}>{dashed ? "jobs" : "billing"}</span>
          </div>
        </div>
        <span className={styles.vTag} data-state={dashed ? "ghost" : "solid"}>
          {dashed ? "PROPOSED · 2 CR" : "CALLS"}
        </span>
      </div>
    </div>
  );
}
