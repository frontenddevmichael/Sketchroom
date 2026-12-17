/**
 * Where the next element lands. Slots walk outward from the centre of the
 * visible area on an 8px grid and keep `gap` clear of everything already on
 * the canvas, so a new block or note is always on screen and never on top of
 * an existing element — regardless of how many were added before a reload.
 */

export type Box = { x: number; y: number; width: number; height: number };
export type Slot = { x: number; y: number };

const ALIGN = 8;
/** Rings to search before parking below everything; ~9k px of canvas. */
const MAX_RING = 40;

/** Closer than `gap` on both axes counts as a collision. */
function tooClose(a: Box, b: Box, gap: number): boolean {
  return (
    a.x < b.x + b.width + gap &&
    a.x + a.width + gap > b.x &&
    a.y < b.y + b.height + gap &&
    a.y + a.height + gap > b.y
  );
}

const align = (value: number) => Math.round(value / ALIGN) * ALIGN;

/**
 * The first free slot on a grid expanding from the centre of `area`.
 * Deterministic: the same inputs always return the same slot.
 */
export function freeSlot(
  taken: readonly Box[],
  area: Box,
  size: { width: number; height: number },
  gap: number,
): Slot {
  const stepX = size.width + gap;
  const stepY = size.height + gap;
  const centreX = area.x + area.width / 2 - size.width / 2;
  const centreY = area.y + area.height / 2 - size.height / 2;

  for (let ring = 0; ring <= MAX_RING; ring++) {
    for (let dy = -ring; dy <= ring; dy++) {
      for (let dx = -ring; dx <= ring; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue;
        const slot = { x: align(centreX + dx * stepX), y: align(centreY + dy * stepY) };
        const box = { ...slot, ...size };
        if (!taken.some((other) => tooClose(box, other, gap))) return slot;
      }
    }
  }

  // The whole neighbourhood is walled off: park below the lowest box.
  const bottom = taken.reduce((max, box) => Math.max(max, box.y + box.height), area.y);
  return { x: align(centreX), y: align(bottom + gap) };
}
