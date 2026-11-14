import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: [
      "apps/**/*.test.ts",
      "packages/**/*.test.ts",
      "courses/**/*.test.ts",
      "courses/**/*.test.tsx",
      "scripts/**/*.test.mjs",
      "scripts/import/**/*.test.ts",
      "scripts/migration/**/*.test.ts",
      "tests/support/ops-measurement.test.ts",
    ],
    environment: "node",
  },
});
