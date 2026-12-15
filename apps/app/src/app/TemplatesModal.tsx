import { useMutation } from "convex/react";
import { useState, type CSSProperties, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { CreditCard, Frame, Monitor, Smartphone } from "lucide-react";
import { Button, Dialog, IconTile, Input } from "@sketchroom/ui";
import { api } from "../../../../convex/_generated/api";
import { TEMPLATES, seedTemplate, type PushRecord } from "./templates";
import styles from "./templates.module.css";

const TEMPLATE_ICONS: Record<string, ReactNode> = {
  blank: <Frame size={20} strokeWidth={1.5} aria-hidden="true" />,
  "web-app": <Monitor size={20} strokeWidth={1.5} aria-hidden="true" />,
  saas: <CreditCard size={20} strokeWidth={1.5} aria-hidden="true" />,
  mobile: <Smartphone size={20} strokeWidth={1.5} aria-hidden="true" />,
};

export function TemplatesModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const navigate = useNavigate();
  const createRoom = useMutation(api.rooms.create);
  const pushElements = useMutation(api.elements.push);

  const [templateId, setTemplateId] = useState("blank");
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
        <div className={styles.grid} role="radiogroup" aria-label="Room template">
          {TEMPLATES.map((entry, index) => (
            <button
              key={entry.id}
              type="button"
              role="radio"
              aria-checked={templateId === entry.id}
              className={`sr-rise ${styles.card}`}
              style={{ "--rise-delay": `${index * 60}ms` } as CSSProperties}
              onClick={() => setTemplateId(entry.id)}
            >
              <IconTile icon={TEMPLATE_ICONS[entry.id]} tone="ink" />
              <span className={styles.cardName}>{entry.name}</span>
              <span className={styles.cardBlurb}>{entry.blurb}</span>
            </button>
          ))}
        </div>
        <Input
          label="Room name"
          placeholder={template.defaultName}
          value={name}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") void create();
          }}
        />
      </div>
    </Dialog>
  );
}
