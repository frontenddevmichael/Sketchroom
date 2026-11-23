import { useAuthActions, useConvexAuth } from "@convex-dev/auth/react";
import { useMutation } from "convex/react";
import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../../../../convex/_generated/api";
import { Button, Input, Logo } from "@sketchroom/ui";
import { Github } from "lucide-react";
import { SPEAR_PATH } from "../room/presence/cursor-shape";
import { applyTheme } from "../app/theme";
import styles from "./signin.module.css";

type Mode = "sign-in" | "create";

/** Only same-origin paths come back from `next`; anything else lands in Rooms. */
function safeNext(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/";
  return raw;
}

const DESTINATIONS: Record<string, string> = {
  "/": "your workspace",
  "/credits": "your credits",
  "/settings": "your settings",
};

export function SignIn() {
  useEffect(applyTheme, []);

  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { signIn } = useAuthActions();
  const { isAuthenticated, isLoading } = useConvexAuth();
  const ensureProfile = useMutation(api.profiles.ensure);

  const mode: Mode = params.get("mode") === "create" ? "create" : "sign-in";
  const next = safeNext(params.get("next"));
  const destination = DESTINATIONS[next] ?? "the page you came from";

  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const href = (target: Mode) => {
    const query = new URLSearchParams({ mode: target });
    if (next !== "/") query.set("next", next);
    return `/signin?${query.toString()}`;
  };

  if (!isLoading && isAuthenticated) return <Navigate to={next} replace />;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      await signIn("password", {
        email: email.trim(),
        password,
        ...(mode === "create" && name.trim() ? { name: name.trim() } : {}),
        flow: mode === "create" ? "signUp" : "signIn",
      });
      await ensureProfile({}).catch(() => null);
      navigate(next, { replace: true });
    } catch (cause) {
      setError(
        mode === "create"
          ? "That account could not be created. It may already exist, or the password is shorter than eight characters."
          : "That email and password do not match an account.",
      );
      if (import.meta.env.DEV) console.warn("sign-in failed", cause);
    } finally {
      setPending(false);
    }
  };

  return (
    <main className={styles.page}>
      <div className={styles.sheet}>
        <section className={styles.board} aria-hidden="true">
          <div className={styles.boardHead}>
            <span className={styles.eyebrow}>/ ACCOUNT · 001</span>
            <span className={styles.eyebrow}>SHARED CANVAS</span>
          </div>

          <svg className={styles.scene} viewBox="0 0 560 420" role="presentation">
            <g className={styles.crosshairs}>
              <path d="M22 32V22h10M528 22h10v10M538 388v10h-10M32 398H22v-10" />
            </g>

            {/* Proposed: dashed, no fill. */}
            <g>
              <rect className={styles.proposedCard} x="46" y="86" width="190" height="98" rx="12" />
              <text className={styles.sceneTag} x="66" y="114">
                QUEUE
              </text>
              <text className={styles.sceneName} x="66" y="140">
                compile jobs
              </text>
              <text className={styles.sceneMeta} x="66" y="162">
                proposed · dashed
              </text>
            </g>

            {/* Committed: solid ink, shadow plane instead of border. */}
            <g>
              <rect className={styles.cardShadow} x="330" y="252" width="190" height="98" rx="12" />
              <rect className={styles.committedCard} x="330" y="246" width="190" height="98" rx="12" />
              <g className={styles.sceneGlyph}>
                <rect x="350" y="268" width="22" height="16" rx="3" />
                <path d="M355 273h12M355 278h12" />
              </g>
              <text className={styles.sceneTag} x="384" y="280">
                SERVICE
              </text>
              <text className={styles.sceneName} x="350" y="310">
                payments
              </text>
              <text className={styles.sceneMeta} x="350" y="330">
                committed · solid
              </text>
            </g>

            {/* Connector: dashed until it commits. */}
            <path className={styles.connDashed} d="M236 136H282V206" />
            <path className={styles.connSolid} d="M282 206V246H330" />
            <g>
              <rect className={styles.relPill} x="256" y="196" width="52" height="20" rx="10" />
              <text className={styles.relText} x="282" y="210">
                feeds
              </text>
            </g>

            {/* Presence: spearheads with name tags and signal arcs. */}
            <g transform="translate(300, 78)">
              <path className={styles.arc} d="M14 -4A13 13 0 0 1 14 12" />
              <path className={`${styles.arc} ${styles.arcFar}`} d="M22 -8A20 20 0 0 1 22 18" />
              <path className={styles.spear} d={SPEAR_PATH} />
              <rect className={styles.tag} x="16" y="12" width="44" height="20" rx="10" />
              <text className={styles.tagText} x="38" y="26">
                ADA
              </text>
            </g>
            <g transform="translate(452, 120)">
              <path className={styles.arc} d="M14 -4A13 13 0 0 1 14 12" />
              <path className={styles.spearOutlined} d={SPEAR_PATH} />
              <rect className={styles.tag} x="16" y="12" width="58" height="20" rx="10" />
              <text className={styles.tagText} x="45" y="26">
                TUNDE
              </text>
            </g>

            {/* What the committed canvas becomes. */}
            <g>
              <rect className={styles.specStrip} x="46" y="352" width="184" height="34" rx="8" />
              <text className={styles.sceneMeta} x="62" y="374">
                compiles → AGENTS.md
              </text>
            </g>
          </svg>

          <div className={styles.boardFoot}>
            <span className={styles.key}>
              <span className={styles.keyDashed} /> Proposed
            </span>
            <span className={styles.key}>
              <span className={styles.keySolid} /> Committed
            </span>
          </div>
        </section>

        <section className={styles.panel} aria-labelledby="auth-title">
          <Link to="/" className={styles.brand} aria-label="Sketchroom home">
            <Logo variant="wordmark" size="md" />
          </Link>

          <div className={styles.head}>
            <span className={styles.eyebrow}>
              {mode === "create" ? "/ NEW WORKSPACE" : "/ RETURNING"}
            </span>
            <h1 id="auth-title" className={styles.title}>
              {mode === "create" ? "Make a room." : "Back to the room."}
            </h1>
            <p className={styles.lead}>
              {mode === "create"
                ? "One account holds every plan you draw, the people you invite and the credits you spend."
                : `Sign in to continue to ${destination}. Your canvas loads where you left it.`}
            </p>
          </div>

          <div className={styles.modeSwitch} aria-label="Account">
            <Link
              to={href("sign-in")}
              className={styles.modeLink}
              aria-current={mode === "sign-in" ? "true" : undefined}
            >
              Sign in
            </Link>
            <Link
              to={href("create")}
              className={styles.modeLink}
              aria-current={mode === "create" ? "true" : undefined}
            >
              Create account
            </Link>
          </div>

          <div className={styles.providers}>
            <button type="button" className={styles.provider} disabled>
              <Github size={16} strokeWidth={1.5} aria-hidden="true" />
              <span className={styles.providerLabel}>Continue with GitHub</span>
              <span className={styles.providerState}>Awaiting key</span>
            </button>
            <button type="button" className={styles.provider} disabled>
              <span className={styles.providerMark} aria-hidden="true">
                G
              </span>
              <span className={styles.providerLabel}>Continue with Google</span>
              <span className={styles.providerState}>Awaiting key</span>
            </button>
          </div>

          <div className={styles.divider} role="separator">
            <span>or with your email</span>
          </div>

          <form className={styles.form} onSubmit={submit} noValidate>
            {mode === "create" ? (
              <Input
                label="Name"
                autoComplete="name"
                placeholder="Ada Okonkwo"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setError(null);
                }}
              />
            ) : null}
            <Input
              label="Email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="you@studio.com"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setError(null);
              }}
              required
            />
            <Input
              label="Password"
              type="password"
              autoComplete={mode === "create" ? "new-password" : "current-password"}
              hint={mode === "create" ? "At least eight characters." : undefined}
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setError(null);
              }}
              required
            />
            {error ? (
              <p className={styles.status} role="alert">
                {error}
              </p>
            ) : null}
            <Button type="submit" className={styles.submit} loading={pending}>
              {mode === "create" ? "Create account" : "Sign in"}
            </Button>
          </form>

          <p className={styles.switchNote}>
            {mode === "create" ? "Already have an account? " : "New here? "}
            <Link to={href(mode === "create" ? "sign-in" : "create")} className={styles.switchLink}>
              {mode === "create" ? "Sign in instead" : "Create an account"}
            </Link>
          </p>

          <p className={styles.legal}>
            By continuing you agree to the Terms and the Privacy notice.
          </p>
        </section>
      </div>
    </main>
  );
}
