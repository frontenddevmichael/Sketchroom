/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as auth from "../auth.js";
import type * as credits from "../credits.js";
import type * as crons from "../crons.js";
import type * as elements from "../elements.js";
import type * as http from "../http.js";
import type * as invites from "../invites.js";
import type * as lib_authz from "../lib/authz.js";
import type * as lib_cascade from "../lib/cascade.js";
import type * as lib_errors from "../lib/errors.js";
import type * as lib_tokens from "../lib/tokens.js";
import type * as maintenance from "../maintenance.js";
import type * as members from "../members.js";
import type * as presence from "../presence.js";
import type * as profiles from "../profiles.js";
import type * as rateLimiter from "../rateLimiter.js";
import type * as rooms from "../rooms.js";
import type * as settings from "../settings.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  auth: typeof auth;
  credits: typeof credits;
  crons: typeof crons;
  elements: typeof elements;
  http: typeof http;
  invites: typeof invites;
  "lib/authz": typeof lib_authz;
  "lib/cascade": typeof lib_cascade;
  "lib/errors": typeof lib_errors;
  "lib/tokens": typeof lib_tokens;
  maintenance: typeof maintenance;
  members: typeof members;
  presence: typeof presence;
  profiles: typeof profiles;
  rateLimiter: typeof rateLimiter;
  rooms: typeof rooms;
  settings: typeof settings;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  rateLimiter: import("@convex-dev/rate-limiter/_generated/component.js").ComponentApi<"rateLimiter">;
};
