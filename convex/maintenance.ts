import { internalMutation } from "./_generated/server";
import { applyMonthlyGrant } from "./credits";

const DAY_MS = 24 * 60 * 60 * 1000;
const TOMBSTONE_DAYS = 30;
const LOG_DAYS = 30;

/** Deletions are tombstones for a month so late syncs cannot resurrect them. */
export const purgeTombstones = internalMutation({
  args: {},
  handler: async (ctx) => {
    const cutoff = Date.now() - TOMBSTONE_DAYS * DAY_MS;
    const stale = await ctx.db
      .query("elements")
      .withIndex("by_updated", (q) => q.lt("updatedAt", cutoff))
      .take(200);
    let deleted = 0;
    for (const element of stale) {
      if (element.isDeleted) {
        await ctx.db.delete(element._id);
        deleted += 1;
      }
    }
    return { deleted };
  },
});

export const purgeErrorLogs = internalMutation({
  args: {},
  handler: async (ctx) => {
    const cutoff = Date.now() - LOG_DAYS * DAY_MS;
    const stale = await ctx.db
      .query("errorLogs")
      .withIndex("by_created", (q) => q.lt("createdAt", cutoff))
      .take(200);
    for (const log of stale) await ctx.db.delete(log._id);
    return { deleted: stale.length };
  },
});

/** Presence rows are disposable: a minute without a heartbeat means gone. */
export const purgePresence = internalMutation({
  args: {},
  handler: async (ctx) => {
    const cutoff = Date.now() - 60_000;
    const stale = await ctx.db
      .query("roomPresence")
      .withIndex("by_seen", (q) => q.lt("seenAt", cutoff))
      .take(500);
    for (const row of stale) await ctx.db.delete(row._id);
    return { deleted: stale.length };
  },
});

export function periodOf(timestamp: number) {
  const date = new Date(timestamp);
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

/**
 * Daily run. `applyMonthlyGrant` is idempotent per user per month, so repeating
 * this within a month never grants twice. The floor comes from server config.
 */
export const grantAllMonthly = internalMutation({
  args: {},
  handler: async (ctx) => {
    const period = periodOf(Date.now());
    const profiles = await ctx.db.query("profiles").take(200);
    let granted = 0;
    for (const profile of profiles) {
      const result = await applyMonthlyGrant(ctx, profile.userId, period);
      granted += result.granted;
    }
    return { period, granted };
  },
});
