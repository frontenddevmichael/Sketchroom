import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import { requireRoomRole, requireUser, roomAccessOrNull } from "./lib/authz";
import { fail } from "./lib/errors";
import { rateLimiter } from "./rateLimiter";

/** Server limits, mirrored by the client sync core. */
export const MAX_ELEMENTS_PER_PUSH = 200;
export const MAX_ELEMENT_BYTES = 128 * 1024;
export const ROOM_ELEMENT_CAP = 5000;
export const LOAD_PAGE_SIZE = 200;
export const SINCE_LIMIT = 1000;

const ELEMENT_TYPES = [
  "rectangle",
  "ellipse",
  "diamond",
  "arrow",
  "line",
  "text",
  "freedraw",
  "frame",
] as const;

const elementInput = v.object({
  id: v.string(),
  type: v.string(),
  version: v.number(),
  versionNonce: v.number(),
  isDeleted: v.boolean(),
  data: v.any(),
  proposalId: v.optional(v.string()),
});

function cleanElement(input: {
  id: string;
  type: string;
  version: number;
  versionNonce: number;
  isDeleted: boolean;
  data: unknown;
  proposalId?: string;
}) {
  if (input.id.length < 1 || input.id.length > 128) {
    fail("INVALID", "Element ids must be 1 to 128 characters.");
  }
  if (!(ELEMENT_TYPES as readonly string[]).includes(input.type)) {
    fail("INVALID", `Elements of type "${input.type.slice(0, 24)}" are not accepted.`);
  }
  if (!Number.isFinite(input.version) || !Number.isFinite(input.versionNonce)) {
    fail("INVALID", "Element versions must be finite numbers.");
  }
  const serialized = JSON.stringify(input.data);
  if (serialized === undefined || serialized.length > MAX_ELEMENT_BYTES) {
    fail("INVALID", "An element exceeds the 128 KB limit. Simplify freehand strokes.");
  }
  return {
    elementId: input.id,
    version: input.version,
    versionNonce: input.versionNonce,
    isDeleted: input.isDeleted,
    data: input.data,
    ...(input.proposalId ? { proposalId: input.proposalId } : {}),
  };
}

/** Last writer wins: higher version, then lower versionNonce on a tie. */
export function incomingWins(
  incoming: { version: number; versionNonce: number },
  stored: { version: number; versionNonce: number },
) {
  return (
    incoming.version > stored.version ||
    (incoming.version === stored.version && incoming.versionNonce < stored.versionNonce)
  );
}

export const push = mutation({
  args: { roomId: v.id("rooms"), elements: v.array(elementInput) },
  handler: async (ctx, { roomId, elements }) => {
    const { user } = await requireRoomRole(ctx, roomId, "editor");
    await rateLimiter.limit(ctx, "elementsPush", {
      key: `${user.userId}:${roomId}`,
      throws: true,
    });
    if (elements.length === 0) return { accepted: 0, skipped: 0, updatedAt: 0 };
    if (elements.length > MAX_ELEMENTS_PER_PUSH) {
      fail("INVALID", `Push at most ${MAX_ELEMENTS_PER_PUSH} elements per call.`);
    }

    const last = await ctx.db
      .query("elements")
      .withIndex("by_room_updated", (q) => q.eq("roomId", roomId))
      .order("desc")
      .take(1);
    let stamp = Math.max(Date.now(), (last[0]?.updatedAt ?? 0) + 1);

    let accepted = 0;
    let skipped = 0;
    for (const raw of elements) {
      const clean = cleanElement(raw);
      const existing = await ctx.db
        .query("elements")
        .withIndex("by_room_element", (q) =>
          q.eq("roomId", roomId).eq("elementId", clean.elementId),
        )
        .unique();
      if (!existing) {
        const roomSize = await ctx.db
          .query("elements")
          .withIndex("by_room_updated", (q) => q.eq("roomId", roomId))
          .take(ROOM_ELEMENT_CAP + 1);
        if (roomSize.length > ROOM_ELEMENT_CAP) {
          fail("CONFLICT", "This room is at its element limit.");
        }
        await ctx.db.insert("elements", { roomId, ...clean, updatedAt: stamp });
        stamp += 1;
        accepted += 1;
        continue;
      }
      if (!incomingWins(clean, existing)) {
        skipped += 1;
        continue;
      }
      await ctx.db.patch(existing._id, { ...clean, updatedAt: stamp });
      stamp += 1;
      accepted += 1;
    }
    return { accepted, skipped, updatedAt: stamp - 1 };
  },
});

function out(element: {
  elementId: string;
  version: number;
  versionNonce: number;
  isDeleted: boolean;
  data: unknown;
  updatedAt: number;
  proposalId?: string;
}) {
  return {
    id: element.elementId,
    version: element.version,
    versionNonce: element.versionNonce,
    isDeleted: element.isDeleted,
    data: element.data,
    updatedAt: element.updatedAt,
    proposalId: element.proposalId ?? null,
  };
}

/**
 * Initial load, oldest first. Non-members get an empty page, never an error that
 * reveals the room exists.
 */
