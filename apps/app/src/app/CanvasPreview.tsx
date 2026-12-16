import type { BlockType } from "@sketchroom/spec";
import styles from "./canvas-preview.module.css";

export type PreviewBlock = {
  x: number;
  y: number;
  w: number;
  h: number;
  type: BlockType;
  name: string;
  status: "committed" | "proposed";
};

export type PreviewLink = {
  points: [number, number][];
  status: "committed" | "proposed";
};

export type PreviewScene = { blocks: PreviewBlock[]; links: PreviewLink[] };

const PAD = 18;
const BLOCK_R = 10;
const INSET = 12;

/** Bounds of the whole scene, so any room fits the card without a camera. */
function bounds(scene: PreviewScene) {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const block of scene.blocks) {
    xs.push(block.x, block.x + block.w);
    ys.push(block.y, block.y + block.h);
  }
  for (const link of scene.links) {
    for (const [x, y] of link.points) {
      xs.push(x);
      ys.push(y);
    }
  }
  if (xs.length === 0) return { x: 0, y: 0, w: 160, h: 96 };
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  return {
    x: minX,
    y: minY,
    w: Math.max(1, Math.max(...xs) - minX),
    h: Math.max(1, Math.max(...ys) - minY),
  };
}

/** A thumb-sized glyph per block type: shape says type before a word is read. */
function TypeMark({ type, x, y, size }: { type: BlockType; x: number; y: number; size: number }) {
  const common = {
    fill: "none",
    stroke: "var(--ink-3)",
    strokeWidth: 1.2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    vectorEffect: "non-scaling-stroke" as const,
  };
  const mid = size / 2;
  return (
    <g transform={`translate(${x} ${y})`} {...common}>
      {type === "database" ? (
        <>
          <ellipse cx={mid} cy={size * 0.22} rx={mid} ry={size * 0.16} />
          <path d={`M0 ${size * 0.22}V${size * 0.78}M${size} ${size * 0.22}V${size * 0.78}`} />
          <ellipse cx={mid} cy={size * 0.78} rx={mid} ry={size * 0.16} />
        </>
      ) : type === "screen" ? (
        <>
          <rect x={0} y={size * 0.12} width={size} height={size * 0.58} rx={size * 0.1} />
          <path d={`M${size * 0.36} ${size * 0.86}H${size * 0.64}`} />
        </>
      ) : type === "api" ? (
        <>
          <path d={`M${size * 0.34} ${size * 0.24}L${size * 0.1} ${mid}L${size * 0.34} ${size * 0.76}`} />
          <path d={`M${size * 0.66} ${size * 0.24}L${size * 0.9} ${mid}L${size * 0.66} ${size * 0.76}`} />
        </>
      ) : type === "queue" ? (
        <>
          <path d={`M${size * 0.16} ${size * 0.24}H${size}M${size * 0.16} ${mid}H${size}M${size * 0.16} ${size * 0.76}H${size}`} />
          <circle cx={size * 0.04} cy={size * 0.24} r={size * 0.05} fill="var(--ink-3)" stroke="none" />
          <circle cx={size * 0.04} cy={mid} r={size * 0.05} fill="var(--ink-3)" stroke="none" />
          <circle cx={size * 0.04} cy={size * 0.76} r={size * 0.05} fill="var(--ink-3)" stroke="none" />
        </>
      ) : type === "external" ? (
        <>
          <circle cx={mid} cy={mid} r={size * 0.42} />
          <path d={`M${size * 0.36} ${size * 0.64}L${size * 0.68} ${size * 0.32}`} />
          <path d={`M${size * 0.44} ${size * 0.32}H${size * 0.68}V${size * 0.56}`} />
        </>
      ) : (
        <>
          <rect x={size * 0.1} y={size * 0.1} width={size * 0.8} height={size * 0.8} rx={size * 0.22} />
          <circle cx={mid} cy={mid} r={size * 0.12} fill="var(--ink-3)" stroke="none" />
        </>
      )}
    </g>
  );
}

function linkPath(points: [number, number][]) {
  return points.map(([x, y], index) => `${index === 0 ? "M" : "L"}${x} ${y}`).join(" ");
}

function trimmed(value: string, max: number) {
  return value.length > max ? `${value.slice(0, max - 1).trimEnd()}…` : value;
}

/**
 * Draws a scene in the canvas grammar: solid = committed, dashed = proposed,
 * ring terminals on connectors, type glyphs on blocks. Sized by viewBox, so the
 * same vector serves a 96px tile and a retina card. Pure geometry in, no data
 * fetch (see `api.elements.previews` for the source).
 */
export function CanvasPreview({ scene, blank = false }: { scene: PreviewScene; blank?: boolean }) {
  const box = bounds(scene);
  const viewBox = `${box.x - PAD} ${box.y - PAD} ${box.w + PAD * 2} ${box.h + PAD * 2}`;
  const empty = scene.blocks.length === 0 && scene.links.length === 0;

  return (
    <svg
      viewBox={viewBox}
      preserveAspectRatio="xMidYMid meet"
      className={styles.scene}
      aria-hidden="true"
      focusable="false"
    >
      {empty ? (
        <g>
          <rect
            x={box.x + 34}
            y={box.y + 16}
            width={92}
            height={64}
            rx={10}
            className={styles.ghostBlock}
            strokeDasharray="3 4"
          />
          {blank ? (
            <path
              d={`M${box.x + 72} ${box.y + 48}H${box.x + 88}M${box.x + 80} ${box.y + 40}V${box.y + 56}`}
              className={styles.ghostMark}
            />
          ) : (
            <circle cx={box.x + 80} cy={box.y + 48} r={1.8} fill="var(--ink-3)" />
          )}
        </g>
      ) : null}

      <g className={styles.links}>
        {scene.links.map((link, index) => {
          const start = link.points[0];
          const end = link.points[link.points.length - 1];
          return (
            <g key={`link-${index}`}>
              <path
                d={linkPath(link.points)}
                className={styles.link}
                strokeDasharray={link.status === "proposed" ? "3 4" : undefined}
              />
              {start ? <circle cx={start[0]} cy={start[1]} r={3} className={styles.terminal} /> : null}
              {end ? <circle cx={end[0]} cy={end[1]} r={3} className={styles.terminal} /> : null}
            </g>
          );
        })}
      </g>

      {scene.blocks.map((block, index) => {
        const name = trimmed(block.name, 40);
        const glyph = Math.min(block.h * 0.2, 16);
        const fonts = Math.max(block.h * 0.1, 7);
        const nameSize = Math.max(block.h * 0.17, 9);
        return (
          <g key={`block-${index}`}>
            <rect
              x={block.x}
              y={block.y}
              width={block.w}
              height={block.h}
              rx={BLOCK_R}
              className={styles.block}
              strokeDasharray={block.status === "proposed" ? "3 4" : undefined}
            />
            <TypeMark type={block.type} x={block.x + INSET} y={block.y + INSET} size={glyph} />
            <text
              x={block.x + INSET + glyph + 6}
              y={block.y + INSET + glyph * 0.72}
              className={styles.typeLabel}
              fontSize={fonts}
            >
              {block.type}
            </text>
            <text
              x={block.x + INSET}
              y={block.y + block.h - INSET - 2}
              className={styles.blockName}
              fontSize={nameSize}
            >
              {name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
