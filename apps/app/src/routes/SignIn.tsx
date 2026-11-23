import { useAuthActions, useConvexAuth } from "@convex-dev/auth/react";
import { useMutation } from "convex/react";
import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../../../../convex/_generated/api";
import { Button, Input, Logo } from "@sketchroom/ui";
import { Github } from "lucide-react";
import { applyTheme } from "../app/theme";
import { AuthBot, type AuthMood } from "./AuthBot";
import styles from "./signin.module.css";

type Mode = "sign-in" | "create";
type Field = "none" | "name" | "email" | "password";

/** Only same-origin paths come back from `next`; anything else lands in Rooms. */
function safeNext(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/";
  return raw;
}

export function SignIn() {
  useEffect(applyTheme, []);

  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { signIn } = useAuthActions();
  const { isAuthenticated, isLoading } = useConvexAuth();
  const ensureProfile = useMutation(api.profiles.ensure);

  const mode: Mode = params.get("mode") === "create" ? "create" : "sign-in";
  const next = safeNext(params.get("next"));

  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [field, setField] = useState<Field>("none");
  const [hover, setHover] = useState(false);
  const [poke, setPoke] = useState(0);

  const href = (target: Mode) => {
    const query = new URLSearchParams({ mode: target });
    if (next !== "/") query.set("next", next);
    return `/signin?${query.toString()}`;
  };

  /** What the avatar is doing: the form's state, not our own guesses. */
  const mood = useMemo<AuthMood>(() => {
    if (pending) return "working";
    if (error) return "confused";
    if (field === "password") return "sleeping";
    if (field === "email" || field === "name") {
      return email.length > 0 || name.length > 0 ? "writing" : "listening";
    }
    if (hover) return "curious";
    return "idle";
  }, [pending, error, field, hover, email, name]);

  if (!isLoading && isAuthenticated) return <Navigate to={next} replace />;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setPending(true);
    setPoke((value) => value + 1);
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
        <section className={styles.stage} aria-label="Sketchroom companion">
          <div className={styles.stageHead}>
            <span className={styles.stageTag}>/ ACCOUNT · 001</span>
            <span className={styles.stageTag}>SHARED CANVAS</span>
          </div>

          <div className={styles.stageBot}>
            <AuthBot mood={mood} poke={poke} label="Sketchroom companion" />
          </div>

          <div className={styles.stageFoot}>
            <p className={styles.stageLine}>
              Line weight is state: dashed is proposed, solid is committed, arcs are the people in
              the room.
            </p>
            <span className={styles.stageTag}>PRESENTED BY SKETCHROOM</span>
          </div>
        </section>

        <section className={styles.panel} aria-labelledby="auth-title">
          <div className={styles.panelTop}>
            <Link to="/" className={styles.brand} aria-label="Sketchroom home">
              <Logo variant="wordmark" size="md" />
            </Link>
            <Link to={href(mode === "create" ? "sign-in" : "create")} className={styles.topLink}>
              {mode === "create" ? "Log in" : "Create account"}
            </Link>
          </div>

          <div className={styles.head}>
            <h1 id="auth-title" className={styles.title}>
              {mode === "create" ? "Create an account" : "Log in"}
            </h1>
            <p className={styles.lead}>
              {mode === "create"
                ? "Enter your details below to create your account"
                : "Enter your email below to open your rooms"}
            </p>
          </div>

          <form className={styles.form} onSubmit={submit} noValidate>
            {mode === "create" ? (
              <Input
                label="Name"
                autoComplete="name"
                placeholder="Ada Okonkwo"
                value={name}
                onFocus={() => setField("name")}
                onBlur={() => setField("none")}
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
              onFocus={() => setField("email")}
              onBlur={() => setField("none")}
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
              onFocus={() => setField("password")}
              onBlur={() => setField("none")}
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
            <Button
              type="submit"
              className={styles.submit}
              loading={pending}
              onMouseEnter={() => setHover(true)}
              onMouseLeave={() => setHover(false)}
            >
              {mode === "create" ? "Sign up with email" : "Sign in with email"}
            </Button>
          </form>

          <div className={styles.divider} role="separator">
            <span>or continue with</span>
          </div>

          <div className={styles.providers}>
            <button type="button" className={styles.provider} disabled>
              <Github size={16} strokeWidth={1.5} aria-hidden="true" />
              <span className={styles.providerLabel}>GitHub</span>
              <span className={styles.providerState}>Awaiting key</span>
            </button>
            <button type="button" className={styles.provider} disabled>
              <span className={styles.providerMark} aria-hidden="true">
                G
              </span>
              <span className={styles.providerLabel}>Google</span>
              <span className={styles.providerState}>Awaiting key</span>
            </button>
          </div>

          <p className={styles.legal}>
            By clicking continue you agree to the Terms and the Privacy notice. The companion
            closes its eyes while you type a password.
          </p>
        </section>
      </div>
    </main>
  );
}
