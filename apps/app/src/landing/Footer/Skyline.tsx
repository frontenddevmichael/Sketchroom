import type { CSSProperties, RefObject } from "react";
import styles from "./Footer.module.css";
import { boxFor, crane, cubeBox, type Box, type Layout, type Placed } from "./skyline.data";

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");
const S = styles;
const DRAW = { pathLength: 1, strokeDasharray: "1 1", strokeDashoffset: 1 } as const;

/** SR number carried by the crate that changes state, and by nothing else. */
const CRATE_LABEL = "SR-026";

function ribsFor(b: Box) {
  return Math.max(3, Math.floor(b.w / 15));
}

function Plate({ b, label, plain }: { b: Box; label?: string; plain?: boolean }) {
  const ribs = ribsFor(b);
  return (
    <>
      <rect className={S.steel} x={b.x} y={b.y} width={b.w} height={b.h} rx={2} />
      {plain
        ? null
        : Array.from({ length: ribs }, (_, i) => {
            const x = b.x + 8 + i * ((b.w - 16) / Math.max(ribs - 1, 1));
            return <line key={i} className={S.rib} x1={x} x2={x} y1={b.y + 6} y2={b.y + b.h - 6} />;
          })}
      <line className={S.lip} x1={b.x + 4} x2={b.x + b.w - 4} y1={b.y + 3.5} y2={b.y + 3.5} />
      {[b.x + 1, b.x + b.w - 6].flatMap((x) =>
        [b.y + 1, b.y + b.h - 6].map((y) => (
          <rect key={`${x}-${y}`} className={S.casting} x={x} y={y} width={5} height={5} />
        )),
      )}
      {label ? (
        <text className={S.label} x={b.x + 9} y={b.y + b.h / 2 + 3}>
          {label}
        </text>
      ) : null}
    </>
  );
}

/** The reusable crate: drawn once at the slot's size, then moved by <use>. */
function CrateDef({ b, id }: { b: Box; id: string }) {
  const ribs = ribsFor(b);
  return (
    <g id={id}>
      <rect className={S.steel} width={b.w} height={b.h} rx={2} />
      {Array.from({ length: ribs }, (_, i) => {
        const x = 8 + i * ((b.w - 16) / Math.max(ribs - 1, 1));
        return <line key={i} className={S.rib} x1={x} x2={x} y1={6} y2={b.h - 6} />;
      })}
      <line className={S.lip} x1={4} x2={b.w - 4} y1={3.5} y2={3.5} />
      {[1, b.w - 6].flatMap((x) =>
        [1, b.h - 6].map((y) => <rect key={`${x}-${y}`} className={S.casting} x={x} y={y} width={5} height={5} />),
      )}
      <text className={S.label} x={9} y={b.h / 2 + 3}>
        {CRATE_LABEL}
      </text>
    </g>
  );
}

function Cursor({ cls, ai, name, w }: { cls: string | undefined; ai?: boolean; name: string; w: number }) {
  return (
    <g className={cx(S.cursor, S.anim, S.ghost, cls)}>
      <polygon className={S.arrow} points="0,0 0,17 4.5,13 7.5,20 10.5,18.5 7.5,12 13,12" />
      <rect className={ai ? S.tagAi : S.tag} x={14} y={16} width={w} height={18} rx={9} />
      <text className={cx(S.tm, ai ? S.tagAiText : S.tagText)} x={14 + w / 2} y={29} textAnchor="middle">
        {name}
      </text>
    </g>
  );
}

type Props = {
  layout: Layout;
  id: string;
  svgRef: RefObject<SVGSVGElement | null>;
  className?: string;
  /** optional camera crop [x, y, w, h]; the animation geometry is unchanged */
  view?: readonly [number, number, number, number];
};

