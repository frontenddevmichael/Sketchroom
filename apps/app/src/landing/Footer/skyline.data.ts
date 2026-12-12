/** Single source of truth for the footer scene geometry (SVG user units, 1440x260 box). */
export const VB_W = 1440;
export const VB_H = 260;
export const CELL_W = 60;
export const CELL_H = 40;
export const GAP = 2;

export type Placed = { col: number; row: number; len: number };
export type Box = { x: number; y: number; w: number; h: number };

/** Hand-placed so every container rests on the ones below it. Do not randomise. row 0 = bottom. */
export const CONTAINERS: Placed[] = [
  { col: 0, row: 0, len: 2 }, { col: 2, row: 0, len: 3 }, { col: 5, row: 0, len: 3 },
  { col: 8, row: 0, len: 2 }, { col: 10, row: 0, len: 3 }, { col: 13, row: 0, len: 2 },
  { col: 15, row: 0, len: 3 }, { col: 18, row: 0, len: 2 }, { col: 20, row: 0, len: 4 },
  { col: 1, row: 1, len: 3 }, { col: 4, row: 1, len: 2 }, { col: 6, row: 1, len: 3 },
  { col: 10, row: 1, len: 2 }, { col: 13, row: 1, len: 3 }, { col: 17, row: 1, len: 2 },
  { col: 20, row: 1, len: 3 },
  { col: 2, row: 2, len: 3 }, { col: 6, row: 2, len: 2 }, { col: 13, row: 2, len: 2 },
  { col: 17, row: 2, len: 2 }, { col: 21, row: 2, len: 2 },
  { col: 3, row: 3, len: 2 }, { col: 14, row: 3, len: 1 }, { col: 21, row: 3, len: 1 },
  { col: 3, row: 4, len: 2 },
];

export const boxFor = (c: Placed): Box => ({
  x: c.col * CELL_W + GAP / 2,
  y: VB_H - (c.row + 1) * CELL_H + GAP / 2,
  w: c.len * CELL_W - GAP,
  h: CELL_H - GAP,
});

/** Slot 1: Ada sketches it, the crane fills it, then ships it. Slot 2: proposed by the copilot, rejected by Ada. */
export const SLOT_1 = boxFor({ col: 6, row: 3, len: 2 }); // 361,101
export const SLOT_2 = boxFor({ col: 10, row: 2, len: 2 }); // 601,141

/** Crane geometry. Hook drop = distance from carry height to slot 1's top. */
export const HOOK_DROP = 51;
export const TROLLEY_HOME_X = 1180; // where the trolley idles, right side
export const TROLLEY_SLOT_X = SLOT_1.x + SLOT_1.w / 2; // 420, trolley rest x in the SVG
export const TROLLEY_HOME = TROLLEY_HOME_X - TROLLEY_SLOT_X; // translateX offset to idle spot (760)
export const TROLLEY_EXIT = 1100; // translateX offset that is fully off-canvas

/** The cube that peeks from the gap on top of row 0. */
export const CUBE = { x: 12.5 * CELL_W, baseY: VB_H - CELL_H, size: 24 };

/** Loop length in seconds. Every keyframe in the CSS is a percentage of this. */
export const LOOP_SECONDS = 26;
/** Wordmark letter hop starts when the shipped container leaves (percent of loop) and ripples across. */
export const HOP_START = 62;
export const HOP_STEP = 1.8;
