import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, delimiter } from "node:path";
import { fileURLToPath } from "node:url";
import { assertLoopbackPorts, parseLocalStatus, safeLocalUrl } from "./local-config.mjs";
import { withLoopbackDockerEnv } from "./docker-loopback.mjs";
import { assertDemoStartAllowed, assertDemoTarget, supabaseCliArgs, supabaseCliEnv } from "./demo-target.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const require = createRequire(import.meta.url);
const manifestPath = require.resolve("supabase/package.json");
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const cli = join(dirname(manifestPath), manifest.bin.supabase);
const network = "algorithmics-thailand-local";
const localDirectory = join(root, ".local");
mkdirSync(localDirectory, { recursive: true });

// No SUPABASE_ variable reaches the CLI, and every call names the workdir: its target comes only from
// supabase/config.toml, the file assertDemoTarget reads (DATA_RULES rules 3 and 9).
const env = supabaseCliEnv(process.env);
if (process.platform === "win32") {
  const dockerDirectory = join(
    env.ProgramFiles ?? "C:\\Program Files",
    "Docker",
    "Docker",
    "resources",
    "bin",
  );
  if (existsSync(join(dockerDirectory, "docker.exe")))
    env.PATH = `${dockerDirectory}${delimiter}${env.PATH ?? ""}`;
}

function execute(file, args, processEnvironment = env) {
  return new Promise((resolve, reject) => {
    const child = spawn(file, args, {
      cwd: root,
      env: processEnvironment,
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
      if (process.env.ALGO_DOCKER_TRACE === "1") writeFileSync(join(localDirectory, "running.log"), redact(stderr));
    });
    child.on("error", reject);
    child.on("close", (code) => resolve({ code, stdout, stderr }));
  });
}

function redact(output) {
  return output
    .replace(/\u001b\[[0-9;]*m/g, "")
    .split(/\r?\n/)
    .map((line) =>
      /secret|api.?key|anon.?key|publishable|service.role|jwt|password|token|postgres(?:ql)?:\/\//i.test(
        line,
      )
        ? "[Credential output omitted]"
        : line.replace(
            /sb_(?:secret|publishable)_[\w-]+|eyJ[\w-]+\.[\w-]+\.[\w-]+/g,
            "[REDACTED]",
          ),
    )
    .join("\n");
}

async function supabase(args, action) {
  // Reset recreates the database container: it must inherit the SAME network
  // as start, otherwise Storage/Auth lose DNS access to Postgres.
  const run = (childEnv) => execute(process.execPath, [cli, ...supabaseCliArgs(["--network-id", network, ...args])], childEnv);
  // Docker Desktop can ignore a bridge's default bind address. Set it in each
  // project container's creation request, without modifying Desktop settings.
  const result = action === "start" || action === "reset"
    ? await withLoopbackDockerEnv(env, run)
    : await run(env);
  const safeLog = redact(`${result.stdout}\n${result.stderr}`);
  writeFileSync(join(localDirectory, `${action}.log`), safeLog);
  if (result.code !== 0) {
    console.error(safeLog.slice(-12_000));
    throw new Error(
      `Local Supabase ${action} failed. See .local/${action}.log.`,
    );
  }
  return result;
}

async function ensureLoopbackNetwork() {
  let result = await execute("docker", ["network", "inspect", network]);
  if (result.code !== 0) {
    result = await execute("docker", [
      "network",
      "create",
      "-o",
      "com.docker.network.bridge.host_binding_ipv4=127.0.0.1",
      network,
    ]);
    if (result.code !== 0)
      throw new Error(
        "Docker is unavailable. Start Docker Desktop with Linux containers.",
      );
    result = await execute("docker", ["network", "inspect", network]);
  }
  const info = JSON.parse(result.stdout)[0];
  if (
    info?.Options?.["com.docker.network.bridge.host_binding_ipv4"] !==
    "127.0.0.1"
  ) {
    throw new Error(
      `Network ${network} must bind published ports to 127.0.0.1.`,
    );
  }
}

async function status() {
  // Status contains private keys; parse in memory and never log the raw result.
  const result = await execute(process.execPath, [
    cli,
    ...supabaseCliArgs(["--network-id", network, "status", "--output", "json"]),
  ]);
  if (result.code !== 0)
    throw new Error("Local Supabase is not running. Run pnpm db:start.");
  return parseLocalStatus(result.stdout);
}

