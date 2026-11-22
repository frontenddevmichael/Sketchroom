import { useState } from "react";
import { Link } from "react-router-dom";
import { Button, Card, Input, Logo, Tabs, TabPanel } from "@sketchroom/ui";
import styles from "./signin.module.css";

export function SignIn() {
  const [mode, setMode] = useState("sign-in");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);

  return (
    <main className={styles.page}>
      <div className={styles.brand}>
        <Link to="/" aria-label="Sketchroom home">
          <Logo variant="wordmark" size="md" />
        </Link>
      </div>

      <Card padding="lg" className={styles.card}>
        <h1 className={styles.title}>{mode === "sign-in" ? "Sign in" : "Create account"}</h1>
        <p className={styles.help}>
          Rooms stay private. Sign-in connects once the backend is live.
        </p>

        <Tabs
          tabs={[
            { value: "sign-in", label: "Sign in" },
            { value: "create", label: "Create account" },
          ]}
          value={mode}
          onValueChange={setMode}
          label="Sign in or create an account"
          variant="line"
        >
          <TabPanel value={mode}>
            <div className={styles.providers}>
              <Button variant="secondary" disabled className={styles.provider}>
                Continue with GitHub
              </Button>
              <Button variant="secondary" disabled className={styles.provider}>
                Continue with Google
              </Button>
            </div>

            <div className={styles.divider} role="separator">
              <span>or</span>
            </div>

            <form
              className={styles.form}
              onSubmit={(event) => {
                event.preventDefault();
                setError(
                  "Email codes arrive with the backend. Until then no message can be sent.",
                );
              }}
            >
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
                error={error ?? undefined}
              />
              <Button type="submit" className={styles.submit}>
                Continue with email
              </Button>
            </form>
          </TabPanel>
        </Tabs>

        <p className={styles.legal}>
          By continuing you agree to the Terms and the Privacy notice.
        </p>
      </Card>
    </main>
  );
}
