import { useConvexAuth } from "@convex-dev/auth/react";
import { Landing } from "../landing/Landing";
import { Dashboard } from "./Dashboard";
import styles from "./home.module.css";

/**
 * The root is two surfaces. A visitor sees the marketing sheet; a session sees
 * the dashboard that the sheet's account actions lead into.
 */
export function Home() {
  const { isLoading, isAuthenticated } = useConvexAuth();

  if (isLoading) {
    return (
      <div className={styles.boot} role="status" aria-live="polite">
        <span className={styles.label}>Loading</span>
      </div>
    );
  }

  return isAuthenticated ? <Dashboard /> : <Landing />;
}
