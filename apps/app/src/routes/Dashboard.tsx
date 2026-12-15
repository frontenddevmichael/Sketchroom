import { useMutation, useQuery } from "convex/react";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import {
  Archive,
  CreditCard,
  Download,
  Frame,
  LayoutGrid,
  Plus,
  RotateCcw,
  Rows3,
  Search,
  Users,
} from "lucide-react";
import {
  Avatar,
  Button,
  Card,
  Chart,
  Dialog,
  EmptyState,
  Input,
  ProposedIcon,
  SkeletonCard,
  StatCard,
} from "@sketchroom/ui";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { AppShell } from "../app/AppShell";
import { RoomCard, RoomRow, type RoomSummary } from "../app/RoomCard";
import { ShareDialog } from "../app/ShareDialog";
import styles from "./dashboard.module.css";

type View = "grid" | "table";

type LedgerEntry = { delta: number; kind: string; createdAt: number };

const DAY_MS = 86_400_000;
const updatedFmt = new Intl.DateTimeFormat("en-NG", { month: "short", day: "numeric", year: "numeric" });

/**
 * Net credit spend per day for the last 30 days, from the ledger:
 * reserves spend, refunds pay back. Projection is the trailing 7-day
 * daily average, drawn dashed (proposed) against the solid actual.
 */
