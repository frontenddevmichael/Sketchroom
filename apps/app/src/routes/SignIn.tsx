import { useAuthActions, useConvexAuth } from "@convex-dev/auth/react";
import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { Button, Input, Logo } from "@sketchroom/ui";
import { Eye, EyeOff, TriangleAlert } from "lucide-react";
import { applyTheme } from "../app/theme";
import { ThemeToggle } from "../app/ThemeToggle";
import { AuthBackdrop } from "./AuthBackdrop";
import { AuthSlides } from "./AuthSlides";
import styles from "./signin.module.css";

type Mode = "sign-in" | "create";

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

  const mode: Mode = params.get("mode") === "create" ? "create" : "sign-in";
  const next = safeNext(params.get("next"));

  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    setError(null);
  }, [mode]);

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
      // The profile is created by AppShell once the session reaches the socket;
      // a call here runs before the token attaches and fails.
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
      <AuthBackdrop />
      <div className={styles.shell} data-auth-shell>
        <section className={styles.panel} aria-labelledby="auth-title">
          <header className={styles.top}>
            <Link to="/" className={styles.brand} aria-label="Sketchroom home">
              <Logo variant="wordmark" size="md" />
            </Link>
            <ThemeToggle className={styles.theme} />
          </header>

          <div className={styles.body}>
            <div className={styles.head}>
              <h1 id="auth-title" className={styles.title}>
                {mode === "create" ? "Create an account" : "Welcome back"}
              </h1>
            </div>

            <form className={styles.form} onSubmit={submit} noValidate>
              {mode === "create" ? (
                <Input
                  label="Name"
                  variant="filled"
                  autoComplete="name"
                  placeholder="Your name"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    setError(null);
                  }}
                />
              ) : null}
              <Input
                label="Email"
                variant="filled"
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
                variant="filled"
                type={showPassword ? "text" : "password"}
                autoComplete={mode === "create" ? "new-password" : "current-password"}
                placeholder="Your password"
                hint={mode === "create" ? "At least eight characters." : undefined}
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setError(null);
                }}
                required
                trailing={
                  <button
                    type="button"
                    className={styles.reveal}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((value) => !value)}
                  >
                    {showPassword ? (
                      <EyeOff size={16} strokeWidth={1.5} aria-hidden="true" />
                    ) : (
                      <Eye size={16} strokeWidth={1.5} aria-hidden="true" />
                    )}
                  </button>
                }
              />
              {error ? (
                <p className={styles.status} role="alert">
                  <TriangleAlert size={16} strokeWidth={1.5} aria-hidden="true" />
                  <span>{error}</span>
                </p>
              ) : null}
              <Button type="submit" size="lg" className={styles.submit} loading={pending}>
                {mode === "create" ? "Create account" : "Log in"}
              </Button>
            </form>

            <p className={styles.switch}>
              {mode === "create" ? "Already have an account?" : "New to Sketchroom?"}{" "}
              <Link to={href(mode === "create" ? "sign-in" : "create")}>
                {mode === "create" ? "Log in" : "Create an account"}
              </Link>
            </p>
          </div>

          <p className={styles.legal}>By continuing you agree to the Terms and the Privacy notice.</p>
        </section>

        <AuthSlides />
      </div>
    </main>
  );
}
