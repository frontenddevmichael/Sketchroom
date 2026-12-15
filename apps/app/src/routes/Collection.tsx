import { useMutation, useQuery } from "convex/react";
import type { CSSProperties } from "react";
import { toast } from "sonner";
import { RotateCcw } from "lucide-react";
import { Button, Card, EmptyState, SkeletonCard } from "@sketchroom/ui";
import { useNavigate } from "react-router-dom";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { AppShell } from "../app/AppShell";
import { RoomCard } from "../app/RoomCard";
import styles from "./collection.module.css";

const COPY = {
  shared: {
    title: "Shared with me",
    emptyTitle: "No rooms shared with you yet.",
    emptyHelp: "Rooms appear here when someone invites you as an editor or a viewer.",
  },
  archive: {
    title: "Archive",
    emptyTitle: "Nothing archived.",
    emptyHelp: "Archive a room to keep it out of your rooms list without deleting its plan.",
  },
} as const;

export function Collection({ kind }: { kind: "shared" | "archive" }) {
  const navigate = useNavigate();
  const copy = COPY[kind];

  // Shared = live rooms where you are a member but not the owner.
  // Archive = rooms you can see that carry an archivedAt stamp.
  const allRooms = useQuery(api.rooms.list, kind === "shared" ? {} : { archived: true });
  const restore = useMutation(api.rooms.archive);

  const rooms =
    allRooms === undefined
      ? undefined
      : kind === "shared"
        ? allRooms.filter((room) => room.role !== "owner")
        : allRooms;

  const onRestore = async (roomId: Id<"rooms">, roomName: string) => {
    try {
      await restore({ roomId, archived: false });
      toast(`"${roomName}" is back in your rooms`);
    } catch {
      toast("That room could not be restored");
    }
  };

  return (
    <AppShell>
      <div className={styles.page}>
        <div className={styles.inner}>
          <header className={`sr-rise ${styles.header}`}>
            <div>
              <p className={styles.eyebrow}>/ {copy.title}</p>
              <h1 className={styles.title}>{copy.title}</h1>
            </div>
            {rooms !== undefined && rooms.length > 0 ? (
              <span className={styles.mono}>
                {rooms.length} {rooms.length === 1 ? "room" : "rooms"}
              </span>
            ) : null}
          </header>

          <div
            className={`sr-rise ${styles.body}`}
            style={{ "--rise-delay": "70ms" } as CSSProperties}
          >
            {rooms === undefined ? (
              <div className={styles.grid} role="status" aria-label={`Loading ${copy.title}`}>
                {[0, 1, 2].map((index) => (
                  <SkeletonCard key={index} />
                ))}
              </div>
            ) : rooms.length === 0 ? (
              <Card padding="none">
                <EmptyState
                  title={copy.emptyTitle}
                  help={copy.emptyHelp}
                  action={
                    kind === "shared" ? (
                      <Button variant="secondary" onClick={() => navigate("/")}>
                        Go to your rooms
                      </Button>
                    ) : undefined
                  }
                />
              </Card>
            ) : (
              <div className={styles.grid}>
                {rooms.map((room, index) => (
                  <RoomCard
                    key={room.id}
                    room={room}
                    index={index}
                    action={
                      kind === "archive" && room.role === "owner"
                        ? {
                            label: `Restore ${room.name}`,
                            icon: <RotateCcw size={16} strokeWidth={1.5} aria-hidden="true" />,
                            onClick: () => void onRestore(room.id, room.name),
                          }
                        : undefined
                    }
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
