import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: [
      "packages/**/*.test.ts",
      "packages/**/*.test.tsx",
      "apps/**/*.test.ts",
      "convex/**/*.test.ts",
    ],
    environment: "node",
    reporters: ["default"],
  },
});
