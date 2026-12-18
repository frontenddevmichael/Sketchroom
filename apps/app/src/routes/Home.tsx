import { useConvexAuth } from "@convex-dev/auth/react";
import { useEffect } from "react";
import { Navigate } from "react-router-dom";
import { Dashboard } from "./Dashboard";
import styles from "./home.module.css";

/**
 * The root is two surfaces. A session sees the dashboard; a signed-out visitor
 * goes to the landing page. In production the landing is static HTML at `/`
 * on the same origin (the app lives under `/app/`), so the default is a plain
 * same-origin redirect with no deployment URL baked in. VITE_SITE_URL overrides
 * it (e.g. a separate marketing host) and local dev points at Astro on 4321.
 */
const SITE_URL =
  (import.meta.env.VITE_SITE_URL as string | undefined) ??
  (import.meta.env.DEV ? "http://localhost:4321" : "/");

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
