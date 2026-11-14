import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv, searchForWorkspaceRoot } from "vite";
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
    // The dev-only kit page (kit.html) shows Relief's study pictures from docs/design-library/notes; allow that one folder.
    // kit.html is not a build input, so the pictures never reach a build.
    server: {
      host: "127.0.0.1", port: 5175, strictPort: true,
      fs: { allow: [searchForWorkspaceRoot(directory), fileURLToPath(new URL("../../../docs/design-library/notes", import.meta.url))] },
    },
    preview: { host: "127.0.0.1", port: 4175, strictPort: true },
    // Never inline 3D models: GLTFLoader fetches them, and the hosted CSP blocks fetching data: URLs (Moon Garden failed).
    build: { target: "es2022", assetsInlineLimit: (file) => (file.endsWith(".glb") ? false : undefined) },
    // Course runtimes (Luau) are module workers that use top-level await.
    worker: { format: "es" },
    // Course players load lazily, so the dev server only discovers their libraries when the first lesson opens,
    // re-bundles them and reloads the page, which can swallow the learner's first Run (the recurring
    // first-desktop-test failure on 28-29 Sep). Pre-bundle them at start-up instead. Dev server only.
    optimizeDeps: {
      include: [
        "three", "three/addons/controls/OrbitControls.js", "luau-web",
        "@codemirror/autocomplete", "@codemirror/commands", "@codemirror/language",
        "@codemirror/legacy-modes/mode/lua", "@codemirror/state", "@codemirror/view", "@lezer/highlight",
      ].map((dependency) => `@algorithmics/luau > ${dependency}`),
    },
  };
});
