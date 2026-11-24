import type { OrderedExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { ConvexReactClient } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import type { RoomTransport } from "./sync-core";

/**
 * The transport the sync core sits on (docs/01 section 4). The server keeps the
 * whole Excalidraw element in `data` alongside the version fields it merges on,
 * so a record is rebuilt by taking `data` and restoring those four keys.
 */
type ElementRow = {
  id: string;
  version: number;
  versionNonce: number;
  isDeleted: boolean;
  data: unknown;
  updatedAt: number;
  proposalId: string | null;
};

export type RoomScene = {
  elements: OrderedExcalidrawElement[];
  lastUpdated: number;
};

export function toElement(row: ElementRow): OrderedExcalidrawElement {
  const data = (row.data ?? {}) as Record<string, unknown>;
  return {
    ...data,
    id: row.id,
    version: row.version,
    versionNonce: row.versionNonce,
    isDeleted: row.isDeleted,
  } as unknown as OrderedExcalidrawElement;
}

export function toRecord(element: OrderedExcalidrawElement) {
  return {
    id: element.id,
    type: element.type,
    version: element.version,
    versionNonce: element.versionNonce,
    isDeleted: element.isDeleted,
    // Convex values cannot hold undefined, and the engine leaves optional keys
    // undefined on purpose, so the round trip drops them.
    data: JSON.parse(JSON.stringify(element)) as Record<string, unknown>,
  };
}

/** Every page of the room, oldest first, before the canvas mounts. */
export async function loadRoomElements(
  client: ConvexReactClient,
  roomId: Id<"rooms">,
): Promise<RoomScene> {
  const elements: OrderedExcalidrawElement[] = [];
  let lastUpdated = 0;
  let cursor: number | undefined;
  for (;;) {
    const page = await client.query(
      api.elements.load,
      cursor === undefined ? { roomId } : { roomId, cursor },
    );
    for (const row of page.elements) {
      elements.push(toElement(row));
      lastUpdated = Math.max(lastUpdated, row.updatedAt);
    }
    if (page.nextCursor === null) break;
    cursor = page.nextCursor;
  }
  return { elements, lastUpdated };
}

export function createElementTransport(
  client: ConvexReactClient,
  roomId: Id<"rooms">,
): RoomTransport<OrderedExcalidrawElement> {
  return {
    async load(_roomId, cursor) {
      const page = await client.query(
        api.elements.load,
        cursor === null ? { roomId } : { roomId, cursor: Number(cursor) },
      );
      return {
        records: page.elements.map(toElement),
        next: page.nextCursor === null ? null : String(page.nextCursor),
      };
    },
    async push({ elements }) {
      await client.mutation(api.elements.push, { roomId, elements: elements.map(toRecord) });
    },
    async since(_roomId, since) {
      const rows = await client.query(api.elements.since, { roomId, since });
      return rows.map(toElement);
    },
  };
}
