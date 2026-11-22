import { ConvexError } from "convex/values";

export type ErrorCode =
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "INVALID"
  | "CONFLICT"
  | "INSUFFICIENT_CREDITS"
  | "RATE_LIMITED";

/** Typed errors cross the client boundary; messages never carry content or secrets. */
export function fail(code: ErrorCode, message: string): never {
  throw new ConvexError({ code, message });
}
