import { useMutation, useQuery } from "convex/react";
import { useEffect, useRef } from "react";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import type { CursorStyle, PresenceUser } from "./CursorLayer";

/**
 * Presence for a real room (docs/04 section 9). Presence is per tab, not per
 * account: this page load gets its own `clientId`, so two tabs of the same
 * member see each other. A heartbeat every 2.5 s writes this tab's pointer to
 * its own row; the list query is live, so another tab's move arrives as a
 * re-render rather than a poll. Rows go stale after the server TTL, and a
 * closed tab leaves that way because the browser skips React cleanup.
 */
const HEARTBEAT_MS = 2500;
const IDLE_AFTER_MS = 45_000;
const STYLES: readonly CursorStyle[] = ["outlined", "hatched", "dotted", "solid"];

/** One id per page load, so a duplicated tab still counts as a tab of its own. */
const CLIENT_ID = crypto.randomUUID();

export function useRoomPresence(roomId: Id<"rooms"> | null) {
  const heartbeat = useMutation(api.presence.heartbeat);
  const leave = useMutation(api.presence.leave);
  const rows = useQuery(api.presence.list, roomId ? { roomId, clientId: CLIENT_ID } : "skip");
  const pointer = useRef({ x: 0, y: 0, movedAt: 0 });
  const sentAt = useRef(0);

  useEffect(() => {
    if (!roomId) return;
    let disposed = false;
    const beat = () => {
      // A background tab is still in the room, just not moving, and the other
      // tab is the one in front, so hidden tabs keep the heartbeat going.
      if (disposed) return;
      const now = Date.now();
      if (now - sentAt.current < HEARTBEAT_MS) return;
      sentAt.current = now;
      const state = now - pointer.current.movedAt < IDLE_AFTER_MS ? "active" : "idle";
      void heartbeat({
        roomId,
        clientId: CLIENT_ID,
        x: pointer.current.x,
        y: pointer.current.y,
        state,
      }).catch(() => null);
    };
    beat();
    const timer = window.setInterval(beat, HEARTBEAT_MS);
    return () => {
      disposed = true;
      window.clearInterval(timer);
      void leave({ roomId, clientId: CLIENT_ID }).catch(() => null);
    };
  }, [heartbeat, leave, roomId]);

  /** Scene coordinates of a pointer move; throttled to one write per heartbeat. */
  const point = (x: number, y: number) => {
    if (!roomId) return;
    const now = Date.now();
    pointer.current = { x, y, movedAt: now };
    if (now - sentAt.current < HEARTBEAT_MS) return;
    sentAt.current = now;
    void heartbeat({ roomId, clientId: CLIENT_ID, x, y, state: "active" }).catch(() => null);
  };

  const users: PresenceUser[] = (rows ?? []).map((row, index) => ({
    id: row.clientId,
    name: row.name,
    x: row.x,
    y: row.y,
    style: STYLES[index % STYLES.length] ?? "outlined",
    step: ((index % 3) + 1) as 1 | 2 | 3,
    state: row.state,
  }));

  return { users, point };
}
