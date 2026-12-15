import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import {
  Accordion,
  Avatar,
  AvatarStack,
  Button,
  Card,
  Chart,
  Checkbox,
  CollaboratorIcon,
  CommitIcon,
  CreditMeter,
  Dialog,
  EmptyState,
  IconTile,
  Input,
  Logo,
  Mark,
  Pill,
  ProposedIcon,
  Select,
  SkeletonCard,
  Spinner,
  StatCard,
  Switch,
  TabPanel,
  Tabs,
  Tag,
  Textarea,
  Tooltip,
  ArcsIcon,
} from "@sketchroom/ui";
import {
  CreditCard,
  Database,
  Frame,
  Hand,
  LayoutTemplate,
  MessageSquare,
  MousePointer2,
  Pencil,
  Server,
  StickyNote,
  Type,
  Users,
} from "lucide-react";
import styles from "./kit.module.css";

const usage = [
  { label: "Oct 22", value: 4 },
  { label: "Oct 26", value: 9 },
  { label: "Oct 30", value: 7 },
  { label: "Nov 03", value: 14 },
  { label: "Nov 07", value: 12 },
  { label: "Nov 11", value: 19 },
];

const projection = [
  { label: "Nov 15", value: 22 },
  { label: "Nov 19", value: 26 },
];

const people = [
  { name: "Ada Obi" },
  { name: "Tunde Bello" },
  { name: "Mina Park" },
  { name: "Sam Cole" },
];

function Section({
  eyebrow,
  title,
  children,
  note,
}: {
  eyebrow: string;
  title: string;
  children: ReactNode;
  note?: string;
}) {
  return (
    <section className={styles.section}>
      <div className={styles.sectionHead}>
        <Tag variant="numbered">{eyebrow}</Tag>
        <h2 className={styles.h2}>{title}</h2>
        {note ? <p className={styles.note}>{note}</p> : null}
      </div>
      <div className={styles.sectionBody}>{children}</div>
    </section>
  );
}

