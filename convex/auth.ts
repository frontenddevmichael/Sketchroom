import { Password } from "@convex-dev/auth/providers/Password";
import { convexAuth } from "@convex-dev/auth/server";

/**
 * Email + password sign-in. No third-party provider and no transactional email
 * is needed for this method, so accounts work before GitHub/Google/Resend keys
 * exist. Add the OAuth providers to this list once their client ids are set.
 */
export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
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
