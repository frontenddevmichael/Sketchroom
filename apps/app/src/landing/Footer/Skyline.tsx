import type { CSSProperties, RefObject } from "react";
import styles from "./Footer.module.css";
import { CONTAINERS, CELL_H, CUBE, GAP, SLOT_1, SLOT_2, VB_H, VB_W, boxFor, type Box } from "./skyline.data";

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");
const BOX_ID = "sr-container";
const pad = (n: number) => String(n).padStart(3, "0");
const S = styles;

function Slot({ b, className, ...rest }: { b: Box; className: string } & Record<string, unknown>) {
  return <rect className={className} x={b.x} y={b.y} width={b.w} height={b.h} rx={2} {...rest} />;
}

const DRAW = { pathLength: 1, strokeDasharray: "1 1", strokeDashoffset: 1 } as const;

function Cursor({ cls, tag, text, name, w }: { cls: string; tag: string; text: string; name: string; w: number }) {
  return (
    <g className={cx(cls, S.anim, S.ghost)}>
      <polygon className={S.arrow} points="0,0 0,17 4.5,13 7.5,20 10.5,18.5 7.5,12 13,12" />
      <rect className={tag} x={14} y={16} width={w} height={18} rx={9} />
      <text className={cx(S.tm, text)} x={14 + w / 2} y={29} textAnchor="middle">{name}</text>
    </g>
  );
}

function Bubble({ cls, x, y, w, children }: { cls: string; x: number; y: number; w: number; children: string }) {
  return (
    <g className={cx(S.bub, S.anim, S.ghost, cls)} style={{ "--bx": `${x}px`, "--by": `${y}px` } as CSSProperties}>
      <rect className={S.bubble} width={w} height={24} rx={12} />
      <text className={cx(S.tm, S.bubbleText)} x={w / 2} y={16} textAnchor="middle">{children}</text>
    </g>
  );
}

