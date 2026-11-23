import { describe, expect, it } from "vitest";
import { project, projectBox } from "../projection";
import { renderSceneToSVG } from "../renderer";
import { createDefaultScene } from "../scene";

describe("Projection engine", () => {
  const camera = { cx: 400, cy: 300, scale: 1 };

  it("produces true 30-degree isometric projection at t = 0", () => {
    const origin = project({ x: 0, y: 0, z: 0 }, 0, camera);
    expect(origin.x).toBeCloseTo(400, 1);
    expect(origin.y).toBeCloseTo(300, 1);

    // X axis step: (100, 0, 0)
    const xStep = project({ x: 100, y: 0, z: 0 }, 0, camera);
    const dx = xStep.x - origin.x;
    const dy = xStep.y - origin.y;
    expect(dx).toBeGreaterThan(0);
    expect(dy).toBeGreaterThan(0);
    expect(dy / dx).toBeCloseTo(1 / Math.sqrt(3), 2);

    // Y axis step: (0, 100, 0)
    const yStep = project({ x: 0, y: 100, z: 0 }, 0, camera);
    const ydx = yStep.x - origin.x;
    const ydy = yStep.y - origin.y;
    expect(ydx).toBeLessThan(0);
    expect(ydy).toBeGreaterThan(0);
    expect(ydy / ydx).toBeCloseTo(-1 / Math.sqrt(3), 2);

    // Z axis step: (0, 0, 100) -> straight UP
    const zStep = project({ x: 0, y: 0, z: 100 }, 0, camera);
    expect(zStep.x).toBeCloseTo(origin.x, 1);
    expect(zStep.y).toBeLessThan(origin.y);
  });

  it("produces flat 2D top-down projection at t = 1 with zero height effect", () => {
    const origin = project({ x: 0, y: 0, z: 0 }, 1, camera);
    expect(origin.x).toBe(400);
    expect(origin.y).toBe(300);

    const xStep = project({ x: 100, y: 0, z: 0 }, 1, camera);
    expect(xStep.x).toBe(500);
    expect(xStep.y).toBe(300);

    const yStep = project({ x: 0, y: 100, z: 0 }, 1, camera);
    expect(yStep.x).toBe(400);
    expect(yStep.y).toBe(400);

    const zStep = project({ x: 50, y: 50, z: 100 }, 1, camera);
    const noZStep = project({ x: 50, y: 50, z: 0 }, 1, camera);
    expect(zStep.x).toBe(noZStep.x);
    expect(zStep.y).toBe(noZStep.y);
  });

  it("collapses extruded cube sides to zero height when t = 1", () => {
    const box = { x: 0, y: 0, z: 0, w: 60, d: 40, h: 30 };
    const isoResult = projectBox(box, 0, camera);
    const leftHeightIso = Math.abs(isoResult.left[2].y - isoResult.left[1].y);
    expect(leftHeightIso).toBeGreaterThan(5);

    const flatResult = projectBox(box, 1, camera);
    const leftHeightFlat = Math.abs(flatResult.left[2].y - flatResult.left[1].y);
    expect(leftHeightFlat).toBeCloseTo(0, 1);
  });

  it("creates scene containing all required blocks, pipes, arm, and cursors", () => {
    const scene = createDefaultScene();
    expect(scene.blocks).toHaveLength(6);
    const ids = scene.blocks.map((b) => b.id);
    expect(ids).toContain("block-web");
    expect(ids).toContain("block-api");
    expect(ids).toContain("block-payments");
    expect(ids).toContain("block-db");
    expect(ids).toContain("block-queue-ghost");
    expect(ids).toContain("block-email");

    const queue = scene.blocks.find((b) => b.id === "block-queue-ghost");
    expect(queue?.status).toBe("proposed");

    expect(scene.pipes.length).toBeGreaterThanOrEqual(4);
    expect(scene.cursors.map((c) => c.name)).toEqual(["Ada", "Tunde"]);
    expect(scene.tags.length).toBeGreaterThanOrEqual(2);
    expect(scene.arm.holdingBlockId).toBe("block-queue-ghost");
  });

  it("renders SVG with all required element IDs per spec section 8", () => {
    const scene = createDefaultScene();
    const svg = renderSceneToSVG(scene, {
      t: 0,
      time: 0,
      queueProgress: 1,
      queueCommitted: false,
      commitSettling: 0,
      pulseArcs: true,
      hoveredBlockId: null,
      pointerParallax: { x: 0, y: 0 },
    });

    // Required section 8 IDs:
    expect(svg).toContain('id="slab"');
    expect(svg).toContain('id="grid"');
    expect(svg).toContain('id="arm"');
    expect(svg).toContain('id="cursor-ada"');
    expect(svg).toContain('id="cursor-tunde"');
    expect(svg).toContain('id="arcs-1"');
    expect(svg).toContain('id="tag-live"');
    expect(svg).toContain('id="tag-proposed"');
    expect(svg).toContain('id="block-web"');
    expect(svg).toContain('id="block-api"');
    expect(svg).toContain('id="block-payments"');
    expect(svg).toContain('id="block-db"');
    expect(svg).toContain('id="block-email"');
    expect(svg).toContain('id="block-queue-ghost"');
    expect(svg).toContain('id="flat-block-web"');
    expect(svg).toContain('id="pipe-web-api"');
  });
});
