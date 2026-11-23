import type { AuthConfig } from "convex/server";

/**
 * Access tokens are minted by the auth component on this deployment, so the
 * provider domain is the deployment's own site URL. Never a hardcoded origin.
 */
export default {
  providers: [{ domain: process.env.CONVEX_SITE_URL as string, applicationID: "convex" }],
} satisfies AuthConfig;
