import { useAuthActions, useConvexAuth } from "@convex-dev/auth/react";
import { useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { NavLink, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../../../../convex/_generated/api";
import { Avatar, Mark, ProposedIcon } from "@sketchroom/ui";
import {
  Archive,
  CreditCard,
  LayoutGrid,
  LogOut,
  Search,
  Settings,
  Share2,
  Users,
} from "lucide-react";
import { applyMotion, applyTheme } from "./theme";
import styles from "./appshell.module.css";

/** One workspace screen: these scroll to sections on the dashboard. */
const WORKSPACE_LINKS = [
  { id: "your-rooms", label: "Rooms", Icon: LayoutGrid },
  { id: "shared", label: "Shared with me", Icon: Share2 },
  { id: "archive", label: "Archive", Icon: Archive },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  useEffect(() => {
    applyTheme();
    applyMotion();
  }, []);
  const ensureProfile = useMutation(api.profiles.ensure);
  const { isAuthenticated } = useConvexAuth();
  const profile = useQuery(api.profiles.me);
  const balance = useQuery(api.credits.balance, {});
  const stats = useQuery(api.rooms.stats, {});
  const { signOut } = useAuthActions();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const searchRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState("");
  const [activeSection, setActiveSection] = useState<string>("your-rooms");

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
  const firstName = accountName.split(/[\s@]/)[0] || "there";
  const barStat = (value: number | undefined) => (value === undefined ? "–" : String(value));

  return (
    <div className={styles.shell}>
      <div className={styles.sheet}>
        <div className={styles.frame}>
          <aside className={styles.rail} aria-label="Workspace">
            <button
              type="button"
              className={styles.markButton}
              aria-label="Sketchroom home"
              title="Sketchroom home"
              onClick={() => goToSection("your-rooms")}
            >
              <Mark size={22} />
            </button>

            <nav className={styles.railNav} aria-label="Workspace">
              {WORKSPACE_LINKS.map(({ id, label, Icon }) => {
                const isActive = location.pathname === "/" && activeSection === id;
                return (
                  <button
                    key={id}
                    type="button"
                    className={[styles.railItem, isActive ? styles.railActive : ""].join(" ")}
                    aria-label={label}
                    title={label}
                    aria-current={isActive ? "true" : undefined}
                    onClick={() => goToSection(id)}
                  >
                    <Icon size={20} strokeWidth={1.5} aria-hidden="true" />
                  </button>
                );
              })}
            </nav>

            <span className={styles.railDivider} aria-hidden="true" />

            <nav className={styles.railNav} aria-label="Account">
              <NavLink
                to="/credits"
                className={({ isActive }) =>
                  [styles.railItem, isActive ? styles.railActive : ""].join(" ")
                }
                aria-label="Credits"
                title="Credits"
              >
                <CreditCard size={20} strokeWidth={1.5} aria-hidden="true" />
              </NavLink>
              <NavLink
                to="/settings"
                className={({ isActive }) =>
                  [styles.railItem, isActive ? styles.railActive : ""].join(" ")
                }
                aria-label="Settings"
                title="Settings"
              >
                <Settings size={20} strokeWidth={1.5} aria-hidden="true" />
              </NavLink>
            </nav>

            <div className={styles.railBottom}>
              <button
                type="button"
                className={styles.avatarButton}
                aria-label={`Settings for ${accountName}`}
                title={accountName}
                onClick={() => navigate("/settings")}
              >
                <Avatar name={accountName} size="md" src={profile?.avatarUrl ?? undefined} />
              </button>
              <button
                type="button"
                className={styles.railItem}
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
              <span className={styles.greeting}>
                <Avatar name={accountName} size="sm" src={profile?.avatarUrl ?? undefined} />
                <span className={styles.greetingText}>Hey {firstName}</span>
              </span>

              <div className={styles.segment} role="group" aria-label="Workspace numbers">
                <span className={styles.segItem}>
                  <LayoutGrid size={14} strokeWidth={1.5} aria-hidden="true" />
                  Rooms
                  <b className={styles.segValue}>{barStat(stats?.rooms)}</b>
                </span>
                <span className={styles.segItem}>
                  <Users size={14} strokeWidth={1.5} aria-hidden="true" />
                  People
                  <b className={styles.segValue}>{barStat(stats?.collaborators)}</b>
                </span>
                <span className={styles.segItem}>
                  <ProposedIcon size={14} aria-hidden="true" />
                  Proposals
                  <b className={styles.segValue}>{barStat(stats?.proposalsThisMonth)}</b>
                </span>
                <button
                  type="button"
                  className={styles.segItemButton}
                  onClick={() => navigate("/credits")}
                  aria-label={`Credits balance ${barStat(balance)}. Open credits.`}
                >
                  <CreditCard size={14} strokeWidth={1.5} aria-hidden="true" />
                  Credits
                  <b className={styles.segValue}>{barStat(balance)}</b>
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
            </header>

            <main className={styles.main}>{children}</main>
          </div>
        </div>
      </div>
    </div>
  );
}
