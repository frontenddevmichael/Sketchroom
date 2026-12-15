import { useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuthActions } from "@convex-dev/auth/react";
import {
  Check,
  Cpu,
  Download,
  Feather,
  ImagePlus,
  KeyRound,
  Laptop,
  Mail,
  Monitor,
  Moon,
  Sun,
  User,
  Wind,
} from "lucide-react";
import {
  Avatar,
  Button,
  Card,
  Dialog,
  IconTile,
  Input,
  SkeletonCard,
  Switch,
  Tag,
} from "@sketchroom/ui";
import { api } from "../../../../convex/_generated/api";
import { AppShell } from "../app/AppShell";
import type { Id } from "../../../../convex/_generated/dataModel";
import {
  MOTION_STORAGE_KEY,
  applyMotion,
  setTheme,
  type MotionPref,
} from "../app/theme";
import styles from "./settings.module.css";

type ThemeChoice = "system" | "light" | "dark";

const SECTIONS = [
  { id: "profile", label: "Profile" },
  { id: "security", label: "Security" },
  { id: "appearance", label: "Appearance" },
  { id: "ai", label: "AI" },
  { id: "data", label: "Data" },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

const SECTION_ICONS: Record<SectionId, ReactNode> = {
  profile: <User size={16} strokeWidth={1.5} aria-hidden="true" />,
  security: <KeyRound size={16} strokeWidth={1.5} aria-hidden="true" />,
  appearance: <Sun size={16} strokeWidth={1.5} aria-hidden="true" />,
  ai: <Cpu size={16} strokeWidth={1.5} aria-hidden="true" />,
  data: <Download size={16} strokeWidth={1.5} aria-hidden="true" />,
};

function storedMotion(): MotionPref {
  const value = localStorage.getItem(MOTION_STORAGE_KEY);
  return value === "reduced" || value === "full" ? value : "system";
}

function storedTheme(): ThemeChoice {
  // URL wins (evidence captures), then storage, then system — mirrors theme.ts.
  const requested = new URLSearchParams(window.location.search).get("theme");
  if (requested === "light" || requested === "dark") return requested;
  const value = localStorage.getItem("sr-theme");
  return value === "light" || value === "dark" ? value : "system";
}

function PanelHead({ icon, title, help }: { icon: ReactNode; title: string; help: string }) {
  return (
    <div className={styles.panelHead}>
      <IconTile icon={icon} tone="ink" />
      <div>
        <h2 className={styles.panelTitle}>{title}</h2>
        <p className={styles.panelHelp}>{help}</p>
      </div>
    </div>
  );
}

export function Settings() {
  const navigate = useNavigate();
  const { signOut } = useAuthActions();
  const profile = useQuery(api.profiles.me);
  const exportData = useQuery(api.settings.exportData, {});
  const updateProfile = useMutation(api.settings.updateProfile);
  const generateAvatarUrl = useMutation(api.settings.avatarUploadUrl);
  const updateAvatar = useMutation(api.settings.updateAvatar);
  const removeAvatar = useMutation(api.settings.removeAvatar);
  const saveHideAi = useMutation(api.settings.setHideAi);
  const deleteAccount = useMutation(api.settings.deleteAccount);

  const [active, setActive] = useState<SectionId>("profile");
  const [theme, setThemeChoice] = useState<ThemeChoice>(storedTheme);
  const [motion, setMotion] = useState<MotionPref>(storedMotion);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [syncedName, setSyncedName] = useState<string | null>(null);
  const [savingName, setSavingName] = useState(false);

  const [hideAiDraft, setHideAiDraft] = useState<boolean | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [deleting, setDeleting] = useState(false);

  // Scrollspy: highlight the segment whose section crosses the upper third.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id.replace("settings-", "") as SectionId);
        }
      },
      { rootMargin: "-25% 0% -65% 0%", threshold: 0 },
    );
    for (const section of SECTIONS) {
      const el = document.getElementById(`settings-${section.id}`);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (profile && syncedName !== profile.name) {
      setSyncedName(profile.name);
      setName(profile.name);
    }
  }, [profile, syncedName]);

  useEffect(() => {
    if (theme === "system") {
      localStorage.removeItem("sr-theme");
      const dark = matchMedia("(prefers-color-scheme: dark)").matches;
      document.documentElement.dataset.theme = dark ? "dark" : "light";
      document.documentElement.style.colorScheme = dark ? "dark" : "light";
    } else {
      setTheme(theme);
    }
  }, [theme]);

  const jumpTo = (id: SectionId) => {
    const el = document.getElementById(`settings-${id}`);
    if (!el) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    setActive(id);
  };

  const hideAi = hideAiDraft ?? profile?.hideAi ?? false;
  const nameDirty = name.trim().length > 0 && name.trim() !== syncedName;

  const saveName = async () => {
    if (!nameDirty || savingName) return;
    setSavingName(true);
    try {
      const trimmed = name.trim();
      await updateProfile({ name: trimmed });
      setSyncedName(trimmed);
      toast("Profile saved");
    } catch {
      toast("That name could not be saved");
    } finally {
      setSavingName(false);
    }
  };

  const onAvatarFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || uploadingAvatar) return;
    setUploadingAvatar(true);
    try {
      const url = await generateAvatarUrl({});
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": file.type || "application/octet-stream" },
        body: file,
      });
      if (!res.ok) throw new Error("upload failed");
      const { storageId } = (await res.json()) as { storageId: Id<"_storage"> };
      await updateAvatar({ storageId });
      toast("Avatar updated");
    } catch {
      toast("That avatar could not be uploaded");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const onRemoveAvatar = () => {
    removeAvatar({})
      .then(() => toast("Avatar removed"))
      .catch(() => toast("That avatar could not be removed"));
  };

  const onMotion = (pref: MotionPref) => {
    setMotion(pref);
    applyMotion(pref);
  };

  const onHideAi = (next: boolean) => {
    setHideAiDraft(next);
    saveHideAi({ hideAi: next }).catch(() => {
      setHideAiDraft(null);
      toast("That setting could not be saved");
    });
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

  const confirmDelete = async () => {
    if (deleting || confirmation.trim().toLowerCase() !== "delete my account") return;
    setDeleting(true);
    try {
      await deleteAccount({ confirm: "delete my account" });
      await signOut();
      navigate("/signin", { replace: true });
    } catch {
      toast("That account could not be deleted");
      setDeleting(false);
    }
  };

  const motionChoices: { value: MotionPref; label: string; icon: ReactNode }[] = [
    { value: "system", label: "System", icon: <Monitor size={16} strokeWidth={1.5} aria-hidden="true" /> },
    { value: "reduced", label: "Reduced", icon: <Feather size={16} strokeWidth={1.5} aria-hidden="true" /> },
    { value: "full", label: "Full", icon: <Wind size={16} strokeWidth={1.5} aria-hidden="true" /> },
  ];

  const themeChoices: { value: ThemeChoice; label: string; icon: ReactNode }[] = [
    { value: "system", label: "System", icon: <Monitor size={20} strokeWidth={1.5} aria-hidden="true" /> },
    { value: "light", label: "Light", icon: <Sun size={20} strokeWidth={1.5} aria-hidden="true" /> },
    { value: "dark", label: "Dark", icon: <Moon size={20} strokeWidth={1.5} aria-hidden="true" /> },
  ];

  return (
    <AppShell>
      <div className={styles.page}>
        <div className={styles.inner}>
          <header className={`sr-rise ${styles.header}`}>
            <p className={styles.eyebrow}>/ Settings</p>
            <h1 className={styles.title}>Settings</h1>
          </header>

          <div className={`sr-rise ${styles.layout}`} style={{ "--rise-delay": "70ms" } as CSSProperties}>
            <nav className={styles.segmentNav} aria-label="Settings sections">
              {SECTIONS.map((section) => (
                <button
                  key={section.id}
                  type="button"
                  className={styles.segItem}
                  aria-current={active === section.id ? "true" : undefined}
                  aria-pressed={active === section.id}
                  onClick={() => jumpTo(section.id)}
                >
                  {SECTION_ICONS[section.id]}
                  <span>{section.label}</span>
                </button>
              ))}
            </nav>

            <div className={styles.sections}>
              <section id="settings-profile" className={styles.section} aria-label="Profile">
                {profile === undefined ? (
                  <SkeletonCard label="Loading profile" />
                ) : (
                  <Card padding="lg" className={styles.panel}>
                    <PanelHead
                      icon={<User size={20} strokeWidth={1.5} aria-hidden="true" />}
                      title="Profile"
                      help="Your name appears on cursors and proposals."
                    />
                    <div className={styles.avatarBlock}>
                      <Avatar name={profile?.name ?? "You"} src={profile?.avatarUrl ?? undefined} />
                      <div className={styles.avatarActions}>
                        <div className={styles.avatarButtons}>
                          <input
                            ref={avatarInputRef}
                            type="file"
                            accept="image/*"
                            className="sr-only"
                            aria-label="Upload avatar"
                            onChange={(event) => void onAvatarFile(event)}
                          />
                          <Button
                            variant="secondary"
                            size="sm"
                            loading={uploadingAvatar}
                            icon={<ImagePlus size={16} strokeWidth={1.5} aria-hidden="true" />}
                            onClick={() => avatarInputRef.current?.click()}
                          >
                            Upload avatar
                          </Button>
                          {profile?.avatarUrl ? (
                            <Button variant="ghost" size="sm" onClick={onRemoveAvatar}>
                              Remove
                            </Button>
                          ) : null}
                        </div>
                        <p className={styles.panelHelp}>Shown on cursors and member lists.</p>
                      </div>
                    </div>
                    <div className={styles.profileField}>
                      <Input
                        label="Name"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        placeholder="Your name"
                        autoComplete="name"
                      />
                    </div>
                    <div className={styles.row}>
                      <span className={styles.rowText}>
                        <Mail size={16} strokeWidth={1.5} aria-hidden="true" className={styles.rowIcon} />
                        <span>
                          <span className={styles.rowTitle}>Email</span>
                          <span className={styles.rowSub}>
                            {profile?.email ?? "No email on this account"}
                          </span>
                        </span>
                      </span>
                      <Tag>From sign-in</Tag>
                    </div>
                    <div className={styles.panelActions}>
                      <Button
                        variant="secondary"
                        onClick={() => void saveName()}
                        disabled={!nameDirty}
                        loading={savingName}
                      >
                        Save name
                      </Button>
                    </div>
                  </Card>
                )}
              </section>

              <section id="settings-security" className={styles.section} aria-label="Security">
                <Card padding="lg" className={styles.panel}>
                  <PanelHead
                    icon={<KeyRound size={20} strokeWidth={1.5} aria-hidden="true" />}
                    title="Security"
                    help="Connected providers and sessions arrive with sign-in management."
                  />
                  <div className={styles.row}>
                    <span className={styles.rowText}>
                      <KeyRound size={16} strokeWidth={1.5} aria-hidden="true" className={styles.rowIcon} />
                      <span>
                        <span className={styles.rowTitle}>Providers</span>
                        <span className={styles.rowSub}>How you sign in</span>
                      </span>
                    </span>
                    <Tag variant="status">None connected</Tag>
                  </div>
                  <div className={styles.row}>
                    <span className={styles.rowText}>
                      <Laptop size={16} strokeWidth={1.5} aria-hidden="true" className={styles.rowIcon} />
                      <span>
                        <span className={styles.rowTitle}>Sessions</span>
                        <span className={styles.rowSub}>Devices signed in</span>
                      </span>
                    </span>
                    <Tag variant="status">None</Tag>
                  </div>
                  <div className={styles.panelActions}>
                    <Button variant="secondary" disabled>
                      Sign out other sessions
                    </Button>
                  </div>
                </Card>
              </section>

              <section id="settings-appearance" className={styles.section} aria-label="Appearance">
                <Card padding="lg" className={styles.panel}>
                  <PanelHead
                    icon={<Sun size={20} strokeWidth={1.5} aria-hidden="true" />}
                    title="Appearance"
                    help="Saved in this browser. System follows your operating setting."
                  />
                  <div className={styles.themeGrid} role="radiogroup" aria-label="Theme">
                    {themeChoices.map((choice) => (
                      <button
                        key={choice.value}
                        type="button"
                        role="radio"
                        aria-checked={theme === choice.value}
                        className={styles.themeTile}
                        onClick={() => setThemeChoice(choice.value)}
                      >
                        <IconTile icon={choice.icon} />
                        <span className={styles.themeLabel}>{choice.label}</span>
                        {theme === choice.value ? (
                          <Check size={16} strokeWidth={1.5} aria-hidden="true" className={styles.themeCheck} />
                        ) : null}
                      </button>
                    ))}
                  </div>
                  <div className={styles.motionBlock}>
                    <p className={styles.motionTitle} id="settings-motion-label">
                      Motion
                    </p>
                    <div className={styles.motionSeg} role="radiogroup" aria-labelledby="settings-motion-label">
                      {motionChoices.map((choice) => (
                        <button
                          key={choice.value}
                          type="button"
                          role="radio"
                          aria-checked={motion === choice.value}
                          className={styles.motionBtn}
                          onClick={() => onMotion(choice.value)}
                        >
                          {choice.icon}
                          {choice.label}
                        </button>
                      ))}
                    </div>
                    <p className={styles.panelHelp}>
                      Reduced removes blur-fade entrances and transitions in this browser.
                    </p>
                  </div>
                </Card>
              </section>

              <section id="settings-ai" className={styles.section} aria-label="AI">
                <Card padding="lg" className={styles.panel}>
                  <PanelHead
                    icon={<Cpu size={20} strokeWidth={1.5} aria-hidden="true" />}
                    title="AI"
                    help="The collaborator proposes in dashed lines. Hiding it never blocks the canvas."
                  />
                  <Switch
                    label="Hide AI"
                    hint="Removes the collaborator from rooms and hides proposals. The canvas keeps working."
                    checked={hideAi}
                    onCheckedChange={onHideAi}
                  />
                  <p className={styles.panelHelp}>Stored on your account and applied in every room.</p>
                </Card>
              </section>

              <section id="settings-data" className={styles.section} aria-label="Data">
                <Card padding="lg" className={styles.panel}>
                  <PanelHead
                    icon={<Download size={20} strokeWidth={1.5} aria-hidden="true" />}
                    title="Data"
                    help="Your export holds your own content only: profile, rooms, memberships, ledger and payments."
                  />
                  <div className={styles.row}>
                    <span className={styles.rowText}>
                      <Download size={16} strokeWidth={1.5} aria-hidden="true" className={styles.rowIcon} />
                      <span>
                        <span className={styles.rowTitle}>Export my data</span>
                        <span className={styles.rowSub}>As JSON, downloaded to this device</span>
                      </span>
                    </span>
                    <Button variant="secondary" onClick={downloadExport} disabled={!exportData}>
                      Export
                    </Button>
                  </div>
                  <div className={styles.danger}>
                    <div>
                      <p className={styles.rowTitle}>Delete account</p>
                      <p className={styles.panelHelp}>
                        Removes your rooms, memberships, credits and history. This cannot be undone.
                      </p>
                    </div>
                    <Button variant="danger" onClick={() => setDeleteOpen(true)}>
                      Delete account
                    </Button>
                  </div>
                </Card>
              </section>
            </div>
          </div>
        </div>
      </div>

      <Dialog
        open={deleteOpen}
        onOpenChange={(open) => {
          setDeleteOpen(open);
          if (!open) setConfirmation("");
        }}
        title="Delete your account?"
        description="Rooms, memberships, credits and history are removed. Owned rooms are deleted for everyone in them."
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteOpen(false)} disabled={deleting}>
              Keep account
            </Button>
            <Button
              variant="danger"
              disabled={confirmation.trim().toLowerCase() !== "delete my account"}
              loading={deleting}
              onClick={() => void confirmDelete()}
            >
              Delete account
            </Button>
          </>
        }
      >
        <Input
          label="Type delete my account to confirm"
          value={confirmation}
          onChange={(event) => setConfirmation(event.target.value)}
          autoComplete="off"
        />
        <p className={styles.panelHelp}>
          Deletion runs immediately on the server. There is no undo and no grace period.
        </p>
      </Dialog>
    </AppShell>
  );
}
