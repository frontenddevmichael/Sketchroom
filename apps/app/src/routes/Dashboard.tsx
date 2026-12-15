import { useMutation, useQuery } from "convex/react";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import {
  Archive,
  ArrowUpRight,
  Frame,
  LayoutGrid,
  Plus,
  RotateCcw,
  Rows3,
  Share2,
} from "lucide-react";
import {
  Avatar,
  Button,
  Card,
  EmptyState,
  SkeletonCard,
} from "@sketchroom/ui";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { AppShell } from "../app/AppShell";
import { RoomCard, editedLabel, type RoomSummary } from "../app/RoomCard";
import { ShareDialog } from "../app/ShareDialog";
import { TEMPLATES } from "../app/templates";
import { TemplateThumb } from "../app/TemplateThumb";
import styles from "./dashboard.module.css";

type View = "grid" | "list";

const updatedFmt = new Intl.DateTimeFormat("en-NG", { month: "short", day: "numeric", year: "numeric" });

function openTemplates(templateId?: string) {
  window.dispatchEvent(new CustomEvent("sr:open-templates", { detail: { templateId } }));
}

function EmptyRoomsScene() {
  return (
    <svg
      viewBox="0 0 240 140"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="28" y="52" width="64" height="40" rx="6" strokeDasharray="3 4" opacity=".6" />
      <path d="M92 72 H118" strokeDasharray="3 4" opacity=".6" />
      <path d="M118 72 H142" />
      <circle cx="142" cy="72" r="3" fill="currentColor" stroke="none" />
      <rect x="148" y="52" width="64" height="40" rx="6" />
      <path d="M162 72 h36" opacity=".5" />
      <path d="M52 32 a14 14 0 0 1 14 14 M52 22 a24 24 0 0 1 24 24" opacity=".7" />
    </svg>
  );
}

/** A dashed proposal hands off to a solid block, presence arcs above. */
function SharedScene() {
  return (
    <svg
      viewBox="0 0 240 140"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="32" y="54" width="60" height="38" rx="6" strokeDasharray="3 4" opacity=".6" />
      <path d="M92 73 H118" strokeDasharray="3 4" opacity=".6" />
      <path d="M118 73 H140" />
      <circle cx="140" cy="73" r="3" fill="currentColor" stroke="none" />
      <rect x="144" y="54" width="60" height="38" rx="6" />
      <path d="M158 73 h32" opacity=".5" />
      <path d="M212 34 a12 12 0 0 1 12 12 M212 24 a22 22 0 0 1 22 22" opacity=".7" />
    </svg>
  );
}

/** A crate with a dashed lid: kept, not deleted. */
function ArchiveScene() {
  return (
    <svg
      viewBox="0 0 240 140"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="128" cy="22" r="3" fill="currentColor" stroke="none" />
      <path d="M64 66 L88 46 H192 L168 66 Z" strokeDasharray="3 4" opacity=".7" />
      <path d="M168 66 L192 46 V98 L168 118" opacity=".7" />
      <path d="M64 66 H168 V118 H64 Z" />
      <path d="M64 92 H168" opacity=".5" />
      <rect x="96" y="76" width="36" height="24" rx="4" strokeDasharray="3 4" opacity=".65" />
    </svg>
  );
}

