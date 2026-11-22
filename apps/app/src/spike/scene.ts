import { convertToExcalidrawElements, FONT_FAMILY } from "@excalidraw/excalidraw";
import type { ExcalidrawElementSkeleton } from "@excalidraw/excalidraw/data/transform";
import type { OrderedExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { BlockType, Relation, SrData } from "@sketchroom/spec";

/**
 * Spike scene. Every colour, stroke and size comes from tokens.css at runtime:
 * Excalidraw takes numbers and colour strings, so the values are read from the
 * custom properties rather than written here.
 *
 * `FONT_FAMILY.Helvetica` is deliberate: it is the engine's sans family, and the
 * self-hosted asset at public/excalidraw-assets/fonts/Liberation/LiberationSans-Regular.woff2
 * is replaced with Geist. See docs/evidence/B2/README.md.
 */
export const CANVAS_FONT = FONT_FAMILY.Helvetica;

export const PROPOSAL_ID = "spike-proposal-1";

function token(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function tokenNumber(name: string) {
  return Number.parseFloat(token(name));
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
  const ink = token("--ink");
  const blockW = tokenNumber("--block-w");
  const blockH = tokenNumber("--block-h");
  const columnGap = tokenNumber("--sp-12");
  const rowGap = tokenNumber("--sp-16");
  const stroke = tokenNumber("--stroke");
  const ghost = tokenNumber("--stroke-ghost");
  const canvasFs = tokenNumber("--canvas-fs");
  const canvasFsSmall = tokenNumber("--canvas-fs-sm");

  const web: SrData = {
    v: 1,
    kind: "block",
    type: "service",
    name: "Web app",
    responsibility: "Renders the room and calls the room API.",
    status: "committed",
  };
  const api: SrData = {
    v: 1,
    kind: "block",
    type: "api",
    name: "Room API",
    responsibility: "Validates writes, stores elements, issues versions.",
    status: "committed",
  };
  const rooms: SrData = {
    v: 1,
    kind: "block",
    type: "database",
    name: "Rooms",
    responsibility: "Elements, versions and tombstones.",
    status: "committed",
  };
  const jobs: SrData = {
    v: 1,
    kind: "block",
    type: "queue",
    name: "Compile jobs",
    responsibility: "Runs the deterministic spec compiler off the request path.",
    status: "committed",
  };
  const email: SrData = {
    v: 1,
    kind: "block",
    type: "external",
    name: "Email",
    responsibility: "Sends a committed plan summary.",
    status: "proposed",
    proposalId: PROPOSAL_ID,
  };
  const note: SrData = {
    v: 1,
    kind: "note",
    name: "Keep the room usable with no AI and no credits.",
    status: "committed",
  };

  // Kept clear of our chrome: the room head sits top-left, the spec panel top-right.
  const x0 = 88;
  const x1 = x0 + blockW + columnGap * 2;
  const x2 = x1 + blockW + columnGap * 2;
  const y1 = 132;
  const y2 = y1 + blockH + rowGap;

  const element = (
    id: string,
    x: number,
    y: number,
    sr: SrData,
    label: string,
  ): ExcalidrawElementSkeleton => ({
    type: "rectangle",
    id,
    x,
    y,
    width: blockW,
    height: blockH,
    strokeColor: ink,
    backgroundColor: "transparent",
    fillStyle: "solid",
    strokeWidth: sr.status === "proposed" ? ghost : stroke,
    strokeStyle: sr.status === "proposed" ? "dashed" : "solid",
    roughness: 0,
    roundness: { type: 3 },
    customData: { sr },
    label: {
      text: label,
      fontFamily: CANVAS_FONT,
      fontSize: canvasFs,
      strokeColor: ink,
      textAlign: "left",
      verticalAlign: "top",
    },
  });

  const webId: BlockId = "spk-block-web";
  const apiId: BlockId = "spk-block-api";
  const roomsId: BlockId = "spk-block-rooms";
  const jobsId: BlockId = "spk-block-jobs";
  const emailId: BlockId = "spk-block-email";

  const gap = tokenNumber("--sp-2");
  const boxes: Record<BlockId, { x: number; y: number }> = {
    [webId]: { x: x0, y: y1 },
    [apiId]: { x: x1, y: y1 },
    [roomsId]: { x: x2, y: y1 },
    [jobsId]: { x: x1, y: y2 },
    [emailId]: { x: x2, y: y2 },
  };

  const connector = (
    id: string,
    from: BlockId,
    to: BlockId,
    rel: Relation,
    proposed: boolean,
  ): ExcalidrawElementSkeleton => {
    const a = boxes[from];
    const b = boxes[to];
    let startX: number;
    let startY: number;
    let endX: number;
    let endY: number;
    if (b.x >= a.x + blockW) {
      startX = a.x + blockW + gap;
      startY = a.y + blockH / 2;
      endX = b.x - gap;
      endY = b.y + blockH / 2;
    } else if (a.x >= b.x + blockW) {
      startX = a.x - gap;
      startY = a.y + blockH / 2;
      endX = b.x + blockW + gap;
      endY = b.y + blockH / 2;
    } else {
      startX = a.x + blockW / 2;
      startY = a.y + blockH + gap;
      endX = b.x + blockW / 2;
      endY = b.y - gap;
    }
    return {
      type: "arrow",
      id,
      x: startX,
      y: startY,
      points: [
        [0, 0],
        [endX - startX, endY - startY],
      ],
      start: { id: from },
      end: { id: to },
      strokeColor: ink,
      strokeWidth: proposed ? ghost : stroke,
      strokeStyle: proposed ? "dashed" : "solid",
      roughness: 0,
      customData: {
        sr: {
          v: 1,
          kind: "connector",
          rel,
          status: proposed ? "proposed" : "committed",
          ...(proposed ? { proposalId: PROPOSAL_ID } : {}),
        },
      },
      label: {
        text: rel,
        fontFamily: CANVAS_FONT,
        fontSize: canvasFsSmall,
        strokeColor: ink,
        backgroundColor: token("--paper"),
        fillStyle: "solid",
      },
    };
  };

  const skeleton: ExcalidrawElementSkeleton[] = [
    element(webId, x0, y1, web, web.name ?? ""),
    element(apiId, x1, y1, api, api.name ?? ""),
    element(roomsId, x2, y1, rooms, rooms.name ?? ""),
    element(jobsId, x1, y2, jobs, jobs.name ?? ""),
    element(emailId, x2, y2, email, email.name ?? ""),
    connector("spk-conn-web-api", webId, apiId, "calls", false),
    connector("spk-conn-api-rooms", apiId, roomsId, "reads", false),
    connector("spk-conn-api-jobs", apiId, jobsId, "emits", false),
    connector("spk-conn-jobs-email", jobsId, emailId, "emits", true),
    {
      type: "text",
      id: "spk-note-first",
      x: x0,
      y: y2,
      text: note.name ?? "",
      fontFamily: CANVAS_FONT,
      fontSize: canvasFsSmall,
      strokeColor: ink,
      customData: { sr: note },
    },
  ];

  return {
    elements: convertToExcalidrawElements(skeleton, { regenerateIds: false }),
    customData: api,
    blockId: apiId,
  };
}

/** Adds a committed service block in free space, used by our dock's block tool. */
export const BLOCK_TYPE_LABELS: Record<BlockType, string> = {
  service: "Service",
  database: "Database",
  screen: "Screen",
  api: "API",
  queue: "Queue",
  external: "External",
};

/** A committed typed block placed on an 8px-aligned grid slot. */
export function buildTypedBlockAt(
  type: BlockType,
  index: number,
  name?: string,
): OrderedExcalidrawElement[] {
  const ink = token("--ink");
  const blockW = tokenNumber("--block-w");
  const blockH = tokenNumber("--block-h");
  const gap = tokenNumber("--sp-6");
  const stroke = tokenNumber("--stroke");
  const canvasFs = tokenNumber("--canvas-fs");
  const id = `spk-block-${type}-${index}`;
  const x = Math.round(((index % 3) * (blockW + gap)) / 8) * 8;
  const y = Math.round((Math.floor(index / 3) * (blockH + gap)) / 8) * 8;
  const label = name ?? `${BLOCK_TYPE_LABELS[type]} ${index}`;
  const skeleton: ExcalidrawElementSkeleton[] = [
    {
      type: "rectangle",
      id,
      x,
      y,
      width: blockW,
      height: blockH,
      strokeColor: ink,
      backgroundColor: "transparent",
      strokeWidth: stroke,
      strokeStyle: "solid",
      roughness: 0,
      roundness: { type: 3 },
      customData: {
        sr: { v: 1, kind: "block", type, name: label, status: "committed" },
      },
      label: {
        text: label,
        fontFamily: CANVAS_FONT,
        fontSize: canvasFs,
        strokeColor: ink,
        textAlign: "left",
        verticalAlign: "top",
      },
    },
  ];
  return convertToExcalidrawElements(skeleton, { regenerateIds: false });
}

export function buildBlockAt(index: number): OrderedExcalidrawElement[] {
  const ink = token("--ink");
  const blockW = tokenNumber("--block-w");
  const blockH = tokenNumber("--block-h");
  const gap = tokenNumber("--sp-6");
  const stroke = tokenNumber("--stroke");
  const canvasFs = tokenNumber("--canvas-fs");
  const id = `spk-block-added-${index}`;
  const x = 0;
  const y = -(blockH + gap) * index;
  const name = `Service ${index}`;
  const skeleton: ExcalidrawElementSkeleton[] = [
    {
      type: "rectangle",
      id,
      x,
      y,
      width: blockW,
      height: blockH,
      strokeColor: ink,
      backgroundColor: "transparent",
      strokeWidth: stroke,
      strokeStyle: "solid",
      roughness: 0,
      roundness: { type: 3 },
      customData: {
        sr: { v: 1, kind: "block", type: "service", name, status: "committed" },
      },
      label: {
        text: name,
        fontFamily: CANVAS_FONT,
        fontSize: canvasFs,
        strokeColor: ink,
        textAlign: "left",
        verticalAlign: "top",
      },
    },
  ];
  return convertToExcalidrawElements(skeleton, { regenerateIds: false });
}

/** A committed requirement note: plain text, no box, so it reads as a spec line. */
export function buildNoteAt(index: number): OrderedExcalidrawElement[] {
  const ink = token("--ink");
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
      strokeColor: ink,
      customData: {
        sr: { v: 1, kind: "note", name: text, status: "committed" },
      },
    },
  ];
  return convertToExcalidrawElements(skeleton, { regenerateIds: false });
}

