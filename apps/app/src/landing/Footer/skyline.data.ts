/**
 * Single source of truth for the footer's shipping yard.
 *
 * One story, two compositions. Every distance the animation needs is derived
 * here and handed to CSS as a custom property, so the keyframes hold no
 * coordinates and the phone scene reuses the desktop choreography verbatim.
 *
 * Grammar: a dashed box is proposed, a solid box is committed, a filled box is
 * the thing we chose. The yard is still; only the crate that changes state moves.
 *
 * The story happens along the top course, where the silhouette is legible: the
 * top course carries three notches — the slot, the copilot's proposal, the bay —
 * and the crane moves the crate along them instead of through the wall.
 */

export type Placed = {
  col: number;
  row: number;
  len: number;
  /** SR number, printed only near the story. The rest of the yard stays quiet. */
  label?: string;
  /** Plain side: no ribs, so the wall does not read as a barcode. */
  plain?: boolean;
};

export type Box = { x: number; y: number; w: number; h: number };

export type Layout = {
  id: "wide" | "compact";
  /** viewBox */
  w: number;
  h: number;
  cellW: number;
  cellH: number;
  gap: number;
  /** height of the crane rail above the yard */
  beamY: number;
  /** row 0 is the quay; every box below rests on the course underneath it */
  containers: Placed[];
  /** where Ada sketches, the crane picks up, and the spec is born */
  slot: Placed;
  /** the copilot's proposal, crossed out by Ada: a notch that stays empty */
  proposal: Placed;
  /** the bay, directly over the call to action */
  bay: Placed;
  /** the logo cube, standing on the course named by `row` */
  cube: { col: number; row: number; size: number };
  /** x the trolley idles at, off to the right */
  parkX: number;
  /** how far the hook lifts the crate clear of the wall */
  lift: number;
};

const WIDE: Layout = {
  id: "wide",
  w: 1440,
  h: 300,
  cellW: 60,
  cellH: 40,
  gap: 2,
  beamY: 34,
  slot: { col: 3, row: 2, len: 2 },
  proposal: { col: 7, row: 2, len: 2 },
  bay: { col: 11, row: 2, len: 2 },
  cube: { col: 16, row: 2, size: 26 },
  parkX: 1252,
  lift: 70,
  containers: [
    // the quay: continuous, so the wall reads as a wall
    { col: 0, row: 0, len: 5, label: "SR-001" },
    { col: 5, row: 0, len: 4 },
    { col: 9, row: 0, len: 5, plain: true },
    { col: 14, row: 0, len: 4, label: "SR-014" },
    { col: 18, row: 0, len: 6 },
    // first course, seams deliberately out of step with the quay
    { col: 0, row: 1, len: 3 },
    { col: 3, row: 1, len: 3 },
    { col: 6, row: 1, len: 5, plain: true },
    { col: 11, row: 1, len: 4 },
    { col: 15, row: 1, len: 5, label: "SR-021" },
    { col: 20, row: 1, len: 4 },
    // top course: a notch for the slot, a notch for the proposal, a notch for the bay
    { col: 0, row: 2, len: 3 },
    { col: 5, row: 2, len: 2 },
    { col: 9, row: 2, len: 2, plain: true },
    { col: 13, row: 2, len: 4 },
    { col: 17, row: 2, len: 4 },
    { col: 21, row: 2, len: 3, plain: true },
    // towers, kept clear of the crane's run between the slot and the bay
    { col: 0, row: 3, len: 2 },
    { col: 13, row: 3, len: 3 },
    { col: 17, row: 3, len: 2 },
    { col: 20, row: 3, len: 3 },
    { col: 0, row: 4, len: 1 },
    { col: 13, row: 4, len: 2 },
    { col: 21, row: 4, len: 2 },
  ],
};

const COMPACT: Layout = {
  id: "compact",
  w: 400,
  h: 240,
  cellW: 50,
  cellH: 36,
  gap: 2,
  beamY: 26,
  slot: { col: 1, row: 2, len: 2 },
  proposal: { col: 5, row: 2, len: 1 },
  bay: { col: 6, row: 2, len: 2 },
  cube: { col: 0, row: 2, size: 18 },
  parkX: 372,
  lift: 40,
  containers: [
    { col: 0, row: 0, len: 2, label: "SR-001" },
    { col: 2, row: 0, len: 2 },
    { col: 4, row: 0, len: 4, plain: true },
    { col: 0, row: 1, len: 2 },
    { col: 2, row: 1, len: 3 },
    { col: 5, row: 1, len: 3, plain: true },
    { col: 0, row: 2, len: 1 },
  ],
};

export const LAYOUTS = { wide: WIDE, compact: COMPACT } as const;

export function boxFor(l: Layout, p: Placed): Box {
  return {
    x: p.col * l.cellW + l.gap / 2,
    y: l.h - (p.row + 1) * l.cellH + l.gap / 2,
    w: p.len * l.cellW - l.gap,
    h: l.cellH - l.gap,
  };
}

export function cubeBox(l: Layout) {
  const baseY = l.h - (l.cube.row + 1) * l.cellH;
  return { x: l.cube.col * l.cellW + l.cellW / 2, baseY, size: l.cube.size };
}

/** Everything the crane needs, in scene units and relative to its rail. */
export function crane(l: Layout) {
  const slot = boxFor(l, l.slot);
  const bay = boxFor(l, l.bay);
  const centre = slot.x + slot.w / 2;
  const carryTop = slot.y - l.lift;
  return {
    slot,
    bay,
    /** trolley track, in scene units */
    x: centre,
    /** translateX while parked */
    park: l.parkX - centre,
    /** translateX over the bay */
    ship: bay.x + bay.w / 2 - centre,
    /** hook bar and crate top, relative to the rail */
    barY: carryTop - 8 - l.beamY,
    crateY: carryTop - l.beamY,
    /** how far the hook lowers to lift the crate out of its slot */
    drop: l.lift,
    /** how far it lowers to set the crate in the bay */
    dropBay: l.lift,
  };
}

/** The loop. Every keyframe percentage in Footer.module.css is a fraction of this. */
export const LOOP_SECONDS = 11;

/**
 * Caption beats. The windows mirror the keyframes in Footer.module.css; keep the
 * two in step when retiming the loop.
 */
export const BEATS = [
  { at: 0, text: "Ada sketches the slot." },
  { at: 16, text: "The copilot proposes. Ada rejects." },
  { at: 34, text: "Ada commits. The ink goes solid." },
  { at: 70, text: "Shipped to the ask below." },
] as const;
