// Real-data stack launcher (Relief R2; MIGRATION_PLAN 7.8, DATA_RULES rules 2, 3, 21, 25, 29, 33).
// The private local Supabase stack for dry runs lives entirely under D:/algth-realdata/stack: its own project id
// (algth-realdata), ports (5532x), Docker network and keys (JWT secret, API keys, ES256 signing key); Studio, the
// mail catcher, analytics and seeding are off; every start goes through the loopback boundary and is checked for
// 127.0.0.1 bindings. Only reviewed migrations and Edge functions are copied in (prepare). It prints fixed text and
// counts only, never a key, a URL with credentials or a row value. Usage:
//   node scripts/real-data-stack.mjs prepare|start|status|migrate|check|bootstrap|admin|app|dump|stop|rebuild
//   node scripts/real-data-stack.mjs allow-production|forbid-production   (the migration CLI's allow-list, Monday load)
//   node scripts/real-data-stack.mjs dump-production --pooler-host aws-N-<region>.pooler.supabase.com --ca-cert <file> [--target test]
// The Owner runs admin (it asks for the Owner's email and password) in a plain terminal, never through an agent.
import { spawn } from "node:child_process";
import {
  createHash, createHmac, createPublicKey, generateKeyPairSync, randomBytes, randomUUID, timingSafeEqual, verify as verifySignature,
} from "node:crypto";
import { cpSync, createReadStream, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { request as httpRequest } from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, delimiter, dirname, join, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { assertLoopbackPorts, parseLocalStatus, safeLocalUrl } from "./local-config.mjs";
import { DEMO_SUFFIX, withLoopbackDockerEnv } from "./docker-loopback.mjs";

export const PROJECT_ID = "algth-realdata";
export const SUFFIX = `_${PROJECT_ID}`;
export const NETWORK = `${PROJECT_ID}-local`;
export const REAL_DATA_ROOT = "D:/algth-realdata";
export const STACK = join(REAL_DATA_ROOT, "stack");
const DEMO_NETWORK = "algorithmics-thailand-local";
// Each demo port moves to its own real-data port, so both configurations can never bind the same one.
export const PORTS = { 54321: 55321, 54322: 55322, 54320: 55320, 54329: 55329, 54323: 55323, 54324: 55324, 54327: 55327, 8083: 8093 };
// Sections switched off (rule 3), and the site the real-data app is served from (the only origin the functions allow).
const OFF = ["studio", "local_smtp", "analytics", "db.seed", "db.pooler"];
export const APP_URL = "http://127.0.0.1:5190";
export const API_URL = "http://127.0.0.1:55321";
export const ORG_NAME = "Algorithmics Thailand";

/**
 * The real-data config from the demo config: project id, ports, the services rule 3 turns off, no seed files, Auth
 * pointed at the real-data app and signing with the stack's own key, and the functions allowing only that app.
 * Refuses a demo config it does not recognize, so a changed template stops here.
 */
export function realDataConfig(demo) {
  let section = "", signing = false;
  const seenOff = new Set(), seenPorts = new Set();
  if (/^\[edge_runtime\.secrets\]\s*$/m.test(demo)) throw new Error("The demo config changed; review the real-data transform first.");
  const lines = demo.replace(/\r\n/g, "\n").split("\n").map((line) => {
    const header = /^\[([a-z_.0-9-]+)\]\s*$/.exec(line);
    if (header) { section = header[1]; return line; }
    if (/^project_id\s*=/.test(line)) return `project_id = "${PROJECT_ID}"`;
    const port = /^(\s*[a-z_]*port\s*=\s*)(\d+)\s*$/.exec(line);
    if (port) {
      const mapped = PORTS[Number(port[2])];
      if (!mapped) throw new Error(`Unmapped port in [${section}].`);
      seenPorts.add(Number(port[2]));
      return `${port[1]}${mapped}`;
    }
    if (OFF.includes(section) && /^enabled\s*=/.test(line)) { seenOff.add(section); return "enabled = false"; }
    if (section === "db.seed" && /^sql_paths\s*=/.test(line)) return "sql_paths = []";
    if (section === "auth" && /^site_url\s*=/.test(line)) return `site_url = "${APP_URL}"`;
    if (section === "auth" && /^additional_redirect_urls\s*=/.test(line)) return `additional_redirect_urls = ["${APP_URL}"]`;
    if (section === "auth" && /^enable_signup\s*=/.test(line)) return "enable_signup = false";
    if (section === "auth" && /^#?\s*signing_keys_path\s*=/.test(line)) { signing = true; return 'signing_keys_path = "./signing_keys.json"'; }
    return line;
  });
  const missing = OFF.filter((name) => !seenOff.has(name));
  if (missing.length || !signing || !lines.includes(`project_id = "${PROJECT_ID}"`) || seenPorts.size !== Object.keys(PORTS).length)
    throw new Error("The demo config changed; review the real-data transform first.");
  return `${lines.join("\n").replace(/\n*$/, "\n")}\n# Real-data stack: the functions accept only the real-data app.\n[edge_runtime.secrets]\nALLOWED_ORIGINS = "${APP_URL}"\n`;
}

// ---- the stack's own keys (rule 3): written once under the stack folder, never printed or overwritten ----
const KEY_FIELDS = ["ANON_KEY", "SERVICE_ROLE_KEY", "PUBLISHABLE_KEY", "SECRET_KEY", "JWT_SECRET"];
const keysFile = (stack) => join(stack, "keys", "stack-keys.json");
const signingFile = (stack) => join(stack, "supabase", "signing_keys.json");
const demoFile = (stack) => join(stack, "keys", "demo-fingerprints.json");

/** Creates the JWT secret, the API keys and the ES256 signing key once; existing files are kept as they are. */
export function ensureKeys(stack = STACK) {
  mkdirSync(join(stack, "keys"), { recursive: true });
  mkdirSync(join(stack, "supabase"), { recursive: true });
  if (!existsSync(keysFile(stack))) {
    const keys = {
      jwt_secret: randomBytes(32).toString("hex"),
      publishable_key: `sb_publishable_${randomBytes(24).toString("base64url")}`,
      secret_key: `sb_secret_${randomBytes(24).toString("base64url")}`,
    };
    writeFileSync(keysFile(stack), `${JSON.stringify(keys)}\n`, { flag: "wx" });
  }
  if (!existsSync(signingFile(stack))) {
    const { privateKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
    const jwk = { ...privateKey.export({ format: "jwk" }), kid: randomUUID(), alg: "ES256", use: "sig", key_ops: ["sign", "verify"], ext: true };
    // The CLI reads local signing keys as an array.
    writeFileSync(signingFile(stack), `${JSON.stringify([jwk])}\n`, { flag: "wx" });
  }
  return readKeys(stack);
}

export function readKeys(stack = STACK) {
  let keys, jwks;
  try {
    keys = JSON.parse(readFileSync(keysFile(stack), "utf8"));
    jwks = JSON.parse(readFileSync(signingFile(stack), "utf8"));
  } catch {
    throw new Error("The stack keys are missing or unreadable. Run prepare.");
  }
  const jwk = Array.isArray(jwks) && jwks.length === 1 ? jwks[0] : null;
  if (!/^[0-9a-f]{64}$/.test(keys?.jwt_secret ?? "") || !/^sb_publishable_[\w-]{32}$/.test(keys?.publishable_key ?? "")
    || !/^sb_secret_[\w-]{32}$/.test(keys?.secret_key ?? "") || jwk?.kty !== "EC" || jwk.crv !== "P-256" || jwk.alg !== "ES256"
    || typeof jwk.d !== "string" || typeof jwk.x !== "string" || typeof jwk.y !== "string" || !/^[0-9a-f-]{36}$/.test(jwk.kid ?? ""))
    throw new Error("The stack keys are not valid.");
  return { ...keys, jwk };
}

/** SHA-256 of each key the CLI reports; only these fingerprints of the demo stack's keys are ever stored. */
export function keyFingerprints(status) {
  const values = KEY_FIELDS.map((field) => status?.[field]).filter((value) => typeof value === "string" && value.length >= 16);
  return [...new Set(values.map((value) => createHash("sha256").update(value).digest("hex")))].sort();
}

/** True when the token is signed with the stack's JWT secret (HS256) or its signing key (ES256, same kid). */
export function verifyJwt(token, keys) {
  const parts = typeof token === "string" ? token.split(".") : [];
  if (parts.length !== 3) return false;
  let header;
  try { header = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8")); } catch { return false; }
  const data = Buffer.from(`${parts[0]}.${parts[1]}`);
  const signature = Buffer.from(parts[2], "base64url");
  if (header?.alg === "HS256") {
    const expected = createHmac("sha256", keys.jwt_secret).update(data).digest();
    return expected.length === signature.length && timingSafeEqual(expected, signature);
  }
  if (header?.alg === "ES256" && header.kid === keys.jwk.kid) {
    try {
      const key = createPublicKey({ key: { kty: "EC", crv: "P-256", x: keys.jwk.x, y: keys.jwk.y }, format: "jwk" });
      return verifySignature("sha256", data, { key, dsaEncoding: "ieee-p1363" }, signature);
    } catch {
      return false;
    }
  }
  return false;
}

/**
 * The stack uses its own keys when the CLI reports our JWT secret, both JWT API keys verify with our secret or
 * signing key, and none of its keys equals a key of the demo stack (which runs on the CLI's shared defaults).
 */
export function ownKeys(status, keys, demoFingerprints) {
  const demo = new Set(demoFingerprints);
  const demoMatches = keyFingerprints(status).filter((hash) => demo.has(hash)).length;
  const signed = ["ANON_KEY", "SERVICE_ROLE_KEY"].every((field) => verifyJwt(status?.[field], keys));
  return { own: status?.JWT_SECRET === keys.jwt_secret && signed && demoMatches === 0 ? 1 : 0, demoMatches };
}

// ---- Owner input and SQL values ----
export const EMAIL = /^[a-z0-9._%+-]{1,64}@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,24}$/;
export const DISPLAY_NAME = /^(?!\s)[^\p{Cc}\p{Cf}\p{Cs}\p{Co}\p{Cn}]{1,80}(?<!\s)$/u;
export const passwordOk = (password, email) => {
  const name = email.split("@")[0];
  return password.length >= 16 && Buffer.byteLength(password) <= 72 && !/[\p{Cc}\p{Cf}]/u.test(password)
    && (name.length < 4 || !password.toLowerCase().includes(name));
};
/** A SQL string literal (standard_conforming_strings is on, so only quotes need doubling). */
export const literal = (value) => `'${String(value).replaceAll("'", "''")}'`;
// Fixed messages the bootstrap SQL raises; anything else is reported as a generic failure.
const SQL_MESSAGES = ["Not an empty database", "Unknown marker", "Invalid school name", "Invalid account", "Invalid display name",
  "Expected one school", "The school has no settings", "Account already set up"];
export const sqlMessage = (stderr, fallback) => SQL_MESSAGES.find((message) => String(stderr).includes(`ERROR:  ${message}`)) ?? fallback;

// ---- process helpers (fixed text only; CLI output is never printed, only its exit code) ----
const root = fileURLToPath(new URL("..", import.meta.url));
const env = { ...process.env, SUPABASE_TELEMETRY_DISABLED: "1" };
if (process.platform === "win32") {
  const docker = join(env.ProgramFiles ?? "C:\\Program Files", "Docker", "Docker", "resources", "bin");
  if (existsSync(join(docker, "docker.exe"))) env.PATH = `${docker}${delimiter}${env.PATH ?? ""}`;
}
function execute(file, args, { childEnv = env, input, cwd = STACK } = {}) {
  return new Promise((resolveRun, reject) => {
    const child = spawn(file, args, { cwd, env: childEnv, windowsHide: true, stdio: [input === undefined ? "ignore" : "pipe", "pipe", "pipe"] });
    let stdout = "", stderr = "";
    child.stdout.on("data", (chunk) => { stdout += chunk; });
    child.stderr.on("data", (chunk) => { stderr += chunk; });
    child.on("error", reject);
    child.on("close", (code) => resolveRun({ code, stdout, stderr }));
    if (input !== undefined) child.stdin.end(input);
  });
}
function cliPath() {
  const require = createRequire(import.meta.url);
  const manifestPath = require.resolve("supabase/package.json");
  return join(dirname(manifestPath), JSON.parse(readFileSync(manifestPath, "utf8")).bin.supabase);
}
// The stack's own keys go to the CLI as overrides, the same on every call (a stack refuses conflicting ones).
const stackEnv = (keys) => ({
  ...env, SUPABASE_AUTH_JWT_SECRET: keys.jwt_secret, SUPABASE_AUTH_PUBLISHABLE_KEY: keys.publishable_key, SUPABASE_AUTH_SECRET_KEY: keys.secret_key,
});
async function supabase(args, loopback = false) {
  const childEnv = stackEnv(readKeys());
  const run = (runEnv) => execute(process.execPath, [cliPath(), "--workdir", STACK, "--network-id", NETWORK, ...args], { childEnv: runEnv });
  const result = loopback ? await withLoopbackDockerEnv(childEnv, run, SUFFIX) : await run(childEnv);
  if (result.code !== 0) throw new Error(`The Supabase CLI step failed (${args[0]}); nothing was printed from it.`);
  return result;
}
const stackStatus = async () => parseLocalStatus((await supabase(["status", "--output", "json"])).stdout);
const psql = (sql, single = false) => execute("docker", ["exec", "-i", `supabase_db${SUFFIX}`, "psql", "-U", "postgres", "-d", "postgres", "-X", "-qAt",
  "-v", "ON_ERROR_STOP=1", ...(single ? ["-1"] : [])], { input: sql });
async function scalar(sql) {
  const result = await psql(sql);
  if (result.code !== 0) throw new Error("A database check failed; nothing was printed from it.");
  return result.stdout.trim();
}
async function containers(suffix) {
  const list = await execute("docker", ["ps", "--format", "{{.Names}}"], { cwd: root });
  if (list.code !== 0) throw new Error("Docker is unavailable.");
  return list.stdout.split(/\r?\n/).filter((name) => name.startsWith("supabase_") && name.endsWith(suffix));
}
/** A request to the stack's API on 127.0.0.1 (node:http, no keep-alive); at most 1 MiB is read back. */
function api(method, path, { headers = {}, body } = {}) {
  return new Promise((resolveResponse, reject) => {
    const payload = body === undefined ? undefined : Buffer.from(JSON.stringify(body));
    const request = httpRequest(`${API_URL}${path}`, {
      method, agent: false, timeout: 30_000,
      headers: { ...headers, ...(payload ? { "content-type": "application/json", "content-length": payload.length } : {}) },
    }, (response) => {
      const chunks = [];
      let size = 0;
      response.on("data", (chunk) => {
        size += chunk.length;
        if (size > 1_048_576) request.destroy(new Error("The local API answer was too large."));
        else chunks.push(chunk);
      });
      response.on("end", () => resolveResponse({ status: response.statusCode ?? 0, headers: response.headers, text: Buffer.concat(chunks).toString("utf8") }));
      response.on("error", () => reject(new Error("The local API is unavailable.")));
    });
    request.on("timeout", () => request.destroy(new Error("The local API did not answer.")));
    request.on("error", () => reject(new Error("The local API is unavailable.")));
    request.end(payload);
  });
}

// ---- steps ----
/** Copies the reviewed migrations and Edge functions from this checkout, writes the real-data config and the keys. */
export function prepare(repoPlatform = root, stack = STACK) {
  const source = join(repoPlatform, "supabase");
  ensureKeys(stack);
  writeFileSync(join(stack, "supabase", "config.toml"), realDataConfig(readFileSync(join(source, "config.toml"), "utf8")));
  for (const folder of ["migrations", "functions"]) {
    rmSync(join(stack, "supabase", folder), { recursive: true, force: true });
    cpSync(join(source, folder), join(stack, "supabase", folder), { recursive: true, filter: (path) => !/\.(test|integration)\.mjs$/.test(path) });
  }
  writeFileSync(join(stack, "supabase", "functions", ".env"), `ALLOWED_ORIGINS=${APP_URL}\n`);
  const files = readdirSync(join(stack, "supabase", "migrations")).filter((name) => name.endsWith(".sql")).sort();
  const digest = createHash("sha256");
  for (const name of files) digest.update(name).update(readFileSync(join(stack, "supabase", "migrations", name)));
  writeFileSync(join(stack, "migrations.sha256"), `${digest.digest("hex")}  ${files.length} migrations\n`);
  return files.length;
}

/** While the demo stack runs, stores the fingerprints of its keys (the CLI defaults) for the check. */
async function recordDemoFingerprints() {
  if (!(await containers(DEMO_SUFFIX)).length) return 0;
  const result = await execute(process.execPath, [cliPath(), "--network-id", DEMO_NETWORK, "status", "--output", "json"], { cwd: root });
  if (result.code !== 0) throw new Error("Could not read the demo stack status; nothing was printed from it.");
  const hashes = keyFingerprints(parseLocalStatus(result.stdout));
  if (!hashes.length) throw new Error("The demo stack reported no keys.");
  writeFileSync(demoFile(STACK), `${JSON.stringify(hashes)}\n`);
  return hashes.length;
}
function readDemoFingerprints() {
  try {
    const hashes = JSON.parse(readFileSync(demoFile(STACK), "utf8"));
    if (Array.isArray(hashes) && hashes.length && hashes.every((hash) => /^[0-9a-f]{64}$/.test(hash))) return hashes;
  } catch { /* reported below */ }
  throw new Error("Run prepare once while the demo stack runs, so the check can compare keys.");
}

async function verifyBindings() {
  const names = await containers(SUFFIX);
  if (!names.length) throw new Error("No running real-data containers.");
  const inspected = await execute("docker", ["inspect", ...names, "--format", "{{json .NetworkSettings.Ports}}"], { cwd: root });
  if (inspected.code !== 0) throw new Error("Could not verify Docker port bindings.");
  for (const line of inspected.stdout.trim().split(/\r?\n/)) assertLoopbackPorts(parseLocalStatus(line));
  // Rule 3: Studio, the mail catcher and analytics must not run.
  if (names.some((name) => /^supabase_(studio|inbucket|mailpit|analytics|vector)_/.test(name))) throw new Error("A service that must be off is running.");
  return names.length;
}

async function start() {
  // Rule 3: one local stack at a time.
  if ((await containers(DEMO_SUFFIX)).length) throw new Error("The demo stack is running. Stop it first (pnpm db:stop).");
  if (!existsSync(join(STACK, "supabase", "config.toml"))) throw new Error("Run prepare first.");
  readKeys();
  let network = await execute("docker", ["network", "inspect", NETWORK]);
  if (network.code !== 0) {
    const created = await execute("docker", ["network", "create", "-o", "com.docker.network.bridge.host_binding_ipv4=127.0.0.1", NETWORK]);
    if (created.code !== 0) throw new Error("Could not create the loopback network.");
    network = await execute("docker", ["network", "inspect", NETWORK]);
  }
  if (JSON.parse(network.stdout)[0]?.Options?.["com.docker.network.bridge.host_binding_ipv4"] !== "127.0.0.1") throw new Error("The network must bind to 127.0.0.1.");
  await supabase(["start"], true);
  return verifyBindings();
}

/** The marker (ops_settings.real_data_marker) of the school, if any. */
const marker = () => scalar("select coalesce(string_agg(coalesce(real_data_marker,'none'),','),'') from public.ops_settings;");
const tableCount = (schema, table) => scalar(`select count(*) from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace where n.nspname=${literal(schema)} and c.relname=${literal(table)};`).then(Number);

/**
 * The setup check (7.8) with synthetic data: loopback bindings and disabled services, the stack's own keys and
 * signing key, the functions allowing only the real-data app, no demo accounts, rows or seeds, and the marker.
 */
async function check() {
  const keys = readKeys();
  const own = ownKeys(await stackStatus(), keys, readDemoFingerprints());
  let signingKey = 0;
  try { signingKey = JSON.parse((await api("GET", "/auth/v1/.well-known/jwks.json")).text).keys.some((key) => key.kid === keys.jwk.kid) ? 1 : 0; } catch { signingKey = 0; }
  // provision-teacher checks the origin before the sign-in: the app's origin gets 401 (no sign-in), the demo's 403.
  const probe = (origin) => api("POST", "/functions/v1/provision-teacher", { headers: { origin }, body: {} });
  const appOrigin = await probe(APP_URL);
  const demoOrigin = await probe("http://127.0.0.1:5175");
  const counts = {
    containers: await verifyBindings(),
    demo_accounts: Number(await scalar("select count(*) from auth.users where lower(email) like '%@example.test';")),
    demo_org_rows: Number(await scalar("select count(*) from public.orgs where id in ('11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222222');")),
    edge_app_origin: appOrigin.status === 401 ? 1 : 0,
    edge_demo_origin_refused: demoOrigin.status === 403 ? 1 : 0,
    keys_demo_matches: own.demoMatches,
    keys_own: own.own,
    marker: (await marker()) === "real-data" ? 1 : 0,
    seed_files: (await tableCount("supabase_migrations", "seed_files")) ? Number(await scalar("select count(*) from supabase_migrations.seed_files;")) : 0,
    signing_key: signingKey,
  };
  const ok = counts.demo_accounts === 0 && counts.demo_org_rows === 0 && counts.edge_app_origin === 1 && counts.edge_demo_origin_refused === 1
    && counts.keys_demo_matches === 0 && counts.keys_own === 1 && counts.marker === 1 && counts.seed_files === 0 && counts.signing_key === 1;
  for (const [key, value] of Object.entries(counts)) console.log(`check.${key} ${value}`);
  if (!ok) throw new Error("The setup check failed.");
}

// ---- the migration CLI's allow-list (D:/algth-realdata/targets.json, DATA_RULES rule 9) ----
const TARGETS = join(REAL_DATA_ROOT, "targets.json");
const HOSTED = /^https:\/\/([a-z0-9]{20})\.supabase\.co$/;
function readTargets() {
  if (!existsSync(TARGETS)) return [];
  const list = JSON.parse(readFileSync(TARGETS, "utf8"));
  if (!Array.isArray(list)) throw new Error("The target list is not valid.");
  return list;
}
/** Puts one entry by name (or removes it with null); the other entries stay. The file holds no password, only public keys. */
export function withTarget(list, name, entry) {
  return [...list.filter((item) => item?.name !== name), ...(entry ? [{ name, ...entry }] : [])];
}
const writeTargets = (list) => writeFileSync(TARGETS, `${JSON.stringify(list, null, 1)}\n`);
/** The production entry from the PROD_ URL and publishable key of the repo-root .env; every other line is ignored. */
export function productionFromEnv(text) {
  const found = new Map();
  for (const line of text.split(/\r?\n/)) {
    const match = /^PROD_VITE_SUPABASE_(URL|PUBLISHABLE_KEY)=(.*)$/.exec(line.trim());
    if (match) found.set(match[1], match[2].trim().replace(/^(['"])(.*)\1$/, "$2"));
  }
  const url = found.get("URL"), key = found.get("PUBLISHABLE_KEY");
  if (!url || !HOSTED.test(url) || !key || !/^sb_publishable_[A-Za-z0-9_-]{10,200}$/.test(key)) return null;
  return { kind: "production", url, anon_key: key, project_ref: HOSTED.exec(url)[1] };
}

/** The first write (7.8): the school's org row and its marker, together; imports and pay locks off. */
async function bootstrap() {
  await verifyBindings();
  if (!(await tableCount("public", "ops_settings"))) throw new Error("The ops_settings migration is not installed.");
  if ((await marker()) === "real-data" && Number(await scalar("select count(*) from public.orgs;")) === 1) { console.log("bootstrap.already 1"); return; }
  const sql = `select set_config('algth.marker', 'real-data', true), set_config('algth.org_name', ${literal(ORG_NAME)}, true);\n`
    + readFileSync(join(root, "supabase", "bootstrap", "school.sql"), "utf8");
  const result = await psql(sql, true);
  if (result.code !== 0) throw new Error(sqlMessage(result.stderr, "The bootstrap step failed; nothing was printed from it."));
  console.log(`bootstrap.marker ${(await marker()) === "real-data" ? 1 : 0}`);
  await registerStack();
}

/** The real-data DB on the migration CLI's allow-list: its loopback URL and this stack's own publishable key. */
async function registerStack() {
  const status = await stackStatus();
  const key = status.PUBLISHABLE_KEY || status.ANON_KEY;
  if (safeLocalUrl(status.API_URL) !== API_URL || typeof key !== "string" || key.length < 20) throw new Error("The stack reported no usable public key.");
  writeTargets(withTarget(readTargets(), "real-data", { kind: "real-data", url: API_URL, anon_key: key }));
  console.log("targets.real_data 1");
}

function askHidden(question) {
  return new Promise((resolveAnswer, reject) => {
    const input = process.stdin;
    let value = "";
    const done = (error) => {
      input.setRawMode(false);
      input.pause();
      input.off("data", onData);
      process.stdout.write("\n");
      if (error) reject(error); else resolveAnswer(value);
    };
    const onData = (chunk) => {
      for (const char of String(chunk)) {
        if (char === "\u0003") return done(new StackError("Cancelled; nothing changed."));
        if (char === "\r" || char === "\n") return done();
        if (char === "\b" || char === "\u007f") value = value.slice(0, -1);
        else value += char;
      }
    };
    process.stdout.write(question);
    input.setRawMode(true);
    input.setEncoding("utf8");
    input.on("data", onData);
    input.resume();
  });
}

/** The Owner's admin login on the real-data DB: asked at the terminal, kept in memory, never printed or stored. */
async function admin() {
  if (!process.stdin.isTTY || !process.stdout.isTTY) throw new Error("The admin step needs the Owner at a terminal.");
  await verifyBindings();
  if ((await marker()) !== "real-data") throw new Error("Run bootstrap first.");
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  let email, name;
  try {
    email = (await prompt.question("Admin email: ")).trim().toLowerCase();
    name = (await prompt.question("Display name: ")).normalize("NFC").trim();
  } finally {
    prompt.close();
  }
  if (!EMAIL.test(email) || email.endsWith(".test") || email.endsWith(".invalid")) throw new Error("That email is not valid; nothing changed.");
  if (!DISPLAY_NAME.test(name)) throw new Error("That display name is not valid; nothing changed.");
  const password = await askHidden("Password (16 to 72 characters): ");
  if (password !== await askHidden("Password again: ")) throw new Error("The passwords differ; nothing changed.");
  if (!passwordOk(password, email)) throw new Error("Use 16 to 72 characters that do not contain the email name; nothing changed.");
  const status = await stackStatus();
  const serviceKey = status.SERVICE_ROLE_KEY || status.SECRET_KEY;
  if (typeof serviceKey !== "string" || !serviceKey) throw new Error("The stack reported no service key.");
  const auth = { apikey: serviceKey, authorization: `Bearer ${serviceKey}` };
  const created = await api("POST", "/auth/v1/admin/users", { headers: auth, body: { email, password, email_confirm: true } });
  if (created.status === 422) throw new Error("An account with this email exists; nothing changed.");
  let id;
  try { id = JSON.parse(created.text).id; } catch { id = undefined; }
  if (![200, 201].includes(created.status) || !/^[0-9a-f-]{36}$/.test(id ?? "")) throw new Error("The Auth step failed; nothing was printed from it.");
  const sql = `select set_config('algth.admin_user', ${literal(id)}, true), set_config('algth.admin_name', ${literal(name)}, true);\n`
    + readFileSync(join(root, "supabase", "bootstrap", "admin.sql"), "utf8");
  const result = await psql(sql, true);
  if (result.code !== 0) {
    // Take the new login away again, so a retry starts clean.
    await api("DELETE", `/auth/v1/admin/users/${id}`, { headers: auth }).catch(() => undefined);
    throw new Error(`${sqlMessage(result.stderr, "The admin step failed")}; the new login was removed.`);
  }
  console.log("admin.created 1");
}

/** The web app on 127.0.0.1:5190 against the real-data API. For the Owner and the named admin only; agents never open it. */
async function app() {
  await verifyBindings();
  const status = await stackStatus();
  if (safeLocalUrl(status.API_URL) !== API_URL) throw new Error("The stack API is not on its real-data port.");
  const publicKey = status.PUBLISHABLE_KEY || status.ANON_KEY;
  if (typeof publicKey !== "string" || !publicKey) throw new Error("The stack reported no public key.");
  const web = join(root, "apps", "web");
  const manifest = createRequire(join(web, "package.json")).resolve("vite/package.json");
  const vite = join(dirname(manifest), JSON.parse(readFileSync(manifest, "utf8")).bin.vite);
  // Process variables win over apps/web/.env.local (the demo settings) in vite.config.ts.
  const child = spawn(process.execPath, [vite, "--host", "127.0.0.1", "--port", "5190", "--strictPort"], {
    cwd: web, windowsHide: true, stdio: ["ignore", "pipe", "pipe"],
    env: { ...env, VITE_SUPABASE_URL: API_URL, VITE_SUPABASE_PUBLISHABLE_KEY: publicKey },
  });
  let ready = false;
  child.stdout.on("data", (chunk) => {
    if (!ready && /ready in/i.test(String(chunk))) { ready = true; console.log(`app.url ${APP_URL}`); }
  });
  child.stderr.on("data", () => undefined);
  const code = await new Promise((resolveExit) => child.on("close", resolveExit));
  if (!ready || code !== 0) throw new Error("The real-data app stopped.");
}

/** pg_dump into D:/algth-realdata/backups with its SHA-256 (rule 29); the dump never goes anywhere else. */
export async function dumpLocal(io = { docker: runDocker, folder: join(REAL_DATA_ROOT, "backups"), now: () => Date.now() }) {
  mkdirSync(io.folder, { recursive: true });
  const target = join(io.folder, dumpName("", io.now()));
  if (existsSync(target) || existsSync(`${target}.partial`)) throw new StackError("A dump of this second exists; run it again.");
  const container = `supabase_db${SUFFIX}`;
  const result = await io.docker(["exec", container, "pg_dump", "-U", "postgres", "-d", "postgres", "-Fc"]);
  if (result.code !== 0 || !result.bytes.length) throw new StackError("pg_dump failed; nothing was written.");
  console.log(`dump.bytes ${result.bytes.length}`);
  console.log(`dump.entries ${await storeDump(io.docker, container, target, result.bytes)}`);
}

/** The hosted project ref of the repo-root .env's PROD_ or TEST_ URL, or null; every other line is ignored. */
export function hostedRefFromEnv(text, prefix) {
  for (const line of text.split(/\r?\n/)) {
    const match = /^(PROD|TEST)_VITE_SUPABASE_URL=(.*)$/.exec(line.trim());
    if (!match || match[1] !== prefix) continue;
    const hosted = HOSTED.exec(match[2].trim().replace(/^(['"])(.*)\1$/, "$2"));
    return hosted ? hosted[1] : null;
  }
  return null;
}
/** The session pooler host as the dashboard shows it under Connect: aws-N-<region>.pooler.supabase.com. */
export const POOLER_HOST = /^aws-[0-9]+-[a-z0-9-]+\.pooler\.supabase\.com$/;

/**
 * A failure whose message this launcher wrote itself: fixed words, no key, URL or row value, so it is printed as it is
 * (Claude 30 Sep 05:07 P3: the general filter below dropped half of dump-production's messages). Anything else goes
 * through that filter.
 */
export class StackError extends Error {}

/** What the launcher prints for a failure: its own message, a plain message the filter allows, or a fixed line. */
export function failureText(error) {
  if (error instanceof StackError) return error.message;
  // Fixed messages only: CLI output can hold keys and is never passed through.
  return error instanceof Error && /^[A-Z][A-Za-z0-9 ;:()'.,/-]{0,160}$/.test(error.message) ? error.message : "The real-data stack step failed.";
}

/**
 * The local database container a hosted dump runs pg_dump in (the same Postgres major version as hosted). A
 * production dump (real data) runs only in the real-data stack's, and never while any demo container runs (rule 21;
 * Claude 30 Sep 07:10 P2 #2): the demo stack is shared and is no place for real data. A TEST dump (synthetic data)
 * runs only in the demo stack's, and never while any real-data container runs (Claude 30 Sep 06:21 docs P3).
 */
export function pickDbContainer(names, kind) {
  const realData = `supabase_db${SUFFIX}`, demo = `supabase_db${DEMO_SUFFIX}`;
  if (kind === "test") {
    if (names.some((name) => name.includes(PROJECT_ID))) throw new StackError("Stop the real-data stack first: a TEST dump runs only in the demo stack's container.");
    if (!names.includes(demo)) throw new StackError("Start the demo stack first: a TEST dump runs in its database container.");
    return demo;
  }
  if (names.some((name) => name.endsWith(DEMO_SUFFIX))) throw new StackError("Stop the demo stack first (pnpm db:stop): a production dump runs only in the real-data stack's container.");
  if (!names.includes(realData)) throw new StackError("Start the real-data stack first: a production dump runs in its database container.");
  return realData;
}

async function runningDbContainer(kind) {
  const names = await new Promise((resolveNames, reject) => {
    const chunks = [];
    const child = spawn("docker", ["ps", "--format", "{{.Names}}"], { env, windowsHide: true });
    child.stdout.on("data", (chunk) => chunks.push(chunk));
    child.on("error", reject);
    child.on("close", () => resolveNames(Buffer.concat(chunks).toString("utf8").split(/\r?\n/).map((name) => name.trim()).filter(Boolean)));
  });
  return pickDbContainer(names, kind);
}

/**
 * A dump's file name, to the second in Bangkok time: rule 29 wants a dump before every import step, and steps can
 * follow each other within a minute.
 */
export const dumpName = (prefix, now) => `${prefix}${new Date(now + 7 * 3_600_000).toISOString().replace(/[-:]/g, "").slice(0, 15)}.dump`;

/**
 * Reads a written dump back in the database container (Claude 30 Sep 05:07 P3): a dump that cannot be read is no
 * backup. pg_restore --list reads the header and table of contents, then pg_restore -f /dev/null reads the whole
 * archive, data included, so a dump cut short in its data fails too (Claude 08:22 P3); both need exit 0. The file goes
 * in on stdin, so no copy of it is ever left in a container (07:10 P2 #2). Returns the number of archive entries; the
 * listing itself is never printed.
 */
export const UNUSABLE = "pg_restore could not read the dump, so it was set aside as .unusable; do not rely on it.";
export async function checkDump(docker, container, file) {
  const listed = await docker(["exec", "-i", container, "pg_restore", "--list"], {}, file);
  const entries = listed.bytes.toString("utf8").split(/\r?\n/).filter((line) => /^\d+;/.test(line)).length;
  if (listed.code !== 0 || entries === 0) throw new StackError(UNUSABLE);
  if ((await docker(["exec", "-i", container, "pg_restore", "-f", "/dev/null"], {}, file)).code !== 0) throw new StackError(UNUSABLE);
  return entries;
}

/**
 * Keeps a finished dump (Claude 30 Sep 08:22 P3): written first as <name>.partial and read back in full, and only then
 * renamed to <name> beside its .sha256. One that fails the read-back becomes <name>.unusable with no .sha256, and an
 * interrupted run (Ctrl-C, a docker hang) leaves only a .partial: never a .dump with a checksum that was not read back.
 */
export async function storeDump(docker, container, target, bytes) {
  const partial = `${target}.partial`;
  writeFileSync(partial, bytes, { flag: "wx" });
  let entries;
  try {
    entries = await checkDump(docker, container, partial);
  } catch (error) {
    try { renameSync(partial, `${target}.unusable`); } catch { /* the message still says so */ }
    throw error;
  }
  renameSync(partial, target);
  writeFileSync(`${target}.sha256`, `${createHash("sha256").update(bytes).digest("hex")}  ${basename(target)}\n`, { flag: "wx" });
  return entries;
}

/** Where the project's CA certificate is copied inside the container for one dump; removed afterwards. */
export const CA_IN_CONTAINER = "/tmp/algth-hosted-ca.crt";
/**
 * Auth tables whose rows a rollback does not need (sign-in sessions, refresh and one-time tokens, flow state, MFA
 * challenges): their structure is dumped, their data is not (Claude 05:07 P3 hardening).
 */
export const DUMP_EXCLUDED_DATA = ["auth.refresh_tokens", "auth.sessions", "auth.flow_state", "auth.one_time_tokens", "auth.mfa_challenges",
  // mfa_amr_claims rows point at sessions, whose rows are excluded (a restore would break that key); the OAuth and
  // passkey tables hold short-lived state only (Claude 30 Sep 07:10 P3). A name with no table is simply skipped.
  "auth.mfa_amr_claims", "auth.oauth_authorizations", "auth.oauth_client_states", "auth.webauthn_challenges",
  // saml_relay_states rows point at flow_state, whose rows are excluded (Claude 08:22 P3).
  "auth.saml_relay_states"];
const PEM_CERTIFICATES = /^(?:-----BEGIN CERTIFICATE-----\r?\n[A-Za-z0-9+/=\r\n]{64,}-----END CERTIFICATE-----\s*)+$/;

/**
 * The docker exec that runs pg_dump against the session pooler (Claude 05:07 P2 #2). TLS is verify-full against the
 * project's CA certificate, so a host with any other certificate never receives the password, and the server must
 * prove the password with SCRAM. Only variable names are in the arguments: the password and these settings travel in
 * the docker CLI's environment.
 */
export function pgDumpInvocation({ container, poolerHost, ref }) {
  if (!/^supabase_db_[a-z0-9-]+$/.test(container ?? "") || !POOLER_HOST.test(poolerHost ?? "") || !/^[a-z0-9]{20}$/.test(ref ?? ""))
    throw new StackError("The dump settings are not valid; nothing was dumped.");
  return {
    args: ["exec", "-i", "-e", "PGPASSWORD", "-e", "PGSSLMODE", "-e", "PGSSLROOTCERT", "-e", "PGREQUIREAUTH", container, "pg_dump",
      "-h", poolerHost, "-p", "5432", "-U", `postgres.${ref}`, "-d", "postgres", "-Fc", ...DUMP_EXCLUDED_DATA.map((table) => `--exclude-table-data=${table}`)],
    env: { PGSSLMODE: "verify-full", PGSSLROOTCERT: CA_IN_CONTAINER, PGREQUIREAUTH: "scram-sha-256" },
  };
}

/**
 * Runs docker with the given extra environment and collects its standard output; its messages are dropped. With
 * `inputFile`, that file is streamed to its standard input (the dump read-back). `program` is for tests only.
 */
export function runDocker(args, extraEnv = {}, inputFile = undefined, program = "docker") {
  return new Promise((resolveRun, reject) => {
    const chunks = [];
    const child = spawn(program, args, { env: { ...env, ...extraEnv }, windowsHide: true });
    if (inputFile !== undefined) {
      child.stdin.on("error", () => undefined);   // pg_restore may stop reading early; its exit code tells
      const input = createReadStream(inputFile);
      input.on("error", (error) => { child.kill(); reject(error); });
      input.pipe(child.stdin);
    } else child.stdin.end();
    child.stdout.on("data", (chunk) => chunks.push(chunk));
    child.stderr.resume();   // pg_dump's messages may name objects; they are dropped, never printed
    child.on("error", reject);
    child.on("close", (code) => resolveRun({ code, bytes: Buffer.concat(chunks) }));
  });
}

export const DUMP_USAGE = "Usage: node scripts/real-data-stack.mjs dump-production --pooler-host <host> --ca-cert <file> [--target test]; nothing was dumped.";
/**
 * dump-production's options, read strictly (Claude 30 Sep 09:59 P3 #8): `--name value` and `--name=value` alike, each
 * at most once, and nothing else. An unknown flag, a missing value, a repeat or a stray word is the usage error, so
 * `--target=test` can never run as production.
 */
export function dumpOptions(args) {
  let parsed;
  try {
    parsed = parseArgs({ args, strict: true, allowPositionals: false, tokens: true,
      options: { target: { type: "string" }, "pooler-host": { type: "string" }, "ca-cert": { type: "string" } } });
  } catch {
    throw new StackError(DUMP_USAGE);
  }
  const names = parsed.tokens.filter((token) => token.kind === "option").map((token) => token.name);
  if (new Set(names).size !== names.length) throw new StackError(DUMP_USAGE);
  return parsed.values;
}

/** The terminal, files and docker as dumpHosted uses them; tests pass their own. */
const HOST_IO = {
  isTTY: () => Boolean(process.stdin.isTTY),
  question: async (text) => {
    const lines = createInterface({ input: process.stdin, output: process.stdout });
    try { return await lines.question(text); } finally { lines.close(); }
  },
  hidden: (text) => askHidden(text),
  repoEnv: () => { const file = join(root, "..", ".env"); return existsSync(file) ? readFileSync(file, "utf8") : ""; },
  container: (kind) => runningDbContainer(kind),
  docker: runDocker,
  folder: (kind) => kind === "production" ? join(REAL_DATA_ROOT, "backups") : join(tmpdir(), "algth-test-dumps"),
  now: () => Date.now(),
};

/**
 * Rule 29, plan 8.4 step 4 and section 9 (Claude 30 Sep 03:13 R14 P2 #4): a dump of production before every load
 * step. The Owner runs it in a plain terminal after allowing their address under Network restrictions (8.1), retypes
 * the project ref, and types the database password with echo off: never an argument, a file or this process's own
 * environment. pg_dump runs in a local Supabase database container against the session pooler, with TLS verified
 * against the project's CA certificate (`--ca-cert`, downloaded once from the dashboard; Claude 05:07 P2 #2); the
 * password reaches it only through the docker CLI's environment (-e PGPASSWORD, no value on the command line). The
 * dump and its .sha256 go to D:/algth-realdata/backups. `--target test` dumps the TEST project (synthetic data) to the
 * system temp folder instead, to rehearse the command.
 */
export async function dumpHosted(args, io = HOST_IO) {
  const options = dumpOptions(args);
  const kind = options.target ?? "production";
  if (kind !== "production" && kind !== "test") throw new StackError("--target is production or test.");
  const poolerHost = options["pooler-host"];
  if (!POOLER_HOST.test(poolerHost ?? "")) throw new StackError("Give --pooler-host as the dashboard shows it under Connect, Session pooler.");
  const caCert = options["ca-cert"] ? resolve(options["ca-cert"]) : undefined;
  const pem = caCert && existsSync(caCert) && statSync(caCert).isFile() ? readFileSync(caCert, "utf8") : "";
  if (!PEM_CERTIFICATES.test(pem))
    throw new StackError("Give --ca-cert: the project's CA certificate file from the dashboard (Database settings, SSL); nothing was dumped.");
  // The container first, so a wrong stack is refused before any password is asked for (Claude 08:22 P3).
  const container = await io.container(kind);
  if (!io.isTTY()) throw new StackError("dump-production needs the Owner at an interactive terminal.");
  const ref = hostedRefFromEnv(io.repoEnv(), kind === "production" ? "PROD" : "TEST");
  if (!ref) throw new StackError(`The .env has no valid ${kind === "production" ? "PROD_" : "TEST_"}VITE_SUPABASE_URL.`);
  const typed = (await io.question(`Type the ${kind} project ref to confirm: `)).trim();
  if (typed !== ref) throw new StackError("The project ref does not match; nothing was dumped.");
  const password = await io.hidden("Database password (not shown): ");
  if (!password) throw new StackError("No password; nothing was dumped.");
  const invocation = pgDumpInvocation({ container, poolerHost, ref });
  const folder = io.folder(kind);
  mkdirSync(folder, { recursive: true });
  const name = dumpName(`${kind}-`, io.now());
  const target = join(folder, name);
  if (existsSync(target) || existsSync(`${target}.partial`)) throw new StackError("A dump of this second exists; run it again.");
  if ((await io.docker(["cp", caCert, `${container}:${CA_IN_CONTAINER}`])).code !== 0)
    throw new StackError("The CA certificate could not be copied into the database container; nothing was dumped.");
  let result;
  try {
    result = await io.docker(invocation.args, { PGPASSWORD: password, ...invocation.env });
  } finally {
    await io.docker(["exec", container, "rm", "-f", CA_IN_CONTAINER]).catch(() => undefined);
  }
  if (result.code !== 0 || !result.bytes.length)
    throw new StackError("pg_dump failed (check the pooler host, the CA certificate, the password and Network restrictions); nothing was written.");
  console.log(`dump.bytes ${result.bytes.length}`);
  console.log(`dump.entries ${await storeDump(io.docker, container, target, result.bytes)}`);
}

export async function main(action) {
  if (resolve(STACK).replaceAll("\\", "/").toLowerCase() !== "d:/algth-realdata/stack") throw new Error("Unexpected stack folder.");
  if (action === "prepare") {
    console.log(`prepare.migrations ${prepare()}`);
    console.log(`prepare.demo_fingerprints ${await recordDemoFingerprints()}`);
    return;
  }
  if (action === "start") { console.log(`start.containers ${await start()}`); return; }
  if (action === "status") { console.log(`status.api ${safeLocalUrl((await stackStatus()).API_URL) === API_URL ? 1 : 0}`); return; }
  if (action === "migrate") { await supabase(["migration", "up", "--local"]); console.log("migrate.ok 1"); return; }
  if (action === "check") return check();
  if (action === "bootstrap") return bootstrap();
  if (action === "allow-production") {
    // Monday load only (8.4): the Owner adds production from the repo-root .env; the CLI still refuses it before the
    // day before go-live and asks for the typed project ref.
    const repoEnv = join(root, "..", ".env");
    const entry = productionFromEnv(existsSync(repoEnv) ? readFileSync(repoEnv, "utf8") : "");
    if (!entry) throw new Error("The .env has no valid PROD_ URL and publishable key.");
    writeTargets(withTarget(readTargets(), "production", entry));
    console.log("targets.production 1");
    return;
  }
  if (action === "forbid-production") { writeTargets(withTarget(readTargets(), "production", null)); console.log("targets.production 0"); return; }
  if (action === "admin") return admin();
  if (action === "app") return app();
  if (action === "dump") return dumpLocal();
  if (action === "dump-production") return dumpHosted(process.argv.slice(3));
  if (action === "stop") { await supabase(["stop"]); console.log("stop.ok 1"); return; }
  if (action === "rebuild") {
    // Rule 33: rebuilt empty before the first real load (and plan RD2: from an empty rebuild). A dump comes first,
    // and the Owner types the confirmation; seeds are off, so the database comes back with migrations only.
    if (!process.stdin.isTTY) throw new Error("Rebuild needs the Owner at a terminal.");
    await dumpLocal();
    process.stdout.write("Type REBUILD to empty the real-data database: ");
    const typed = await new Promise((resolveLine) => process.stdin.once("data", (chunk) => resolveLine(String(chunk).trim())));
    process.stdin.pause();
    if (typed !== "REBUILD") throw new Error("Not confirmed; nothing changed.");
    await supabase(["db", "reset", "--local", "--yes"], true);
    await verifyBindings();
    console.log("rebuild.ok 1");
    return;
  }
  throw new Error("Usage: node scripts/real-data-stack.mjs prepare|start|status|migrate|check|bootstrap|admin|app|dump|dump-production|stop|rebuild|allow-production|forbid-production");
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  main(process.argv[2]).catch((error) => {
    console.error(failureText(error));
    process.exitCode = 1;
  });
}