export type ConnectorBox = { id: string; x: number; y: number; width: number; height: number };

/**
 * A committed arrow between two blocks. Bindings are set explicitly: the
 * compiler reads them, and they survive conversion without the arrow and its
 * blocks being converted in the same call.
 */
export function buildConnectorBetween(
  from: ConnectorBox,
  to: ConnectorBox,
  rel: Relation,
  index: number,
): OrderedExcalidrawElement[] {
  const ink = token("--ink");
  const stroke = tokenNumber("--stroke");
  const gap = tokenNumber("--sp-2");
  const canvasFsSmall = tokenNumber("--canvas-fs-sm");
  const fromMidX = from.x + from.width / 2;
  const fromMidY = from.y + from.height / 2;
  const toMidX = to.x + to.width / 2;
  const toMidY = to.y + to.height / 2;

  let startX: number;
  let startY: number;
  let endX: number;
  let endY: number;
  if (to.x >= from.x + from.width) {
    startX = from.x + from.width + gap;
    startY = fromMidY;
    endX = to.x - gap;
    endY = toMidY;
  } else if (from.x >= to.x + to.width) {
    startX = from.x - gap;
    startY = fromMidY;
    endX = to.x + to.width + gap;
    endY = toMidY;
  } else if (to.y >= from.y + from.height) {
    startX = fromMidX;
    startY = from.y + from.height + gap;
    endX = toMidX;
    endY = to.y - gap;
  } else {
    startX = fromMidX;
    startY = from.y - gap;
    endX = toMidX;
    endY = to.y + to.height + gap;
  }

  const id = `spk-conn-${index}`;
  const skeleton: ExcalidrawElementSkeleton[] = [
    {
      type: "arrow",
      id,
      x: startX,
      y: startY,
      points: [
        [0, 0],
        [endX - startX, endY - startY],
      ],
      strokeColor: ink,
      strokeWidth: stroke,
      strokeStyle: "solid",
      roughness: 0,
      customData: {
        sr: { v: 1, kind: "connector", rel, status: "committed" },
      },
      label: {
        text: rel,
        fontFamily: CANVAS_FONT,
        fontSize: canvasFsSmall,
        strokeColor: ink,
        backgroundColor: token("--paper"),
        fillStyle: "solid",
      },
    },
  ];
  return convertToExcalidrawElements(skeleton, { regenerateIds: false }).map((element) =>
    element.id === id
      ? ({
          ...element,
          startBinding: { elementId: from.id, focus: 0, gap: 0 },
          endBinding: { elementId: to.id, focus: 0, gap: 0 },
        } as unknown as OrderedExcalidrawElement)
      : element,
  );
}
