import { CanvasPreview, type PreviewBlock, type PreviewScene } from "./CanvasPreview";
import { TEMPLATES, type RoomTemplate } from "./templates";

const BLOCK_W = 200;
const BLOCK_H = 96;
const COL_GAP = 296;
const ROW_GAP = 160;
const GAP = 16;

/** Orthogonal route matching the canvas connector grammar. */
function route(from: PreviewBlock, to: PreviewBlock): [number, number][] {
  const fromMidX = from.x + from.w / 2;
  const fromMidY = from.y + from.h / 2;
  const toMidX = to.x + to.w / 2;
  const toMidY = to.y + to.h / 2;

  if (to.x >= from.x + from.w || from.x >= to.x + to.w) {
    const rightward = to.x >= from.x + from.w;
    const startX = rightward ? from.x + from.w + GAP : from.x - GAP;
    const endX = rightward ? to.x - GAP : to.x + to.w + GAP;
    const midX = (startX + endX) / 2;
    return [
      [startX, fromMidY],
      [midX, fromMidY],
      [midX, toMidY],
      [endX, toMidY],
    ];
  }

  const downward = to.y >= from.y + from.h;
  const startY = downward ? from.y + from.h + GAP : from.y - GAP;
  const endY = downward ? to.y - GAP : to.y + to.h + GAP;
  const midY = (startY + endY) / 2;
  return [
    [fromMidX, startY],
    [fromMidX, midY],
    [toMidX, midY],
    [toMidX, endY],
  ];
}

/**
 * The same blocks, the same connectors, the same grammar as the seeded room —
 * a template preview is the layout, not an illustration of it.
 */
export function templateScene(template: RoomTemplate): PreviewScene {
  const blocks: PreviewBlock[] = template.blocks.map((block) => ({
    x: block.col * COL_GAP,
    y: block.row * ROW_GAP,
    w: BLOCK_W,
    h: BLOCK_H,
    type: block.type,
    name: block.name,
    status: "committed",
  }));
  const byKey = new Map(template.blocks.map((block, index) => [block.key, blocks[index]]));
  const links = template.links.flatMap((link) => {
    const from = byKey.get(link.from);
    const to = byKey.get(link.to);
    if (!from || !to) return [];
    return [{ points: route(from, to), status: "committed" as const }];
  });
  return { blocks, links };
}

export function TemplateThumb({ id }: { id: string }) {
  const template = TEMPLATES.find((entry) => entry.id === id) ?? TEMPLATES[0]!;
  return <CanvasPreview scene={templateScene(template)} blank={template.blocks.length === 0} />;
}
