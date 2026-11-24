import { Button, EmptyState } from "@sketchroom/ui";
import { useConvex, useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { loadRoomElements, type RoomScene } from "../room/sync/convex-elements";
import { Spike } from "../spike/Spike";
import styles from "./room.module.css";

/** Convex ids are 32 lowercase base32 characters; junk ids would throw. */
const ROOM_ID = /^[a-z0-9]{32}$/;

/**
 * Loads the room and its whole element set before the canvas mounts, so the
 * engine starts with real content and the sync core can seed its version map
 * instead of pushing the scene back to the server. The room itself is read with
 * a live query: it carries the caller's role and survives the moment between
 * sign-in and the token reaching the socket.
 */
export function Room() {
  const { roomId } = useParams();
  const client = useConvex();
  const valid = Boolean(roomId && ROOM_ID.test(roomId));
  const summary = useQuery(
    api.rooms.get,
    valid ? { roomId: roomId as Id<"rooms"> } : "skip",
  );
  const summaryId = summary?.id ?? null;
  const [scene, setScene] = useState<RoomScene | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!summaryId) return;
    let live = true;
    setScene(null);
    setFailed(false);
    void loadRoomElements(client, summaryId)
      .then((loaded) => {
        if (live) setScene(loaded);
      })
      .catch(() => {
        if (live) setFailed(true);
      });
    return () => {
      live = false;
    };
  }, [attempt, client, summaryId]);

  if (!valid || summary === null) {
    return (
      <main className={styles.state}>
        <EmptyState
          title="This room is not available."
          help="The link may be old, or your account is not a member of this room."
          action={
            <Link to="/" className={styles.link}>
              Back to rooms
            </Link>
          }
        />
      </main>
    );
  }

  if (failed) {
    return (
      <main className={styles.state}>
        <EmptyState
          title="The room could not be opened."
          help="The canvas did not load its elements. Check the connection and try again."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setFailed(false);
                setAttempt((value) => value + 1);
              }}
            >
              Try again
            </Button>
          }
        />
      </main>
    );
  }

  if (!summary || !scene) {
    return (
      <main className={styles.state}>
        <p className={styles.loading} role="status">
          Opening room
        </p>
      </main>
    );
  }

  return (
    <Spike
      title={summary.name}
      showChecks={false}
      room={{
        id: summary.id,
        name: summary.name,
        role: summary.role,
        initialElements: scene.elements,
        lastUpdated: scene.lastUpdated,
      }}
    />
  );
}
