import type { OrderedExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { BlockType, Relation } from "@sketchroom/spec";
import type { Id } from "../../../../convex/_generated/dataModel";

/**
 * Starter layouts for new rooms. Pure data here; seeding happens lazily so
 * the canvas engine (Excalidraw) never enters the dashboard bundle.
 */
export type TemplateBlock = {
  key: string;
  type: BlockType;
  name: string;
  responsibility?: string;
  col: number;
  row: number;
};

export type TemplateLink = { from: string; to: string; rel: Relation };

export type RoomTemplate = {
  id: string;
  name: string;
  blurb: string;
  defaultName: string;
  blocks: TemplateBlock[];
  links: TemplateLink[];
  note?: string;
};

const chain = (prefix: string): TemplateBlock[] => [
  { key: "client", type: "screen", name: `${prefix} app`, responsibility: "Renders the product UI.", col: 0, row: 0 },
  { key: "api", type: "api", name: "API", responsibility: "Validates requests, owns the data rules.", col: 1, row: 0 },
  { key: "service", type: "service", name: "Core service", responsibility: "Business rules and domain logic.", col: 2, row: 0 },
  { key: "db", type: "database", name: "Postgres", responsibility: "System of record.", col: 3, row: 0 },
];

const chainLinks: TemplateLink[] = [
  { from: "client", to: "api", rel: "calls" },
  { from: "api", to: "service", rel: "calls" },
  { from: "service", to: "db", rel: "reads" },
];

export const TEMPLATES: RoomTemplate[] = [
  {
    id: "blank",
    name: "Blank canvas",
    blurb: "Start empty. Blocks, connectors and notes come from you.",
    defaultName: "Untitled plan",
    blocks: [],
    links: [],
  },
  {
    id: "web-app",
    name: "Web app architecture",
    blurb: "Screen to API to service to database — the default shape.",
    defaultName: "Web app architecture",
    blocks: chain("Web"),
    links: chainLinks,
  },
  {
    id: "saas",
    name: "SaaS with billing",
    blurb: "Core chain, plus a billing job talking to a payment provider.",
    defaultName: "SaaS plan",
    blocks: [
      ...chain("Web"),
      { key: "queue", type: "queue", name: "Billing jobs", responsibility: "Charges subscriptions off the request path.", col: 2, row: 1 },
      { key: "payments", type: "external", name: "Payments", responsibility: "Payment provider.", col: 3, row: 1 },
    ],
    links: [
      ...chainLinks,
      { from: "service", to: "queue", rel: "emits" },
      { from: "queue", to: "payments", rel: "calls" },
    ],
    note: "Subscription charges run async; failures retry from the queue.",
  },
  {
    id: "mobile",
    name: "Mobile app + API",
    blurb: "Phone client over an API, offline-first.",
    defaultName: "Mobile app plan",
    blocks: chain("Mobile").map((block) =>
      block.key === "api" ? { ...block, name: "Mobile API" } : block,
    ),
    links: chainLinks,
    note: "Offline queue syncs on reconnect.",
  },
];

export type PushRecord = {
  id: string;
  type: string;
  version: number;
  versionNonce: number;
  isDeleted: boolean;
  data: Record<string, unknown>;
};

function toRecord(element: OrderedExcalidrawElement): PushRecord {
  return {
    id: element.id,
    type: element.type,
    version: element.version,
    versionNonce: element.versionNonce,
    isDeleted: element.isDeleted,
    data: JSON.parse(JSON.stringify(element)) as Record<string, unknown>,
  };
}

/**
 * Builds the template's elements with the room's own scene builders and
 * pushes them through the sync mutation. The Excalidraw chunk loads here,
 * on demand — never with the dashboard.
 */
export async function seedTemplate(
  roomId: Id<"rooms">,
  template: RoomTemplate,
  push: (roomId: Id<"rooms">, elements: PushRecord[]) => Promise<unknown>,
): Promise<void> {
  if (template.blocks.length === 0) return;
  const [{ blockSkeleton, connectorSkeleton, CANVAS_FONT }, { convertToExcalidrawElements }] =
    await Promise.all([import("../spike/scene"), import("@excalidraw/excalidraw")]);

  const read = (name: string) =>
    Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name).trim());
  const blockW = read("--block-w");
  const blockH = read("--block-h");
  const colGap = read("--sp-12");
  const rowGap = read("--sp-16");
  const x0 = 88;
  const y0 = 132;

  const idOf = (key: string) => `tpl-${template.id}-${key}`;
  const boxes = new Map<string, { id: string; x: number; y: number; width: number; height: number }>();
  const blockSkeletons = template.blocks.map((block) => {
    const box = {
      id: idOf(block.key),
      x: x0 + block.col * (blockW + colGap * 2),
      y: y0 + block.row * (blockH + rowGap),
      width: blockW,
      height: blockH,
    };
    boxes.set(block.key, box);
    return blockSkeleton({
      id: box.id,
      type: block.type,
      x: box.x,
      y: box.y,
      name: block.name,
      responsibility: block.responsibility,
      status: "committed",
    });
  });

  const linkSkeletons = template.links.map((link, index) => {
    const from = boxes.get(link.from);
    const to = boxes.get(link.to);
    if (!from || !to) throw new Error(`template link ${link.from}->${link.to} missing a block`);
    return connectorSkeleton(from, to, link.rel, {
      id: `tpl-${template.id}-conn-${index}`,
      proposed: false,
    });
  });

  const skeletons = [...blockSkeletons, ...linkSkeletons];
  if (template.note) {
    const maxRow = Math.max(...template.blocks.map((block) => block.row));
    skeletons.push({
      type: "text",
      id: `tpl-${template.id}-note`,
      x: x0,
      y: y0 + (maxRow + 1) * (blockH + rowGap) + read("--sp-8"),
      width: Math.round(blockW * 1.6),
      text: template.note,
      fontFamily: CANVAS_FONT,
      fontSize: read("--canvas-fs-sm"),
      strokeColor: getComputedStyle(document.documentElement).getPropertyValue("--ink-2").trim(),
      customData: {
        sr: { v: 1, kind: "note", name: template.note, status: "committed" },
      },
    });
  }

  const converted = convertToExcalidrawElements(skeletons, { regenerateIds: false });
  const bindingById = new Map(
    template.links.map((link, index) => [
      `tpl-${template.id}-conn-${index}`,
      { from: idOf(link.from), to: idOf(link.to) },
    ]),
  );
  const bound = converted.map((element) => {
    const binding = bindingById.get(element.id);
    if (!binding) return element;
    return {
      ...element,
      startBinding: { elementId: binding.from, focus: 0, gap: 0 },
      endBinding: { elementId: binding.to, focus: 0, gap: 0 },
    } as OrderedExcalidrawElement;
  });

  await push(roomId, bound.map(toRecord));
}
