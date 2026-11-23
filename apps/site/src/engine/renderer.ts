import { pointsToString, project, projectBox, type Camera } from "./projection";
import type { BlockType, SceneData } from "./types";

export type SceneState = {
  t: number; // 0 (iso) to 1 (flat)
  time: number; // elapsed time in seconds for idle animations
  queueProgress: number; // 0 (up on arm) to 1 (lowered to slab)
  queueCommitted: boolean; // false = dashed proposed, true = solid committed
  commitSettling: number; // 0 to 1 settle animation
  pulseArcs: boolean;
  hoveredBlockId: string | null;
  pointerParallax: { x: number; y: number };
  activeProposalStep?: number; // 0: None, 1: Sketch, 2: Propose, 3: Commit, 4: Export
};

export function getBlockGlyphPath(type: BlockType): string {
  switch (type) {
    case "screen":
      return "M -12 -8 h 24 c 2 0 3 1 3 3 v 12 c 0 2 -1 3 -3 3 h -24 c -2 0 -3 -1 -3 -3 v -12 c 0 -2 1 -3 3 -3 Z M -15 -3 h 30 M -11 -5.5 a 1 1 0 1 0 0.1 0 M -7 -5.5 a 1 1 0 1 0 0.1 0";
    case "api":
      return "M -5 -6 L -11 0 L -5 6 M 5 -6 L 11 0 L 5 6 M 2 -8 L -2 8";
    case "service":
      return "M 0 -11 L 10 -5 L 10 6 L 0 12 L -10 6 L -10 -5 Z M 0 -3 A 3 3 0 1 0 0.1 -3";
    case "database":
      return "M -10 -6 a 10 3.5 0 0 0 20 0 a 10 3.5 0 0 0 -20 0 M -10 -6 v 6 a 10 3.5 0 0 0 20 0 v -6 M -10 0 v 6 a 10 3.5 0 0 0 20 0 v -6";
    case "queue":
      return "M -11 -6 h 22 v 3 h -22 Z M -11 -1 h 22 v 3 h -22 Z M -11 4 h 22 v 3 h -22 Z";
    case "external":
      return "M -11 -7 h 22 c 1 0 2 1 2 2 v 10 c 0 1 -1 2 -2 2 h -22 c -1 0 -2 -1 -2 -2 v -10 c 0 -1 1 -2 2 -2 Z M -13 -5 L 0 4 L 13 -5";
  }
}

/**
 * Renders the full scene to static SVG markup.
 * Used for SSR, static stills, and test assertions.
 */
