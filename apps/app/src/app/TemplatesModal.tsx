import { useMutation } from "convex/react";
import { useEffect, useState, type CSSProperties } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Check } from "lucide-react";
import { Button, Dialog, Input } from "@sketchroom/ui";
import { api } from "../../../../convex/_generated/api";
import { TEMPLATES, seedTemplate, type PushRecord } from "./templates";
import { TemplateThumb } from "./TemplateThumb";
import styles from "./templates.module.css";

export function TemplatesModal({
  open,
  onOpenChange,
  initialTemplateId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialTemplateId?: string;
}) {
  const navigate = useNavigate();
  const createRoom = useMutation(api.rooms.create);
  const pushElements = useMutation(api.elements.push);

  const [templateId, setTemplateId] = useState("blank");

  useEffect(() => {
    if (open && initialTemplateId) setTemplateId(initialTemplateId);
  }, [open, initialTemplateId]);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  const template = TEMPLATES.find((entry) => entry.id === templateId) ?? TEMPLATES[0]!;

  const close = (next: boolean) => {
    if (!next) {
      setName("");
      setTemplateId("blank");
    }
    onOpenChange(next);
  };

  const create = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const roomId = await createRoom({ name: name.trim() || template.defaultName });
      if (template.blocks.length > 0) {
        try {
          await seedTemplate(roomId, template, (id, elements: PushRecord[]) =>
            pushElements({ roomId: id, elements }),
          );
        } catch {
          toast("Room created — the starter layout could not be applied");
        }
      }
      close(false);
      navigate(`/room/${roomId}`);
    } catch {
      toast("That room could not be created");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={close}
      title="New room"
      description="Start blank, or from a starter layout. Everything stays editable."
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={() => close(false)} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={() => void create()} loading={busy}>
            Create room
          </Button>
        </>
      }
    >
      <div className={styles.body}>
        <Input
          label="Room name"
          placeholder={template.defaultName}
          value={name}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") void create();
          }}
        />
        <div className={styles.grid} role="radiogroup" aria-label="Room template">
          {TEMPLATES.map((entry, index) => (
            <button
              key={entry.id}
              type="button"
              role="radio"
              aria-checked={templateId === entry.id}
              className={styles.card}
              style={{ "--rise-delay": `${index * 60}ms` } as CSSProperties}
              onClick={() => setTemplateId(entry.id)}
            >
              <span className={styles.preview} aria-hidden="true">
                <TemplateThumb id={entry.id} />
              </span>
              <span className={styles.cardText}>
                <span className={styles.cardName}>{entry.name}</span>
                <span className={styles.cardBlurb}>{entry.blurb}</span>
                <span className={styles.cardMeta}>
                  {entry.blocks.length === 0
                    ? "Empty canvas"
                    : `${entry.blocks.length} blocks · ${entry.links.length} connectors`}
                </span>
              </span>
              <span className={styles.check} aria-hidden="true">
                <Check size={12} strokeWidth={2.5} />
              </span>
            </button>
          ))}
        </div>
      </div>
    </Dialog>
  );
}
