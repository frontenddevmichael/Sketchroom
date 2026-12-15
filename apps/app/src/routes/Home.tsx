import { useConvexAuth } from "@convex-dev/auth/react";
import { Navigate } from "react-router-dom";
import { Dashboard } from "./Dashboard";
import styles from "./home.module.css";

/**
 * The root is two surfaces. A session sees the dashboard; a signed-out visitor
 * is sent to the account sheet (the landing is being rebuilt and will return here).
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

  return isAuthenticated ? <Dashboard /> : <Navigate to="/signin" replace />;
}
