import { v } from "convex/values";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { internalMutation, query } from "./_generated/server";
import { requireUser } from "./lib/authz";
import { fail } from "./lib/errors";

type LedgerKind = "grant" | "purchase" | "reserve" | "refund" | "adjust";

async function balanceRow(ctx: MutationCtx | QueryCtx, userId: string) {
  return await ctx.db
    .query("creditBalances")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .unique();
}

async function balanceOf(ctx: MutationCtx | QueryCtx, userId: string) {
  return (await balanceRow(ctx, userId))?.balance ?? 0;
}

function validAmount(amount: number) {
  if (!Number.isInteger(amount) || amount <= 0) {
    fail("INVALID", "Credit amounts must be positive whole numbers.");
  }
}

/**
 * The only way balance changes. The ledger row and the balance are written in
 * one mutation, and a repeated idempotency key is a no-op.
 */
async function applyEntry(
  ctx: MutationCtx,
  entry: {
    userId: string;
    delta: number;
    kind: LedgerKind;
    ref: string;
    reason: string;
    key: string;
  },
) {
  const existing = await ctx.db
    .query("creditLedger")
    .withIndex("by_key", (q) => q.eq("idempotencyKey", entry.key))
    .unique();
  if (existing) return { applied: false, balance: await balanceOf(ctx, entry.userId) };

  const row = await balanceRow(ctx, entry.userId);
  const next = (row?.balance ?? 0) + entry.delta;
  if (next < 0) fail("INSUFFICIENT_CREDITS", "Not enough credits for this action.");
  const now = Date.now();
  if (row) await ctx.db.patch(row._id, { balance: next, updatedAt: now });
  else await ctx.db.insert("creditBalances", { userId: entry.userId, balance: next, updatedAt: now });
  await ctx.db.insert("creditLedger", {
    userId: entry.userId,
    delta: entry.delta,
    kind: entry.kind,
    ref: entry.ref,
    reason: entry.reason,
    idempotencyKey: entry.key,
    createdAt: now,
  });
  return { applied: true, balance: next };
}

/** Server-side only: a client can never mint or spend its own credits. */
export const reserve = internalMutation({
  args: {
    userId: v.string(),
    amount: v.number(),
    ref: v.string(),
    reason: v.string(),
  },
  handler: async (ctx, { userId, amount, ref, reason }) => {
    validAmount(amount);
    return await applyEntry(ctx, {
      userId,
      delta: -amount,
      kind: "reserve",
      ref,
      reason,
      key: `reserve:${ref}`,
    });
  },
});

export const refund = internalMutation({
  args: {
    userId: v.string(),
    amount: v.number(),
    ref: v.string(),
    reason: v.string(),
  },
  handler: async (ctx, { userId, amount, ref, reason }) => {
    validAmount(amount);
    const reserved = await ctx.db
      .query("creditLedger")
      .withIndex("by_key", (q) => q.eq("idempotencyKey", `reserve:${ref}`))
      .unique();
    if (!reserved) fail("CONFLICT", "There is no reservation to refund.");
    return await applyEntry(ctx, {
      userId,
      delta: amount,
      kind: "refund",
      ref,
      reason,
      key: `refund:${ref}`,
    });
  },
});

export const grantPurchase = internalMutation({
  args: {
    userId: v.string(),
    amount: v.number(),
    ref: v.string(),
    reason: v.string(),
  },
  handler: async (ctx, { userId, amount, ref, reason }) => {
    validAmount(amount);
    return await applyEntry(ctx, {
      userId,
      delta: amount,
      kind: "purchase",
      ref,
      reason,
      key: `purchase:${ref}`,
    });
  },
});

function monthlyFloor() {
  const raw = process.env.MONTHLY_GRANT_CREDITS;
  const value = raw ? Number.parseInt(raw, 10) : 0;
  return Number.isFinite(value) && value > 0 ? value : 0;
}

/** Tops a user up to the monthly floor. The floor is owner-set server config. */
export async function applyMonthlyGrant(ctx: MutationCtx, userId: string, period: string) {
  const floor = monthlyFloor();
  if (floor === 0) return { granted: 0, balance: await balanceOf(ctx, userId) };
  const current = await balanceOf(ctx, userId);
  if (current >= floor) return { granted: 0, balance: current };
  const result = await applyEntry(ctx, {
    userId,
    delta: floor - current,
    kind: "grant",
    ref: period,
    reason: "Monthly credit floor",
    key: `grant:${userId}:${period}`,
  });
  return { granted: result.applied ? floor - current : 0, balance: result.balance };
}

export const grantMonthly = internalMutation({
  args: { userId: v.string(), period: v.string() },
  handler: async (ctx, { userId, period }) => await applyMonthlyGrant(ctx, userId, period),
});

export const balance = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    return await balanceOf(ctx, user.userId);
  },
});

export const ledger = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, { limit }) => {
    const user = await requireUser(ctx);
    const take = Math.min(Math.max(Math.trunc(limit ?? 50), 1), 100);
    const rows = await ctx.db
      .query("creditLedger")
      .withIndex("by_user", (q) => q.eq("userId", user.userId))
      .order("desc")
      .take(take);
    return rows.map((row) => ({
      id: row._id,
      delta: row.delta,
      kind: row.kind,
      reason: row.reason,
      createdAt: row.createdAt,
    }));
  },
});
