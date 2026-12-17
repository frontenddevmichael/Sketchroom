/**
 * Where the landing sends people. The site is a separate static bundle, so the
 * app origin is a build-time env value. Local dev points at the Vite app.
 */
const raw = import.meta.env.PUBLIC_APP_ORIGIN ?? "http://localhost:5173";
const origin = raw.replace(/\/+$/, "");

export const APP = {
  origin,
  home: origin,
  signIn: `${origin}/signin?next=%2F`,
  signUp: `${origin}/signin?mode=create&next=%2F`,
  credits: `${origin}/credits`,
  /** The product's real canvas, chromeless, mounted as a static embed entry. */
  embed: `${origin}/embed.html`,
} as const;
