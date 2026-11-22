import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Card, Dialog, EmptyState, StatCard, Tag } from "@sketchroom/ui";
import { Plus } from "lucide-react";
import { AppShell } from "../app/AppShell";
import { TEMPLATES, type Template } from "../data/templates";
import styles from "./dashboard.module.css";

export function Dashboard() {
  const navigate = useNavigate();
  const [pickerOpen, setPickerOpen] = useState(false);

  const openTemplate = (template: Template) => {
    setPickerOpen(false);
    navigate(`/room/${template.id}`);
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

      <div className={styles.notice} role="status">
        <Tag variant="status">Backend not connected</Tag>
        <p>Rooms are not saved yet. Anything you draw closes when you reload.</p>
      </div>

      <section className={styles.stats} aria-label="Workspace numbers">
        <StatCard label="Rooms" value="0" note="Created in this workspace" />
        <StatCard label="Collaborators" value="0" note="People you have invited" />
        <StatCard label="Credits" value="0" note="Used for collaborator actions" />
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
          <EmptyState
            title="No rooms yet. Start from a template."
            help="A room holds one plan: typed blocks, connectors and the spec they compile into."
            action={
              <Button variant="secondary" onClick={() => setPickerOpen(true)}>
                Choose a template
              </Button>
            }
          />
          <div className={styles.templates}>
            {TEMPLATES.map((template) => (
              <button
                key={template.id}
                type="button"
                className={styles.template}
                onClick={() => openTemplate(template)}
              >
                <span className={styles.templateName}>{template.name}</span>
                <span className={styles.templateSummary}>{template.summary}</span>
              </button>
            ))}
          </div>
        </Card>
      </section>

      <Dialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        title="New room"
        description="Pick a starting point. Templates arrive with typed blocks once the backend is connected."
      >
        <ul className={styles.templateList}>
          {TEMPLATES.map((template) => (
            <li key={template.id}>
              <button type="button" className={styles.template} onClick={() => openTemplate(template)}>
                <span className={styles.templateName}>{template.name}</span>
                <span className={styles.templateSummary}>{template.summary}</span>
              </button>
            </li>
          ))}
        </ul>
      </Dialog>
    </AppShell>
  );
}
