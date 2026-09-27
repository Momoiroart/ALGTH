import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import {
  assertSafeBrowserEnv,
  readBackendConfig,
} from "./src/lib/backend-config.ts";

export default defineConfig(({ command, mode }) => {
  const directory = fileURLToPath(new URL(".", import.meta.url));
  const env = {
    ...loadEnv(mode, directory, "VITE_"),
    ...Object.fromEntries(
      Object.entries(process.env).filter(([key]) => key.startsWith("VITE_")),
    ),
  };
  // Refuse secrets before Vite can embed them in a browser bundle.
  assertSafeBrowserEnv(env);
  if (command === "build" && !readBackendConfig(env)) {
    throw new Error(
      "A Supabase URL and publishable key are required. Set apps/web/.env.local.",
    );
  }
  return {
    plugins: [react()],
    server: { host: "127.0.0.1", port: 5175, strictPort: true },
    preview: { host: "127.0.0.1", port: 4175, strictPort: true },
    build: { target: "es2022" },
    // Course runtimes (Luau) are module workers that use top-level await.
    worker: { format: "es" },
  };
});
