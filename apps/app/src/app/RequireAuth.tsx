import { useConvexAuth } from "@convex-dev/auth/react";
import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { Spinner } from "@sketchroom/ui";
import styles from "./requireauth.module.css";

/**
 * Product routes need a session. While Convex resolves the stored token we show
 * a quiet ground instead of a flash of the sign-in screen.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className={styles.gate} role="status" aria-live="polite">
        <Spinner />
        <span className={styles.label}>Restoring your session</span>
      </div>
    );
  }

  if (!isAuthenticated) {
    const next = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/signin?next=${next}`} replace />;
  }

  return children;
}
