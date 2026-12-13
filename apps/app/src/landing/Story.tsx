import { useLayoutEffect, useRef } from "react";
import { SPEAR_PATH } from "../room/pointer/spear";
import styles from "./Story.module.css";

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const ease = (value: number) => 1 - Math.pow(1 - clamp(value), 3);

const CHAPTERS = [
  { num: "01", title: "Draw", line: "Blocks and wires, drawn by hand." },
  { num: "02", title: "Propose", line: "The missing piece arrives in dashes." },
  { num: "03", title: "Commit", line: "A person accepts it. Dashes turn to ink." },
  { num: "04", title: "Compile", line: "The sheet becomes a brief." },
] as const;

const DOC_LINES = [
  "## Services",
  "- gateway — routes requests",
  "- billing api — charges cards",
  "",
  "## Data",
  "- postgres — the ledger",
];

/**
 * The canvas film: one sheet, four states, driven by scroll. A single rAF loop
 * writes `--draw-a`, `--draw-b`, `--draw-c`, `--queue`, `--commit` and `--spec`
 * (0-1) on the section, so the wire draws itself, a dashed proposal arrives,
 * settles into ink, and the brief takes the stage. No React re-render per
 * frame. Reduced motion shows the end state with the whole story readable.
 *
 * Two scenes share one story: a wide sheet for desks, a portrait sheet for
 * phones, where the same four blocks stack in one column.
 */
