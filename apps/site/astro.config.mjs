import { defineConfig } from "astro/config";
import react from "@astrojs/react";

// Domain is not signed off yet (docs/06), so no `site` key: no canonical or
// sitemap URLs until the owner confirms one.
export default defineConfig({
  integrations: [react()],
  server: { host: true },
  build: { inlineStylesheets: "auto" },
});
