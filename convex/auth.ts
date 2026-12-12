import { Password } from "@convex-dev/auth/providers/Password";
import { convexAuth } from "@convex-dev/auth/server";

/**
 * Email + password sign-in. No third-party provider and no transactional email
 * is needed for this method, so accounts work before GitHub/Google/Resend keys
 * exist. Add the OAuth providers to this list once their client ids are set.
 */
export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  /**
   * `ctx.auth.getUserIdentity()` only carries the claims written into the
   * token, and by default that is the subject alone. The display name and
   * email live on the auth user row, so copy them into every token; without
   * this, cursors, presence and the member list have nothing to show.
   */
  jwt: {
    customClaims: async (ctx, { userId }) => {
      const user = await ctx.db.get(userId);
      const email = typeof user?.email === "string" ? user.email : undefined;
      const typed = typeof user?.name === "string" ? user.name.trim() : "";
      return { name: typed || email, email };
    },
  },
  providers: [
    Password({
      // The sign-up form's name becomes the profile name; never required.
      profile(params) {
        const email = String(params.email);
        const typed = typeof params.name === "string" ? params.name.trim() : "";
        return { email, name: typed || email.split("@")[0] || "Member" };
      },
    }),
  ],
});
