import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireRoomRole, requireUser, roomAccessOrNull } from "./lib/authz";
import { fail } from "./lib/errors";
import { hashToken, randomToken } from "./lib/tokens";
import { rateLimiter } from "./rateLimiter";

const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** Returns the raw token once; only its hash is stored. */
export const create = mutation({
  args: {
    roomId: v.id("rooms"),
    email: v.optional(v.string()),
    role: v.union(v.literal("editor"), v.literal("viewer")),
  },
  handler: async (ctx, { roomId, email, role }) => {
    const { user } = await requireRoomRole(ctx, roomId, "owner");
    await rateLimiter.limit(ctx, "inviteCreate", { key: user.userId, throws: true });
    const cleaned = email?.trim().toLowerCase();
    if (cleaned !== undefined && (cleaned.length < 3 || !cleaned.includes("@"))) {
      fail("INVALID", "Enter a valid email address.");
    }
    const token = randomToken();
    const now = Date.now();
    await ctx.db.insert("invites", {
      roomId,
      ...(cleaned ? { email: cleaned } : {}),
      tokenHash: await hashToken(token),
      role,
      expiresAt: now + INVITE_TTL_MS,
      createdBy: user.userId,
    });
    return { token, expiresAt: now + INVITE_TTL_MS };
  },
});

export const list = query({
  args: { roomId: v.id("rooms") },
  handler: async (ctx, { roomId }) => {
    const user = await requireUser(ctx);
    const access = await roomAccessOrNull(ctx, roomId, user.userId);
    if (!access || access.role !== "owner") return [];
    const invites = await ctx.db
      .query("invites")
      .withIndex("by_room", (q) => q.eq("roomId", roomId))
      .collect();
    return invites.map((invite) => ({
      id: invite._id,
      email: invite.email ?? null,
      role: invite.role,
      expiresAt: invite.expiresAt,
      usedAt: invite.usedAt ?? null,
    }));
  },
});

export const accept = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const user = await requireUser(ctx);
    if (token.length < 16) fail("INVALID", "That invite link is not valid.");
    const tokenHash = await hashToken(token);
    const invite = await ctx.db
      .query("invites")
      .withIndex("by_token_hash", (q) => q.eq("tokenHash", tokenHash))
      .unique();
    if (!invite) fail("NOT_FOUND", "That invite link is not valid.");
    if (invite.usedAt !== undefined) fail("CONFLICT", "That invite has already been used.");
    if (invite.expiresAt < Date.now()) fail("CONFLICT", "That invite has expired.");

    const existing = await ctx.db
      .query("roomMembers")
      .withIndex("by_room_user", (q) => q.eq("roomId", invite.roomId).eq("userId", user.userId))
      .unique();
    const room = await ctx.db.get(invite.roomId);
    if (!room) fail("NOT_FOUND", "That room no longer exists.");

    if (!existing && room.ownerId !== user.userId) {
      await ctx.db.insert("roomMembers", {
        roomId: invite.roomId,
        userId: user.userId,
        role: invite.role,
        addedAt: Date.now(),
      });
    }
    await ctx.db.patch(invite._id, { usedAt: Date.now() });
    return invite.roomId;
  },
});

export const revoke = mutation({
  args: { inviteId: v.id("invites") },
  handler: async (ctx, { inviteId }) => {
    const invite = await ctx.db.get(inviteId);
    if (!invite) fail("NOT_FOUND", "That invite does not exist.");
    await requireRoomRole(ctx, invite.roomId, "owner");
    await ctx.db.delete(invite._id);
    return null;
  },
});
