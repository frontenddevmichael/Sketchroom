import { useMutation, useQuery } from "convex/react";
import { useMemo, useState, type CSSProperties } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Archive, CreditCard, LayoutGrid, Plus, Rows3, Users } from "lucide-react";
import {
  Button,
  Card,
  Dialog,
  EmptyState,
  Input,
  ProposedIcon,
  SkeletonCard,
  StatCard,
} from "@sketchroom/ui";
import { api } from "../../../../convex/_generated/api";
import { AppShell } from "../app/AppShell";
import { RoomCard, RoomRow, type RoomSummary } from "../app/RoomCard";
import { ShareDialog } from "../app/ShareDialog";
import styles from "./dashboard.module.css";

type View = "grid" | "table";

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

export function Dashboard() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const queryText = (params.get("q") ?? "").trim().toLowerCase();

  const rooms = useQuery(api.rooms.list, {});
  const stats = useQuery(api.rooms.stats, {});
  const balance = useQuery(api.credits.balance, {});
  const create = useMutation(api.rooms.create);
  const archiveRoom = useMutation(api.rooms.archive);

  const [view, setView] = useState<View>("grid");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [shareRoom, setShareRoom] = useState<RoomSummary | null>(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  const visible = useMemo(
    () =>
      (rooms ?? []).filter((room) =>
        queryText ? room.name.toLowerCase().includes(queryText) : true,
      ),
    [rooms, queryText],
  );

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

  const onArchive = async (roomId: (typeof visible)[number]["id"], roomName: string) => {
    try {
      await archiveRoom({ roomId, archived: true });
      toast(`"${roomName}" archived`);
    } catch {
      toast("That room could not be archived");
    }
  };

  const stat = (value: number | undefined) => (value === undefined ? "–" : String(value));

  return (
    <AppShell>
      <div className={styles.page}>
        <div className={styles.inner}>
          <header className={`sr-rise ${styles.header}`}>
            <div>
              <p className={styles.eyebrow}>/ Workspace</p>
              <h1 className={styles.title}>Rooms</h1>
            </div>
            <Button
              onClick={() => setPickerOpen(true)}
              icon={<Plus size={16} strokeWidth={1.5} aria-hidden="true" />}
            >
              New room
            </Button>
          </header>

          <section
            className={`sr-rise ${styles.stats}`}
            style={{ "--rise-delay": "70ms" } as CSSProperties}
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

          <section
            className={`sr-rise ${styles.section}`}
            style={{ "--rise-delay": "140ms" } as CSSProperties}
            aria-labelledby="rooms-title"
          >
            <div className={styles.sectionHead}>
              <h2 id="rooms-title" className={styles.sectionTitle}>
                Your rooms
              </h2>
              <div className={styles.sectionHeadEnd}>
                <span className={styles.mono}>
                  {rooms === undefined ? "" : `${visible.length} shown`}
                </span>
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
            ) : visible.length === 0 ? (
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
              <div className={styles.grid}>
                {visible.map((room, index) => (
                  <RoomCard
                    key={room.id}
                    room={room}
                    index={index}
                    onShare={room.role === "owner" ? () => setShareRoom(room) : undefined}
                    action={
                      room.role === "owner"
                        ? {
                            label: `Archive ${room.name}`,
                            icon: <Archive size={16} strokeWidth={1.5} aria-hidden="true" />,
                            onClick: () => void onArchive(room.id, room.name),
                          }
                        : undefined
                    }
                  />
                ))}
              </div>
            ) : (
              <Card padding="md">
                <div className={styles.rows}>
                  {visible.map((room, index) => (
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
