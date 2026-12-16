import { defineConfig } from "astro/config";

/**
 * The marketing site is static and hydration-free: every interaction is a
 * small typed module, so the canvas engine never enters this bundle.
 */
export default defineConfig({
  server: { host: "127.0.0.1", port: 4321 },
  devToolbar: { enabled: false },
  build: { inlineStylesheets: "auto" },
});
