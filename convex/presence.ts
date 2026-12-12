import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireRoomRole, requireUser, roomAccessOrNull } from "./lib/authz";
import { fail } from "./lib/errors";
import { rateLimiter } from "./rateLimiter";

/**
 * Presence is a row per open tab per room, refreshed by heartbeat (docs/01
 * section 5). A row carries the tab's `clientId` next to the member, so two
 * tabs or two devices signed in as the same person still see each other. The
 * client reads it as a live query, so a pointer move on one machine reaches the
 * other tabs without polling. A row older than the TTL is treated as gone, and
 * the cron deletes it.
 */
export const PRESENCE_TTL_MS = 15_000;
const MAX_CLIENT_ID = 64;

/** The tab id is client-chosen, so it is validated like any other input. */
function checkClientId(clientId: string) {
  if (clientId.length === 0 || clientId.length > MAX_CLIENT_ID) {
    fail("INVALID", "Presence needs a tab id of 1 to 64 characters.");
  }
}

const args = {
  roomId: v.id("rooms"),
  clientId: v.string(),
};

export const heartbeat = mutation({
  args: {
    ...args,
    x: v.number(),
    y: v.number(),
    state: v.union(v.literal("active"), v.literal("idle")),
  },
  handler: async (ctx, { roomId, clientId, x, y, state }) => {
    const { user } = await requireRoomRole(ctx, roomId, "viewer");
    checkClientId(clientId);
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      fail("INVALID", "Pointer coordinates must be finite numbers.");
    }
    await rateLimiter.limit(ctx, "presenceHeartbeat", {
      key: `${user.userId}:${roomId}:${clientId}`,
      throws: true,
    });
    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", user.userId))
      .unique();
    const name = profile?.name ?? user.name;
    const seenAt = Date.now();
    const existing = await ctx.db
      .query("roomPresence")
      .withIndex("by_room_member_tab", (q) =>
        q.eq("roomId", roomId).eq("userId", user.userId).eq("clientId", clientId),
      )
      .unique();
    if (existing) {
      await ctx.db.patch(existing._id, { name, x, y, state, seenAt });
    } else {
      await ctx.db.insert("roomPresence", {
        roomId,
        userId: user.userId,
        clientId,
        name,
        x,
        y,
        state,
        seenAt,
      });
    }
    return null;
  },
});

/**
 * Called when the canvas unmounts. Closing a tab skips React cleanup, so the
 * row also falls out of `list` after the TTL and the cron deletes it.
 */
export const leave = mutation({
  args,
  handler: async (ctx, { roomId, clientId }) => {
    const { user } = await requireRoomRole(ctx, roomId, "viewer");
    checkClientId(clientId);
    const existing = await ctx.db
      .query("roomPresence")
      .withIndex("by_room_member_tab", (q) =>
        q.eq("roomId", roomId).eq("userId", user.userId).eq("clientId", clientId),
      )
      .unique();
    if (existing) await ctx.db.delete(existing._id);
    return null;
  },
});

/**
 * Everyone else currently in the room, oldest heartbeat first so cursor order
 * stays stable between renders. Never returns the caller's own tab: that cursor
 * is drawn by the canvas itself.
 */
export const list = query({
  args,
  handler: async (ctx, { roomId, clientId }) => {
    const user = await requireUser(ctx);
    const access = await roomAccessOrNull(ctx, roomId, user.userId);
    if (!access) return [];
    const cutoff = Date.now() - PRESENCE_TTL_MS;
    const rows = await ctx.db
      .query("roomPresence")
      .withIndex("by_room", (q) => q.eq("roomId", roomId))
      .collect();
    return rows
      .filter((row) => row.clientId !== clientId && row.seenAt >= cutoff)
      .sort((a, b) => a.seenAt - b.seenAt || a.clientId.localeCompare(b.clientId))
      .map((row) => ({
        userId: row.userId,
        clientId: row.clientId,
        name: row.name,
        x: row.x,
        y: row.y,
        state: row.state,
        seenAt: row.seenAt,
      }));
  },
});
