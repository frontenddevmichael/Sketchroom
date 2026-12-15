import { useMutation, useQuery } from "convex/react";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import {
  Archive,
  ArrowUpRight,
  Download,
  Frame,
  LayoutGrid,
  Plus,
  RotateCcw,
  Rows3,
  Search,
  Share2,
  Users,
} from "lucide-react";
import {
  Avatar,
  AvatarStack,
  Button,
  Card,
  EmptyState,
  Pill,
  ProposedIcon,
  SkeletonCard,
  StatCard,
} from "@sketchroom/ui";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { AppShell } from "../app/AppShell";
import { RoomCard, RoomRow, editedLabel, type RoomSummary } from "../app/RoomCard";
import { ShareDialog } from "../app/ShareDialog";
import { TemplatesModal } from "../app/TemplatesModal";
import styles from "./dashboard.module.css";

type View = "grid" | "table";

const updatedFmt = new Intl.DateTimeFormat("en-NG", { month: "short", day: "numeric", year: "numeric" });

const ROLE_LABEL = { owner: "Owner", editor: "Editor", viewer: "Viewer" } as const;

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

/** The dashed-to-solid mark, inverted for the ink feature card. */
function ContinueDiagram() {
  return (
    <svg
      viewBox="0 0 128 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={styles.continueDiagram}
    >
      <rect x="10" y="20" width="36" height="24" rx="4" strokeDasharray="3 4" opacity=".55" />
      <path d="M46 32 H66" strokeDasharray="3 4" opacity=".55" />
      <path d="M66 32 H82" />
      <circle cx="82" cy="32" r="2.5" fill="currentColor" stroke="none" />
      <rect x="86" y="20" width="36" height="24" rx="4" />
      <path d="M94 32 h20" opacity=".5" />
    </svg>
  );
}

function RecentRow({ room, index }: { room: RoomSummary; index: number }) {
  const navigate = useNavigate();
  const members = useQuery(api.members.list, { roomId: room.id });
  const owner = members?.find((member) => member.role === "owner");

  return (
    <button
      type="button"
      className={`sr-rise ${styles.recentRow}`}
      style={{ "--rise-delay": `${index * 50}ms` } as CSSProperties}
      onClick={() => navigate(`/room/${room.id}`)}
    >
      <span className={styles.recentIcon} aria-hidden="true">
        <Frame size={16} strokeWidth={1.5} />
      </span>
      <span className={styles.recentName}>{room.name}</span>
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
      <span className={styles.rowArrow} aria-hidden="true">
        <ArrowUpRight size={14} strokeWidth={1.5} />
      </span>
    </button>
  );
}

function EditRow({ room, index }: { room: RoomSummary; index: number }) {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      className={`sr-rise ${styles.editRow}`}
      style={{ "--rise-delay": `${index * 50}ms` } as CSSProperties}
      onClick={() => navigate(`/room/${room.id}`)}
    >
      <span className={styles.recentIcon} aria-hidden="true">
        <Frame size={16} strokeWidth={1.5} />
      </span>
      <span className={styles.recentName}>{room.name}</span>
      <span className={styles.editWhen}>{editedLabel(room.updatedAt)}</span>
      <Pill>{ROLE_LABEL[room.role]}</Pill>
    </button>
  );
}

function RingCard({ owned, shared }: { owned: number; shared: number }) {
  const total = owned + shared;
  const pct = total === 0 ? 0 : Math.round((owned / total) * 100);
  const circumference = 2 * Math.PI * 34;
  return (
    <Card padding="lg" className={styles.ringCard}>
      <h3 className={styles.cardTitle}>Rooms by access</h3>
      <div className={styles.ringWrap}>
        <svg viewBox="0 0 96 96" className={styles.ringSvg} aria-hidden="true">
          <circle cx="48" cy="48" r="34" className={styles.ringTrack} />
          <circle
            cx="48"
            cy="48"
            r="34"
            className={styles.ringValue}
            strokeDasharray={`${(pct / 100) * circumference} ${circumference}`}
            transform="rotate(-90 48 48)"
          />
        </svg>
        <span className={styles.ringPct}>{total === 0 ? "—" : `${pct}%`}</span>
      </div>
      <div className={styles.legend}>
        <span className={styles.legendRow}>
          <span className={`${styles.swatch} ${styles.swatchInk}`} aria-hidden="true" />
          Yours · {owned}
        </span>
        <span className={styles.legendRow}>
          <span className={`${styles.swatch} ${styles.swatchShared}`} aria-hidden="true" />
          Shared · {shared}
        </span>
      </div>
    </Card>
  );
}