export const load = query({
  args: {
    roomId: v.id("rooms"),
    cursor: v.optional(v.number()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, { roomId, cursor, limit }) => {
    const user = await requireUser(ctx);
    const access = await roomAccessOrNull(ctx, roomId, user.userId);
    if (!access) return { elements: [], nextCursor: null };
    const pageSize = Math.min(Math.max(Math.trunc(limit ?? LOAD_PAGE_SIZE), 1), LOAD_PAGE_SIZE);
    const rows = await ctx.db
      .query("elements")
      .withIndex("by_room_updated", (q) =>
        cursor === undefined
          ? q.eq("roomId", roomId)
          : q.eq("roomId", roomId).gt("updatedAt", cursor),
      )
      .order("asc")
      .take(pageSize + 1);
    const page = rows.slice(0, pageSize);
    return {
      elements: page.map(out),
      nextCursor: rows.length > pageSize ? (page[page.length - 1]?.updatedAt ?? null) : null,
    };
  },
});

/** Live stream. The client asks from lastSeen - 2000 and dedupes by version. */
export const since = query({
  args: { roomId: v.id("rooms"), since: v.number() },
  handler: async (ctx, { roomId, since }) => {
    const user = await requireUser(ctx);
    const access = await roomAccessOrNull(ctx, roomId, user.userId);
    if (!access) return [];
    const rows = await ctx.db
      .query("elements")
      .withIndex("by_room_updated", (q) =>
        q.eq("roomId", roomId).gte("updatedAt", Math.max(0, since)),
      )
      .order("asc")
      .take(SINCE_LIMIT);
    return rows.map(out);
  },
});

/** Preview limits: enough geometry for a card thumbnail, never a full load. */
export const PREVIEW_ROOMS_MAX = 32;
export const PREVIEW_ELEMENTS_MAX = 160;

const PREVIEW_BLOCK_TYPES = [
  "service",
  "database",
  "screen",
  "api",
  "queue",
  "external",
] as const;

type Dict = Record<string, unknown>;

const dict = (value: unknown): Dict | null =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Dict) : null;

const finite = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

const weight = (value: unknown): "committed" | "proposed" =>
  value === "proposed" ? "proposed" : "committed";

/**
 * The compact geometry a dashboard card needs. Only typed blocks and connectors
 * render; anything else is skipped rather than guessed at. Shapes are validated
 * by hand because `data` is `v.any()` (canvas-shaped, never trusted).
 */
function previewItem(data: unknown) {
  const root = dict(data);
  const sr = dict(dict(root?.customData)?.sr);
  if (!root || !sr || sr.v !== 1) return null;
  const status = weight(sr.status);

  if (sr.kind === "block") {
    const type =
      typeof sr.type === "string" &&
      (PREVIEW_BLOCK_TYPES as readonly string[]).includes(sr.type)
        ? (sr.type as (typeof PREVIEW_BLOCK_TYPES)[number])
        : null;
    const x = finite(root.x);
    const y = finite(root.y);
    const w = finite(root.width);
    const h = finite(root.height);
    if (!type || x === null || y === null || w === null || h === null || w <= 0 || h <= 0) {
      return null;
    }
    const name = typeof sr.name === "string" ? sr.name.slice(0, 80) : "";
    return { kind: "block" as const, block: { x, y, w, h, type, name, status } };
  }

  if (sr.kind === "connector") {
    const raw = Array.isArray(root.points) ? root.points : null;
    if (!raw || raw.length < 2 || raw.length > 24) return null;
    const originX = finite(root.x) ?? 0;
    const originY = finite(root.y) ?? 0;
    const points: [number, number][] = [];
    for (const pair of raw) {
      if (!Array.isArray(pair) || pair.length < 2) return null;
      const px = finite(pair[0]);
      const py = finite(pair[1]);
      if (px === null || py === null) return null;
      points.push([originX + px, originY + py]);
    }
    return { kind: "link" as const, link: { points, status } };
  }

  return null;
}

/**
 * Dashboard thumbnails, in one call per visible card. Members only; rooms the
 * caller cannot see are absent, so a probe learns nothing. Bounded so a preview
 * can never become a full document load.
 */
export const previews = query({
  args: { roomIds: v.array(v.id("rooms")) },
  handler: async (ctx, { roomIds }) => {
    const user = await requireUser(ctx);
    if (roomIds.length > PREVIEW_ROOMS_MAX) {
      fail("INVALID", `Preview at most ${PREVIEW_ROOMS_MAX} rooms per call.`);
    }
    const scenes = [] as Array<{
      roomId: Id<"rooms">;
      blocks: Array<{
        x: number;
        y: number;
        w: number;
        h: number;
        type: (typeof PREVIEW_BLOCK_TYPES)[number];
        name: string;
        status: "committed" | "proposed";
      }>;
      links: Array<{ points: [number, number][]; status: "committed" | "proposed" }>;
    }>;

    for (const roomId of new Set(roomIds)) {
      const access = await roomAccessOrNull(ctx, roomId, user.userId);
      if (!access) continue;
      const rows = await ctx.db
        .query("elements")
        .withIndex("by_room_updated", (q) => q.eq("roomId", roomId))
        .take(PREVIEW_ELEMENTS_MAX);
      const blocks: (typeof scenes)[number]["blocks"] = [];
      const links: (typeof scenes)[number]["links"] = [];
      for (const row of rows) {
        if (row.isDeleted) continue;
        const item = previewItem(row.data);
        if (!item) continue;
        if (item.kind === "block") blocks.push(item.block);
        else links.push(item.link);
      }
      scenes.push({ roomId, blocks, links });
    }
    return scenes;
  },
});
