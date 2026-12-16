import { useQuery } from "convex/react";
import type { CSSProperties, ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { AvatarStack, Pill } from "@sketchroom/ui";
import { ArrowUpRight, Share2 } from "lucide-react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { CanvasPreview, type PreviewBlock, type PreviewLink } from "./CanvasPreview";
import styles from "./roomcard.module.css";

export type RoomSummary = {
  id: Id<"rooms">;
  name: string;
  role: "owner" | "editor" | "viewer";
  updatedAt: number;
};

const ROLE_LABEL = { owner: "Owner", editor: "Editor", viewer: "Viewer" } as const;

export function editedLabel(updatedAt: number): string {
  const seconds = Math.max(0, (Date.now() - updatedAt) / 1000);
  if (seconds < 60) return "Edited just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `Edited ${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Edited ${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `Edited ${days}d ago`;
  return `Edited ${Math.floor(days / 30)}mo ago`;
}

export type RoomCardProps = {
  room: RoomSummary;
  /** Stagger position for the entrance (sr-rise delay). */
  index?: number;
  /** Secondary footer action (archive / restore), owner-gated by the parent. */
  action?: { label: string; icon: ReactNode; onClick: () => void };
  /** Opens the share dialog; rendered only for owners by the parent. */
  onShare?: () => void;
};

export function RoomCard({ room, index = 0, action, onShare }: RoomCardProps) {
  const navigate = useNavigate();
  const members = useQuery(api.members.list, { roomId: room.id });
  const preview = useQuery(api.elements.previews, { roomIds: [room.id] });
  const scene = preview?.[0];
  const blocks = (scene?.blocks ?? []) as PreviewBlock[];
  const links = (scene?.links ?? []).map((link) => ({
    points: link.points as [number, number][],
    status: link.status,
  })) as PreviewLink[];

  return (
    <article
      className={`sr-rise ${styles.card}`}
      style={{ "--rise-delay": `${index * 70}ms` } as CSSProperties}
    >
      <div className={styles.visual} aria-hidden="true">
        <span className={styles.scene}>
          <CanvasPreview scene={{ blocks, links }} />
        </span>
        <span className={styles.role}>
          <Pill>{ROLE_LABEL[room.role]}</Pill>
        </span>
        <span className={styles.arrowChip}>
          <ArrowUpRight size={16} strokeWidth={1.5} />
        </span>
      </div>
      <button
        type="button"
        className={styles.stretch}
        onClick={() => navigate(`/room/${room.id}`)}
        aria-label={`Open room ${room.name}`}
      >
        <span className="sr-only">
          {room.name}, {ROLE_LABEL[room.role]}
        </span>
      </button>
      <div className={styles.body}>
        <p className={styles.name}>{room.name}</p>
        <div className={styles.metaRow}>
          {members !== undefined ? (
            <>
              <AvatarStack people={members.map((member) => ({ name: member.name }))} />
              <span className={styles.memberCount}>
                {members.length} {members.length === 1 ? "member" : "members"}
              </span>
            </>
          ) : null}
          <span className={styles.edited}>{editedLabel(room.updatedAt)}</span>
        </div>
        <div className={styles.actions}>
          {onShare ? (
            <button
              type="button"
              className={styles.sharePill}
              onClick={onShare}
              aria-label={`Share ${room.name}`}
            >
              <Share2 size={14} strokeWidth={1.5} aria-hidden="true" />
              Share
            </button>
          ) : null}
          <span className={styles.openGhost} aria-hidden="true">
            Open
            <ArrowUpRight size={14} strokeWidth={1.5} />
          </span>
          {action ? (
            <button
              type="button"
              className={styles.actionButton}
              onClick={action.onClick}
              aria-label={action.label}
              title={action.label}
            >
              {action.icon}
            </button>
          ) : null}
        </div>
      </div>
    </article>
  );
}
