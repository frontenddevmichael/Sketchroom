import { useConvexAuth } from "@convex-dev/auth/react";
import { useMutation, useQuery } from "convex/react";
import { useState, type CSSProperties } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button, Card, Logo, Pill, SkeletonCard } from "@sketchroom/ui";
import { api } from "../../../../convex/_generated/api";
import { ThemeToggle } from "../app/ThemeToggle";
import styles from "./invite-accept.module.css";

const expiryFmt = new Intl.DateTimeFormat("en-NG", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

export function InviteAccept() {
  const { token = "" } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, isLoading } = useConvexAuth();
  const preview = useQuery(api.invites.preview, { token });
  const accept = useMutation(api.invites.accept);

  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  const next = encodeURIComponent(`/invite/${token}`);
  const signInHref = `/signin?next=${next}`;

  const join = async () => {
    if (joining) return;
    setJoining(true);
    setJoinError(null);
    try {
      const roomId = await accept({ token });
      navigate(`/room/${roomId}`);
    } catch {
      setJoinError("Joining failed. The invite may have expired or already been used.");
      setJoining(false);
    }
  };

  const deadEndAction = isAuthenticated ? (
    <Button onClick={() => navigate("/")} arrow>
      Go to your rooms
    </Button>
  ) : (
    <Button variant="secondary" onClick={() => navigate("/signin")} arrow>
      Go to sign-in
    </Button>
  );

  return (
    <main className={styles.page}>
      <div className={styles.inner}>
        <header className={styles.top}>
          <button
            type="button"
            className={styles.brand}
            onClick={() => navigate("/")}
            aria-label="Sketchroom home"
          >
            <Logo variant="wordmark" size="sm" />
          </button>
          <ThemeToggle />
        </header>

        <Card padding="lg" className={`sr-rise ${styles.sheet}`}>
          <p className={styles.eyebrow}>/ Invite</p>

          {preview === undefined ? (
            <div role="status" aria-label="Loading invite">
              <SkeletonCard label="Loading invite" />
            </div>
          ) : preview.state === "invalid" ? (
            <>
              <h1 className={styles.title}>This invite link isn’t valid.</h1>
              <p className={styles.help}>
                The link may be mistyped or already revoked. Ask the sender for a new one.
              </p>
              <div className={styles.actions}>{deadEndAction}</div>
            </>
          ) : preview.state === "used" ? (
            <>
              <h1 className={styles.title}>This invite has already been used.</h1>
              <p className={styles.help}>
                “{preview.roomName}” was joined with this link. Each link works once.
              </p>
              <div className={styles.actions}>{deadEndAction}</div>
            </>
          ) : preview.state === "expired" ? (
            <>
              <h1 className={styles.title}>This invite has expired.</h1>
              <p className={styles.help}>
                Links last 7 days. Ask the owner of “{preview.roomName}” for a new one.
              </p>
              <div className={styles.actions}>{deadEndAction}</div>
            </>
          ) : (
            <>
              <h1 className={styles.title}>Join “{preview.roomName}”</h1>
              <p className={styles.help}>
                {preview.inviterName
                  ? `${preview.inviterName} invited you as a${preview.role === "editor" ? "n" : ""} ${preview.role}.`
                  : `You’ve been invited as a${preview.role === "editor" ? "n" : ""} ${preview.role}.`}
              </p>
              <div className={styles.meta}>
                <Pill>{preview.role === "editor" ? "Editor" : "Viewer"}</Pill>
                <span
                  className={styles.expiry}
                  style={{ "--rise-delay": "70ms" } as CSSProperties}
                >
                  Expires {expiryFmt.format(preview.expiresAt)}
                </span>
              </div>
              {joinError ? (
                <p className={styles.error} role="alert">
                  {joinError}
                </p>
              ) : null}
              <div className={styles.actions}>
                {isLoading ? null : isAuthenticated ? (
                  <Button className={styles.full} onClick={() => void join()} loading={joining} arrow>
                    Join room
                  </Button>
                ) : (
                  <>
                    <Button className={styles.full} onClick={() => navigate(signInHref)} arrow>
                      Sign in to join
                    </Button>
                    <p className={styles.switch}>
                      New here?{" "}
                      <button
                        type="button"
                        className={styles.switchLink}
                        onClick={() => navigate(`/signin?mode=create&next=${next}`)}
                      >
                        Create an account
                      </button>
                    </p>
                  </>
                )}
              </div>
            </>
          )}
        </Card>
      </div>
    </main>
  );
}