function initialTheme(): "light" | "dark" {
  const requested = new URLSearchParams(window.location.search).get("theme");
  if (requested === "dark" || requested === "light") return requested;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function Kit() {
  const [theme, setTheme] = useState<"light" | "dark">(initialTheme);
  const [tab, setTab] = useState("overview");
  const [checkbox, setCheckbox] = useState(true);
  const [switchOn, setSwitchOn] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [name, setName] = useState("");
  const [showError, setShowError] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.brand}>
          <Logo variant="wordmark" size="md" />
          <Tag variant="status">Component kit</Tag>
        </div>
        <div className={styles.headerActions}>
          <Pill dashed>Light and dark</Pill>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
          >
            {theme === "light" ? "Dark" : "Light"} theme
          </Button>
        </div>
      </header>

      <div className={styles.intro}>
        <p className={styles.eyebrow}>/ 000 COMPONENT KIT</p>
        <h1 className={styles.h1}>Line weight is state.</h1>
        <p className={styles.lead}>
          Dashed is proposed, solid is committed, filled ink is decided. Every control below is a
          rebuilt primitive from the token set, shown in both themes.
        </p>
      </div>

      <Section eyebrow="001" title="Buttons" note="Five variants, three sizes, loading and disabled.">
        <div className={styles.row}>
          <Button arrow>Start sketching</Button>
          <Button variant="secondary">Copy link</Button>
          <Button variant="ghost">Cancel</Button>
          <Button variant="danger">Archive room</Button>
          <Button loading>Committing</Button>
          <Button disabled arrow>
            No credits
          </Button>
        </div>
        <div className={styles.row}>
          <Button size="sm" arrow>
            Small
          </Button>
          <Button variant="secondary" size="sm">
            Small secondary
          </Button>
          <Button size="lg" arrow>
            Large
          </Button>
          <Tooltip content="Add a block (B)">
            <span>
              <IconTile icon={<Database size={20} />} title="Database" />
            </span>
          </Tooltip>
          <IconTile icon={<Server size={20} />} active label="Service" />
        </div>
      </Section>

      <Section eyebrow="002" title="Tags and pills" note="Mono uppercase tags breathe structure; pills carry status.">
        <div className={styles.row}>
          <Tag variant="numbered">001</Tag>
          <Tag>Proposed</Tag>
          <Tag variant="status">Committed</Tag>
          <Tag tone="danger">Failed</Tag>
          <Pill>editor</Pill>
          <Pill dashed>3 proposed</Pill>
          <Pill tone="ink">Decided</Pill>
        </div>
      </Section>

      <Section eyebrow="003" title="Form controls" note="Labels above, helper or error below. Error is the only hue.">
        <div className={styles.formGrid}>
          <Input
            label="Room name"
            placeholder="Payments rewrite"
            value={name}
            onChange={(event) => setName(event.target.value)}
            hint={`${name.length}/60 characters`}
          />
          <Input
            label="Invite by email"
            placeholder="ada@team.dev"
            error={showError ? "That email already has access." : undefined}
            onFocus={() => setShowError(true)}
          />
          <Select
            label="Role"
            defaultValue="editor"
            options={[
              { value: "editor", label: "Editor: can draw and commit" },
              { value: "viewer", label: "Viewer: read and comment" },
            ]}
          />
          <Textarea
            label="Responsibility"
            placeholder="Owns the ledger and reservation rules."
            rows={3}
          />
        </div>
        <div className={styles.split}>
          <Checkbox
            label="Notify me when a proposal arrives"
            hint="Email only when someone proposes on a room you own."
            checked={checkbox}
            onCheckedChange={setCheckbox}
          />
          <Switch
            label="Hide AI"
            hint="Removes the collaborator, its shortcuts and the credits meter."
            checked={switchOn}
            onCheckedChange={setSwitchOn}
          />
        </div>
      </Section>

      <Section eyebrow="004" title="People" note="Initials on tile, hairline ring. Presence never uses colour.">
        <div className={styles.row}>
          <Avatar name="Ada Obi" />
          <AvatarStack people={people} />
          <AvatarStack people={people} max={2} />
          <Tooltip content="2 people here, 1 proposing">
            <span>
              <IconTile icon={<Users size={20} />} label="3" />
            </span>
          </Tooltip>
          <CreditMeter balance={128} />
          <CreditMeter balance={6} />
        </div>
      </Section>

      <Section eyebrow="005" title="Tabs, menus, dialog" note="Keyboard navigable; mobile dialog becomes a sheet.">
        <Tabs
          label="Spec panel"
          value={tab}
          onValueChange={setTab}
          tabs={[
            { value: "overview", label: "Overview" },
            { value: "components", label: "Components" },
            { value: "export", label: "Export" },
          ]}
        >
          <TabPanel value="overview">
            <Card padding="md">
              <p className={styles.bodyText}>
                Only committed items reach the spec. Proposals stay dashed and out of the build.
              </p>
            </Card>
          </TabPanel>
          <TabPanel value="components">
            <Card padding="md">
              <p className={styles.bodyText}>Public API calls Auth, reads and writes Postgres.</p>
            </Card>
          </TabPanel>
          <TabPanel value="export">
            <div className={styles.row}>
              <Button variant="secondary">Export spec</Button>
              <Pill>Free, no AI</Pill>
            </div>
          </TabPanel>
        </Tabs>
        <div className={styles.row}>
          <Button variant="secondary" onClick={() => setDialogOpen(true)}>
            Open dialog
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              toast("Proposal accepted", {
                description: "One undo step. Dashed items are now committed.",
                action: { label: "Undo", onClick: () => undefined },
              })
            }
          >
            Show toast
          </Button>
        </div>
        <Dialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          title="Restore this version?"
          description="Current state is saved first. Restoring is one click and reversible."
          footer={
            <>
              <Button variant="ghost" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={() => setDialogOpen(false)}>Restore</Button>
            </>
          }
        />
      </Section>

      <Section eyebrow="006" title="Data display" note="Solid actual, dashed projected. Ghost icon fills the right half.">
        <div className={styles.statGrid}>
          <StatCard label="Rooms" value="4" unit="live" icon={<Frame size={20} />} />
          <StatCard label="Collaborators" value="7" unit="people" icon={<Users size={20} />} />
          <StatCard label="Credits" value="128" unit="credits" icon={<CreditCard size={20} />} foot="12 this month" />
        </div>
        <Card padding="md">
          <div className={styles.chartHead}>
            <p className={styles.cardLabel}>Credits spent, last 30 days</p>
            <Tag variant="status">Projected 26</Tag>
          </div>
          <Chart
            label="Credits spent over 30 days, with projection"
            actual={usage}
            projected={projection}
          />
        </Card>
      </Section>

      <Section eyebrow="007" title="Empty, loading, waiting" note="Skeletons are hairline wireframes; the loader draws the mark.">
        <div className={styles.stateGrid}>
          <Card padding="none">
            <EmptyState
              title="Nothing drawn yet."
              help="Start with a block. The plan is real from the first commit."
              scene={<EmptyScene />}
              action={<Button arrow>Add a block</Button>}
              compact
            />
          </Card>
          <div className={styles.stack}>
            <SkeletonCard />
            <div className={styles.row}>
              <Spinner />
              <span className={styles.bodyText}>Compiling the spec…</span>
            </div>
          </div>
        </div>
      </Section>

      <Section eyebrow="008" title="Icons and logo" note="Lucide at 1.5 stroke; four custom icons drawn on the same grid.">
        <div className={styles.row}>
          <IconTile icon={<MousePointer2 size={20} />} active />
          <IconTile icon={<Hand size={20} />} />
          <IconTile icon={<Type size={20} />} />
          <IconTile icon={<Pencil size={20} />} />
          <IconTile icon={<StickyNote size={20} />} />
          <IconTile icon={<LayoutTemplate size={20} />} />
          <IconTile icon={<MessageSquare size={20} />} />
          <IconTile icon={<CommitIcon size={20} />} label="Commit" />
          <IconTile icon={<ProposedIcon size={20} />} label="Proposed" />
          <IconTile icon={<CollaboratorIcon size={20} />} label="Here" />
          <IconTile icon={<ArcsIcon size={20} />} label="Signals" />
        </div>
        <div className={styles.logoRow}>
          <div className={styles.logoCell}>
            <Mark size={40} />
            <Tag>mark</Tag>
          </div>
          <div className={styles.logoCell}>
            <Logo variant="wordmark" size="lg" />
            <Tag>wordmark</Tag>
          </div>
          <div className={styles.logoCell}>
            <Logo variant="plain" size="lg" />
            <Tag>plain, small sizes</Tag>
          </div>
          <div className={styles.logoCell}>
            <Logo variant="mark" size="lg" />
            <Tag>mark large</Tag>
          </div>
        </div>
      </Section>

      <Section eyebrow="009" title="Long-form rows" note="Hairline rows, plus to minus at 280ms.">
        <Accordion
          items={[
            {
              id: "ai",
              question: "Does it work without AI?",
              answer: "Everything except the collaborator. The spec compiler is deterministic code.",
            },
            {
              id: "who",
              question: "Who can see my plans?",
              answer: "Only the people you invite, with the role you gave them.",
            },
          ]}
        />
      </Section>

      <footer className={styles.footer}>
        <Logo variant="wordmark" size="sm" />
        <p className={styles.note}>B0 component kit. No product features.</p>
        <Tag>token check enforced</Tag>
      </footer>
    </main>
  );
}

function EmptyScene() {
  return (
    <svg viewBox="0 0 240 160" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M40 104 L104 68 L168 104 L104 140 Z" opacity=".5" />
      <path d="M104 68 L104 104 M40 104 L40 70 L104 34 L168 70 L168 104" opacity=".5" />
      <path d="M120 40 L172 70 L172 106 L120 136" strokeDasharray="3 4" />
      <path d="M120 40 L120 76 L172 106" strokeDasharray="3 4" />
      <circle cx="172" cy="106" r="3" fill="currentColor" stroke="none" />
      <path d="M196 52 a10 10 0 0 1 10 10 M196 44 a18 18 0 0 1 18 18" />
    </svg>
  );
}