function RecentRow({ room, index, onShare }: { room: RoomSummary; index: number; onShare?: () => void }) {
  const navigate = useNavigate();
  const members = useQuery(api.members.list, { roomId: room.id });
  const owner = members?.find((member) => member.role === "owner");

  return (
    <div
      className={`sr-rise ${styles.recentRowWrap}`}
      style={{ "--rise-delay": `${index * 50}ms` } as CSSProperties}
    >
      <button
        type="button"
        className={styles.stretch}
        onClick={() => navigate(`/room/${room.id}`)}
        aria-label={`Open room ${room.name}`}
      >
        <span className="sr-only">{room.name}</span>
      </button>
      <div className={styles.recentContent} aria-hidden="true">
        <span className={styles.recentIcon}>
          <Frame size={16} strokeWidth={1.5} />
        </span>
        <span className={styles.recentText}>
          <span className={styles.recentName}>{room.name}</span>
          <span className={styles.recentSub}>
            {owner ? `Modified by ${owner.name}` : editedLabel(room.updatedAt)}
          </span>
        </span>
        <span className={styles.recentOwner}>
          {owner ? (
            <>
              <Avatar name={owner.name} size="sm" src={owner.avatarUrl ?? undefined} />
              <span className={styles.recentOwnerName}>{owner.name}</span>
            </>
          ) : (
            <span className={styles.recentOwnerName}>…</span>
          )}
        </span>
        <span className={styles.recentDate}>{updatedFmt.format(room.updatedAt)}</span>
        <span className={styles.rowArrow}>
          <ArrowUpRight size={14} strokeWidth={1.5} />
        </span>
      </div>
      {onShare ? (
        <button
          type="button"
          className={styles.rowShare}
          onClick={onShare}
          aria-label={`Share ${room.name}`}
          title="Share"
        >
          <Share2 size={16} strokeWidth={1.5} aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}

export function Dashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const queryText = (params.get("q") ?? "").trim().toLowerCase();

  const rooms = useQuery(api.rooms.list, {});
  const archivedRooms = useQuery(api.rooms.list, { archived: true });
  const profile = useQuery(api.profiles.me);
  const setArchived = useMutation(api.rooms.archive);

  const [view, setView] = useState<View>("list");
  const [shareRoom, setShareRoom] = useState<RoomSummary | null>(null);

  const dataReady = rooms !== undefined && archivedRooms !== undefined;

  // Deep links (/shared, /archive, sidebar anchors) land on sections.
  useEffect(() => {
    if (!dataReady) return;
    const id = location.hash.replace("#", "");
    if (!id) return;
    document.getElementById(id)?.scrollIntoView({ behavior: "auto", block: "start" });
  }, [location.hash, dataReady]);

  const owned = useMemo(() => (rooms ?? []).filter((room) => room.role === "owner"), [rooms]);
  const shared = useMemo(() => (rooms ?? []).filter((room) => room.role !== "owner"), [rooms]);
  const byQuery = (list: RoomSummary[]) =>
    queryText ? list.filter((room) => room.name.toLowerCase().includes(queryText)) : list;
  const visibleOwned = byQuery(owned);
  const visibleShared = byQuery(shared);

  const onArchive = async (roomId: Id<"rooms">, roomName: string, archived: boolean) => {
    try {
      await setArchived({ roomId, archived });
      toast(archived ? `"${roomName}" archived` : `"${roomName}" is back in your rooms`);
    } catch {
      toast(archived ? "That room could not be archived" : "That room could not be restored");
    }
  };

  const hour = new Date().getHours();
  const daypart = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const firstName = (profile?.name ?? "").split(/[\s@]/)[0];

  const grid = (list: RoomSummary[], section: "owned" | "shared" | "archive") => (
    <div className={styles.grid}>
      {list.map((room, index) => (
        <RoomCard
          key={room.id}
          room={room}
          index={index}
          onShare={
            section === "owned" && room.role === "owner" ? () => setShareRoom(room) : undefined
          }
          action={
            room.role === "owner"
              ? section === "archive"
                ? {
                    label: `Restore ${room.name}`,
                    icon: <RotateCcw size={16} strokeWidth={1.5} aria-hidden="true" />,
                    onClick: () => void onArchive(room.id, room.name, false),
                  }
                : {
                    label: `Archive ${room.name}`,
                    icon: <Archive size={16} strokeWidth={1.5} aria-hidden="true" />,
                    onClick: () => void onArchive(room.id, room.name, true),
                  }
              : undefined
          }
        />
      ))}
    </div>
  );

  return (
    <AppShell>
      <div className={styles.page}>
        <div className={styles.inner}>
          <h1 className={`sr-rise ${styles.greeting}`}>
            {daypart}
            {firstName ? `, ${firstName}` : ""}
          </h1>

          <section
            className={`sr-rise ${styles.startPanel}`}
            style={{ "--rise-delay": "70ms" } as CSSProperties}
            aria-labelledby="start-title"
          >
            <div className={styles.startHead}>
              <h2 id="start-title" className={styles.startTitle}>
                Start something new
              </h2>
              <button type="button" className={styles.startAll} onClick={() => openTemplates()}>
                All templates
                <ArrowUpRight size={14} strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>
            <div className={styles.tileRow}>
              {TEMPLATES.map((template, index) => (
                <button
                  key={template.id}
                  type="button"
                  className={`sr-rise ${styles.tile}`}
                  style={{ "--rise-delay": `${120 + index * 60}ms` } as CSSProperties}
                  onClick={() => openTemplates(template.id)}
                  aria-label={`Start from ${template.name}`}
                >
                  <span className={styles.tileThumb}>
                    {template.id === "blank" ? (
                      <Plus size={28} strokeWidth={1.5} aria-hidden="true" />
                    ) : (
                      <TemplateThumb id={template.id} />
                    )}
                  </span>
                  <span className={styles.tileLabel}>
                    {template.id === "blank" ? "Create blank room" : template.name}
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section
            id="your-rooms"
            className={`sr-rise ${styles.section}`}
            style={{ "--rise-delay": "140ms" } as CSSProperties}
            aria-labelledby="rooms-title"
          >
            <div className={styles.sectionHead}>
              <h2 id="rooms-title" className={styles.sectionTitle}>
                Jump back to recents
              </h2>
              <div className={styles.sectionHeadEnd}>
                <span className={styles.mono}>{rooms === undefined ? "" : `${visibleOwned.length} shown`}</span>
                <div className={styles.toggle} role="group" aria-label="Room view">
                  <button
                    type="button"
                    className={styles.toggleButton}
                    aria-pressed={view === "grid"}
                    aria-label="Grid view"
                    onClick={() => setView("grid")}
                  >
                    <LayoutGrid size={16} strokeWidth={1.5} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className={styles.toggleButton}
                    aria-pressed={view === "list"}
                    aria-label="List view"
                    onClick={() => setView("list")}
                  >
                    <Rows3 size={16} strokeWidth={1.5} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            {rooms === undefined ? (
              <div className={styles.grid} role="status" aria-label="Loading rooms">
                {[0, 1, 2, 3].map((index) => (
                  <SkeletonCard key={index} />
                ))}
              </div>
            ) : visibleOwned.length === 0 ? (
              <Card padding="none">
                {queryText ? (
                  <EmptyState
                    title={`No rooms match "${params.get("q") ?? ""}".`}
                    help="Try a different name, or clear the search to see every room."
                    action={
                      <Button variant="secondary" onClick={() => navigate("/", { replace: true })}>
                        Clear search
                      </Button>
                    }
                  />
                ) : (
                  <EmptyState
                    title="No rooms yet."
                    help="A room holds one plan: typed blocks, connectors and the spec they compile into."
                    scene={<EmptyRoomsScene />}
                    action={
                      <Button onClick={() => openTemplates()} arrow>
                        Create a room
                      </Button>
                    }
                  />
                )}
              </Card>
            ) : view === "list" ? (
              <div className={styles.recentRows}>
                {visibleOwned.map((room, index) => (
                  <RecentRow
                    key={room.id}
                    room={room}
                    index={index}
                    onShare={() => setShareRoom(room)}
                  />
                ))}
              </div>
            ) : (
              grid(visibleOwned, "owned")
            )}
          </section>

          {rooms !== undefined ? (
            <section
              id="shared"
              className={`sr-rise ${styles.section}`}
              style={{ "--rise-delay": "210ms" } as CSSProperties}
              aria-labelledby="shared-title"
            >
              <div className={styles.sectionHead}>
                <h2 id="shared-title" className={styles.sectionTitle}>
                  Shared with me
                </h2>
                <span className={styles.mono}>{visibleShared.length} rooms</span>
              </div>
              {visibleShared.length === 0 ? (
                <div className={styles.emptyWrap}>
                  {queryText ? (
                    <EmptyState
                      title={`No shared rooms match "${params.get("q") ?? ""}".`}
                      help="Try a different name, or clear the search."
                    />
                  ) : (
                    <EmptyState
                      title="No rooms shared with you yet."
                      help="Rooms appear here when someone invites you as an editor or a viewer."
                      scene={<SharedScene />}
                    />
                  )}
                </div>
              ) : (
                grid(visibleShared, "shared")
              )}
            </section>
          ) : null}

          {archivedRooms !== undefined ? (
            <section
              id="archive"
              className={`sr-rise ${styles.section}`}
              style={{ "--rise-delay": "280ms" } as CSSProperties}
              aria-labelledby="archive-title"
            >
              <div className={styles.sectionHead}>
                <h2 id="archive-title" className={styles.sectionTitle}>
                  Archive
                </h2>
                <span className={styles.mono}>{archivedRooms.length} rooms</span>
              </div>
              {archivedRooms.length === 0 ? (
                <div className={styles.emptyWrap}>
                  <EmptyState
                    title="Nothing archived."
                    help="Archive a room to keep it out of your rooms list without deleting its plan."
                    scene={<ArchiveScene />}
                  />
                </div>
              ) : (
                grid(archivedRooms, "archive")
              )}
            </section>
          ) : null}
        </div>
      </div>

      <ShareDialog
        room={shareRoom}
        onOpenChange={(open) => {
          if (!open) setShareRoom(null);
        }}
      />
    </AppShell>
  );
}
