import { describe, expect, it } from "vitest";
import { freeSlot, type Box } from "./placement";

const size = { width: 200, height: 96 };
const gap = 24;
const area: Box = { x: 0, y: 96, width: 1200, height: 600 };

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

describe("freeSlot", () => {
  it("returns an 8px-aligned slot inside the area when nothing is taken", () => {
    const slot = freeSlot([], area, size, gap);
    expect(slot.x % 8).toBe(0);
    expect(slot.y % 8).toBe(0);
    expect(slot.x).toBeGreaterThanOrEqual(area.x);
    expect(slot.y).toBeGreaterThanOrEqual(area.y);
    expect(slot.x + size.width).toBeLessThanOrEqual(area.x + area.width);
    expect(slot.y + size.height).toBeLessThanOrEqual(area.y + area.height);
  });

  it("steps aside for an obstacle sitting on the centre", () => {
    const centre = freeSlot([], area, size, gap);
    const taken: Box = { ...centre, ...size };
    const slot = freeSlot([taken], area, size, gap);
    expect(overlaps({ ...slot, ...size }, taken)).toBe(false);
    expect(slot).not.toEqual(centre);
  });

  it("keeps the requested gap between neighbours", () => {
    const first = freeSlot([], area, size, gap);
    const second = freeSlot([{ ...first, ...size }], area, size, gap);
    const a = { ...first, ...size };
    const b = { ...second, ...size };
    const clearX = a.x + a.width + gap <= b.x || b.x + b.width + gap <= a.x;
    const clearY = a.y + a.height + gap <= b.y || b.y + b.height + gap <= a.y;
    expect(clearX || clearY).toBe(true);
  });

  it("never lands on any taken box, even when the centre is crowded", () => {
    const taken: Box[] = [];
    for (let i = 0; i < 12; i++) {
      const slot = freeSlot(taken, area, size, gap);
      taken.push({ ...slot, ...size });
    }
    const final = freeSlot(taken, area, size, gap);
    for (const box of taken) {
      expect(overlaps({ ...final, ...size }, box)).toBe(false);
    }
  });

  it("is deterministic", () => {
    const taken: Box[] = [{ x: 400, y: 300, width: 200, height: 96 }];
    expect(freeSlot(taken, area, size, gap)).toEqual(freeSlot(taken, area, size, gap));
  });

  it("falls back below everything when the area is walled off", () => {
    // Wide enough to swallow every ring the search walks (40 × 224px steps).
    const wall: Box = { x: -20000, y: -20000, width: 40000, height: 40000 };
    const slot = freeSlot([wall], area, size, gap);
    const box = { ...slot, ...size };
    expect(overlaps(box, wall)).toBe(false);
    expect(box.y).toBeGreaterThan(wall.y + wall.height);
  });
});
