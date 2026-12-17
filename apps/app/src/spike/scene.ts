import { convertToExcalidrawElements, FONT_FAMILY } from "@excalidraw/excalidraw";
import type { ExcalidrawElementSkeleton } from "@excalidraw/excalidraw/data/transform";
import type { OrderedExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import { revise } from "./mutate";
import type { BlockType, Relation, SrData } from "@sketchroom/spec";

/**
 * Spike scene.
 *
 * Line weight is state: a committed block is a solid 1.25 stroke, a proposed
 * block is a dashed 1px ghost. The card itself (type tile, name, responsibility)
 * is drawn in `BlockLayer`, because the engine's canvas can only paint one
 * typographic style per text element and paints multi-element selections in a
 * fixed blue, which the monochrome system forbids. The engine element stays as
 * the transparent, selectable body: one element, so selection is ink, and the
 * geometry is what the compiler and the connectors bind to.
 *
 * `FONT_FAMILY.Helvetica` is deliberate: it is the engine's sans family, and the
 * self-hosted asset at public/excalidraw-assets/fonts/Liberation/LiberationSans-Regular.woff2
 * is replaced with Geist. See docs/evidence/B2/README.md.
 */
export const CANVAS_FONT = FONT_FAMILY.Helvetica;
export const PROPOSAL_ID = "spike-proposal-1";

export const BLOCK_TYPE_LABELS: Record<BlockType, string> = {
  service: "Service",
  database: "Database",
  screen: "Screen",
  api: "API",
  queue: "Queue",
  external: "External",
};

function token(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

/** Resolved token value, for engine APIs that take literal colours. */
export function readToken(name: string) {
  return token(name);
}

function tokenNumber(name: string) {
  return Number.parseFloat(token(name));
}

export type ConnectorBox = { id: string; x: number; y: number; width: number; height: number };

export type BlockSpec = {
  id: string;
  type: BlockType;
  x: number;
  y: number;
  name: string;
  responsibility?: string;
  status: "committed" | "proposed";
  proposalId?: string;
};

/** The engine body of a block: geometry and state, no paint. */
export function blockSkeleton(spec: BlockSpec): ExcalidrawElementSkeleton {
  const blockW = tokenNumber("--block-w");
  const blockH = tokenNumber("--block-h");
  const sr: SrData = {
    v: 1,
    kind: "block",
    type: spec.type,
    name: spec.name,
    ...(spec.responsibility ? { responsibility: spec.responsibility } : {}),
    status: spec.status,
    ...(spec.proposalId ? { proposalId: spec.proposalId } : {}),
  };
  return {
    type: "rectangle",
    id: spec.id,
    x: spec.x,
    y: spec.y,
    width: blockW,
    height: blockH,
    // The card is painted by BlockLayer. The engine body stays invisible, but a
    // filled shape is needed: a hollow rectangle is only hit near its stroke, so
    // clicks in the middle of a card would start a marquee instead of selecting.
    strokeColor: "transparent",
    backgroundColor: token("--canvas-hit"),
    fillStyle: "solid",
    strokeWidth: tokenNumber("--stroke"),
    strokeStyle: spec.status === "proposed" ? "dashed" : "solid",
    roughness: 0,
    roundness: { type: 3 },
    customData: { sr },
  };
}

type Routed = {
  start: { x: number; y: number };
  points: [number, number][];
};

/** Orthogonal route between two boxes, leaving a small gap at each edge. */
function routeConnector(from: ConnectorBox, to: ConnectorBox): Routed {
  const gap = tokenNumber("--sp-2");
  const fromMidX = from.x + from.width / 2;
  const fromMidY = from.y + from.height / 2;
  const toMidX = to.x + to.width / 2;
  const toMidY = to.y + to.height / 2;

  if (to.x >= from.x + from.width || from.x >= to.x + to.width) {
    const rightward = to.x >= from.x + from.width;
    const startX = rightward ? from.x + from.width + gap : from.x - gap;
    const endX = rightward ? to.x - gap : to.x + to.width + gap;
    const midX = (startX + endX) / 2;
    return {
      start: { x: startX, y: fromMidY },
      points: [
        [0, 0],
        [midX - startX, 0],
        [midX - startX, toMidY - fromMidY],
        [endX - startX, toMidY - fromMidY],
      ],
    };
  }

  const downward = to.y >= from.y + from.height;
  const startY = downward ? from.y + from.height + gap : from.y - gap;
  const endY = downward ? to.y - gap : to.y + to.height + gap;
  const midY = (startY + endY) / 2;
  return {
    start: { x: fromMidX, y: startY },
    points: [
      [0, 0],
      [0, midY - startY],
      [toMidX - fromMidX, midY - startY],
      [toMidX - fromMidX, endY - startY],
    ],
  };
}

/**
 * A connector: one arrow, so selection stays ink. Ring terminals are arrowheads
 * and the relation is the engine's midpoint label.
 */
export function connectorSkeleton(
  from: ConnectorBox,
  to: ConnectorBox,
  rel: Relation,
  options: { id: string; proposed: boolean; proposalId?: string },
): ExcalidrawElementSkeleton {
  const ink = token("--ink");
  const routed = routeConnector(from, to);
  const stroke = tokenNumber("--stroke");
  const ghost = tokenNumber("--stroke-ghost");
  const sr: SrData = {
    v: 1,
    kind: "connector",
    rel,
    status: options.proposed ? "proposed" : "committed",
    ...(options.proposalId ? { proposalId: options.proposalId } : {}),
  };
  return {
    type: "arrow",
    id: options.id,
    x: routed.start.x,
    y: routed.start.y,
    points: routed.points,
    strokeColor: ink,
    strokeWidth: options.proposed ? ghost : stroke,
    strokeStyle: options.proposed ? "dashed" : "solid",
    roughness: 0,
    startArrowhead: "circle_outline",
    endArrowhead: "circle_outline",
    customData: { sr },
    label: {
      text: `${rel} ···`,
      fontFamily: CANVAS_FONT,
      fontSize: tokenNumber("--canvas-fs-tag"),
      strokeColor: ink,
      backgroundColor: token("--paper"),
      fillStyle: "solid",
      textAlign: "center",
    },
  };
}

/** Applies arrow bindings after conversion, so the compiler sees real endpoints. */
export function bindConverted(
  elements: OrderedExcalidrawElement[],
  bindings: Record<string, { from: string; to: string }>,
): OrderedExcalidrawElement[] {
  return elements.map((element) => {
    const binding = bindings[element.id];
    if (!binding) return element;
    return {
      ...element,
      startBinding: { elementId: binding.from, focus: 0, gap: 0 },
      endBinding: { elementId: binding.to, focus: 0, gap: 0 },
    } as OrderedExcalidrawElement;
  });
}

type BlockId =
  | "spk-block-web"
  | "spk-block-api"
  | "spk-block-rooms"
  | "spk-block-jobs"
  | "spk-block-email";

export type SpikeScene = {
  elements: OrderedExcalidrawElement[];
  customData: SrData;
  blockId: string;
};

export function buildScene(): SpikeScene {
  const blockW = tokenNumber("--block-w");
  const blockH = tokenNumber("--block-h");
  const columnGap = tokenNumber("--sp-12");
  const rowGap = tokenNumber("--sp-16");
  const noteFs = tokenNumber("--canvas-fs-sm");

  // Kept clear of our chrome: the room head sits top-left, the spec panel top-right.
  const x0 = 88;
  const x1 = x0 + blockW + columnGap * 2;
  const x2 = x1 + blockW + columnGap * 2;
  const y1 = 132;
  const y2 = y1 + blockH + rowGap;

  const blocks: Record<BlockId, BlockSpec> = {
    "spk-block-web": {
      id: "spk-block-web",
      type: "service",
      x: x0,
      y: y1,
      name: "Web app",
      responsibility: "Renders the room and calls the room API.",
      status: "committed",
    },
    "spk-block-api": {
      id: "spk-block-api",
      type: "api",
      x: x1,
      y: y1,
      name: "Room API",
      responsibility: "Validates writes, stores elements, issues versions.",
      status: "committed",
    },
    "spk-block-rooms": {
      id: "spk-block-rooms",
      type: "database",
      x: x2,
      y: y1,
      name: "Rooms",
      responsibility: "Elements, versions and tombstones.",
      status: "committed",
    },
    "spk-block-jobs": {
      id: "spk-block-jobs",
      type: "queue",
      x: x1,
      y: y2,
      name: "Compile jobs",
      responsibility: "Runs the deterministic spec compiler off the request path.",
      status: "committed",
    },
    "spk-block-email": {
      id: "spk-block-email",
      type: "external",
      x: x2,
      y: y2,
      name: "Email",
      responsibility: "Sends a committed plan summary.",
      status: "proposed",
      proposalId: PROPOSAL_ID,
    },
  };

  const boxes = Object.fromEntries(
    Object.entries(blocks).map(([id, spec]) => [
      id,
      { id, x: spec.x, y: spec.y, width: blockW, height: blockH },
    ]),
  ) as Record<BlockId, ConnectorBox>;

  const connections: {
    id: string;
    from: BlockId;
    to: BlockId;
    rel: Relation;
    proposed: boolean;
  }[] = [
    {
      id: "spk-conn-web-api",
      from: "spk-block-web",
      to: "spk-block-api",
      rel: "calls",
      proposed: false,
    },
    {
      id: "spk-conn-api-rooms",
      from: "spk-block-api",
      to: "spk-block-rooms",
      rel: "reads",
      proposed: false,
    },
    {
      id: "spk-conn-api-jobs",
      from: "spk-block-api",
      to: "spk-block-jobs",
      rel: "emits",
      proposed: false,
    },
    {
      id: "spk-conn-jobs-email",
      from: "spk-block-jobs",
      to: "spk-block-email",
      rel: "emits",
      proposed: true,
    },
  ];

  const note: SrData = {
    v: 1,
    kind: "note",
    name: "Keep the room usable with no AI and no credits.",
    status: "committed",
  };

  const skeletons: ExcalidrawElementSkeleton[] = [
    ...Object.values(blocks).map(blockSkeleton),
    ...connections.map((connection) =>
      connectorSkeleton(boxes[connection.from], boxes[connection.to], connection.rel, {
        id: connection.id,
        proposed: connection.proposed,
        proposalId: connection.proposed ? PROPOSAL_ID : undefined,
      }),
    ),
    {
      type: "text",
      id: "spk-note-first",
      x: x0,
      y: y2 + blockH + tokenNumber("--sp-8"),
      width: Math.round(blockW * 1.6),
      text: note.name ?? "",
      fontFamily: CANVAS_FONT,
      fontSize: noteFs,
      strokeColor: token("--ink-2"),
      customData: { sr: note },
    },
  ];

  const converted = convertToExcalidrawElements(skeletons, { regenerateIds: false });
  const bindings = Object.fromEntries(
    connections.map((connection) => [connection.id, { from: connection.from, to: connection.to }]),
  );

  const apiSpec = blocks["spk-block-api"];
  const apiData: SrData = {
    v: 1,
    kind: "block",
    type: apiSpec.type,
    name: apiSpec.name,
    responsibility: apiSpec.responsibility,
    status: apiSpec.status,
  };

  return {
    elements: bindConverted(converted, bindings),
    customData: apiData,
    blockId: apiSpec.id,
  };
}

/** A committed typed block placed on an 8px-aligned grid slot. */
export function buildTypedBlockAt(
  type: BlockType,
  index: number,
  name?: string,
): OrderedExcalidrawElement[] {
  const blockW = tokenNumber("--block-w");
  const blockH = tokenNumber("--block-h");
  const gap = tokenNumber("--sp-6");
  // The room header floats over the canvas, so the first block starts below it.
  const origin = tokenNumber("--sp-24");
  const id = `spk-block-${type}-${index}`;
  const x = Math.round((origin + (index % 3) * (blockW + gap)) / 8) * 8;
  const y = Math.round((origin + Math.floor(index / 3) * (blockH + gap)) / 8) * 8;
  return convertToExcalidrawElements(
    [
      blockSkeleton({
        id,
        type,
        x,
        y,
        name: name ?? `${BLOCK_TYPE_LABELS[type]} ${index}`,
        status: "committed",
      }),
    ],
    { regenerateIds: false },
  );
}

export function buildBlockAt(index: number): OrderedExcalidrawElement[] {
  const blockH = tokenNumber("--block-h");
  const gap = tokenNumber("--sp-6");
  const id = `spk-block-added-${index}`;
  return convertToExcalidrawElements(
    [
      blockSkeleton({
        id,
        type: "service",
        x: 0,
        y: -(blockH + gap) * index,
        name: `Service ${index}`,
        status: "committed",
      }),
    ],
    { regenerateIds: false },
  );
}

/** A committed requirement note: plain text, no box, so it reads as a spec line. */
export function buildNoteAt(index: number): OrderedExcalidrawElement[] {
  const blockW = tokenNumber("--block-w");
  const blockH = tokenNumber("--block-h");
  const rowGap = tokenNumber("--sp-16");
  const gap = tokenNumber("--sp-6");
  const canvasFsSmall = tokenNumber("--canvas-fs-sm");
  const text = `Requirement ${index}`;
  const id = `spk-note-${index}`;
  const skeleton: ExcalidrawElementSkeleton[] = [
    {
      type: "text",
      id,
      x: 88,
      y: 132 + blockH * 2 + rowGap + gap + (index - 1) * canvasFsSmall * 3,
      width: Math.round(blockW * 1.5),
      text,
      fontFamily: CANVAS_FONT,
      fontSize: canvasFsSmall,
      strokeColor: token("--ink-2"),
      customData: {
        sr: { v: 1, kind: "note", name: text, status: "committed" },
      },
    },
  ];
  return convertToExcalidrawElements(skeleton, { regenerateIds: false });
}

/**
 * A sticky note: a filled card with editable text. It is a note in the spec, so
 * its text becomes a requirement; the engine label is what the person types.
 */
export function buildStickyAt(index: number): OrderedExcalidrawElement[] {
  const ink = token("--ink");
  const id = `spk-sticky-${index}`;
  const x = Math.round((88 + ((index - 1) % 3) * 200) / 8) * 8;
  const y = Math.round((480 + Math.floor((index - 1) / 3) * 136) / 8) * 8;
  const text = "New requirement";
  const skeleton: ExcalidrawElementSkeleton[] = [
    {
      type: "rectangle",
      id,
      x,
      y,
      width: 176,
      height: 112,
      strokeColor: "transparent",
      // Filled for hit-testing; the sticky's tile and shadow are drawn in
      // BlockLayer so notes match the block cards.
      backgroundColor: token("--canvas-hit"),
      fillStyle: "solid",
      strokeWidth: tokenNumber("--stroke-ghost"),
      roughness: 0,
      roundness: { type: 3 },
      customData: {
        sr: {
          v: 1,
          kind: "note",
          name: text,
          status: "committed",
          // Sticky paper by default; the person changes it in the rail.
          paint: { fill: token("--sticky-1") },
          style: { radius: 6 },
        },
      },
      label: {
        text,
        fontFamily: CANVAS_FONT,
        fontSize: tokenNumber("--canvas-fs-sm"),
        strokeColor: ink,
        textAlign: "left",
        verticalAlign: "top",
      },
    },
  ];
  return convertToExcalidrawElements(skeleton, { regenerateIds: false });
}

/**
 * A committed connector between two blocks. Bindings are set explicitly: the
 * compiler reads them, and they survive conversion without the arrow and its
 * blocks being converted in the same call.
 */
export function buildConnectorBetween(
  from: ConnectorBox,
  to: ConnectorBox,
  rel: Relation,
  index: number,
): OrderedExcalidrawElement[] {
  const id = `spk-conn-${index}`;
  const converted = convertToExcalidrawElements(
    [connectorSkeleton(from, to, rel, { id, proposed: false })],
    { regenerateIds: false },
  );
  return bindConverted(converted, { [id]: { from: from.id, to: to.id } });
}

/** Keeps the block's stored state in step with an inspector edit. */
export function blockPatch(
  elements: readonly OrderedExcalidrawElement[],
  id: string,
  patch: Partial<SrData>,
): OrderedExcalidrawElement[] {
  return elements.map((element) => {
    if (element.id !== id) return element;
    const sr = element.customData?.sr as SrData | undefined;
    if (!sr) return element;
    const status = patch.status ?? sr.status;
    // A new version, or sync sees no change to send.
    return revise(element, {
      strokeStyle: status === "proposed" ? "dashed" : "solid",
      customData: { ...element.customData, sr: { ...sr, ...patch } },
    });
  });
}
