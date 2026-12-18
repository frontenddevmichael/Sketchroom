import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

/* The short commit this bundle was built from, exposed as a build-time fact. */
function buildRevision() {
  try {
    return execSync("git rev-parse --short HEAD", {
      stdio: ["ignore", "pipe", "ignore"],
    })
      .toString()
      .trim();
  } catch {
    return "dev";
  }
}

/**
 * In production the landing page is served at `/` and the product app lives
 * under `/app/` on the same origin (scripts/build-deploy.mjs + vercel.json).
 * In dev, send the app's bare root to its base so nobody lands on a Vite 404.
 */
function devBaseRedirect(): Plugin {
  return {
    name: "sketchroom-dev-base-redirect",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url === "/" || req.url === "") {
          res.statusCode = 302;
          res.setHeader("Location", "/app/");
          res.end();
          return;
        }
        next();
      });
    },
  };
}

export default defineConfig({
  base: "/app/",
  plugins: [react(), devBaseRedirect()],
  define: {
    __BUILD_REV__: JSON.stringify(buildRevision()),
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
  },
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL("index.html", import.meta.url)),
        // Chromeless product canvas embedded by the landing page.
        embed: fileURLToPath(new URL("embed.html", import.meta.url)),
      },
    },
  },
});
