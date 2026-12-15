import { mutation, query } from "./_generated/server";
import { ensureProfile, requireUser } from "./lib/authz";

/** Called by the app after sign-in; safe to repeat. */
export const ensure = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    return await ensureProfile(ctx, user);
  },
});

export const me = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", user.userId))
      .unique();
    return profile
      ? {
          name: profile.name,
          email: profile.email ?? null,
          avatarUrl: profile.avatarUrl ?? null,
          hideAi: profile.hideAi,
          onboardedAt: profile.onboardedAt ?? null,
        }
      : null;
  },
});