function ContinueCard({
  room,
  onCreate,
  onShare,
}: {
  room: RoomSummary | null;
  onCreate: () => void;
  onShare: (room: RoomSummary) => void;
}) {
  const navigate = useNavigate();
  const members = useQuery(api.members.list, room ? { roomId: room.id } : "skip");

  return (
    <div className={styles.continueCard}>
      <p className={styles.continueEyebrow}>{room ? "Continue" : "Start here"}</p>
      {room ? (
        <>
          <h3 className={styles.continueName}>{room.name}</h3>
          <ContinueDiagram />
          <div className={styles.continueMeta}>
            {members !== undefined ? (
              <AvatarStack people={members.map((member) => ({ name: member.name }))} max={3} />
            ) : null}
            <span className={styles.continueWhen}>{editedLabel(room.updatedAt)}</span>
          </div>
          <div className={styles.continueActions}>
            <Button onClick={() => navigate(`/room/${room.id}`)} arrow>
              Open room
            </Button>
            {room.role === "owner" ? (
              <button
                type="button"
                className={styles.continueShare}
                onClick={() => onShare(room)}
                aria-label={`Share ${room.name}`}
              >
                <Share2 size={14} strokeWidth={1.5} aria-hidden="true" />
                Share
              </button>
            ) : null}
          </div>
        </>
      ) : (
        <>
          <h3 className={styles.continueName}>Your first plan</h3>
          <p className={styles.continueHelp}>
            Sketch typed blocks, commit what matters, and compile it into a spec an agent can build.
          </p>
          <div className={styles.continueActions}>
            <Button onClick={onCreate} arrow>
              Create a room
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

export function Dashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const queryText = (params.get("q") ?? "").trim().toLowerCase();
  const [recentQuery, setRecentQuery] = useState("");

  const rooms = useQuery(api.rooms.list, {});
  const archivedRooms = useQuery(api.rooms.list, { archived: true });
  const stats = useQuery(api.rooms.stats, {});
  const exportData = useQuery(api.settings.exportData, {});
  const setArchived = useMutation(api.rooms.archive);

  const [view, setView] = useState<View>("grid");
  const [pickerOpen, setPickerOpen] = useState(false);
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

  const sorted = useMemo(
    () => [...(rooms ?? [])].sort((a, b) => b.updatedAt - a.updatedAt),
    [rooms],
  );
  const recent = useMemo(() => {
    const q = recentQuery.trim().toLowerCase();
    return (q ? sorted.filter((room) => room.name.toLowerCase().includes(q)) : sorted).slice(0, 5);
  }, [sorted, recentQuery]);
  const recentEdits = sorted.slice(0, 4);
  const continueRoom = sorted[0] ?? null;

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  };

  const onArchive = async (roomId: Id<"rooms">, roomName: string, archived: boolean) => {
    try {
      await setArchived({ roomId, archived });
      toast(archived ? `"${roomName}" archived` : `"${roomName}" is back in your rooms`);
    } catch {
      toast(archived ? "That room could not be archived" : "That room could not be restored");
    }
  };

  const downloadExport = () => {
    if (!exportData) return;
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "sketchroom-export.json";
    link.click();
    URL.revokeObjectURL(url);
  };

  const stat = (value: number | undefined) => (value === undefined ? "–" : String(value));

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
          <header className={`sr-rise ${styles.headRow}`}>
            <div>
              <p className={styles.eyebrow}>/ Workspace</p>
              <h1 className={styles.title}>Rooms</h1>
            </div>
            <div className={styles.headActions}>
              <Button
                variant="secondary"
                icon={<Download size={16} strokeWidth={1.5} aria-hidden="true" />}
                onClick={downloadExport}
                disabled={!exportData}
              >
                Export
              </Button>
              <Button
                onClick={() => setPickerOpen(true)}
                icon={<Plus size={16} strokeWidth={1.5} aria-hidden="true" />}
              >
                New room
              </Button>
            </div>
          </header>

          <div className={`sr-rise ${styles.bento}`} style={{ "--rise-delay": "70ms" } as CSSProperties}>
            <StatCard
              className={styles.slot}
              label="Rooms"
              value={stat(stats?.rooms)}
              unit="live"
              icon={<LayoutGrid size={24} strokeWidth={1.5} aria-hidden="true" />}
              foot={<span className={styles.footMono}>{archivedRooms?.length ?? "–"} archived</span>}
              onOpen={() => scrollTo("your-rooms")}
              openLabel="Go to your rooms"
            />
            <StatCard
              className={styles.slot}
              label="Collaborators"
              value={stat(stats?.collaborators)}
              unit="people"
              icon={<Users size={24} strokeWidth={1.5} aria-hidden="true" />}
              foot={<span className={styles.footMono}>with access</span>}
            />
            <section className={styles.slotRecent} aria-labelledby="recent-title">
              <Card padding="lg" className={styles.bentoCard}>
                <div className={styles.cardHead}>
                  <h2 id="recent-title" className={styles.cardTitle}>
                    Recent rooms
                  </h2>
                  <span className={styles.recentSearch}>
                    <Search size={14} strokeWidth={1.5} aria-hidden="true" className={styles.recentSearchIcon} />
                    <label className="sr-only" htmlFor="recent-search">
                      Filter recent rooms
                    </label>
                    <input
                      id="recent-search"
                      className={styles.recentInput}
                      type="search"
                      placeholder="Search"
                      value={recentQuery}
                      onChange={(event) => setRecentQuery(event.target.value)}
                    />
                  </span>
                </div>
                {rooms === undefined ? (
                  <p className={styles.recentEmpty} role="status">
                    Loading rooms…
                  </p>
                ) : recent.length === 0 ? (
                  <p className={styles.recentEmpty} role="status">
                    {recentQuery.trim() ? "No rooms match that search." : "No rooms yet."}
                  </p>
                ) : (
                  <div className={styles.recentRows}>
                    {recent.map((room, index) => (
                      <RecentRow key={room.id} room={room} index={index} />
                    ))}
                  </div>
                )}
              </Card>
            </section>

            <StatCard
              className={styles.slot}
              label="Proposals"
              value={stat(stats?.proposalsThisMonth)}
              unit="this month"
              icon={<ProposedIcon size={24} aria-hidden="true" />}
              foot={<span className={styles.footMono}>started by you</span>}
            />
            <StatCard
              className={styles.slot}
              label="Shared with me"
              value={stat(shared.length === 0 && rooms === undefined ? undefined : shared.length)}
              unit="rooms"
              icon={<Share2 size={24} strokeWidth={1.5} aria-hidden="true" />}
              foot={<span className={styles.footMono}>as editor or viewer</span>}
              onOpen={() => scrollTo("shared")}
              openLabel="Go to shared rooms"
            />

            <div className={styles.slotRing}>
              <RingCard owned={owned.length} shared={shared.length} />
            </div>
            <section className={styles.slotEdits} aria-labelledby="edits-title">
              <Card padding="lg" className={styles.bentoCard}>
                <div className={styles.cardHead}>
                  <h2 id="edits-title" className={styles.cardTitle}>
                    Recent edits
                  </h2>
                  <span className={styles.mono}>Latest first</span>
                </div>
                {rooms === undefined ? (
                  <p className={styles.recentEmpty} role="status">
                    Loading rooms…
                  </p>
                ) : recentEdits.length === 0 ? (
                  <p className={styles.recentEmpty} role="status">
                    Nothing edited yet.
                  </p>
                ) : (
                  <div className={styles.recentRows}>
                    {recentEdits.map((room, index) => (
                      <EditRow key={room.id} room={room} index={index} />
                    ))}
                  </div>
                )}
              </Card>
            </section>
            <div className={styles.slotContinue}>
              <ContinueCard
                room={continueRoom}
                onCreate={() => setPickerOpen(true)}
                onShare={setShareRoom}
              />
            </div>
          </div>

          <section
            id="your-rooms"
            className={`sr-rise ${styles.section}`}
            style={{ "--rise-delay": "140ms" } as CSSProperties}
            aria-labelledby="rooms-title"
          >
            <div className={styles.sectionHead}>
              <h2 id="rooms-title" className={styles.sectionTitle}>
                Your rooms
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
                    aria-pressed={view === "table"}
                    aria-label="Table view"
                    onClick={() => setView("table")}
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
                      <Button onClick={() => setPickerOpen(true)} arrow>
                        Create a room
                      </Button>
                    }
                  />
                )}
              </Card>
            ) : view === "grid" ? (
              grid(visibleOwned, "owned")
            ) : (
              <Card padding="md">
                <div className={styles.rows}>
                  {visibleOwned.map((room, index) => (
                    <RoomRow
                      key={room.id}
                      room={room}
                      index={index}
                      onShare={room.role === "owner" ? () => setShareRoom(room) : undefined}
                    />
                  ))}
                </div>
              </Card>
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

      <TemplatesModal open={pickerOpen} onOpenChange={setPickerOpen} />

      <ShareDialog
        room={shareRoom}
        onOpenChange={(open) => {
          if (!open) setShareRoom(null);
        }}
      />
    </AppShell>
  );
}