export function Story() {
  const rootRef = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      root.dataset.chapter = "3";
      return;
    }

    let frame = 0;

    const paint = () => {
      frame = 0;
      const box = root.getBoundingClientRect();
      const span = root.offsetHeight - window.innerHeight;
      const progress = span > 0 ? clamp(-box.top / span) : 0;
      const seg = (from: number, to: number) => ease((progress - from) / (to - from));

      root.style.setProperty("--draw-a", seg(0.02, 0.08).toFixed(3));
      root.style.setProperty("--draw-b", seg(0.06, 0.12).toFixed(3));
      root.style.setProperty("--draw-c", seg(0.1, 0.17).toFixed(3));
      root.style.setProperty("--queue", seg(0.24, 0.34).toFixed(3));
      root.style.setProperty("--commit", seg(0.5, 0.58).toFixed(3));
      root.style.setProperty("--spec", seg(0.76, 0.9).toFixed(3));

      const chapter = progress < 0.25 ? 0 : progress < 0.5 ? 1 : progress < 0.75 ? 2 : 3;
      root.dataset.chapter = String(chapter);
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };

    paint();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <section
      id="method"
      className={styles.story}
      ref={rootRef}
      data-chapter="0"
      aria-labelledby="method-title"
    >
      <div className={styles.sticky}>
        <div className={styles.head}>
          <h2 id="method-title" className={styles.title}>
            How a sketch <span className={styles.mute}>becomes a brief.</span>
          </h2>
          <p className={styles.hint} aria-hidden="true">
            SCROLL TO MOVE THE WIRE
          </p>
        </div>

        <div className={styles.frame}>
          <div className={styles.rails} aria-hidden="true">
            <span>SHEET 001 · ONE WIRE</span>
            <span className={styles.count}> / 04</span>
          </div>

          <div className={styles.canvas}>
            <svg
              className={styles.scene}
              data-layout="wide"
              viewBox="0 70 760 360"
              role="img"
              aria-label="A planning sheet. Gateway calls billing api, which writes to postgres and emits jobs. The jobs queue arrives proposed in dashes, is committed in solid ink, then the sheet compiles into AGENTS.md."
            >
              <g className={styles.drawing}>
                <Wire
                  d="M190 150 H280"
                  wire="a"
                  label="calls"
                  from={[190, 150]}
                  to={[280, 150]}
                  x={199}
                  y={141}
                  width={60}
                />
                <Wire
                  d="M430 150 H540"
                  wire="b"
                  label="writes"
                  from={[430, 150]}
                  to={[540, 150]}
                  x={449}
                  y={141}
                  width={72}
                />
                <Wire
                  d="M355 190 V300"
                  wire="c"
                  label="emits"
                  from={[355, 190]}
                  to={[355, 300]}
                  x={361}
                  y={236}
                  width={62}
                />

                <g className={styles.block} data-block="a">
                  <rect x="40" y="110" width="150" height="80" rx="8" />
                  <text className={styles.kind} x="56" y="134">
                    SERVICE
                  </text>
                  <text className={styles.name} x="56" y="163">
                    gateway
                  </text>
                </g>

                <g className={styles.block} data-block="b">
                  <rect x="280" y="110" width="150" height="80" rx="8" />
                  <text className={styles.kind} x="296" y="134">
                    API
                  </text>
                  <text className={styles.name} x="296" y="163">
                    billing api
                  </text>
                </g>

                <g className={styles.block} data-block="c">
                  <rect x="540" y="110" width="150" height="80" rx="8" />
                  <text className={styles.kind} x="556" y="134">
                    DATABASE
                  </text>
                  <text className={styles.name} x="556" y="163">
                    postgres
                  </text>
                </g>

                <g className={styles.queue}>
                  <g className={styles.ghost}>
                    <rect x="280" y="300" width="150" height="80" rx="8" />
                    <text className={styles.kind} x="296" y="324">
                      QUEUE
                    </text>
                    <text className={styles.name} x="296" y="353">
                      jobs
                    </text>
                  </g>
                  <g className={styles.solid}>
                    <rect x="280" y="300" width="150" height="80" rx="8" />
                    <text className={styles.kind} x="296" y="324">
                      QUEUE
                    </text>
                    <text className={styles.name} x="296" y="353">
                      jobs
                    </text>
                  </g>
                  <g className={styles.tagGhost}>
                    <rect x="296" y="388" width="66" height="16" rx="8" />
                    <text x="329" y="400" textAnchor="middle">
                      PROPOSED
                    </text>
                  </g>
                  <g className={styles.tagSolid}>
                    <rect x="296" y="388" width="74" height="16" rx="8" />
                    <text x="333" y="400" textAnchor="middle">
                      COMMITTED
                    </text>
                  </g>
                </g>

                <g className={styles.cursorYou} transform="translate(196 226)">
                  <path d={SPEAR_PATH} />
                  <rect x="14" y="6" width="34" height="18" rx="9" />
                  <text x="31" y="18.5" textAnchor="middle">
                    YOU
                  </text>
                </g>

                <g className={styles.cursorGuest} transform="translate(452 330)">
                  <path d={SPEAR_PATH} />
                  <rect x="14" y="6" width="52" height="18" rx="9" />
                  <text x="40" y="18.5" textAnchor="middle">
                    AMARA
                  </text>
                </g>
              </g>

              <Brief x={180} y={86} width={400} height={288} />
            </svg>

            <svg
              className={styles.scene}
              data-layout="portrait"
              viewBox="0 8 316 548"
              role="img"
              aria-label="A planning sheet. Gateway calls billing api, which emits jobs. The jobs queue arrives proposed in dashes, is committed in solid ink, then the sheet compiles into AGENTS.md."
            >
              <g className={styles.drawing}>
                <Wire
                  d="M210 100 V148"
                  wire="a"
                  label="calls"
                  from={[210, 100]}
                  to={[210, 148]}
                  x={218}
                  y={115}
                  width={60}
                />
                <Wire
                  d="M210 224 V272"
                  wire="b"
                  label="emits"
                  from={[210, 224]}
                  to={[210, 272]}
                  x={218}
                  y={239}
                  width={62}
                />
                <Wire
                  d="M210 348 V396"
                  wire="c"
                  label="writes"
                  from={[210, 348]}
                  to={[210, 396]}
                  x={218}
                  y={363}
                  width={72}
                />

                <g className={styles.block} data-block="a">
                  <rect x="40" y="24" width="170" height="76" rx="8" />
                  <text className={styles.kind} x="56" y="48">
                    SERVICE
                  </text>
                  <text className={styles.name} x="56" y="76">
                    gateway
                  </text>
                </g>

                <g className={styles.block} data-block="b">
                  <rect x="40" y="148" width="170" height="76" rx="8" />
                  <text className={styles.kind} x="56" y="172">
                    API
                  </text>
                  <text className={styles.name} x="56" y="200">
                    billing api
                  </text>
                </g>

                <g className={styles.queue}>
                  <g className={styles.ghost}>
                    <rect x="40" y="272" width="170" height="76" rx="8" />
                    <text className={styles.kind} x="56" y="296">
                      QUEUE
                    </text>
                    <text className={styles.name} x="56" y="324">
                      jobs
                    </text>
                  </g>
                  <g className={styles.solid}>
                    <rect x="40" y="272" width="170" height="76" rx="8" />
                    <text className={styles.kind} x="56" y="296">
                      QUEUE
                    </text>
                    <text className={styles.name} x="56" y="324">
                      jobs
                    </text>
                  </g>
                  <g className={styles.tagGhost}>
                    <rect x="56" y="356" width="66" height="16" rx="8" />
                    <text x="89" y="368" textAnchor="middle">
                      PROPOSED
                    </text>
                  </g>
                  <g className={styles.tagSolid}>
                    <rect x="56" y="356" width="74" height="16" rx="8" />
                    <text x="93" y="368" textAnchor="middle">
                      COMMITTED
                    </text>
                  </g>
                </g>

                <g className={styles.block} data-block="c">
                  <rect x="40" y="396" width="170" height="76" rx="8" />
                  <text className={styles.kind} x="56" y="420">
                    DATABASE
                  </text>
                  <text className={styles.name} x="56" y="448">
                    postgres
                  </text>
                </g>

                <g className={styles.cursorYou} transform="translate(232 206)">
                  <path d={SPEAR_PATH} />
                  <rect x="14" y="6" width="34" height="18" rx="9" />
                  <text x="31" y="18.5" textAnchor="middle">
                    YOU
                  </text>
                </g>

                <g className={styles.cursorGuest} transform="translate(238 306)">
                  <path d={SPEAR_PATH} />
                  <rect x="14" y="6" width="52" height="18" rx="9" />
                  <text x="40" y="18.5" textAnchor="middle">
                    AMARA
                  </text>
                </g>
              </g>

              <Brief x={30} y={96} width={340} height={372} />
            </svg>
          </div>

          <div className={styles.foot}>
            <ol className={styles.chapters} aria-label="The four states">
              {CHAPTERS.map((chapter) => (
                <li key={chapter.num}>
                  <span className={styles.chapterNum} aria-hidden="true">
                    {chapter.num}
                  </span>
                  <span className={styles.chapterTitle}>{chapter.title}</span>
                  <span className={styles.chapterLine}>{chapter.line}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}

function Wire({
  d,
  wire,
  label,
  from,
  to,
  x,
  y,
  width,
}: {
  d: string;
  wire: "a" | "b" | "c";
  label: string;
  from: [number, number];
  to: [number, number];
  x: number;
  y: number;
  width: number;
}) {
  return (
    <g className={styles.wire} data-wire={wire}>
      <path d={d} pathLength={1} />
      <circle cx={from[0]} cy={from[1]} r={3} />
      <circle cx={to[0]} cy={to[1]} r={3} />
      <g className={styles.pill}>
        <rect x={x} y={y} width={width} height={18} rx={9} />
        <text x={x + width / 2} y={y + 13} textAnchor="middle">
          {label}
        </text>
      </g>
    </g>
  );
}

/** The compiled brief: one card, a header rule, six lines, a stamp. */
function Brief({
  x,
  y,
  width,
  height,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
}) {
  return (
    <g className={styles.doc}>
      <rect x={x} y={y} width={width} height={height} rx="12" />
      <text className={styles.docBar} x={x + 24} y={y + 32}>
        AGENTS.md
      </text>
      <line x1={x} y1={y + 46} x2={x + width} y2={y + 46} />
      {DOC_LINES.map((line, index) => (
        <text
          key={`${index}-${line}`}
          className={styles.docLine}
          x={x + 24}
          y={y + 78 + index * 26}
        >
          {line || "\u00A0"}
        </text>
      ))}
      <g className={styles.stamp}>
        <rect x={x + width - 110} y={y + height - 40} width="86" height="20" rx="10" />
        <text x={x + width - 67} y={y + height - 26} textAnchor="middle">
          COMPILED
        </text>
      </g>
    </g>
  );
}
