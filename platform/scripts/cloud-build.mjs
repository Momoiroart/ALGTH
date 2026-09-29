// Cloud build (Relief R11; MIGRATION_PLAN 8.1; DATA_RULES rule 8): the web app for the TEST or the PRODUCTION
// Supabase project, built from a clean export of one reviewed commit (never from this working tree, whose
// apps/web/.env.local points at the local demo stack), ready for Netlify drag-and-drop. The Owner runs it in a plain
// terminal. It reads only the TEST_/PROD_ URL and publishable key from the repo-root .env, prints fixed text, counts
// and the output folder, never a key. Usage:
//   node scripts/cloud-build.mjs --target test|production [--commit <sha>]
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

export const OUT_ROOT = "D:/algth-cloud";
const HOSTED = /^https:\/\/([a-z0-9]{20})\.supabase\.co$/;
const PUBLISHABLE = /^sb_publishable_[A-Za-z0-9_-]{10,200}$/;

/** The TEST and PROD project URL and publishable key from the repo-root .env; every other line is ignored. */
export function projectEnv(text) {
  const found = new Map();
  for (const line of text.split(/\r?\n/)) {
    const match = /^(TEST|PROD)_VITE_SUPABASE_(URL|PUBLISHABLE_KEY)=(.*)$/.exec(line.trim());
    if (match) found.set(`${match[1]}_${match[2]}`, match[3].trim().replace(/^(['"])(.*)\1$/, "$2"));
  }
  const project = (prefix) => {
    const url = found.get(`${prefix}_URL`), key = found.get(`${prefix}_PUBLISHABLE_KEY`);
    return url && key && HOSTED.test(url) && PUBLISHABLE.test(key) ? { url, key, ref: HOSTED.exec(url)[1] } : null;
  };
  return { test: project("TEST"), production: project("PROD") };
}

/**
 * Netlify headers for the built site (plan 8.1): a CSP whose connect-src is only this Supabase project, no referrer,
 * no framing. Workers and WebAssembly (the course runtimes) are allowed from the site itself only.
 */
export function headersFor(url) {
  if (!HOSTED.test(url)) throw new Error("Not a Supabase project URL.");
  const host = new URL(url).host;
  const csp = [
    "default-src 'self'", "script-src 'self' 'wasm-unsafe-eval'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:",
    "font-src 'self' data:", `connect-src 'self' https://${host} wss://${host}`, "worker-src 'self' blob:", "object-src 'none'",
    "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'", "manifest-src 'self'",
  ].join("; ");
  return ["/*", `  Content-Security-Policy: ${csp}`, "  Referrer-Policy: no-referrer", "  X-Content-Type-Options: nosniff",
    "  X-Frame-Options: DENY", "  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    "  Strict-Transport-Security: max-age=31536000", ""].join("\n");
}

/**
 * What must not be in the bundle (plan 8.1 build check): the local stack, a secret or service-role key, the other
 * project; and what must be: this project's URL and key. Returns the problem names (fixed text), empty when clean.
 */
export function bundleProblems(texts, target, other) {
  const all = texts.join("\n");
  const problems = [];
  // A URL to this PC (the app's own URL check keeps the bare host names, which are fine).
  if (/(?:https?|wss?):\/\/(?:127\.0\.0\.1|localhost|\[::1\])/.test(all)) problems.push("local address");
  if (/sb_secret_/.test(all)) problems.push("secret key");
  for (const token of all.match(/eyJ[\w-]+\.eyJ[\w-]+\.[\w-]+/g) ?? []) {
    try { if (JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8")).role === "service_role") problems.push("service key"); } catch { /* not a JWT */ }
  }
  if (!all.includes(target.url)) problems.push("project URL missing");
  if (!all.includes(target.key)) problems.push("publishable key missing");
  if (other && all.includes(other.ref)) problems.push("other project");
  return [...new Set(problems)];
}

const run = (file, args, options) => new Promise((resolveRun, reject) => {
  // pnpm is a .cmd shim on Windows: run it through cmd.exe with fixed arguments (no shell option, nothing interpolated).
  const [command, commandArgs] = process.platform === "win32" && file === "pnpm" ? ["cmd.exe", ["/d", "/s", "/c", "pnpm", ...args]] : [file, args];
  const child = spawn(command, commandArgs, { windowsHide: true, stdio: ["ignore", "pipe", "pipe"], ...options });
  let stderr = "";
  child.stdout.on("data", () => undefined);
  child.stderr.on("data", (chunk) => { stderr = (stderr + chunk).slice(-2000); });
  child.on("error", reject);
  child.on("close", (code) => resolveRun({ code, stderr }));
});
const walk = (folder) => readdirSync(folder, { withFileTypes: true }).flatMap((entry) =>
  entry.isDirectory() ? walk(join(folder, entry.name)).map((name) => join(entry.name, name)) : [entry.name]);

export async function main(argv) {
  const { values } = parseArgs({ args: argv, strict: true, options: { target: { type: "string" }, commit: { type: "string" } } });
  if (values.target !== "test" && values.target !== "production") throw new Error("Usage: node scripts/cloud-build.mjs --target test|production [--commit <sha>]");
  const repo = resolve(fileURLToPath(new URL("../..", import.meta.url)));
  const env = projectEnv(existsSync(join(repo, ".env")) ? readFileSync(join(repo, ".env"), "utf8") : "");
  const target = values.target === "test" ? env.test : env.production, other = values.target === "test" ? env.production : env.test;
  if (!target) throw new Error("The .env has no valid URL and publishable key for that target.");
  const commit = values.commit ?? "HEAD";
  const sha = await new Promise((resolveSha, reject) => {
    const child = spawn("git", ["-C", repo, "rev-parse", "--verify", `${commit}^{commit}`], { windowsHide: true });
    let out = "";
    child.stdout.on("data", (chunk) => { out += chunk; });
    child.on("error", reject);
    child.on("close", (code) => (code === 0 && /^[0-9a-f]{40}\s*$/.test(out) ? resolveSha(out.trim()) : reject(new Error("Unknown commit."))));
  });
  // A clean export of the commit, outside the repo: no .env.local, no uncommitted change, no local state.
  const folder = join(OUT_ROOT, `${values.target}-${sha.slice(0, 12)}`);
  if (existsSync(folder)) throw new Error("That export exists; delete it or build another commit.");
  mkdirSync(folder, { recursive: true });
  const archive = join(folder, "export.tar");
  if ((await run("git", ["-C", repo, "archive", "--format=tar", "-o", archive, sha, "platform"])).code !== 0) throw new Error("git archive failed.");
  if ((await run("tar", ["-xf", archive, "-C", folder])).code !== 0) throw new Error("Extracting the export failed.");
  const platform = join(folder, "platform");
  if ((await run("pnpm", ["install", "--offline", "--frozen-lockfile"], { cwd: platform })).code !== 0) throw new Error("pnpm install (offline) failed.");
  const buildEnv = { ...process.env, VITE_SUPABASE_URL: target.url, VITE_SUPABASE_PUBLISHABLE_KEY: target.key, NODE_ENV: "production" };
  for (const name of Object.keys(buildEnv)) if (/^VITE_/.test(name) && !["VITE_SUPABASE_URL", "VITE_SUPABASE_PUBLISHABLE_KEY"].includes(name)) delete buildEnv[name];
  if ((await run("pnpm", ["--filter", "@algorithmics/web", "build"], { cwd: platform, env: buildEnv })).code !== 0) throw new Error("The build failed.");
  const dist = join(platform, "apps", "web", "dist");
  writeFileSync(join(dist, "_headers"), headersFor(target.url));
  if (!existsSync(join(dist, "_redirects"))) throw new Error("The build has no _redirects.");
  const files = walk(dist);
  const texts = files.filter((name) => /\.(js|mjs|html|css|json|map|txt|webmanifest)$/i.test(name) || /^_(headers|redirects)$/.test(name))
    .map((name) => readFileSync(join(dist, name), "utf8"));
  const problems = bundleProblems(texts, target, other);
  const bytes = files.reduce((sum, name) => sum + statSync(join(dist, name)).size, 0);
  const digest = createHash("sha256");
  for (const name of files.sort()) digest.update(name).update(readFileSync(join(dist, name)));
  writeFileSync(join(folder, "dist.sha256"), `${digest.digest("hex")}  ${sha}\n`);
  console.log(`build.files ${files.length}`);
  console.log(`build.bytes ${bytes}`);
  console.log(`build.problems ${problems.length}`);
  for (const problem of problems) console.log(`build.problem ${problem}`);
  if (problems.length) throw new Error("The bundle failed its checks; do not deploy it.");
  console.log(`build.folder ${dist.replaceAll("\\", "/")}`);
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(error instanceof Error && /^[A-Z][A-Za-z0-9 ;:()'.,|/-]{0,160}$/.test(error.message) ? error.message : "The cloud build failed.");
    process.exitCode = 1;
  });
}
