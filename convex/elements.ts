import { v } from "convex/values";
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
