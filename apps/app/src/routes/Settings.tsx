import { useEffect, useState } from "react";
import {
  Button,
  Card,
  Dialog,
  Input,
  Switch,
  TabPanel,
  Tabs,
  Tag,
} from "@sketchroom/ui";
import { AppShell } from "../app/AppShell";
import styles from "./settings.module.css";

type ThemeChoice = "system" | "light" | "dark";

function storedTheme(): ThemeChoice {
  const value = localStorage.getItem("sr-theme");
  return value === "light" || value === "dark" ? value : "system";
}

export function Settings() {
  const [tab, setTab] = useState("profile");
  const [theme, setTheme] = useState<ThemeChoice>(storedTheme);
  const [hideAi, setHideAi] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");

  useEffect(() => {
    localStorage.setItem("sr-theme", theme);
    const dark =
      theme === "dark" ||
      (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
  }, [theme]);

  return (
    <AppShell>
      <div className={styles.header}>
        <p className={styles.eyebrow}>/ Settings</p>
        <h1 className={styles.title}>Settings</h1>
      </div>

      <div className={styles.body}>
        <Tabs
          tabs={[
            { value: "profile", label: "Profile" },
            { value: "security", label: "Security" },
            { value: "appearance", label: "Appearance" },
            { value: "ai", label: "AI" },
            { value: "data", label: "Data" },
          ]}
          value={tab}
          onValueChange={setTab}
          label="Settings sections"
        >
          <TabPanel value="profile">
            <Card padding="lg" className={styles.panel}>
              <h2 className={styles.panelTitle}>Profile</h2>
              <p className={styles.panelHelp}>
                Your name appears on cursors and proposals. Sign-in connects with the backend, so
                these fields are read-only for now.
              </p>
              <Input label="Name" value="" readOnly placeholder="Not signed in" />
              <Input label="Email" value="" readOnly placeholder="Not signed in" />
            </Card>
          </TabPanel>

          <TabPanel value="security">
            <Card padding="lg" className={styles.panel}>
              <h2 className={styles.panelTitle}>Security</h2>
              <p className={styles.panelHelp}>Connected providers and sessions arrive with sign-in.</p>
              <div className={styles.row}>
                <span>Providers</span>
                <Tag variant="status">None connected</Tag>
              </div>
              <div className={styles.row}>
                <span>Sessions</span>
                <Tag variant="status">None</Tag>
              </div>
              <Button variant="secondary" disabled>
                Sign out other sessions
              </Button>
            </Card>
          </TabPanel>

          <TabPanel value="appearance">
            <Card padding="lg" className={styles.panel}>
              <h2 className={styles.panelTitle}>Appearance</h2>
              <p className={styles.panelHelp}>
                Saved in this browser. Follows the system until you choose.
              </p>
              <div className={styles.themeGroup} role="group" aria-label="Theme">
                {(["system", "light", "dark"] as const).map((choice) => (
                  <Button
                    key={choice}
                    variant={theme === choice ? "primary" : "secondary"}
                    aria-pressed={theme === choice}
                    onClick={() => setTheme(choice)}
                  >
                    {choice.charAt(0).toUpperCase() + choice.slice(1)}
                  </Button>
                ))}
              </div>
            </Card>
          </TabPanel>

          <TabPanel value="ai">
            <Card padding="lg" className={styles.panel}>
              <h2 className={styles.panelTitle}>AI</h2>
              <Switch
                label="Hide AI"
                hint="Removes the collaborator from rooms and hides proposals. The canvas keeps working."
                checked={hideAi}
                onCheckedChange={setHideAi}
              />
              <p className={styles.panelHelp}>
                Stored in this browser until settings sync with the backend.
              </p>
            </Card>
          </TabPanel>

          <TabPanel value="data">
            <Card padding="lg" className={styles.panel}>
              <h2 className={styles.panelTitle}>Data</h2>
              <div className={styles.row}>
                <div>
                  <p className={styles.rowTitle}>Export my data</p>
                  <p className={styles.panelHelp}>
                    Specs, notes and room metadata as a Markdown pack and JSON.
                  </p>
                </div>
                <Button variant="secondary" disabled>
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
          </TabPanel>
        </Tabs>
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
            <Button variant="secondary" onClick={() => setDeleteOpen(false)}>
              Keep account
            </Button>
            <Button
              variant="danger"
              disabled={confirmation.trim().toLowerCase() !== "delete my account"}
              onClick={() => {
                setDeleteOpen(false);
                setConfirmation("");
              }}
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
          Deletion runs on the server, so this button is inert until the backend is connected.
        </p>
      </Dialog>
    </AppShell>
  );
}
