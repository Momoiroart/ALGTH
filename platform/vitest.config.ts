import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: [
      "apps/**/*.test.ts",
      "packages/**/*.test.ts",
      "courses/**/*.test.ts",
      "scripts/**/*.test.mjs",
    ],
    environment: "node",
  },
});