function spendSeries(entries: LedgerEntry[] | undefined, now = Date.now()) {
  const days = 30;
  const buckets = new Array<number>(days).fill(0);
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const startMs = start.getTime() - (days - 1) * DAY_MS;
  let hasSpend = false;
  for (const entry of entries ?? []) {
    if (entry.kind !== "reserve" && entry.kind !== "refund") continue;
    const index = Math.floor((entry.createdAt - startMs) / DAY_MS);
    if (index < 0 || index >= days) continue;
    buckets[index] = (buckets[index] ?? 0) - entry.delta;
    if (entry.kind === "reserve") hasSpend = true;
  }
  const clamped = buckets.map((value) => Math.max(0, Math.round(value)));
  const fmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
  const label = (offset: number) => fmt.format(new Date(startMs + offset * DAY_MS));
  const actual = clamped.map((value, index) => ({ label: label(index), value }));
  const recent = clamped.slice(-7);
  const average = Math.round(recent.reduce((sum, value) => sum + value, 0) / Math.max(recent.length, 1));
  const projected = Array.from({ length: 7 }, (_, index) => ({
    label: label(days + index),
    value: average,
  }));
  return { actual, projected, hasSpend };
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

/** One recent-rooms row: name, owner, last edit. Mirrors the ref table. */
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
    </button>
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
  const balance = useQuery(api.credits.balance, {});
  const ledger = useQuery(api.credits.ledger, { limit: 100 });
  const profile = useQuery(api.profiles.me);
  const exportData = useQuery(api.settings.exportData, {});
  const create = useMutation(api.rooms.create);
  const setArchived = useMutation(api.rooms.archive);

  const [view, setView] = useState<View>("grid");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [shareRoom, setShareRoom] = useState<RoomSummary | null>(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  const dataReady = rooms !== undefined && archivedRooms !== undefined;

  // Deep links (/shared, /archive, sidebar anchors) land on sections.
  useEffect(() => {
    if (!dataReady) return;
    const id = location.hash.replace("#", "");
    if (!id) return;
    document.getElementById(id)?.scrollIntoView({ behavior: "auto", block: "start" });
  }, [location.hash, dataReady]);

  const series = useMemo(() => spendSeries(ledger), [ledger]);

  const owned = useMemo(() => (rooms ?? []).filter((room) => room.role === "owner"), [rooms]);
  const shared = useMemo(() => (rooms ?? []).filter((room) => room.role !== "owner"), [rooms]);
  const byQuery = (list: RoomSummary[]) =>
    queryText ? list.filter((room) => room.name.toLowerCase().includes(queryText)) : list;
  const visibleOwned = byQuery(owned);
  const visibleShared = byQuery(shared);

  const recent = useMemo(() => {
    const all = [...(rooms ?? [])].sort((a, b) => b.updatedAt - a.updatedAt);
    const q = recentQuery.trim().toLowerCase();
    return (q ? all.filter((room) => room.name.toLowerCase().includes(q)) : all).slice(0, 5);
  }, [rooms, recentQuery]);

  const createRoom = async () => {
    const trimmed = name.trim();
    if (trimmed.length === 0 || busy) return;
    setBusy(true);
    try {
      const id = await create({ name: trimmed });
      setName("");
      setPickerOpen(false);
      navigate(`/room/${id}`);
    } catch {
      toast("That room could not be created");
    } finally {
      setBusy(false);
    }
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
  const latestUpdate = rooms && rooms.length > 0 ? (rooms[0]?.updatedAt ?? null) : null;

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
          <div className={`sr-rise ${styles.subhead}`}>
            <span className={styles.subheadLabel}>
              <LayoutGrid size={16} strokeWidth={1.5} aria-hidden="true" />
              Dashboard
            </span>
            {latestUpdate !== null ? (
              <span className={styles.mono}>Last update {updatedFmt.format(latestUpdate)}</span>
            ) : null}
          </div>

          <header className={`sr-rise ${styles.greetRow}`} style={{ "--rise-delay": "70ms" } as CSSProperties}>
            <h1 className={styles.title}>
              {profile?.name ? `Welcome back, ${profile.name}` : "Rooms"}
            </h1>
            <div className={styles.greetActions}>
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

          <section
            className={`sr-rise ${styles.stats}`}
            style={{ "--rise-delay": "140ms" } as CSSProperties}
            aria-label="Workspace numbers"
          >
            <StatCard
              label="Rooms"
              value={stat(stats?.rooms)}
              note="Live in this workspace"
              icon={<LayoutGrid size={120} strokeWidth={1} aria-hidden="true" />}
            />
            <StatCard
              label="Collaborators"
              value={stat(stats?.collaborators)}
              note="People with access"
              icon={<Users size={120} strokeWidth={1} aria-hidden="true" />}
            />
            <StatCard
              label="Credits"
              value={stat(balance)}
              note="Used for collaborator actions"
              icon={<CreditCard size={120} strokeWidth={1} aria-hidden="true" />}
            />
            <StatCard
              label="Proposals"
              value={stat(stats?.proposalsThisMonth)}
              note="Started this month"
              icon={<ProposedIcon size={120} aria-hidden="true" />}
            />
          </section>

          <div className={`sr-rise ${styles.midRow}`} style={{ "--rise-delay": "210ms" } as CSSProperties}>
            <section aria-labelledby="usage-title">
              <Card padding="lg" className={styles.chartCard}>
                <div className={styles.cardHead}>
                  <h2 id="usage-title" className={styles.cardTitle}>
                    Credits spent
                  </h2>
                  <span className={styles.mono}>Last 30 days</span>
                </div>
                {series.hasSpend ? (
                  <Chart
                    label="Credits spent over the last 30 days, with a dashed projection at the current rate"
                    actual={series.actual}
                    projected={series.projected}
                    height={180}
                  />
                ) : (
                  <div className={styles.usageEmpty} role="status">
                    <ProposedIcon size={40} aria-hidden="true" />
                    <p className={styles.usageEmptyText}>
                      Nothing spent yet. Build from prompt, prompt the collaborator or review the
                      plan, and the cost appears here before each run.
                    </p>
                  </div>
                )}
              </Card>
            </section>

            <section aria-labelledby="recent-title">
              <Card padding="lg" className={styles.chartCard}>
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
          </div>

          <section
            id="your-rooms"
            className={`sr-rise ${styles.section}`}
            style={{ "--rise-delay": "280ms" } as CSSProperties}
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
              style={{ "--rise-delay": "350ms" } as CSSProperties}
              aria-labelledby="shared-title"
            >
              <div className={styles.sectionHead}>
                <h2 id="shared-title" className={styles.sectionTitle}>
                  Shared with me
                </h2>
                <span className={styles.mono}>{visibleShared.length} rooms</span>
              </div>
              {visibleShared.length === 0 ? (
                <Card padding="none">
                  {queryText ? (
                    <EmptyState
                      title={`No shared rooms match "${params.get("q") ?? ""}".`}
                      help="Try a different name, or clear the search."
                      compact
                    />
                  ) : (
                    <EmptyState
                      title="No rooms shared with you yet."
                      help="Rooms appear here when someone invites you as an editor or a viewer."
                      compact
                    />
                  )}
                </Card>
              ) : (
                grid(visibleShared, "shared")
              )}
            </section>
          ) : null}

          {archivedRooms !== undefined ? (
            <section
              id="archive"
              className={`sr-rise ${styles.section}`}
              style={{ "--rise-delay": "420ms" } as CSSProperties}
              aria-labelledby="archive-title"
            >
              <div className={styles.sectionHead}>
                <h2 id="archive-title" className={styles.sectionTitle}>
                  Archive
                </h2>
                <span className={styles.mono}>{archivedRooms.length} rooms</span>
              </div>
              {archivedRooms.length === 0 ? (
                <Card padding="none">
                  <EmptyState
                    title="Nothing archived."
                    help="Archive a room to keep it out of your rooms list without deleting its plan."
                    compact
                  />
                </Card>
              ) : (
                grid(archivedRooms, "archive")
              )}
            </section>
          ) : null}
        </div>
      </div>

      <Dialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        title="New room"
        description="Name it after the plan it holds. The canvas opens empty and saves as you draw."
        footer={
          <>
            <Button variant="secondary" onClick={() => setPickerOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => void createRoom()} disabled={busy || name.trim().length === 0}>
              Create room
            </Button>
          </>
        }
      >
        <Input
          label="Room name"
          placeholder="Web app architecture"
          value={name}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") void createRoom();
          }}
        />
      </Dialog>

      <ShareDialog
        room={shareRoom}
        onOpenChange={(open) => {
          if (!open) setShareRoom(null);
        }}
      />
    </AppShell>
  );
}
