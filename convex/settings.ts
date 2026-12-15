import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { ensureProfile, requireUser } from "./lib/authz";
import { deleteRoomContents } from "./lib/cascade";
import { fail } from "./lib/errors";
import { rateLimiter } from "./rateLimiter";

export const updateProfile = mutation({
  args: { name: v.string() },
  handler: async (ctx, { name }) => {
    const user = await requireUser(ctx);
    const trimmed = name.trim();
    if (trimmed.length < 1 || trimmed.length > 80) {
      fail("INVALID", "Profile names are 1 to 80 characters.");
    }
    const profileId = await ensureProfile(ctx, user);
    await ctx.db.patch(profileId, { name: trimmed });
    return null;
  },
});

/** One-time upload URL for a profile avatar; the client POSTs the file, then calls updateAvatar. */
export const avatarUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    await rateLimiter.limit(ctx, "avatarUpload", { key: user.userId, throws: true });
    return await ctx.storage.generateUploadUrl();
  },
});

export const updateAvatar = mutation({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, { storageId }) => {
    const user = await requireUser(ctx);
    const url = await ctx.storage.getUrl(storageId);
    if (!url) fail("INVALID", "That image could not be used.");
    const profileId = await ensureProfile(ctx, user);
    await ctx.db.patch(profileId, { avatarUrl: url });
    return null;
  },
});

export const removeAvatar = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const profileId = await ensureProfile(ctx, user);
    await ctx.db.patch(profileId, { avatarUrl: undefined });
    return null;
  },
});

export const setHideAi = mutation({
  args: { hideAi: v.boolean() },
  handler: async (ctx, { hideAi }) => {
    const user = await requireUser(ctx);
    const profileId = await ensureProfile(ctx, user);
    await ctx.db.patch(profileId, { hideAi });
    return null;
  },
});

/** Everything this user owns or wrote, as JSON. No other member's content. */
export const exportData = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", user.userId))
      .unique();
    const ownedRooms = await ctx.db
      .query("rooms")
      .withIndex("by_owner", (q) => q.eq("ownerId", user.userId))
      .collect();
    const memberships = await ctx.db
      .query("roomMembers")
      .withIndex("by_user", (q) => q.eq("userId", user.userId))
      .collect();
    const ledger = await ctx.db
      .query("creditLedger")
      .withIndex("by_user", (q) => q.eq("userId", user.userId))
      .collect();
    const payments = await ctx.db
      .query("payments")
      .withIndex("by_user", (q) => q.eq("userId", user.userId))
      .collect();
    const balance = await ctx.db
      .query("creditBalances")
      .withIndex("by_user", (q) => q.eq("userId", user.userId))
      .unique();
    return {
      exportedAt: Date.now(),
      profile: profile
        ? { name: profile.name, avatarUrl: profile.avatarUrl ?? null, hideAi: profile.hideAi }
        : null,
      rooms: ownedRooms.map((room) => ({
        id: room._id,
        name: room.name,
        createdAt: room.createdAt,
        archivedAt: room.archivedAt ?? null,
      })),
      memberships: memberships.map((member) => ({ roomId: member.roomId, role: member.role })),
      credits: {
        balance: balance?.balance ?? 0,
        ledger: ledger.map((entry) => ({
          delta: entry.delta,
          kind: entry.kind,
          reason: entry.reason,
          createdAt: entry.createdAt,
        })),
      },
      payments: payments.map((payment) => ({
        reference: payment.reference,
        packId: payment.packId,
        amount: payment.amount,
        currency: payment.currency,
        status: payment.status,
        createdAt: payment.createdAt,
      })),
    };
  },
});

export const deleteAccount = mutation({
  args: { confirm: v.literal("delete my account") },
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    await rateLimiter.limit(ctx, "accountDelete", { key: user.userId, throws: true });

    const ownedRooms = await ctx.db
      .query("rooms")
      .withIndex("by_owner", (q) => q.eq("ownerId", user.userId))
      .collect();
    for (const room of ownedRooms) await deleteRoomContents(ctx, room._id);

    const memberships = await ctx.db
      .query("roomMembers")
      .withIndex("by_user", (q) => q.eq("userId", user.userId))
      .collect();
    for (const membership of memberships) await ctx.db.delete(membership._id);

    const invites = await ctx.db
      .query("invites")
      .withIndex("by_creator", (q) => q.eq("createdBy", user.userId))
      .collect();
    for (const invite of invites) await ctx.db.delete(invite._id);

    const comments = await ctx.db
      .query("comments")
      .withIndex("by_author", (q) => q.eq("authorId", user.userId))
      .collect();
    for (const comment of comments) await ctx.db.delete(comment._id);

    const proposals = await ctx.db
      .query("proposals")
      .withIndex("by_creator", (q) => q.eq("createdBy", user.userId))
      .collect();
    for (const proposal of proposals) await ctx.db.delete(proposal._id);

    const runs = await ctx.db
      .query("aiRuns")
      .withIndex("by_user", (q) => q.eq("userId", user.userId))
      .collect();
    for (const run of runs) await ctx.db.delete(run._id);

    const payments = await ctx.db
      .query("payments")
      .withIndex("by_user", (q) => q.eq("userId", user.userId))
      .collect();
    for (const payment of payments) await ctx.db.delete(payment._id);

    const ledger = await ctx.db
      .query("creditLedger")
      .withIndex("by_user", (q) => q.eq("userId", user.userId))
      .collect();
    for (const entry of ledger) await ctx.db.delete(entry._id);

    const balance = await ctx.db
      .query("creditBalances")
      .withIndex("by_user", (q) => q.eq("userId", user.userId))
      .unique();
    if (balance) await ctx.db.delete(balance._id);

    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", user.userId))
      .unique();
    if (profile) await ctx.db.delete(profile._id);

    return null;
  },
});
