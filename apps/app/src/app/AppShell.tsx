import { useAuthActions, useConvexAuth } from "@convex-dev/auth/react";
import { useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { NavLink, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../../../../convex/_generated/api";
import { Avatar, Button, Logo } from "@sketchroom/ui";
import {
  Archive,
  ArrowUpRight,
  CreditCard,
  LayoutGrid,
  LogOut,
  Search,
  Settings,
  Share2,
} from "lucide-react";
import { applyMotion, applyTheme } from "./theme";
import styles from "./appshell.module.css";

/** One workspace screen: these scroll to sections on the dashboard. */
const WORKSPACE_LINKS = [
  { id: "your-rooms", label: "Rooms", Icon: LayoutGrid },
  { id: "shared", label: "Shared with me", Icon: Share2 },
  { id: "archive", label: "Archive", Icon: Archive },
] as const;

const ACCOUNT_LINKS = [
  { to: "/credits", label: "Credits", Icon: CreditCard },
  { to: "/settings", label: "Settings", Icon: Settings },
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
  const { signOut } = useAuthActions();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const searchRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState("");
  const [activeSection, setActiveSection] = useState<string>("your-rooms");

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

  const onSearch = (value: string) => {
    setDraft(value);
    const query = value.trim();
    navigate(query ? `/?q=${encodeURIComponent(query)}` : "/", { replace: true });
  };

  const accountName = profile?.name ?? "Your account";

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar} aria-label="Workspace">
        <a href="/" className={styles.brand} aria-label="Sketchroom home">
          <Logo variant="wordmark" size="sm" />
        </a>

        <div className={styles.search}>
          <Search size={16} strokeWidth={1.5} aria-hidden="true" className={styles.searchIcon} />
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

        <nav className={styles.nav} aria-label="Primary">
          <div className={styles.navGroup}>
            <p className={styles.navLabel}>Workspace</p>
            {WORKSPACE_LINKS.map(({ id, label, Icon }) => {
              const isActive = location.pathname === "/" && activeSection === id;
              return (
                <button
                  key={id}
                  type="button"
                  className={[styles.navItem, isActive ? styles.active : ""].join(" ")}
                  aria-current={isActive ? "true" : undefined}
                  onClick={() => goToSection(id)}
                >
                  <Icon size={16} strokeWidth={1.5} aria-hidden="true" />
                  {label}
                </button>
              );
            })}
          </div>
          <div className={styles.navGroup}>
            <p className={styles.navLabel}>Account</p>
            {ACCOUNT_LINKS.map(({ to, label, Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  [styles.navItem, isActive ? styles.active : ""].join(" ")
                }
              >
                <Icon size={16} strokeWidth={1.5} aria-hidden="true" />
                {label}
              </NavLink>
            ))}
          </div>
        </nav>

        <div className={styles.credits}>
          <p className={styles.creditsLabel}>Credits balance</p>
          <p className={styles.creditsValue}>
            {balance === undefined ? "–" : balance.toLocaleString("en-NG")}
          </p>
          <p className={styles.creditsNote}>Collaborator actions only</p>
          <Button
            variant="secondary"
            size="sm"
            className={styles.creditsButton}
            icon={<ArrowUpRight size={14} strokeWidth={1.5} aria-hidden="true" />}
            onClick={() => navigate("/credits")}
          >
            Buy credits
          </Button>
        </div>

        <div className={styles.account}>
          <Avatar name={accountName} size="sm" />
          <span className={styles.accountText}>
            <span className={styles.accountName}>{accountName}</span>
            <span className={styles.accountSub}>Workspace</span>
          </span>
          <button
            type="button"
            className={styles.signOut}
            onClick={() => void signOut()}
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut size={16} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
      </aside>

      <div className={styles.main}>{children}</div>
    </div>
  );
}