export function renderSceneToSVG(scene: SceneData, state: SceneState): string {
  const camera: Camera = {
    cx: scene.viewBox.w / 2 + state.pointerParallax.x * 20,
    cy: scene.viewBox.h / 2 + state.pointerParallax.y * 15,
    scale: 1,
  };

  const t = Math.max(0, Math.min(1, state.t));

  // 1. Slab
  const slabBox = {
    x: 0,
    y: 0,
    z: 0,
    w: scene.slab.w,
    d: scene.slab.d,
    h: scene.slab.h,
  };
  const slabProj = projectBox(slabBox, t, camera);

  // Slab grid points
  const gridDots: string[] = [];
  const startX = -scene.slab.w / 2 + 30;
  const stepX = (scene.slab.w - 60) / (scene.slab.gridCols - 1);
  const startY = -scene.slab.d / 2 + 30;
  const stepY = (scene.slab.d - 60) / (scene.slab.gridRows - 1);

  for (let c = 0; c < scene.slab.gridCols; c += 1) {
    for (let r = 0; r < scene.slab.gridRows; r += 1) {
      const gp = project(
        { x: startX + c * stepX, y: startY + r * stepY, z: scene.slab.h },
        t,
        camera
      );
      gridDots.push(
        `<circle cx="${gp.x.toFixed(1)}" cy="${gp.y.toFixed(1)}" r="1" fill="var(--guide)" opacity="${(0.6 * (1 - t * 0.2)).toFixed(2)}" />`
      );
    }
  }

  // 2. Pipes
  const pipesMarkup = scene.pipes
    .map((pipe) => {
      const isProposed =
        pipe.status === "proposed" && !state.queueCommitted;
      const pts = pipe.points.map((pt) => project(pt, t, camera));
      if (pts.length < 2) return "";
      const d = pts
        .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
        .join(" ");

      const midPt = pts[Math.floor(pts.length / 2)];
      const startPt = pts[0];
      const endPt = pts[pts.length - 1];

      return `
      <g id="${pipe.id}" class="scene-pipe" data-status="${isProposed ? "proposed" : "committed"}">
        <path d="${d}" fill="none" stroke="var(--ink)" stroke-width="1.25"
          stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"
          ${isProposed ? 'stroke-dasharray="3 4"' : ""} />
        <circle cx="${startPt.x.toFixed(1)}" cy="${startPt.y.toFixed(1)}" r="2.5" fill="var(--surface)" stroke="var(--ink)" stroke-width="1.25" vector-effect="non-scaling-stroke" />
        <circle cx="${endPt.x.toFixed(1)}" cy="${endPt.y.toFixed(1)}" r="2.5" fill="var(--surface)" stroke="var(--ink)" stroke-width="1.25" vector-effect="non-scaling-stroke" />
        <g transform="translate(${midPt.x.toFixed(1)}, ${midPt.y.toFixed(1)})">
          <rect x="-18" y="-9" width="36" height="18" rx="9" fill="var(--surface)" stroke="var(--hair)" stroke-width="1" vector-effect="non-scaling-stroke" />
          <text text-anchor="middle" dominant-baseline="central" fill="var(--ink-2)" font-family="var(--font-mono)" font-size="9" letter-spacing="0.08em">${pipe.label}</text>
        </g>
      </g>`;
    })
    .join("\n");

  // 3. Blocks
  const blocksMarkup = scene.blocks
    .map((block) => {
      const isQueue = block.id === "block-queue-ghost";
      const isCommitted = isQueue ? state.queueCommitted : block.status === "committed";
      const isHovered = state.hoveredBlockId === block.id;
      const hoverLift = isHovered ? 8 : 0;

      // When queue is lowering on arm:
      let effectiveZ = block.z;
      if (isQueue && !state.queueCommitted) {
        effectiveZ = block.z + (1 - state.queueProgress) * 70;
      }

      // Commit settle offset (120ms offset settle)
      let settleY = 0;
      if (isQueue && state.commitSettling > 0) {
        settleY = Math.sin(state.commitSettling * Math.PI) * 2;
      }

      const boxProj = projectBox(
        { ...block, z: effectiveZ },
        t,
        camera,
        hoverLift
      );

      const topPoints = pointsToString(boxProj.top);
      const leftPoints = pointsToString(boxProj.left);
      const rightPoints = pointsToString(boxProj.right);

      const centerProj = project(
        {
          x: block.x,
          y: block.y,
          z: effectiveZ + block.h + hoverLift,
        },
        t,
        camera
      );

      const glyphPath = getBlockGlyphPath(block.type);

      // Dash style for proposed
      const isDashed = !isCommitted;
      const strokeDash = isDashed ? 'stroke-dasharray="3 4"' : "";
      const fillTop = isDashed ? "none" : "var(--fill-1)";
      const fillLeft = isDashed ? "none" : "var(--fill-2)";
      const fillRight = isDashed ? "none" : "var(--fill-3)";

      // Flat product card representation (crossfaded as t -> 1)
      const flatOpacity = Math.max(0, (t - 0.25) / 0.75);

      return `
      <g id="${block.id}" class="scene-block" data-status="${isCommitted ? "committed" : "proposed"}" data-type="${block.type}" transform="translate(0, ${settleY.toFixed(1)})">
        <!-- 3D Isometric faces -->
        <g class="block-iso" opacity="${(1 - flatOpacity * 0.95).toFixed(2)}">
          <polygon id="${block.id}-left" points="${leftPoints}" fill="${fillLeft}" stroke="var(--ink)" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" ${strokeDash} />
          <polygon id="${block.id}-right" points="${rightPoints}" fill="${fillRight}" stroke="var(--ink)" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" ${strokeDash} />
          <polygon id="${block.id}-top" points="${topPoints}" fill="${fillTop}" stroke="var(--ink)" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" ${strokeDash} />
        </g>

        <!-- Flat top-down node (appears as t -> 1) -->
        <g id="flat-${block.id}" class="block-flat" opacity="${flatOpacity.toFixed(2)}" pointer-events="${t > 0.5 ? "auto" : "none"}">
          <rect x="${boxProj.flatRect.x.toFixed(1)}" y="${boxProj.flatRect.y.toFixed(1)}" width="${boxProj.flatRect.w.toFixed(1)}" height="${boxProj.flatRect.h.toFixed(1)}" rx="8" fill="var(--surface)" stroke="var(--ink)" stroke-width="${isDashed ? 1 : 1.25}" ${strokeDash} />
          <g transform="translate(${(boxProj.flatRect.x + 12).toFixed(1)}, ${(boxProj.flatRect.y + 18).toFixed(1)})">
            <text fill="var(--ink)" font-family="var(--font-sans)" font-size="12" font-weight="500">${block.name}</text>
            <text y="14" fill="var(--ink-2)" font-family="var(--font-mono)" font-size="9" letter-spacing="0.08em" text-transform="uppercase">${block.type} · ${isCommitted ? "committed" : "proposed"}</text>
          </g>
        </g>

        <!-- Block Glyph on Top Face -->
        <g id="${block.id}-glyph" class="block-glyph" transform="translate(${centerProj.x.toFixed(1)}, ${centerProj.y.toFixed(1)}) scale(${(1 - t * 0.35).toFixed(2)})" opacity="${(0.9 * (1 - flatOpacity)).toFixed(2)}">
          <path d="${glyphPath}" fill="none" stroke="var(--ink)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" />
        </g>
      </g>`;
    })
    .join("\n");

  // 4. Placement Arm
  const arm = scene.arm;
  const armOpacity = Math.max(0, (1 - state.queueProgress * 0.95) * (1 - t));
  const armBase = project(arm.base, t, camera);
  const armShoulder = project(arm.shoulder, t, camera);
  const armElbow = project(arm.elbow, t, camera);
  const wristZ = arm.wrist.z - state.queueProgress * 30;
  const armWrist = project({ ...arm.wrist, z: wristZ }, t, camera);
  const dropTip = project(
    {
      x: arm.wrist.x,
      y: arm.wrist.y,
      z: wristZ - 36,
    },
    t,
    camera
  );

  const armMarkup = `
  <g id="arm" class="scene-arm" opacity="${armOpacity.toFixed(2)}">
    <!-- Base pillar -->
    <line x1="${armBase.x.toFixed(1)}" y1="${armBase.y.toFixed(1)}" x2="${armShoulder.x.toFixed(1)}" y2="${armShoulder.y.toFixed(1)}" stroke="var(--ink)" stroke-width="4" stroke-linecap="round" vector-effect="non-scaling-stroke" />
    <circle cx="${armShoulder.x.toFixed(1)}" cy="${armShoulder.y.toFixed(1)}" r="5" fill="var(--surface)" stroke="var(--ink)" stroke-width="2" vector-effect="non-scaling-stroke" />
    <!-- Boom segment -->
    <line x1="${armShoulder.x.toFixed(1)}" y1="${armShoulder.y.toFixed(1)}" x2="${armElbow.x.toFixed(1)}" y2="${armElbow.y.toFixed(1)}" stroke="var(--ink)" stroke-width="3" stroke-linecap="round" vector-effect="non-scaling-stroke" />
    <circle cx="${armElbow.x.toFixed(1)}" cy="${armElbow.y.toFixed(1)}" r="4" fill="var(--surface)" stroke="var(--ink)" stroke-width="2" vector-effect="non-scaling-stroke" />
    <!-- Forearm segment -->
    <line x1="${armElbow.x.toFixed(1)}" y1="${armElbow.y.toFixed(1)}" x2="${armWrist.x.toFixed(1)}" y2="${armWrist.y.toFixed(1)}" stroke="var(--ink)" stroke-width="2.5" stroke-linecap="round" vector-effect="non-scaling-stroke" />
    <circle cx="${armWrist.x.toFixed(1)}" cy="${armWrist.y.toFixed(1)}" r="3.5" fill="var(--surface)" stroke="var(--ink)" stroke-width="1.5" vector-effect="non-scaling-stroke" />
    <!-- Vertical drop rod -->
    <line x1="${armWrist.x.toFixed(1)}" y1="${armWrist.y.toFixed(1)}" x2="${dropTip.x.toFixed(1)}" y2="${dropTip.y.toFixed(1)}" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="2 3" vector-effect="non-scaling-stroke" />
    <!-- Gripper head -->
    <path d="M ${dropTip.x - 7} ${dropTip.y} L ${dropTip.x} ${dropTip.y + 4} L ${dropTip.x + 7} ${dropTip.y}" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" />
  </g>`;

  // 5. Cursors with signal arcs
  const cursorsMarkup = scene.cursors
    .map((cursor, idx) => {
      // Idle drift
      const driftX = Math.sin(state.time * 1.2 + idx * 2) * 6;
      const driftY = Math.cos(state.time * 0.9 + idx * 1.5) * 4;
      const cp = project(
        {
          x: cursor.x + driftX,
          y: cursor.y + driftY,
          z: cursor.z,
        },
        t,
        camera
      );

      const pulseScale = state.pulseArcs ? 1 + (Math.sin(state.time * 3) + 1) * 0.15 : 1;

      return `
      <g id="${cursor.id}" class="scene-cursor" transform="translate(${cp.x.toFixed(1)}, ${cp.y.toFixed(1)})">
        <!-- Concentric signal arcs ")))" -->
        <g id="${cursor.id}-arcs" class="signal-arcs" transform="scale(${pulseScale.toFixed(2)})">
          <path id="arcs-1" d="M 6 -3 A 6 6 0 0 1 6 5" fill="none" stroke="var(--ink)" stroke-width="1.25" stroke-linecap="round" vector-effect="non-scaling-stroke" />
          <path id="arcs-2" d="M 10 -6 A 11 11 0 0 1 10 9" fill="none" stroke="var(--ink)" stroke-width="1.25" stroke-linecap="round" opacity="0.6" vector-effect="non-scaling-stroke" />
          <path id="arcs-3" d="M 14 -9 A 16 16 0 0 1 14 13" fill="none" stroke="var(--ink)" stroke-width="1.25" stroke-linecap="round" opacity="0.3" vector-effect="non-scaling-stroke" />
        </g>
        <!-- Pointer: spearhead, tip on the target -->
        <path d="M 0 0 L 11.6 6.1 L 6.3 8 L 3.7 13.3 Z" fill="var(--ink)" stroke="var(--surface)" stroke-width="1" stroke-linejoin="round" vector-effect="non-scaling-stroke" />
        <!-- Name tag -->
        <g transform="translate(14, 12)">
          <rect x="0" y="0" width="${cursor.name.length * 8 + 14}" height="18" rx="9" fill="var(--ink)" />
          <text x="${(cursor.name.length * 8 + 14) / 2}" y="9" text-anchor="middle" dominant-baseline="central" fill="var(--surface)" font-family="var(--font-mono)" font-size="9" letter-spacing="0.08em">${cursor.name}</text>
        </g>
      </g>`;
    })
    .join("\n");

  // 6. Callout tags
  const tagsMarkup = scene.tags
    .map((tag) => {
      // Find target block or cursor
      const targetBlock = scene.blocks.find((b) => b.id === tag.targetId);
      const targetCursor = scene.cursors.find((c) => c.id === tag.targetId);
      const basePt = targetBlock
        ? { x: targetBlock.x, y: targetBlock.y, z: targetBlock.z + targetBlock.h }
        : targetCursor
          ? { x: targetCursor.x, y: targetCursor.y, z: targetCursor.z }
          : { x: 0, y: 0, z: 20 };

      const anchor = project(basePt, t, camera);
      const labelPt = project(
        {
          x: basePt.x + tag.offset.x,
          y: basePt.y + tag.offset.y,
          z: basePt.z + tag.offset.z,
        },
        t,
        camera
      );

      return `
      <g id="${tag.id}" class="scene-tag">
        <circle cx="${anchor.x.toFixed(1)}" cy="${anchor.y.toFixed(1)}" r="2.5" fill="var(--ink)" />
        <line x1="${anchor.x.toFixed(1)}" y1="${anchor.y.toFixed(1)}" x2="${labelPt.x.toFixed(1)}" y2="${labelPt.y.toFixed(1)}" stroke="var(--ink-2)" stroke-width="1" stroke-dasharray="2 3" vector-effect="non-scaling-stroke" />
        <g transform="translate(${labelPt.x.toFixed(1)}, ${labelPt.y.toFixed(1)})">
          <rect x="-4" y="-10" width="${tag.text.length * 7 + 16}" height="20" rx="4" fill="var(--surface)" stroke="var(--hair-strong)" stroke-width="1" stroke-dasharray="2 2" vector-effect="non-scaling-stroke" />
          <text x="${(tag.text.length * 7 + 8) / 2}" y="0" text-anchor="middle" dominant-baseline="central" fill="var(--ink)" font-family="var(--font-mono)" font-size="10" letter-spacing="0.06em">${tag.text}</text>
        </g>
      </g>`;
    })
    .join("\n");

  return `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${scene.viewBox.w} ${scene.viewBox.h}" class="scene-canvas" style="width: 100%; height: auto; overflow: visible;">
    <defs>
      <filter id="scene-shadow" x="-10%" y="-10%" width="120%" height="130%">
        <feDropShadow dx="0" dy="16" stdDeviation="24" flood-color="var(--ink)" flood-opacity="0.08" />
      </filter>
    </defs>

    <!-- Slab -->
    <g id="slab" filter="url(#scene-shadow)">
      <polygon id="slab-left" points="${pointsToString(slabProj.left)}" fill="var(--fill-3)" stroke="var(--hair)" stroke-width="1" vector-effect="non-scaling-stroke" />
      <polygon id="slab-right" points="${pointsToString(slabProj.right)}" fill="var(--fill-4)" stroke="var(--hair)" stroke-width="1" vector-effect="non-scaling-stroke" />
      <polygon id="slab-top" points="${pointsToString(slabProj.top)}" fill="var(--surface)" stroke="var(--hair)" stroke-width="1" vector-effect="non-scaling-stroke" />
    </g>

    <!-- Grid on slab -->
    <g id="grid" pointer-events="none">
      ${gridDots.join("\n")}
    </g>

    <!-- Connectors / Pipes -->
    <g id="pipes">
      ${pipesMarkup}
    </g>

    <!-- Architecture Blocks -->
    <g id="blocks">
      ${blocksMarkup}
    </g>

    <!-- Placement Arm -->
    ${armMarkup}

    <!-- Cursors & Arcs -->
    <g id="cursors">
      ${cursorsMarkup}
    </g>

    <!-- Callout Tags -->
    <g id="tags">
      ${tagsMarkup}
    </g>
  </svg>`;
}
