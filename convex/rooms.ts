import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import { ensureProfile, requireRoomRole, requireUser, roomAccessOrNull } from "./lib/authz";
import { deleteRoomContents } from "./lib/cascade";
import { fail } from "./lib/errors";
import { rateLimiter } from "./rateLimiter";

function summary(room: Doc<"rooms">, role: "owner" | "editor" | "viewer") {
  return {
    id: room._id,
    name: room.name,
    role,
    aiEnabled: room.aiEnabled,
    createdAt: room.createdAt,
    updatedAt: room.updatedAt,
    archivedAt: room.archivedAt ?? null,
  };
}

function validName(name: string) {
  const trimmed = name.trim();
  if (trimmed.length < 1 || trimmed.length > 80) {
    fail("INVALID", "Room names are 1 to 80 characters.");
  }
  return trimmed;
}

export const create = mutation({
  args: { name: v.string() },
  handler: async (ctx, { name }) => {
    const user = await requireUser(ctx);
    await rateLimiter.limit(ctx, "roomCreate", { key: user.userId, throws: true });
    const now = Date.now();
    const roomId = await ctx.db.insert("rooms", {
      ownerId: user.userId,
      name: validName(name),
      createdAt: now,
      updatedAt: now,
      aiEnabled: true,
    });
    await ctx.db.insert("roomMembers", {
      roomId,
      userId: user.userId,
      role: "owner",
      addedAt: now,
    });
    await ensureProfile(ctx, user);
    return roomId;
  },
});

export const list = query({
  args: { archived: v.optional(v.boolean()) },
  handler: async (ctx, { archived }) => {
    const user = await requireUser(ctx);
    const memberships = await ctx.db
      .query("roomMembers")
      .withIndex("by_user", (q) => q.eq("userId", user.userId))
      .collect();
    const rooms = [];
    for (const membership of memberships) {
      const room = await ctx.db.get(membership.roomId);
      if (!room) continue;
      const isArchived = room.archivedAt !== undefined;
      if (archived ? !isArchived : isArchived) continue;
      rooms.push(summary(room, membership.role));
    }
    rooms.sort((a, b) => b.updatedAt - a.updatedAt || a.name.localeCompare(b.name));
    return rooms;
  },
});

/**
 * Honest dashboard counters: live rooms you belong to, distinct collaborators
 * across them (excluding you), and proposals you started this calendar month.
 */
export const stats = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const memberships = await ctx.db
      .query("roomMembers")
      .withIndex("by_user", (q) => q.eq("userId", user.userId))
      .collect();
    const roomIds = new Set(memberships.map((membership) => membership.roomId));
    let rooms = 0;
    const collaborators = new Set<string>();
    for (const roomId of roomIds) {
      const room = await ctx.db.get(roomId);
      if (!room || room.archivedAt !== undefined) continue;
      rooms += 1;
      const members = await ctx.db
        .query("roomMembers")
        .withIndex("by_room", (q) => q.eq("roomId", roomId))
        .collect();
      for (const member of members) {
        if (member.userId !== user.userId) collaborators.add(member.userId);
      }
    }
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    const proposals = await ctx.db
      .query("proposals")
      .withIndex("by_creator", (q) => q.eq("createdBy", user.userId))
      .collect();
    const proposalsThisMonth = proposals.filter(
      (proposal) => proposal.createdAt >= monthStart.getTime() && roomIds.has(proposal.roomId),
    ).length;
    return { rooms, collaborators: collaborators.size, proposalsThisMonth };
  },
});

export const get = query({
  args: { roomId: v.id("rooms") },
  handler: async (ctx, { roomId }) => {
    const user = await requireUser(ctx);
    const access = await roomAccessOrNull(ctx, roomId, user.userId);
    if (!access) return null;
    return summary(access.room, access.role);
  },
});

export const rename = mutation({
  args: { roomId: v.id("rooms"), name: v.string() },
  handler: async (ctx, { roomId, name }) => {
    const { room } = await requireRoomRole(ctx, roomId, "owner");
    await ctx.db.patch(room._id, { name: validName(name), updatedAt: Date.now() });
    return null;
  },
});

export const setAiEnabled = mutation({
  args: { roomId: v.id("rooms"), aiEnabled: v.boolean() },
  handler: async (ctx, { roomId, aiEnabled }) => {
    const { room } = await requireRoomRole(ctx, roomId, "owner");
    await ctx.db.patch(room._id, { aiEnabled, updatedAt: Date.now() });
    return null;
  },
});

export const archive = mutation({
  args: { roomId: v.id("rooms"), archived: v.boolean() },
  handler: async (ctx, { roomId, archived }) => {
    const { room } = await requireRoomRole(ctx, roomId, "owner");
    const now = Date.now();
    await ctx.db.patch(room._id, {
      archivedAt: archived ? now : undefined,
      updatedAt: now,
    });
    return null;
  },
});

export const remove = mutation({
  args: { roomId: v.id("rooms") },
  handler: async (ctx, { roomId }) => {
    const { room } = await requireRoomRole(ctx, roomId, "owner");
    await deleteRoomContents(ctx, room._id);
    return null;
  },
});
