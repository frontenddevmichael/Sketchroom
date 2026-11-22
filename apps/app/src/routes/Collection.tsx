import { EmptyState } from "@sketchroom/ui";
import { AppShell } from "../app/AppShell";
import styles from "./collection.module.css";

const COPY = {
  shared: {
    title: "Shared with me",
    heading: "No rooms shared with you yet.",
    help: "Rooms appear here when someone invites you as an editor or a viewer.",
  },
  archive: {
    title: "Archive",
    heading: "Nothing archived.",
    help: "Archive a room to keep it out of your rooms list without deleting its plan.",
  },
} as const;

export function Collection({ kind }: { kind: "shared" | "archive" }) {
  const copy = COPY[kind];
  return (
    <AppShell>
      <div className={styles.header}>
        <p className={styles.eyebrow}>/ {copy.title}</p>
        <h1 className={styles.title}>{copy.title}</h1>
      </div>
      <div className={styles.body}>
        <EmptyState title={copy.heading} help={copy.help} />
      </div>
    </AppShell>
  );
}
