import { convertToExcalidrawElements } from "@excalidraw/excalidraw";
import type { ExcalidrawElementSkeleton } from "@excalidraw/excalidraw/data/transform";
import type { OrderedExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { BlockType, Relation, SrData } from "@sketchroom/spec";
import { revise } from "../spike/mutate";
import {
  bindConverted,
  blockPatch,
  blockSkeleton,
  connectorSkeleton,
  readToken,
  type ConnectorBox,
} from "../spike/scene";

/**
 * Checkout-v2 fixture for the landing's embedded live canvas. It is the same
 * product canvas the app renders (BlockLayer, connector layer, CursorLayer,
 * engine) seeded with a small room using the product's real block geometry.
 */

export const DEMO_PROPOSAL_ID = "embed-proposal-1";

type DemoBlock = {
  id: string;
  type: BlockType;
  x: number;
  y: number;
  name: string;
  responsibility: string;
  proposed?: boolean;
};

const BLOCKS: DemoBlock[] = [
  {
    id: "demo-block-screen",
    type: "screen",
    x: 40,
    y: 176,
    name: "Checkout screen",
    responsibility: "Collects payment details.",
  },
  {
    id: "demo-block-api",
    type: "service",
    x: 352,
    y: 96,
    name: "API Gateway",
    responsibility: "Routes requests to services.",
  },
  {
    id: "demo-block-db",
    type: "database",
    x: 664,
    y: 24,
    name: "Orders Ledger",
    responsibility: "Records each order once.",
  },
  {
    id: "demo-block-queue",
    type: "queue",
    x: 664,
    y: 248,
    name: "Idempotency Queue",
    responsibility: "Dedupes order retries.",
    proposed: true,
  },
];

type DemoConnection = {
  id: string;
  from: string;
  to: string;
  rel: Relation;
  proposed: boolean;
};

const CONNECTIONS: DemoConnection[] = [
  {
    id: "demo-conn-screen-api",
    from: "demo-block-screen",
    to: "demo-block-api",
    rel: "calls",
    proposed: false,
  },
  {
    id: "demo-conn-api-db",
    from: "demo-block-api",
    to: "demo-block-db",
    rel: "writes",
    proposed: false,
  },
  {
    id: "demo-conn-api-queue",
    from: "demo-block-api",
    to: "demo-block-queue",
    rel: "emits",
    proposed: true,
  },
  {
    id: "demo-conn-queue-db",
    from: "demo-block-queue",
    to: "demo-block-db",
    rel: "writes",
    proposed: true,
  },
];

/** The committed and proposed state the canvas starts in. */
const PHONE_BLOCKS: DemoBlock[] = [
  {
    id: "demo-block-screen",
    type: "screen",
    x: 0,
    y: 0,
    name: "Checkout screen",
    responsibility: "Collects payment details.",
  },
  {
    id: "demo-block-api",
    type: "service",
    x: 44,
    y: 160,
    name: "API Gateway",
    responsibility: "Routes requests to services.",
  },
  {
    id: "demo-block-db",
    type: "database",
    x: 88,
    y: 326,
    name: "Orders Ledger",
    responsibility: "Records each order once.",
  },
  {
    id: "demo-block-queue",
    type: "queue",
    x: 88,
    y: 496,
    name: "Idempotency Queue",
    responsibility: "Dedupes order retries.",
    proposed: true,
  },
];

/** Below 40rem the desktop scene would shrink to unreadable type, so the demo
 *  is seeded in a phone composition instead. */
export const PHONE_LAYOUT_MAX_WIDTH = 640;

/**
 * In the phone stack the Ledger sits between the Gateway and the Queue, so the
 * Gateway -> Queue connector would cross it. Route that one arrow down the left
 * clear lane instead.
 */
function bypassLeft(skeleton: ExcalidrawElementSkeleton, from: ConnectorBox, to: ConnectorBox) {
  if (skeleton.type !== "arrow") return skeleton;
  const gap = Number.parseFloat(readToken("--sp-2"));
  const start = { x: from.x - gap, y: from.y + from.height / 2 };
  const end = { x: to.x - gap, y: to.y + to.height / 2 };
  return {
    ...skeleton,
    x: start.x,
    y: start.y,
    points: [
      [0, 0],
      [0, end.y - start.y],
      [end.x - start.x, end.y - start.y],
    ],
  };
}

function buildFrom(blocks: DemoBlock[], phone = false): OrderedExcalidrawElement[] {
  const blockW = Number.parseFloat(readToken("--block-w"));
  const blockH = Number.parseFloat(readToken("--block-h"));
  const boxes = Object.fromEntries(
    blocks.map((block) => [
      block.id,
      { id: block.id, x: block.x, y: block.y, width: blockW, height: blockH },
    ]),
  ) as Record<string, ConnectorBox>;

  const skeletons: ExcalidrawElementSkeleton[] = [
    ...blocks.map((block) =>
      blockSkeleton({
        id: block.id,
        type: block.type,
        x: block.x,
        y: block.y,
        name: block.name,
        responsibility: block.responsibility,
        status: block.proposed ? "proposed" : "committed",
        proposalId: block.proposed ? DEMO_PROPOSAL_ID : undefined,
      }),
    ),
    ...CONNECTIONS.map((connection) => {
      const from = boxes[connection.from];
      const to = boxes[connection.to];
      if (!from || !to) throw new Error(`Unknown demo connection: ${connection.id}`);
      const skeleton = connectorSkeleton(from, to, connection.rel, {
        id: connection.id,
        proposed: connection.proposed,
        proposalId: connection.proposed ? DEMO_PROPOSAL_ID : undefined,
      });
      return phone && connection.id === "demo-conn-api-queue"
        ? bypassLeft(skeleton, from, to)
        : skeleton;
    }),
  ];

  const converted = convertToExcalidrawElements(skeletons, { regenerateIds: false });
  const bindings = Object.fromEntries(
    CONNECTIONS.map((connection) => [connection.id, { from: connection.from, to: connection.to }]),
  );
  return bindConverted(converted, bindings);
}

export function buildFixture(): OrderedExcalidrawElement[] {
  return buildFrom(BLOCKS);
}

export function buildPhoneFixture(): OrderedExcalidrawElement[] {
  return buildFrom(PHONE_BLOCKS, true);
}

function isDemoProposal(element: OrderedExcalidrawElement) {
  const sr = element.customData?.sr as SrData | undefined;
  return sr?.status === "proposed" && sr.proposalId === DEMO_PROPOSAL_ID;
}

/** Accept: the proposed block and connectors become committed (solid). */
export function acceptProposal(
  elements: readonly OrderedExcalidrawElement[],
): OrderedExcalidrawElement[] {
  let next = [...elements];
  for (const element of elements) {
    if (element.isDeleted || !isDemoProposal(element)) continue;
    next = blockPatch(next, element.id, { status: "committed" });
  }
  return next;
}

/** Dismiss: the proposed elements leave the canvas and never reach the spec. */
export function dismissProposal(
  elements: readonly OrderedExcalidrawElement[],
): OrderedExcalidrawElement[] {
  const removed = new Set(
    elements
      .filter((element) => !element.isDeleted && isDemoProposal(element))
      .map((element) => element.id),
  );
  return elements.map((element) => {
    if (element.isDeleted) return element;
    const container = (element as { containerId?: string | null }).containerId;
    // Connector labels are separate bound text elements owned by the arrow.
    const isRemoved =
      (removed.has(element.id) && isDemoProposal(element)) ||
      (container !== undefined && container !== null && removed.has(container));
    return isRemoved ? revise(element, { isDeleted: true }) : element;
  });
}

/** Connection counts per block, as on the product cards (committed only). */
export function linkCounts(
  elements: readonly OrderedExcalidrawElement[],
): Record<string, number> {
  const counts: Record<string, number> = {};
  const bump = (id: string | undefined) => {
    if (id) counts[id] = (counts[id] ?? 0) + 1;
  };
  for (const element of elements) {
    if (element.isDeleted || element.type !== "arrow") continue;
    const sr = element.customData?.sr as SrData | undefined;
    if (sr?.kind !== "connector" || sr.status !== "committed") continue;
    const arrow = element as OrderedExcalidrawElement & {
      startBinding?: { elementId: string } | null;
      endBinding?: { elementId: string } | null;
    };
    bump(arrow.startBinding?.elementId ?? undefined);
    bump(arrow.endBinding?.elementId ?? undefined);
  }
  return counts;
}