export function Skyline({ svgRef }: { svgRef: RefObject<SVGSVGElement | null> }) {
  const k = CUBE.size * 0.866;
  const s = CUBE.size;
  const hex = `0,${-s} ${k},${-s / 2} ${k},${s / 2} 0,${s} ${-k},${s / 2} ${-k},${-s / 2}`;

  return (
    <svg ref={svgRef} className={S.skyline} viewBox={`0 0 ${VB_W} ${VB_H}`} preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
      <defs>
        <g id={BOX_ID}>
          <rect className={S.steel} width={118} height={38} rx={2} />
          {Array.from({ length: 8 }, (_, i) => (
            <line key={i} className={S.rib} x1={12 + i * 13.5} x2={12 + i * 13.5} y1={6} y2={32} />
          ))}
          {[0, 112].flatMap((x) => [0, 32].map((y) => <rect key={`${x}${y}`} className={S.casting} x={x} y={y} width={6} height={6} />))}
          <text className={S.label} x={14} y={23}>SR-026</text>
        </g>
      </defs>

      {/* gantry frame */}
      <g className={S.frame}>
        <line x1={6} y1={14} x2={6} y2={VB_H} />
        <line x1={VB_W - 6} y1={14} x2={VB_W - 6} y2={VB_H} />
        <line x1={0} y1={14} x2={VB_W} y2={14} className={S.beam} />
      </g>

      {/* static stack */}
      {CONTAINERS.map((c, n) => {
        const b = boxFor(c);
        const ribs = Math.floor(b.w / 14);
        return (
          <g key={n}>
            <rect className={S.steel} x={b.x} y={b.y} width={b.w} height={b.h} rx={2} />
            {Array.from({ length: ribs }, (_, i) => {
              const rx = b.x + 10 + i * ((b.w - 20) / Math.max(ribs - 1, 1));
              return <line key={i} className={S.rib} x1={rx} x2={rx} y1={b.y + 6} y2={b.y + b.h - 6} />;
            })}
            {[b.x, b.x + b.w - 6].flatMap((x) =>
              [b.y, b.y + b.h - 6].map((y) => <rect key={`${x}${y}`} className={S.casting} x={x} y={y} width={6} height={6} />),
            )}
            <text className={S.label} x={b.x + 12} y={b.y + b.h / 2 + 3}>SR-{pad(n + 1)}</text>
            {n % 4 === 1 && (
              <circle
                className={S.led}
                cx={b.x + b.w - 16}
                cy={b.y + b.h / 2}
                r={2}
                style={{ animationDelay: `${-n * 0.31}s`, animationDuration: `${1.2 + (n % 5) * 0.35}s` }}
              />
            )}
          </g>
        );
      })}

      {/* slot 1: sketch -> proposed -> committed -> shipped */}
      <Slot b={SLOT_1} className={cx(S.dash, S.anim, S.ghost, S.d1)} />
      <text className={cx(S.dashLabel, S.anim, S.ghost, S.d1)} x={SLOT_1.x + SLOT_1.w / 2} y={SLOT_1.y + 23} textAnchor="middle">PROPOSED</text>
      <Slot b={SLOT_1} className={cx(S.pen, S.anim, S.ghost, S.p1)} {...DRAW} />
      {/* slot 2: proposed by the copilot, crossed out by Ada */}
      <Slot b={SLOT_2} className={cx(S.pen, S.anim, S.ghost, S.p2)} {...DRAW} />
      <Slot b={SLOT_2} className={cx(S.dash, S.anim, S.ghost, S.d2)} />
      <line className={cx(S.xl, S.anim, S.ghost, S.x1)} {...DRAW} x1={SLOT_2.x} y1={SLOT_2.y} x2={SLOT_2.x + SLOT_2.w} y2={SLOT_2.y + SLOT_2.h} />
      <line className={cx(S.xl, S.anim, S.ghost, S.x2)} {...DRAW} x1={SLOT_2.x + SLOT_2.w} y1={SLOT_2.y} x2={SLOT_2.x} y2={SLOT_2.y + SLOT_2.h} />
      <use className={cx(S.landed, S.anim, S.fb)} href={`#${BOX_ID}`} x={SLOT_1.x} y={SLOT_1.y} />
      <Slot b={SLOT_1} className={cx(S.ring, S.anim, S.fc, S.ghost)} />

      {/* the cube */}
      <g transform={`translate(${CUBE.x} ${CUBE.baseY - s})`}>
        <g className={cx(S.peek, S.anim, S.fb)}>
          <polygon className={S.cubeBody} points={hex} />
          <polyline className={S.cubeEdge} points={`${-k},${-s / 2} 0,0 ${k},${-s / 2}`} />
          <line className={S.cubeEdge} x1={0} y1={0} x2={0} y2={s} strokeDasharray="3 3" />
          {[-7, 7].map((ex) => (
            <g key={ex} transform={`translate(${ex} 6)`}>
              <g className={cx(S.blink, S.anim, S.fc)}>
                <circle className={S.eye} r={4.5} />
                <circle className={S.pupil} r={2} />
              </g>
            </g>
          ))}
          <g transform="translate(26 -30)">
            <g className={cx(S.bangG, S.anim, S.fb, S.ghost)}>
              <rect className={S.bang} x={-3} y={-16} width={6} height={14} rx={3} />
              <circle className={S.bang} cy={5} r={3.3} />
            </g>
          </g>
        </g>
      </g>

      {/* drone */}
      <g className={cx(S.droneG, S.anim)}>
        <g className={S.dbob}>
          <rect className={S.droneBody} x={-11} y={-4} width={22} height={8} rx={4} />
          <line className={S.rotor} x1={-15} y1={-8} x2={-3} y2={-8} />
          <line className={S.rotor} x1={3} y1={-8} x2={15} y2={-8} />
          <circle className={S.droneEye} cx={4} cy={0} r={1.6} />
        </g>
      </g>

      {/* crane */}
      <g className={cx(S.trolley, S.anim)}>
        <rect className={S.tb} x={402} y={6} width={36} height={16} rx={3} />
        <g className={cx(S.hook, S.anim)}>
          <line className={S.cable} x1={420} x2={420} y1={-400} y2={44} />
          <rect className={S.tb} x={392} y={44} width={56} height={6} rx={2} />
          <use className={cx(S.hanging, S.anim)} href={`#${BOX_ID}`} x={SLOT_1.x} y={50} />
        </g>
      </g>

      <Cursor cls={S.ada1 ?? ""} tag={S.tag ?? ""} text={S.tagText ?? ""} name="Ada" w={38} />
      <Cursor cls={S.ada2 ?? ""} tag={S.tag ?? ""} text={S.tagText ?? ""} name="Ada" w={38} />
      <Cursor cls={S.copi ?? ""} tag={S.tagAi ?? ""} text={S.tagAiText ?? ""} name="copilot" w={58} />
      <Bubble cls={S.b1 ?? ""} x={432} y={52} w={76}>fits here</Bubble>
      <Bubble cls={S.b2 ?? ""} x={600} y={104} w={84}>and here?</Bubble>
      <Bubble cls={S.b3 ?? ""} x={590} y={80} w={40}>ok</Bubble>
    </svg>
  );
}

export { GAP, CELL_H };
