import { Button, Card, Dialog, EmptyState, Input, StatCard } from "@sketchroom/ui";
import { useMutation, useQuery } from "convex/react";
import { Plus } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { api } from "../../../../convex/_generated/api";
import { AppShell } from "../app/AppShell";
import styles from "./dashboard.module.css";

function roleLabel(role: "owner" | "editor" | "viewer") {
  return role === "owner" ? "Owner" : role === "editor" ? "Editor" : "Viewer";
}

export function Dashboard() {
  const navigate = useNavigate();
  const rooms = useQuery(api.rooms.list, {});
  const balance = useQuery(api.credits.balance, {});
  const create = useMutation(api.rooms.create);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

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

  return (
    <AppShell>
      <div className={styles.header}>
        <div>
          <p className={styles.eyebrow}>/ Workspace</p>
          <h1 className={styles.title}>Rooms</h1>
        </div>
        <Button onClick={() => setPickerOpen(true)} icon={<Plus size={16} strokeWidth={1.5} />}>
          New room
        </Button>
      </div>

      <section className={styles.stats} aria-label="Workspace numbers">
        <StatCard label="Rooms" value={String(rooms?.length ?? 0)} note="In this workspace" />
        <StatCard label="Collaborators" value="0" note="People you have invited" />
        <StatCard
          label="Credits"
          value={String(balance ?? 0)}
          note="Used for collaborator actions"
        />
        <StatCard label="Proposals this month" value="0" note="Dashed items the AI suggested" />
      </section>

      <section className={styles.usage} aria-labelledby="usage-title">
        <div className={styles.sectionHead}>
          <h2 id="usage-title" className={styles.sectionTitle}>
            Credits spent
          </h2>
          <span className={styles.mono}>Last 30 days</span>
        </div>
        <Card padding="lg" className={styles.usageCard}>
          <p className={styles.usageEmpty}>
            Nothing spent yet. Build from prompt, prompt the collaborator or review the plan, and
            the cost appears here before each run.
          </p>
        </Card>
      </section>

      <section className={styles.rooms} aria-labelledby="rooms-title">
        <div className={styles.sectionHead}>
          <h2 id="rooms-title" className={styles.sectionTitle}>
            Your rooms
          </h2>
          <span className={styles.mono}>Grid</span>
        </div>
        <Card padding="lg">
          {rooms && rooms.length === 0 ? (
            <EmptyState
              title="No rooms yet."
              help="A room holds one plan: typed blocks, connectors and the spec they compile into."
              action={
                <Button variant="secondary" onClick={() => setPickerOpen(true)}>
                  Create a room
                </Button>
              }
            />
          ) : null}
          {rooms && rooms.length > 0 ? (
            <div className={styles.templates}>
              {rooms.map((room) => (
                <button
                  key={room.id}
                  type="button"
                  className={styles.template}
                  onClick={() => navigate(`/room/${room.id}`)}
                >
                  <span className={styles.templateName}>{room.name}</span>
                  <span className={styles.templateSummary}>{roleLabel(room.role)}</span>
                </button>
              ))}
            </div>
          ) : null}
        </Card>
      </section>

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
    </AppShell>
  );
}
