import { execSync } from "node:child_process";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

/* The short commit this bundle was built from. The landing footer prints it as
   the drawing's revision, so the plate states a real fact instead of a label. */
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

export default defineConfig({
  plugins: [react()],
  define: {
    __BUILD_REV__: JSON.stringify(buildRevision()),
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
  },
});
