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
import { applyTheme } from "./theme";
import styles from "./appshell.module.css";

const NAV_GROUPS = [
  {
    label: "Workspace",
    items: [
      { to: "/", label: "Rooms", Icon: LayoutGrid, end: true },
      { to: "/shared", label: "Shared with me", Icon: Share2, end: false },
      { to: "/archive", label: "Archive", Icon: Archive, end: false },
    ],
  },
  {
    label: "Account",
    items: [
      { to: "/credits", label: "Credits", Icon: CreditCard, end: false },
      { to: "/settings", label: "Settings", Icon: Settings, end: false },
    ],
  },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  useEffect(applyTheme, []);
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
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className={styles.navGroup}>
              <p className={styles.navLabel}>{group.label}</p>
              {group.items.map(({ to, label, Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    [styles.navItem, isActive ? styles.active : ""].join(" ")
                  }
                >
                  <Icon size={16} strokeWidth={1.5} aria-hidden="true" />
                  {label}
                </NavLink>
              ))}
            </div>
          ))}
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
