/**
 * Owner-set destinations. `PUBLIC_APP_ORIGIN` is the running product origin
 * (http://localhost:5173 in development). Without it the site falls back to a
 * relative app path, which is still TODO_OWNER until the domain is confirmed
 * (docs/06 "Name/trademark and domain").
 */
const configured = (import.meta.env.PUBLIC_APP_ORIGIN as string | undefined)?.replace(/\/$/, "");
export const APP_URL = configured ?? (import.meta.env.DEV ? "http://localhost:5173" : "");

/** Every conversion path enters the product through the auth screen. */
export function signInUrl(next = "/"): string {
  return `${APP_URL}/signin?next=${encodeURIComponent(next)}`;
}

export const SIGN_IN_URL = signInUrl();
export const SIGN_UP_URL = `${APP_URL}/signin?mode=create&next=%2F`;
export const CREDITS_URL = signInUrl("/credits");

export const CONTACT_EMAIL = null as string | null; // TODO_OWNER
export const COPYRIGHT_YEAR = new Date().getFullYear();
