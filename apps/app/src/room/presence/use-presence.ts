import { useMutation, useQuery } from "convex/react";
import { useEffect, useRef } from "react";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import type { CursorStyle, PresenceUser } from "./CursorLayer";

/**
 * Presence for a real room (docs/04 section 9). A heartbeat every 2.5 s writes
 * this member's pointer to their own row; the list query is live, so another
 * member's move arrives as a re-render rather than a poll. Rows go stale after
 * the server TTL and are deleted on leave.
 */
const HEARTBEAT_MS = 2500;
const IDLE_AFTER_MS = 45_000;
const STYLES: readonly CursorStyle[] = ["outlined", "hatched", "dotted", "solid"];

export function useRoomPresence(roomId: Id<"rooms"> | null) {
  const heartbeat = useMutation(api.presence.heartbeat);
  const leave = useMutation(api.presence.leave);
  const rows = useQuery(api.presence.list, roomId ? { roomId } : "skip");
  const pointer = useRef({ x: 0, y: 0, movedAt: 0 });
  const sentAt = useRef(0);

  useEffect(() => {
    if (!roomId) return;
    let disposed = false;
    const beat = () => {
      // A background tab is still in the room, just not moving.
      if (disposed || document.visibilityState !== "visible") return;
      const now = Date.now();
      if (now - sentAt.current < HEARTBEAT_MS) return;
      sentAt.current = now;
      const state = now - pointer.current.movedAt < IDLE_AFTER_MS ? "active" : "idle";
      void heartbeat({ roomId, x: pointer.current.x, y: pointer.current.y, state }).catch(
        () => null,
      );
    };
    beat();
    const timer = window.setInterval(beat, HEARTBEAT_MS);
    return () => {
      disposed = true;
      window.clearInterval(timer);
      void leave({ roomId }).catch(() => null);
    };
  }, [heartbeat, leave, roomId]);

  /** Scene coordinates of a pointer move; throttled to one write per heartbeat. */
  const point = (x: number, y: number) => {
    if (!roomId) return;
    const now = Date.now();
    pointer.current = { x, y, movedAt: now };
    if (now - sentAt.current < HEARTBEAT_MS) return;
    sentAt.current = now;
    void heartbeat({ roomId, x, y, state: "active" }).catch(() => null);
  };

  const users: PresenceUser[] = (rows ?? []).map((row, index) => ({
    id: row.userId,
    name: row.name,
    x: row.x,
    y: row.y,
    style: STYLES[index % STYLES.length] ?? "outlined",
    step: ((index % 3) + 1) as 1 | 2 | 3,
    state: row.state,
  }));

  return { users, point };
}
