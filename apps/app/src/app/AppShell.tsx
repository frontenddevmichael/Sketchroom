import { useAuthActions, useConvexAuth } from "@convex-dev/auth/react";
import { useMutation, useQuery } from "convex/react";
import { useEffect, type ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { api } from "../../../../convex/_generated/api";
import { CreditMeter, Logo } from "@sketchroom/ui";
import { Archive, CreditCard, LayoutGrid, LogOut, Search, Settings, Share2 } from "lucide-react";
import { applyTheme } from "./theme";
import styles from "./appshell.module.css";

const NAV = [
  { to: "/", label: "Rooms", Icon: LayoutGrid, end: true },
  { to: "/shared", label: "Shared with me", Icon: Share2 },
  { to: "/archive", label: "Archive", Icon: Archive },
  { to: "/credits", label: "Credits", Icon: CreditCard },
  { to: "/settings", label: "Settings", Icon: Settings },
];

export function AppShell({ children }: { children: ReactNode }) {
  useEffect(applyTheme, []);
  const ensureProfile = useMutation(api.profiles.ensure);
  const { isAuthenticated } = useConvexAuth();
  const profile = useQuery(api.profiles.me);
  const { signOut } = useAuthActions();

  // Wait for the session to reach the socket: calling before the token is
  // attached fails with UNAUTHENTICATED and leaves the profile nameless.
  useEffect(() => {
    if (!isAuthenticated) return;
    ensureProfile({}).catch(() => null);
  }, [ensureProfile, isAuthenticated]);

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar} aria-label="Workspace">
        <a href="/" className={styles.brand} aria-label="Sketchroom home">
          <Logo variant="wordmark" size="sm" />
        </a>

        <div className={styles.account}>
          <span className={styles.accountName}>{profile?.name ?? "Your account"}</span>
          <button type="button" className={styles.accountAction} onClick={() => void signOut()}>
            <LogOut size={13} strokeWidth={1.5} aria-hidden="true" />
            Sign out
          </button>
        </div>

        <div className={styles.search}>
          <Search size={14} aria-hidden="true" />
          <span className={styles.searchText}>Search rooms</span>
          <kbd className={styles.kbd}>/</kbd>
        </div>

        <nav className={styles.nav}>
          {NAV.map(({ to, label, Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => [styles.navItem, isActive ? styles.active : ""].join(" ")}
            >
              <Icon size={16} strokeWidth={1.5} aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className={styles.credits}>
          <p className={styles.creditsLabel}>Credits</p>
          <CreditMeter balance={0} />
          <NavLink to="/credits" className={styles.creditsAction}>
            Buy credits
          </NavLink>
        </div>
      </aside>

      <div className={styles.main}>{children}</div>
    </div>
  );
}
