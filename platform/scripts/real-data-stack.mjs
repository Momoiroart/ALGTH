// Real-data stack launcher (Relief R2; MIGRATION_PLAN 7.8, DATA_RULES rules 2, 3, 21, 25, 29, 33).
// The private local Supabase stack for dry runs lives entirely under D:/algth-realdata/stack: its own project id
// (algth-realdata), ports (5532x), Docker network and signing keys; Studio, the mail catcher, analytics and seeding
// are off; every start goes through the loopback boundary and is checked for 127.0.0.1 bindings. Only reviewed
// migrations and Edge functions are copied in (prepare). It prints fixed text and counts only, never a key, a URL
// with credentials or a row value. Usage:
//   node scripts/real-data-stack.mjs prepare|start|status|migrate|check|dump|stop|rebuild
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { delimiter, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { assertLoopbackPorts, parseLocalStatus, safeLocalUrl } from "./local-config.mjs";
import { withLoopbackDockerEnv } from "./docker-loopback.mjs";

export const PROJECT_ID = "algth-realdata";
export const SUFFIX = `_${PROJECT_ID}`;
export const NETWORK = `${PROJECT_ID}-local`;
export const REAL_DATA_ROOT = "D:/algth-realdata";
export const STACK = join(REAL_DATA_ROOT, "stack");
const DEMO_SUFFIX = "_algorithmics-thailand";
// Each demo port moves to its own real-data port, so both configurations can never bind the same one.
export const PORTS = { 54321: 55321, 54322: 55322, 54320: 55320, 54329: 55329, 54323: 55323, 54324: 55324, 54327: 55327, 8083: 8093 };
// Sections switched off (rule 3), and the site the real-data app is served from.
const OFF = ["studio", "local_smtp", "analytics", "db.seed", "db.pooler"];
export const APP_URL = "http://127.0.0.1:5190";

/**
 * The real-data config from the demo config: project id, ports, the services rule 3 turns off, no seed files, and
 * Auth pointed at the real-data app. Refuses a demo config it does not recognize, so a changed template stops here.
 */
export function realDataConfig(demo) {
  let section = "", seenOff = new Set(), seenPorts = new Set();
  const lines = demo.replace(/\r\n/g, "\n").split("\n").map((line) => {
    const header = /^\[([a-z_.0-9]+)\]\s*$/.exec(line);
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
    return line;
  });
  const missing = OFF.filter((name) => !seenOff.has(name));
  if (missing.length || !lines.includes(`project_id = "${PROJECT_ID}"`) || seenPorts.size !== Object.keys(PORTS).length)
    throw new Error("The demo config changed; review the real-data transform first.");
  return lines.join("\n");
}

// ---- process helpers (fixed text only; CLI output is never printed, only its exit code) ----
const root = fileURLToPath(new URL("..", import.meta.url));
const env = { ...process.env, SUPABASE_TELEMETRY_DISABLED: "1" };
if (process.platform === "win32") {
  const docker = join(env.ProgramFiles ?? "C:\\Program Files", "Docker", "Docker", "resources", "bin");
  if (existsSync(join(docker, "docker.exe"))) env.PATH = `${docker}${delimiter}${env.PATH ?? ""}`;
}
function execute(file, args, childEnv = env, input) {
  return new Promise((resolveRun, reject) => {
    const child = spawn(file, args, { cwd: STACK, env: childEnv, windowsHide: true, stdio: [input === undefined ? "ignore" : "pipe", "pipe", "pipe"] });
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
async function supabase(args, loopback = false) {
  const run = (childEnv) => execute(process.execPath, [cliPath(), "--workdir", STACK, "--network-id", NETWORK, ...args], childEnv);
  const result = loopback ? await withLoopbackDockerEnv(env, run, SUFFIX) : await run(env);
  if (result.code !== 0) throw new Error(`The Supabase CLI step failed (${args[0]}); nothing was printed from it.`);
  return result;
}
const psql = (sql) => execute("docker", ["exec", "-i", `supabase_db${SUFFIX}`, "psql", "-U", "postgres", "-d", "postgres", "-X", "-qAt", "-v", "ON_ERROR_STOP=1"], env, sql);
async function scalar(sql) {
  const result = await psql(sql);
  if (result.code !== 0) throw new Error("A database check failed; nothing was printed from it.");
  return result.stdout.trim();
}
async function containers(suffix) {
  const list = await execute("docker", ["ps", "--format", "{{.Names}}"]);
  if (list.code !== 0) throw new Error("Docker is unavailable.");
  return list.stdout.split(/\r?\n/).filter((name) => name.startsWith("supabase_") && name.endsWith(suffix));
}

// ---- steps ----
/** Copies the reviewed migrations and Edge functions from this checkout and writes the real-data config. */
export function prepare(repoPlatform = root, stack = STACK) {
  const source = join(repoPlatform, "supabase");
  mkdirSync(join(stack, "supabase"), { recursive: true });
  writeFileSync(join(stack, "supabase", "config.toml"), realDataConfig(readFileSync(join(source, "config.toml"), "utf8")));
  for (const folder of ["migrations", "functions"]) {
    rmSync(join(stack, "supabase", folder), { recursive: true, force: true });
    cpSync(join(source, folder), join(stack, "supabase", folder), { recursive: true, filter: (path) => !/\.(test|integration)\.mjs$/.test(path) });
  }
  const files = readdirSync(join(stack, "supabase", "migrations")).filter((name) => name.endsWith(".sql")).sort();
  const digest = createHash("sha256");
  for (const name of files) digest.update(name).update(readFileSync(join(stack, "supabase", "migrations", name)));
  writeFileSync(join(stack, "migrations.sha256"), `${digest.digest("hex")}  ${files.length} migrations\n`);
  return files.length;
}

async function verifyBindings() {
  const names = await containers(SUFFIX);
  if (!names.length) throw new Error("No running real-data containers.");
  const inspected = await execute("docker", ["inspect", ...names, "--format", "{{json .NetworkSettings.Ports}}"]);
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

/**
 * The setup check (7.8) with synthetic data: loopback bindings and disabled services, no demo accounts or rows,
 * the marker, and that the demo tooling would refuse this database (it carries the marker, on a non-demo port).
 */
async function check() {
  const counts = {
    containers: await verifyBindings(),
    demo_accounts: Number(await scalar("select count(*) from auth.users where lower(email) like '%@example.test';")),
    demo_org_rows: Number(await scalar("select count(*) from public.orgs where id in ('11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222222');")),
    marker: (await marker()) === "real-data" ? 1 : 0,
    seed_files: Number(await scalar("select count(*) from supabase_migrations.schema_migrations where name like 'seed%';")),
  };
  const ok = counts.demo_accounts === 0 && counts.demo_org_rows === 0 && counts.marker === 1 && counts.seed_files === 0;
  for (const [key, value] of Object.entries(counts)) console.log(`check.${key} ${value}`);
  if (!ok) throw new Error("The setup check failed.");
}

/** pg_dump into D:/algth-realdata/backups with its SHA-256 (rule 29); the dump never goes anywhere else. */
async function dump() {
  const folder = join(REAL_DATA_ROOT, "backups");
  mkdirSync(folder, { recursive: true });
  const name = `${new Date(Date.now() + 7 * 3_600_000).toISOString().replace(/[-:]/g, "").slice(0, 13)}.dump`;
  const target = join(folder, name);
  if (existsSync(target)) throw new Error("A dump of this minute exists.");
  const result = await new Promise((resolveRun, reject) => {
    const chunks = [];
    const child = spawn("docker", ["exec", `supabase_db${SUFFIX}`, "pg_dump", "-U", "postgres", "-d", "postgres", "-Fc"], { env, windowsHide: true });
    child.stdout.on("data", (chunk) => chunks.push(chunk));
    child.on("error", reject);
    child.on("close", (code) => resolveRun({ code, bytes: Buffer.concat(chunks) }));
  });
  if (result.code !== 0 || !result.bytes.length) throw new Error("pg_dump failed; nothing was written.");
  writeFileSync(target, result.bytes, { flag: "wx" });
  writeFileSync(`${target}.sha256`, `${createHash("sha256").update(result.bytes).digest("hex")}  ${name}\n`, { flag: "wx" });
  console.log(`dump.bytes ${result.bytes.length}`);
}

export async function main(action) {
  if (resolve(STACK).replaceAll("\\", "/").toLowerCase() !== "d:/algth-realdata/stack") throw new Error("Unexpected stack folder.");
  if (action === "prepare") { console.log(`prepare.migrations ${prepare()}`); return; }
  if (action === "start") { console.log(`start.containers ${await start()}`); return; }
  if (action === "status") { console.log(`status.api ${safeLocalUrl(parseLocalStatus((await supabase(["status", "--output", "json"])).stdout).API_URL) === "http://127.0.0.1:55321" ? 1 : 0}`); return; }
  if (action === "migrate") { await supabase(["migration", "up", "--local"]); console.log("migrate.ok 1"); return; }
  if (action === "check") return check();
  if (action === "dump") return dump();
  if (action === "stop") { await supabase(["stop"]); console.log("stop.ok 1"); return; }
  if (action === "rebuild") {
    // Rule 33: rebuilt empty before the first real load (and plan RD2: from an empty rebuild). A dump comes first,
    // and the Owner types the confirmation; seeds are off, so the database comes back with migrations only.
    if (!process.stdin.isTTY) throw new Error("rebuild needs the Owner at a terminal.");
    await dump();
    process.stdout.write("Type REBUILD to empty the real-data database: ");
    const typed = await new Promise((resolveLine) => process.stdin.once("data", (chunk) => resolveLine(String(chunk).trim())));
    process.stdin.pause();
    if (typed !== "REBUILD") throw new Error("Not confirmed; nothing changed.");
    await supabase(["db", "reset", "--local", "--yes"], true);
    await verifyBindings();
    console.log("rebuild.ok 1");
    return;
  }
  throw new Error("Usage: node scripts/real-data-stack.mjs prepare|start|status|migrate|check|dump|stop|rebuild");
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  main(process.argv[2]).catch((error) => {
    // Fixed messages only: CLI output can hold keys and is never passed through.
    console.error(error instanceof Error && /^[A-Z][A-Za-z0-9 ;:()'.,/-]{0,160}$/.test(error.message) ? error.message : "The real-data stack step failed.");
    process.exitCode = 1;
  });
}