export function Skyline({ layout: l, id, svgRef, className, view }: Props) {
  const c = crane(l);
  const cb = cubeBox(l);
  const [vx, vy, vw, vh] = view ?? [0, 0, l.w, l.h];
  const { slot, bay } = c;
  const proposal = boxFor(l, l.proposal);
  const boxId = `sr-crate-${id}`;
  const cubeTop = cb.baseY - cb.size;
  const k = cb.size * 0.866;
  const s = cb.size;
  const hex = `0,${-s} ${k},${-s / 2} ${k},${s / 2} 0,${s} ${-k},${s / 2} ${-k},${-s / 2}`;

  const vars = {
    "--s1x": `${slot.x}px`,
    "--s1y": `${slot.y}px`,
    "--s1w": `${slot.w}px`,
    "--s1h": `${slot.h}px`,
    "--s2x": `${proposal.x}px`,
    "--s2y": `${proposal.y}px`,
    "--s2w": `${proposal.w}px`,
    "--s2h": `${proposal.h}px`,
    "--bx": `${bay.x}px`,
    "--by": `${bay.y}px`,
    "--bw": `${bay.w}px`,
    "--bh": `${bay.h}px`,
    "--park": `${c.park}px`,
    "--ship": `${c.ship}px`,
    "--drop": `${c.drop}px`,
    "--dropBay": `${c.dropBay}px`,
  } as CSSProperties;

  return (
    <svg
      ref={svgRef}
      className={cx(S.skyline, className)}
      style={vars}
      viewBox={`${vx} ${vy} ${vw} ${vh}`}
      preserveAspectRatio="xMidYMax meet"
      aria-hidden="true"
      focusable="false"
      data-scene=""
      data-vbx={vx}
      data-vby={vy}
      data-vbw={vw}
      data-vbh={vh}
      data-eye-x={cb.x}
      data-eye-y={cubeTop + 6}
    >
      <defs>
        <CrateDef b={slot} id={boxId} />
      </defs>

      {/* crane rail: the scene's top rule */}
      <line className={S.beam} x1={0} y1={l.beamY} x2={l.w} y2={l.beamY} />

      {/* the yard: still, so the one moving crate has somewhere to be seen */}
      {l.containers.map((p: Placed) => (
        <Plate key={`${p.col}-${p.row}`} b={boxFor(l, p)} label={p.label} plain={p.plain} />
      ))}

      {/* the slot, drawn then committed */}
      <rect className={cx(S.dash, S.anim, S.ghost, S.slotDash)} x={slot.x} y={slot.y} width={slot.w} height={slot.h} />
      <rect className={cx(S.pen, S.anim, S.ghost, S.pen1)} {...DRAW} x={slot.x} y={slot.y} width={slot.w} height={slot.h} />
      <use className={cx(S.landed, S.anim)} href={`#${boxId}`} x={slot.x} y={slot.y} />
      <rect className={cx(S.ring, S.anim, S.ghost, S.ring1)} x={slot.x} y={slot.y} width={slot.w} height={slot.h} />

      {/* the copilot's proposal, rejected */}
      <rect className={cx(S.pen, S.anim, S.ghost, S.pen2)} {...DRAW} x={proposal.x} y={proposal.y} width={proposal.w} height={proposal.h} />
      <rect className={cx(S.dash, S.anim, S.ghost, S.propDash)} x={proposal.x} y={proposal.y} width={proposal.w} height={proposal.h} />
      <line className={cx(S.xl, S.anim, S.ghost, S.x1)} {...DRAW} x1={proposal.x} y1={proposal.y} x2={proposal.x + proposal.w} y2={proposal.y + proposal.h} />
      <line className={cx(S.xl, S.anim, S.ghost, S.x2)} {...DRAW} x1={proposal.x + proposal.w} y1={proposal.y} x2={proposal.x} y2={proposal.y + proposal.h} />

      {/* the bay, waiting for the crate that ships */}
      <rect className={cx(S.pad, S.anim, S.ghost, S.pad1)} x={bay.x} y={bay.y} width={bay.w} height={bay.h} />
      <use className={cx(S.shipped, S.anim)} href={`#${boxId}`} x={bay.x} y={bay.y} />

      {/* the cube peeks over the wall */}
      <g transform={`translate(${cb.x} ${cubeTop})`}>
        <polygon className={S.cubeBody} points={hex} />
        <polyline className={S.cubeEdge} points={`${-k},${-s / 2} 0,0 ${k},${-s / 2}`} />
        <line className={S.cubeEdge} x1={0} y1={0} x2={0} y2={s} strokeDasharray="3 3" />
        {[-7, 7].map((ex) => (
          <g key={ex} transform={`translate(${ex} 6)`}>
            <circle className={S.eye} r={4.5} />
            <circle className={S.pupil} r={2} />
          </g>
        ))}
      </g>

      {/* crane */}
      <g transform={`translate(${c.x} ${l.beamY})`}>
        <g className={cx(S.trolley, S.anim)}>
          <rect className={S.tb} x={-18} y={-8} width={36} height={16} rx={3} />
          <g className={cx(S.hook, S.anim)}>
            <line className={S.cableHalo} x1={0} x2={0} y1={6} y2={c.barY} />
            <line className={S.cable} x1={0} x2={0} y1={6} y2={c.barY} />
            <rect className={S.tbBar} x={-24} y={c.barY} width={48} height={6} rx={2} />
            <g className={cx(S.hanging, S.anim)}>
              <rect className={S.halo} x={-slot.w / 2 - 3} y={c.crateY - 3} width={slot.w + 6} height={slot.h + 6} rx={3} />
              <use href={`#${boxId}`} x={-slot.w / 2} y={c.crateY} />
            </g>
          </g>
        </g>
      </g>

      <Cursor cls={S.ada1} name="Ada" w={38} />
      <Cursor cls={S.ada2} name="Ada" w={38} />
      <Cursor cls={S.copi} ai name="copilot" w={58} />
    </svg>
  );
}