async function verifyLoopbackBindings() {
  const list = await execute('docker', ['ps', '--filter', 'name=algorithmics-thailand', '--format', '{{.Names}}']);
  const names = list.stdout.trim().split(/\r?\n/).filter(name => name.startsWith('supabase_') && name.endsWith('_algorithmics-thailand'));
  if (list.code !== 0 || names.length === 0) throw new Error('No running local project containers found.');
  const inspected = await execute('docker', ['inspect', ...names, '--format', '{{json .NetworkSettings.Ports}}']);
  if (inspected.code !== 0) throw new Error('Could not verify local Docker port bindings.');
  for (const line of inspected.stdout.trim().split(/\r?\n/)) assertLoopbackPorts(parseLocalStatus(line));
  console.log('Verified: all published project ports bind only to localhost.');
}

async function writeLocalEnv() {
  const config = await status();
  // The dev and test servers read this file: never point them at a marked database or a non-demo stack.
  assertDemoTarget({ apiUrl: config.API_URL });
  const url = safeLocalUrl(config.API_URL);
  // Prefer the modern public key; legacy local stacks supply an anonymous JWT.
  const publicKey = config.PUBLISHABLE_KEY || config.ANON_KEY;
  const validPublishable =
    typeof publicKey === "string" &&
    /^sb_publishable_[A-Za-z0-9_-]{16,}$/.test(publicKey);
  let validAnon = false;
  try {
    validAnon =
      JSON.parse(Buffer.from(publicKey.split(".")[1], "base64url").toString())
        .role === "anon";
  } catch {
    /* reject below */
  }
  if (!validPublishable && !validAnon)
    throw new Error(
      "Local CLI did not return a public key. No environment file was written.",
    );
  const destination = join(root, "apps", "web", ".env.local");
  // Do not overwrite another developer's unrelated settings.
  if (existsSync(destination)) {
    const existing = readFileSync(destination, "utf8");
    if (!existing.startsWith("# Generated by pnpm env:local.")) {
      throw new Error(
        "An unmanaged apps/web/.env.local already exists. Review it before replacing it.",
      );
    }
  }
  writeFileSync(
    destination,
    `# Generated by pnpm env:local. Public browser settings only.\nVITE_SUPABASE_URL=${url}\nVITE_SUPABASE_PUBLISHABLE_KEY=${publicKey}\n`,
    { mode: 0o600 },
  );
  console.log(
    "Local browser configuration written to ignored apps/web/.env.local. No keys printed.",
  );
}

const action = process.argv[2];
try {
  if (action === "start") {
    // DATA_RULES rule 3: one local stack at a time, and no .env file pointing the CLI elsewhere.
    assertDemoStartAllowed();
    await ensureLoopbackNetwork();
    console.log(
      "Starting local Supabase. First startup downloads Docker images; sanitized log: .local/start.log",
    );
    await supabase(["start"], "start");
    await verifyLoopbackBindings();
    console.log("Local Supabase started.");
    await writeLocalEnv();
  } else if (action === "reset") {
    // DATA_RULES rules 3 and 9: never reset (or test, or lint) a database that carries the real-data marker. Reset
    // removes the whole Docker volume, so every database in the demo cluster is checked, not only postgres.
    assertDemoTarget({ everyDatabase: true });
    console.log(
      "Resetting only this local development database from migrations and the seed files in supabase/seed/.",
    );
    await supabase(["db", "reset", "--local", "--yes"], "reset");
    await verifyLoopbackBindings();
    console.log("Local database reset passed.");
  } else if (action === "test") {
    assertDemoTarget();
    const result = await supabase(["test", "db", "--local"], "test");
    console.log(redact(`${result.stdout}\n${result.stderr}`).trim());
  } else if (action === "lint") {
    assertDemoTarget();
    const result = await supabase(
      ["db", "lint", "--local", "--level", "warning", "--fail-on", "warning"],
      "lint",
    );
    console.log(redact(`${result.stdout}\n${result.stderr}`).trim());
  } else if (action === "status") {
    const info = await status();
    console.log(
      JSON.stringify(
        {
          api: safeLocalUrl(info.API_URL),
          studio: safeLocalUrl(info.STUDIO_URL),
          local: true,
        },
        null,
        2,
      ),
    );
  } else if (action === "env") {
    await writeLocalEnv();
  } else if (action === "stop") {
    await supabase(["stop"], "stop");
    console.log("Local Supabase stopped; Docker volumes retained.");
  } else {
    throw new Error(
      "Usage: node scripts/local-supabase.mjs start|reset|test|lint|status|env|stop",
    );
  }
} catch (error) {
  console.error(
    error instanceof Error ? error.message : "Local Supabase command failed.",
  );
  process.exitCode = 1;
}
