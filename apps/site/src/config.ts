/**
 * Where the landing sends people. In production the product app is served
 * same-origin under `/app/` (see scripts/build-deploy.mjs and vercel.json), so
 * links are root-relative. In local dev the app runs on its own Vite server
 * (http://localhost:5173) and PUBLIC_APP_ORIGIN can point anywhere else.
 */
const configured = import.meta.env.PUBLIC_APP_ORIGIN;
const raw =
  configured !== undefined ? configured : import.meta.env.DEV ? "http://localhost:5173" : "";
const origin = raw.replace(/\/+$/, "");
const base = `${origin}/app`;

export const APP = {
  origin,
  base,
  signIn: `${base}/signin?next=%2F`,
  signUp: `${base}/signin?mode=create&next=%2F`,
  credits: `${base}/credits`,
  /** The product's real canvas, chromeless, mounted as a static embed entry. */
  embed: `${base}/embed.html`,
} as const;
