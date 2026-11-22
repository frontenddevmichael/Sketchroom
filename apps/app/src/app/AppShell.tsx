import { useEffect, type ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { CreditMeter, Logo } from "@sketchroom/ui";
import { Archive, CreditCard, LayoutGrid, Search, Settings, Share2 } from "lucide-react";
import styles from "./appshell.module.css";

const NAV = [
  { to: "/", label: "Rooms", Icon: LayoutGrid, end: true },
  { to: "/shared", label: "Shared with me", Icon: Share2 },
  { to: "/archive", label: "Archive", Icon: Archive },
  { to: "/credits", label: "Credits", Icon: CreditCard },
  { to: "/settings", label: "Settings", Icon: Settings },
];

function applyTheme() {
  const requested = new URLSearchParams(window.location.search).get("theme");
  const stored = localStorage.getItem("sr-theme");
  const preference = requested === "dark" || requested === "light" ? requested : stored;
  const dark =
    preference === "dark" ||
    (preference !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.documentElement.style.colorScheme = dark ? "dark" : "light";
}

export function AppShell({ children }: { children: ReactNode }) {
  useEffect(applyTheme, []);
  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar} aria-label="Workspace">
        <a href="/" className={styles.brand} aria-label="Sketchroom home">
          <Logo variant="wordmark" size="sm" />
        </a>

        <div className={styles.account}>
          <span className={styles.accountName}>Not signed in</span>
          <NavLink to="/signin" className={styles.accountAction}>
            Sign in
          </NavLink>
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
