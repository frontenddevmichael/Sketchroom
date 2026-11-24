import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireRoomRole, requireUser, roomAccessOrNull } from "./lib/authz";
import { fail } from "./lib/errors";
import { rateLimiter } from "./rateLimiter";

/**
 * Presence is a row per member per room, refreshed by heartbeat (docs/01
 * section 5). The client reads it as a live query, so a pointer move on one
 * machine reaches the other members without polling. A row older than the TTL
 * is treated as gone, and the cron deletes it.
 */
export const PRESENCE_TTL_MS = 15_000;

export const heartbeat = mutation({
  args: {
    roomId: v.id("rooms"),
    x: v.number(),
    y: v.number(),
    state: v.union(v.literal("active"), v.literal("idle")),
  },
  handler: async (ctx, { roomId, x, y, state }) => {
    const { user } = await requireRoomRole(ctx, roomId, "viewer");
    await rateLimiter.limit(ctx, "presenceHeartbeat", {
      key: `${user.userId}:${roomId}`,
      throws: true,
    });
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      fail("INVALID", "Pointer coordinates must be finite numbers.");
    }
    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", user.userId))
      .unique();
    const name = profile?.name ?? user.name;
    const seenAt = Date.now();
    const existing = await ctx.db
      .query("roomPresence")
      .withIndex("by_room_user", (q) => q.eq("roomId", roomId).eq("userId", user.userId))
      .unique();
    if (existing) {
      await ctx.db.patch(existing._id, { name, x, y, state, seenAt });
    } else {
      await ctx.db.insert("roomPresence", {
        roomId,
        userId: user.userId,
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

/** Called when the canvas unmounts, so a closed tab leaves no cursor behind. */
export const leave = mutation({
  args: { roomId: v.id("rooms") },
  handler: async (ctx, { roomId }) => {
    const { user } = await requireRoomRole(ctx, roomId, "viewer");
    const existing = await ctx.db
      .query("roomPresence")
      .withIndex("by_room_user", (q) => q.eq("roomId", roomId).eq("userId", user.userId))
      .unique();
    if (existing) await ctx.db.delete(existing._id);
    return null;
  },
});

/**
 * Everyone else currently in the room, oldest heartbeat first so cursor order
 * stays stable between renders. Never returns the caller: their cursor is drawn
 * by the canvas itself.
 */
export const list = query({
  args: { roomId: v.id("rooms") },
  handler: async (ctx, { roomId }) => {
    const user = await requireUser(ctx);
    const access = await roomAccessOrNull(ctx, roomId, user.userId);
    if (!access) return [];
    const cutoff = Date.now() - PRESENCE_TTL_MS;
    const rows = await ctx.db
      .query("roomPresence")
      .withIndex("by_room", (q) => q.eq("roomId", roomId))
      .collect();
    return rows
      .filter((row) => row.userId !== user.userId && row.seenAt >= cutoff)
      .sort((a, b) => a.seenAt - b.seenAt || a.userId.localeCompare(b.userId))
      .map((row) => ({
        userId: row.userId,
        name: row.name,
        x: row.x,
        y: row.y,
        state: row.state,
        seenAt: row.seenAt,
      }));
  },
});
