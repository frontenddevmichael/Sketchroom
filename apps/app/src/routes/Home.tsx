import { useConvexAuth } from "@convex-dev/auth/react";
import { useEffect } from "react";
import { Navigate } from "react-router-dom";
import { Dashboard } from "./Dashboard";
import styles from "./home.module.css";

/**
 * The root is two surfaces. A session sees the dashboard; a signed-out visitor
 * is sent to the marketing site (`apps/site`) when its origin is configured,
 * and to the account sheet otherwise. Dev defaults to the Astro dev server.
 */
const SITE_URL =
  (import.meta.env.VITE_SITE_URL as string | undefined) ??
  (import.meta.env.DEV ? "http://localhost:4321" : "https://sketchroom-site-bdnan2.freebuff.site");

function VisitSite({ to }: { to: string }) {
  useEffect(() => {
    window.location.replace(to);
  }, [to]);

  return (
    <div className={styles.boot} role="status" aria-live="polite">
      <span className={styles.label}>Opening the site</span>
    </div>
  );
}

export function Home() {
  const { isLoading, isAuthenticated } = useConvexAuth();

  if (isLoading) {
    return (
      <div className={styles.boot} role="status" aria-live="polite">
        <span className={styles.label}>Loading</span>
      </div>
    );
  }

  if (isAuthenticated) return <Dashboard />;
  return SITE_URL ? <VisitSite to={SITE_URL} /> : <Navigate to="/signin" replace />;
}
