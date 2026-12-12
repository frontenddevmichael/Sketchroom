import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireRoomRole, requireUser, roomAccessOrNull } from "./lib/authz";
import { fail } from "./lib/errors";

export const list = query({
  args: { roomId: v.id("rooms") },
  handler: async (ctx, { roomId }) => {
    const user = await requireUser(ctx);
    const access = await roomAccessOrNull(ctx, roomId, user.userId);
    if (!access) return [];
    const members = await ctx.db
      .query("roomMembers")
      .withIndex("by_room", (q) => q.eq("roomId", roomId))
      .collect();
    const rows = [];
    for (const member of members) {
      const profile = await ctx.db
        .query("profiles")
        .withIndex("by_user", (q) => q.eq("userId", member.userId))
        .unique();
      rows.push({
        userId: member.userId,
        name: profile?.name ?? "Member",
        email: profile?.email ?? null,
        avatarUrl: profile?.avatarUrl ?? null,
        role: member.userId === access.room.ownerId ? ("owner" as const) : member.role,
        addedAt: member.addedAt,
      });
    }
    rows.sort((a, b) => a.addedAt - b.addedAt);
    return rows;
  },
});

export const setRole = mutation({
  args: {
    roomId: v.id("rooms"),
    userId: v.string(),
    role: v.union(v.literal("editor"), v.literal("viewer")),
  },
  handler: async (ctx, { roomId, userId, role }) => {
    const { room } = await requireRoomRole(ctx, roomId, "owner");
    if (userId === room.ownerId) {
      fail("INVALID", "The owner's role cannot be changed.");
    }
    const membership = await ctx.db
      .query("roomMembers")
      .withIndex("by_room_user", (q) => q.eq("roomId", roomId).eq("userId", userId))
      .unique();
    if (!membership) fail("NOT_FOUND", "That person is not a member of this room.");
    await ctx.db.patch(membership._id, { role });
    return null;
  },
});

export const remove = mutation({
  args: { roomId: v.id("rooms"), userId: v.string() },
  handler: async (ctx, { roomId, userId }) => {
    const { room } = await requireRoomRole(ctx, roomId, "owner");
    if (userId === room.ownerId) {
      fail("INVALID", "The owner cannot be removed from their own room.");
    }
    const membership = await ctx.db
      .query("roomMembers")
      .withIndex("by_room_user", (q) => q.eq("roomId", roomId).eq("userId", userId))
      .unique();
    if (!membership) fail("NOT_FOUND", "That person is not a member of this room.");
    await ctx.db.delete(membership._id);
    return null;
  },
});
