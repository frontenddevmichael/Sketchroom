import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { fail } from "./errors";

export type Ctx = QueryCtx | MutationCtx;
export type Role = "owner" | "editor" | "viewer";

const RANK: Record<Role, number> = { viewer: 1, editor: 2, owner: 3 };

export type SessionUser = {
  userId: string;
  name: string;
  email: string | null;
  avatarUrl: string | null;
};

/**
 * Convex Auth sets `subject` to `${userId}|${sessionId}`. Storing that would
 * make every sign-in a new person, so ownership and membership use the user
 * part only; the session part changes with each token.
 */
export function subjectUserId(subject: string): string {
  const separator = subject.indexOf("|");
  return separator === -1 ? subject : subject.slice(0, separator);
}

export async function requireUser(ctx: Ctx): Promise<SessionUser> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) fail("UNAUTHENTICATED", "Sign in to continue.");
  return {
    userId: subjectUserId(identity.subject),
    name: identity.name?.trim() || identity.email?.trim() || "Member",
    email: identity.email ?? null,
    avatarUrl: identity.pictureUrl ?? null,
  };
}

/**
 * Creates the profile row on first sign-in, from the token claims only (never a
 * client-sent name). A row that still holds the old placeholder, or that has no
 * email, is filled in on the next sign-in, so accounts created before the token
 * carried a name repair themselves. A name the person set in settings is kept.
 */
export async function ensureProfile(ctx: MutationCtx, user: SessionUser) {
  const existing = await ctx.db
    .query("profiles")
    .withIndex("by_user", (q) => q.eq("userId", user.userId))
    .unique();
  if (existing) {
    const placeholder = existing.name.trim() === "" || existing.name === "Member";
    const patch: { name?: string; email?: string } = {};
    if (placeholder && user.name) patch.name = user.name;
    if (!existing.email && user.email) patch.email = user.email;
    if (Object.keys(patch).length > 0) await ctx.db.patch(existing._id, patch);
    return existing._id as Id<"profiles">;
  }
  return await ctx.db.insert("profiles", {
    userId: user.userId,
    name: user.name,
    ...(user.email ? { email: user.email } : {}),
    ...(user.avatarUrl ? { avatarUrl: user.avatarUrl } : {}),
    createdAt: Date.now(),
    hideAi: false,
  });
}

export type RoomAccess = {
  user: SessionUser;
  room: Doc<"rooms">;
  role: Role;
  membership: Doc<"roomMembers"> | null;
};

/** Read-only lookup that returns null instead of revealing whether a room exists. */
export async function roomAccessOrNull(
  ctx: Ctx,
  roomId: Id<"rooms">,
  userId: string,
): Promise<{ room: Doc<"rooms">; role: Role } | null> {
  const room = await ctx.db.get(roomId);
  if (!room) return null;
  if (room.ownerId === userId) return { room, role: "owner" };
  const membership = await ctx.db
    .query("roomMembers")
    .withIndex("by_room_user", (q) => q.eq("roomId", roomId).eq("userId", userId))
    .unique();
  if (!membership) return null;
  return { room, role: membership.role };
}

/** Every room function starts here. Requires an authenticated identity at minRole. */
export async function requireRoomRole(
  ctx: Ctx,
  roomId: Id<"rooms">,
  minRole: Role,
): Promise<RoomAccess> {
  const user = await requireUser(ctx);
  const access = await roomAccessOrNull(ctx, roomId, user.userId);
  if (!access) fail("NOT_FOUND", "Room not found.");
  if (RANK[access.role] < RANK[minRole]) {
    fail("FORBIDDEN", `This action needs the ${minRole} role.`);
  }
  const membership =
    access.role === "owner"
      ? null
      : await ctx.db
          .query("roomMembers")
          .withIndex("by_room_user", (q) => q.eq("roomId", roomId).eq("userId", user.userId))
          .unique();
  return { user, room: access.room, role: access.role, membership };
}
