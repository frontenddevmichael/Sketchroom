import { useAuthActions, useConvexAuth } from "@convex-dev/auth/react";
import { useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { NavLink, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../../../../convex/_generated/api";
import { Avatar, Button, Logo, Mark } from "@sketchroom/ui";
import {
  Archive,
  ChevronDown,
  CreditCard,
  Download,
  LayoutGrid,
  LogOut,
  PanelLeft,
  Plus,
  Search,
  Settings,
  Share2,
} from "lucide-react";
import { TemplatesModal } from "./TemplatesModal";
import { applyMotion, applyTheme } from "./theme";
import styles from "./appshell.module.css";

/** One workspace screen: these scroll to sections on the dashboard. */
const WORKSPACE_LINKS = [
  { id: "your-rooms", label: "Rooms", Icon: LayoutGrid },
  { id: "shared", label: "Shared with me", Icon: Share2 },
  { id: "archive", label: "Archive", Icon: Archive },
] as const;

type SidebarPref = { collapsed: boolean; workspace: boolean; account: boolean };

function storedSidebarPref(): SidebarPref {
  try {
    const raw = localStorage.getItem("sr-sidebar");
    if (!raw) return { collapsed: false, workspace: true, account: true };
    const parsed = JSON.parse(raw) as Partial<SidebarPref>;
    return {
      collapsed: parsed.collapsed === true,
      workspace: parsed.workspace !== false,
      account: parsed.account !== false,
    };
  } catch {
    return { collapsed: false, workspace: true, account: true };
  }
}

export function AppShell({ children }: { children: ReactNode }) {
  useEffect(() => {
    applyTheme();
    applyMotion();
  }, []);
  const ensureProfile = useMutation(api.profiles.ensure);
  const { isAuthenticated } = useConvexAuth();
  const profile = useQuery(api.profiles.me);
  const balance = useQuery(api.credits.balance, {});
  const exportData = useQuery(api.settings.exportData, {});
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [templatesInit, setTemplatesInit] = useState<string | undefined>(undefined);

  const openTemplates = (templateId?: string) => {
    setTemplatesInit(templateId);
    setTemplatesOpen(true);
  };

  // Dashboard tiles/buttons ask the shell to open the templates modal.
  useEffect(() => {
    const onOpen = (event: Event) => {
      const detail = (event as CustomEvent<{ templateId?: string }>).detail;
      openTemplates(detail?.templateId);
    };
    window.addEventListener("sr:open-templates", onOpen);
    return () => window.removeEventListener("sr:open-templates", onOpen);
  }, []);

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
  const rooms = useQuery(api.rooms.list, {});
  const archivedRooms = useQuery(api.rooms.list, { archived: true });
  const { signOut } = useAuthActions();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const searchRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState("");
  const [activeSection, setActiveSection] = useState<string>("your-rooms");
  const [sidebar, setSidebar] = useState<SidebarPref>(storedSidebarPref);

  useEffect(() => {
    try {
      localStorage.setItem("sr-sidebar", JSON.stringify(sidebar));
    } catch {
      // storage unavailable: preference just does not persist
    }
  }, [sidebar]);

  // Wait for the session to reach the socket: calling before the token is
  // attached fails with UNAUTHENTICATED and leaves the profile nameless.
  useEffect(() => {
    if (!isAuthenticated) return;
    ensureProfile({}).catch(() => null);
  }, [ensureProfile, isAuthenticated]);

  // The shell search drives the Rooms filter (`?q=`). Typing from another
  // screen jumps to Rooms; on Rooms it filters in place.
  useEffect(() => {
    if (location.pathname === "/") setDraft(params.get("q") ?? "");
  }, [location.pathname, params]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target?.isContentEditable) {
        return;
      }
      event.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Scrollspy for the one-screen workspace; sections render after data
  // loads, so retry observing a couple of times before giving up.
  useEffect(() => {
    if (location.pathname !== "/") return;
    let observer: IntersectionObserver | null = null;
    const timers: number[] = [];
    const observe = () => {
      const els = WORKSPACE_LINKS.map((link) => document.getElementById(link.id)).filter(
        (el): el is HTMLElement => el !== null,
      );
      if (els.length === 0) return false;
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) setActiveSection(entry.target.id);
          }
        },
        { rootMargin: "-25% 0% -65% 0%", threshold: 0 },
      );
      els.forEach((el) => observer?.observe(el));
      return true;
    };
    if (!observe()) {
      timers.push(window.setTimeout(observe, 700), window.setTimeout(observe, 1600));
    }
    return () => {
      observer?.disconnect();
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [location.pathname]);

  const goToSection = (id: string) => {
    setActiveSection(id);
    const scroll = () => {
      const el = document.getElementById(id);
      if (!el) return;
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    };
    if (location.pathname !== "/") {
      navigate("/");
      requestAnimationFrame(() => requestAnimationFrame(scroll));
      window.setTimeout(scroll, 350);
    } else {
      scroll();
    }
  };

  const onSearch = (value: string) => {
    setDraft(value);
    const query = value.trim();
    navigate(query ? `/?q=${encodeURIComponent(query)}` : "/", { replace: true });
  };

  const accountName = profile?.name ?? "Your account";
  const barStat = (value: number | undefined) => (value === undefined ? "–" : String(value));

  const ownedCount = rooms?.filter((room) => room.role === "owner").length;
  const sharedCount = rooms?.filter((room) => room.role !== "owner").length;
  const archivedCount = archivedRooms?.length;
  const badges: Record<string, number | undefined> = {
    "your-rooms": ownedCount,
    shared: sharedCount,
    archive: archivedCount,
  };

  const segmented = (
    segmentId: "workspace" | "account",
    label: string,
    items: ReactNode,
  ) => (
    <div className={styles.segment}>
      <div className={styles.segHead}>
        <p className={styles.segLabel}>{label}</p>
        <button
          type="button"
          className={styles.segToggle}
          aria-expanded={sidebar[segmentId]}
          aria-label={`${sidebar[segmentId] ? "Collapse" : "Expand"} ${label} section`}
          onClick={() =>
            setSidebar((prev) => ({ ...prev, [segmentId]: !prev[segmentId] }))
          }
        >
          <ChevronDown
            size={16}
            strokeWidth={1.5}
            aria-hidden="true"
            className={
              sidebar[segmentId] ? styles.segChevron : `${styles.segChevron} ${styles.segChevronClosed}`
            }
          />
        </button>
      </div>
      <div
        className={[styles.segBody, sidebar[segmentId] ? "" : styles.segClosed].join(" ")}
      >
        <div className={styles.segInner}>{items}</div>
      </div>
    </div>
  );

  return (
    <div className={styles.shell}>
      <div className={styles.frame}>
        <aside
          className={[styles.sidebar, sidebar.collapsed ? styles.sidebarCollapsed : ""].join(" ")}
          aria-label="Workspace"
        >
          <div className={styles.sideHead}>
            <button
              type="button"
              className={styles.markButton}
              aria-label="Sketchroom home"
              title="Sketchroom home"
              onClick={() => goToSection("your-rooms")}
            >
              <Mark size={22} />
            </button>
            <span className={styles.brandText}>
              <Logo variant="wordmark" size="sm" />
            </span>
            <button
              type="button"
              className={styles.collapseToggle}
              aria-expanded={!sidebar.collapsed}
              aria-label={sidebar.collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={sidebar.collapsed ? "Expand sidebar" : "Collapse sidebar"}
              onClick={() =>
                setSidebar((prev) => ({ ...prev, collapsed: !prev.collapsed }))
              }
            >
              <PanelLeft size={18} strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>

          <div className={styles.search}>
            <Search size={14} strokeWidth={1.5} aria-hidden="true" className={styles.searchIcon} />
            <label className="sr-only" htmlFor="shell-search">
              Search rooms
            </label>
            <input
              id="shell-search"
              ref={searchRef}
              className={styles.searchInput}
              type="search"
              value={draft}
              placeholder="Search rooms"
              onChange={(event) => onSearch(event.target.value)}
            />
            <kbd className={styles.kbd} aria-hidden="true">
              /
            </kbd>
          </div>

          {segmented(
            "workspace",
            "Workspace",
            <>
              {WORKSPACE_LINKS.map(({ id, label, Icon }) => {
                const isActive = location.pathname === "/" && activeSection === id;
                return (
                  <button
                    key={id}
                    type="button"
                    className={[styles.navItem, isActive ? styles.navActive : ""].join(" ")}
                    aria-current={isActive ? "true" : undefined}
                    title={label}
                    onClick={() => goToSection(id)}
                  >
                    <Icon size={18} strokeWidth={1.5} aria-hidden="true" className={styles.navIcon} />
                    <span className={styles.navLabelText}>{label}</span>
                    {badges[id] !== undefined ? (
                      <span className={styles.countBadge}>{badges[id]}</span>
                    ) : null}
                  </button>
                );
              })}
            </>,
          )}

          {segmented(
            "account",
            "Account",
            <>
              <NavLink
                to="/credits"
                className={({ isActive }) =>
                  [styles.navItem, isActive ? styles.navActive : ""].join(" ")
                }
                title="Credits"
              >
                <CreditCard size={18} strokeWidth={1.5} aria-hidden="true" className={styles.navIcon} />
                <span className={styles.navLabelText}>Credits</span>
                {balance !== undefined ? (
                  <span className={styles.countBadge}>{balance.toLocaleString("en-NG")}</span>
                ) : null}
              </NavLink>
              <NavLink
                to="/settings"
                className={({ isActive }) =>
                  [styles.navItem, isActive ? styles.navActive : ""].join(" ")
                }
                title="Settings"
              >
                <Settings size={18} strokeWidth={1.5} aria-hidden="true" className={styles.navIcon} />
                <span className={styles.navLabelText}>Settings</span>
              </NavLink>
            </>,
          )}

          <div className={styles.creditsCard}>
            <p className={styles.creditsLabel}>Credits balance</p>
            <p className={styles.creditsValue}>
              {balance === undefined ? "–" : balance.toLocaleString("en-NG")}
            </p>
            <p className={styles.creditsNote}>Collaborator actions only</p>
            <Button
              variant="secondary"
              size="sm"
              className={styles.creditsButton}
              onClick={() => navigate("/credits")}
            >
              Buy credits
            </Button>
          </div>

          <div className={styles.profileRow}>
            <button
              type="button"
              className={styles.avatarButton}
              aria-label={`Settings for ${accountName}`}
              title={accountName}
              onClick={() => navigate("/settings")}
            >
              <Avatar name={accountName} size="md" src={profile?.avatarUrl ?? undefined} />
            </button>
            <span className={styles.profileText}>
              <span className={styles.profileName}>{accountName}</span>
              <span className={styles.profileSub}>Workspace</span>
            </span>
            <button
              type="button"
              className={styles.signOut}
              aria-label="Sign out"
              title="Sign out"
              onClick={() => void signOut()}
            >
              <LogOut size={18} strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>
        </aside>

        <div className={styles.content}>
          <header className={styles.bar}>
            <button
              type="button"
              className={styles.creditsPill}
              onClick={() => navigate("/credits")}
              aria-label={`Credits balance ${barStat(balance)}. Open credits.`}
            >
              <CreditCard size={14} strokeWidth={1.5} aria-hidden="true" />
              Credits
              <b className={styles.segValue}>{barStat(balance)}</b>
            </button>

            <div className={styles.barActions}>
              <Button
                variant="secondary"
                size="sm"
                icon={<Download size={14} strokeWidth={1.5} aria-hidden="true" />}
                onClick={downloadExport}
                disabled={!exportData}
              >
                Export
              </Button>
              <Button
                size="sm"
                icon={<Plus size={14} strokeWidth={1.5} aria-hidden="true" />}
                onClick={() => openTemplates()}
              >
                New room
              </Button>
            </div>
          </header>

          <main className={styles.main}>{children}</main>
        </div>
      </div>

      <TemplatesModal
        open={templatesOpen}
        onOpenChange={setTemplatesOpen}
        initialTemplateId={templatesInit}
      />
    </div>
  );
}
