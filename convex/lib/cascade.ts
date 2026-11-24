import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

/**
 * Deletes a room and everything scoped to it. Callers must already have
 * checked that the user owns the room.
 */
export async function deleteRoomContents(ctx: MutationCtx, roomId: Id<"rooms">) {
  const elements = await ctx.db
    .query("elements")
    .withIndex("by_room_updated", (q) => q.eq("roomId", roomId))
    .collect();
  for (const element of elements) await ctx.db.delete(element._id);

  const snapshots = await ctx.db
    .query("snapshots")
    .withIndex("by_room", (q) => q.eq("roomId", roomId))
    .collect();
  for (const snapshot of snapshots) {
    await ctx.storage.delete(snapshot.storageId);
    await ctx.db.delete(snapshot._id);
  }

  const proposals = await ctx.db
    .query("proposals")
    .withIndex("by_room", (q) => q.eq("roomId", roomId))
    .collect();
  for (const proposal of proposals) await ctx.db.delete(proposal._id);

  const comments = await ctx.db
    .query("comments")
    .withIndex("by_room", (q) => q.eq("roomId", roomId))
    .collect();
  for (const comment of comments) await ctx.db.delete(comment._id);

  const invites = await ctx.db
    .query("invites")
    .withIndex("by_room", (q) => q.eq("roomId", roomId))
    .collect();
  for (const invite of invites) await ctx.db.delete(invite._id);

  const members = await ctx.db
    .query("roomMembers")
    .withIndex("by_room", (q) => q.eq("roomId", roomId))
    .collect();
  for (const member of members) await ctx.db.delete(member._id);

  const presence = await ctx.db
    .query("roomPresence")
    .withIndex("by_room", (q) => q.eq("roomId", roomId))
    .collect();
  for (const cursor of presence) await ctx.db.delete(cursor._id);

  await ctx.db.delete(roomId);
}
