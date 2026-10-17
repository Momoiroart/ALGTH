// Cloud build (Relief R11; MIGRATION_PLAN 8.1; DATA_RULES rule 8): the web app for PREVIEW, TEST or PRODUCTION
// Supabase project, built from a clean export of one reviewed commit (never from this working tree, whose
// apps/web/.env.local points at the local demo stack), ready for Netlify drag-and-drop. The Owner runs it in a plain
// terminal. It reads only the PREVIEW_/TEST_/PROD_ URL and publishable key from the repo-root .env, prints fixed text, counts
// and the output folder, never a key. Usage:
//   node scripts/cloud-build.mjs --target test|production [--commit <sha>]
//   node scripts/cloud-build.mjs --target preview --commit <reviewed full SHA>
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

export const OUT_ROOT = "D:/algth-cloud";
const HOSTED = /^https:\/\/([a-z0-9]{20})\.supabase\.co$/;
const PUBLISHABLE = /^sb_publishable_[A-Za-z0-9_-]{10,200}$/;
class BuildError extends Error {}

/** Only our fixed messages are printable; parser/process errors can contain caller input or credentials. */
export function buildFailureMessage(error) {
  return error instanceof BuildError ? error.message : "The cloud build failed.";
}

/** Project URL and publishable key pairs from supplied text; every other line is ignored. No environment is read. */
export function projectEnv(text) {
  const found = new Map();
  for (const line of text.split(/\r?\n/)) {
    const match = /^(PREVIEW|TEST|PROD)_VITE_SUPABASE_(URL|PUBLISHABLE_KEY)=(.*)$/.exec(line.trim());
    if (match) found.set(`${match[1]}_${match[2]}`, match[3].trim().replace(/^(['"])(.*)\1$/, "$2"));
  }
  const project = (prefix) => {
    const url = found.get(`${prefix}_URL`), key = found.get(`${prefix}_PUBLISHABLE_KEY`);
    return url && key && HOSTED.test(url) && PUBLISHABLE.test(key) ? { url, key, ref: HOSTED.exec(url)[1] } : null;
  };
  return { test: project("TEST"), production: project("PROD"), preview: project("PREVIEW") };
}

/** Validate before reading configuration or creating an export. Only preview requires an explicit full SHA. */
export function buildArgs(argv) {
  const { values } = parseArgs({ args: argv, strict: true, options: { target: { type: "string" }, commit: { type: "string" } } });
  if (!["test", "production", "preview"].includes(values.target)) throw new BuildError("Usage: node scripts/cloud-build.mjs --target test|production|preview --commit SHA");
  if (values.target === "preview" && !/^[0-9a-f]{40}$/.test(values.commit ?? "")) {
    throw new BuildError("Preview requires an explicit reviewed full commit SHA.");
  }
  return { targetName: values.target, commit: values.commit ?? "HEAD" };
}

/** Preview never falls back to TEST/PROD. Reservations are conservative even when a pair is not buildable. */
export function buildProject(text, targetName) {
  if (!["test", "production", "preview"].includes(targetName)) throw new BuildError("Unknown build target.");
  const env = projectEnv(text);
  const target = env[targetName];
  if (!target) throw new BuildError("The .env has no valid URL and publishable key for that target.");
  if (targetName !== "preview") return { target, others: [targetName === "test" ? env.production : env.test].filter(Boolean) };
  const others = [];
  for (const line of text.split(/\r?\n/)) {
    const match = /^(TEST|PROD)_VITE_SUPABASE_URL\s*=\s*(.*)$/i.exec(line.trim().replace(/^export\s+/i, ""));
    if (!match) continue;
    // Reserve every reference, including comments/duplicate assignments, regardless of case, quoting or slashes.
    // Unlike strict build-target parsing, an unreadable reservation must refuse rather than silently disappear.
    const refs = [...match[2].toLowerCase().matchAll(/([a-z0-9]{20})\.supabase\.co/g)].map((found) => found[1]);
    if (!refs.length) throw new BuildError("A configured TEST or PROD URL has no recognizable project reference.");
    for (const ref of refs) others.push({ url: `https://${ref}.supabase.co`, ref });
  }
  if (others.some((project) => project.ref === target.ref)) throw new BuildError("Preview must use a separate project from TEST and PROD.");
  return { target, others };
}

/** Git's Windows checkout may use CRLF; otherwise the preview builder must exactly match the reviewed export. */
export function assertPreviewBuildTool(current, exported) {
  if (current.replace(/\r\n/g, "\n") !== exported.replace(/\r\n/g, "\n")) {
    throw new BuildError("Preview build tool differs from the reviewed commit.");
  }
}

/**
 * Netlify headers for the built site (plan 8.1): a CSP whose connect-src is only this site's own blob: URLs (three.js GLB textures) and this Supabase project, no referrer,
 * no framing. Workers and WebAssembly (the course runtimes) are allowed from the site itself only.
 */
export function headersFor(url) {
  if (!HOSTED.test(url)) throw new BuildError("Not a Supabase project URL.");
  const host = new URL(url).host;
  const csp = [
    // 'unsafe-eval': three.js's basis_transcoder (embind) builds functions with new Function in the KTX2 worker (Owner OK 18 Oct).
    "default-src 'self'", "script-src 'self' 'wasm-unsafe-eval' 'unsafe-eval'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:",
    "font-src 'self' data:", `connect-src 'self' blob: https://${host} wss://${host}`, "worker-src 'self' blob:", "object-src 'none'",
    "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'", "manifest-src 'self'",
  ].join("; ");
  return ["/*", `  Content-Security-Policy: ${csp}`, "  Referrer-Policy: no-referrer", "  X-Content-Type-Options: nosniff",
    "  X-Frame-Options: DENY", "  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    "  Strict-Transport-Security: max-age=31536000",
    // Never-changing files: Vite's content-hashed assets (the Python worker too) and Pyodide under its version folder,
    // so each Run's new worker loads from the browser cache, offline after the first load.
    "/assets/*", "  Cache-Control: public, max-age=31536000, immutable",
    "/python/*", "  Cache-Control: public, max-age=31536000, immutable", ""].join("\n");
}

// Dependency constructs in the Vite production build, pinned deliberately to their exact emitted shape.
// supabase/auth-js 2.117.2: src/lib/constants.ts GOTRUE_URL is the fallback; GoTrueClient spreads options over it,
// and supabase-js/src/SupabaseClient.ts supplies this.authUrl.href from the explicit hosted project URL.
// react-router 8.4.0: history.js createBrowserURLImpl replaces its base with window.location; navigation.js uses
// DEFAULT_NAVIGATION_URL only to resolve route paths. Neither router construct sends a request.
// Mask only the literal URL token, once per known construct across the entire bundle. A duplicate or any changed
// construct stays visible and fails the loopback check. Dependency/minifier updates need fresh Relief review.
// Each construct is pinned by its exact emitted text, except the minifier's own names, written {a}, {b}…: the minifier
// renames them whenever the bundle around them changes (4 Oct: the scratch paper turned De/Oe into Ee/De, and the
// preview build refused). The same letter is the same name throughout one construct; everything else must match exactly.
const PINNED_INERT_URL_CONSTRUCTS = [
  { url: "http://localhost:9999", source: '{a}=`2.117.2`,{b}=3e4,{c}=3*{b},{d}=2*{b},{e}=`http://localhost:9999`,{f}=`supabase.auth.token`,{g}={"X-Client-Info":`gotrue-js/${{a}}`}' },
  { url: "http://localhost", source: 'function {a}({b},{c},{d}=!1){let {e}=`http://localhost`;{b}&&({e}={b}.location.origin===`null`?{b}.location.href:{b}.location.origin),{f}({e},`No window.location.(origin|href) available to create URL`);let {g}=typeof {c}==`string`?{c}:{h}({c});return {g}={g}.replace(/ $/,`%20`),!{d}&&{i}.test({g})&&({g}={e}+{g}),new URL({g},{e})}' },
  { url: "http://localhost", mergedDeclaration: true, source: 'var {a}=new URL(`http://localhost`);function {b}({c}){if({c}.createURL)return {c}.createURL(`/`);try{return new URL({c}.createHref(`/`),{a})}catch{return {a}}}' },
];

/** A pinned construct as a pattern: its text exactly, each {x} one minified name (the same name at every {x}). */
export function constructPattern(source) {
  const names = [];
  const pattern = source.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\\\{([a-z])\\\}/g, (_, name) => {
    if (names.includes(name)) return `\\k<${name}>`;
    names.push(name);
    return `(?<${name}>[A-Za-z_$][\\w$]*)`;
  });
  return new RegExp(pattern, "g");
}

function localAddressScanText(text) {
  for (const { url, source, mergedDeclaration } of PINNED_INERT_URL_CONSTRUCTS) {
    const exact = constructPattern(source);
    // Oxc can join this initializer to the preceding var declaration. Keep its entire fallback function pinned.
    const pattern = mergedDeclaration ? new RegExp(exact.source.replace(/^var /, '(?:var |,)'), 'g') : exact;
    const found = text.match(pattern) ?? [];
    if (found.length === 1) text = text.replace(found[0], found[0].replace(url, "PINNED_INERT_URL_BASE"));
  }
  return text;
}

/**
 * What must not be in the bundle (plan 8.1 build check): the local stack, a secret or service-role key, other
 * projects; and what must be: this project's URL and key. Returns the problem names (fixed text), empty when clean.
 */
export function bundleProblems(texts, target, other) {
  const all = texts.join("\n");
  const problems = [];
  // A URL to this PC (the app's own URL check keeps the bare host names, which are fine).
  if (/(?:https?|wss?):\/\/(?:127\.0\.0\.1|localhost|\[::1\])/.test(localAddressScanText(all))) problems.push("local address");
  // Supabase's key classifier contains the bare prefix; an actual credential has a nonempty suffix.
  if (/sb_secret_[A-Za-z0-9_-]+/.test(all)) problems.push("secret key");
  for (const token of all.match(/eyJ[\w-]+\.eyJ[\w-]+\.[\w-]+/g) ?? []) {
    try { if (JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8")).role === "service_role") problems.push("service key"); } catch { /* not a JWT */ }
  }
  if (!all.includes(target.url)) problems.push("project URL missing");
  if (!all.includes(target.key)) problems.push("publishable key missing");
  if ((Array.isArray(other) ? other : [other]).some((project) => project && all.includes(project.ref))) problems.push("other project");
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
  const { targetName, commit } = buildArgs(argv);
  const repo = resolve(fileURLToPath(new URL("../..", import.meta.url)));
  const { target, others } = buildProject(existsSync(join(repo, ".env")) ? readFileSync(join(repo, ".env"), "utf8") : "", targetName);
  const sha = await new Promise((resolveSha, reject) => {
    const child = spawn("git", ["-C", repo, "rev-parse", "--verify", `${commit}^{commit}`], { windowsHide: true });
    let out = "";
    child.stdout.on("data", (chunk) => { out += chunk; });
    child.on("error", reject);
    child.on("close", (code) => (code === 0 && /^[0-9a-f]{40}\s*$/.test(out) ? resolveSha(out.trim()) : reject(new BuildError("Unknown commit."))));
  });
  // A clean export of the commit, outside the repo: no .env.local, no uncommitted change, no local state.
  const folder = join(OUT_ROOT, `${targetName}-${sha.slice(0, 12)}`);
  if (existsSync(folder)) throw new BuildError("That export exists; delete it or build another commit.");
  mkdirSync(folder, { recursive: true });
  const archive = join(folder, "export.tar");
  if ((await run("git", ["-C", repo, "archive", "--format=tar", "-o", archive, sha, "platform"])).code !== 0) throw new BuildError("git archive failed.");
  if ((await run("tar", ["-xf", archive, "-C", folder])).code !== 0) throw new BuildError("Extracting the export failed.");
  const platform = join(folder, "platform");
  if (targetName === "preview") {
    assertPreviewBuildTool(readFileSync(fileURLToPath(import.meta.url), "utf8"), readFileSync(join(platform, "scripts", "cloud-build.mjs"), "utf8"));
  }
  if ((await run("pnpm", ["install", "--offline", "--frozen-lockfile"], { cwd: platform })).code !== 0) throw new BuildError("pnpm install (offline) failed.");
  const buildEnv = { ...process.env, VITE_SUPABASE_URL: target.url, VITE_SUPABASE_PUBLISHABLE_KEY: target.key, NODE_ENV: "production" };
  for (const name of Object.keys(buildEnv)) if (/^VITE_/.test(name) && !["VITE_SUPABASE_URL", "VITE_SUPABASE_PUBLISHABLE_KEY"].includes(name)) delete buildEnv[name];
  if ((await run("pnpm", ["--filter", "@algorithmics/web", "build"], { cwd: platform, env: buildEnv })).code !== 0) throw new BuildError("The build failed.");
  const dist = join(platform, "apps", "web", "dist");
  writeFileSync(join(dist, "_headers"), headersFor(target.url));
  if (!existsSync(join(dist, "_redirects"))) throw new BuildError("The build has no _redirects.");
  const files = walk(dist);
  const texts = files.filter((name) => /\.(js|mjs|html|css|json|map|txt|webmanifest)$/i.test(name) || /^_(headers|redirects)$/.test(name))
    .map((name) => readFileSync(join(dist, name), "utf8"));
  const problems = bundleProblems(texts, target, others);
  const bytes = files.reduce((sum, name) => sum + statSync(join(dist, name)).size, 0);
  const digest = createHash("sha256");
  for (const name of files.sort()) digest.update(name).update(readFileSync(join(dist, name)));
  writeFileSync(join(folder, "dist.sha256"), `${digest.digest("hex")}  ${sha}\n`);
  console.log(`build.files ${files.length}`);
  console.log(`build.bytes ${bytes}`);
  console.log(`build.problems ${problems.length}`);
  for (const problem of problems) console.log(`build.problem ${problem}`);
  if (problems.length) throw new BuildError("The bundle failed its checks; do not deploy it.");
  console.log(`build.folder ${dist.replaceAll("\\", "/")}`);
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(buildFailureMessage(error));
    process.exitCode = 1;
  });
}
