// Test and review tooling runs only on the local demo stack (DATA_RULES rules 3 and 9; MIGRATION_PLAN C6).
// Every entry point that talks to a local database or serves the app for tests calls assertDemoTarget first:
//   - the database must not carry the real-data marker (a row in public.ops_settings with real_data_marker set;
//     the table may not exist yet, which counts as no marker); `everyDatabase` checks every database in the demo
//     cluster, templates included, for db:reset, which removes the whole Docker volume. Only template0 may refuse
//     connections; a database dropped while the others are checked is skipped once a second listing shows it gone,
//     and a last listing after the checks may hold only databases that passed (the same oid and name), so one
//     renamed or created in the meantime is a refusal;
//   - the database container must be the demo stack's (supabase_db_<project_id>) and publish Postgres only on
//     loopback at the demo DB port; an API URL, when the caller uses one, must be loopback at the demo API port;
//   - other local Supabase stacks are refused except the explicitly approved TripManager services,
//     after validating their published ports, network and mounts (DATA_RULES rule 3);
//   - no .env file the Supabase CLI reads (in platform/ or platform/supabase/) may set a SUPABASE_ variable, because
//     the CLI would take its project id, ports or workdir from it while this guard reads config.toml.
// Scripts that launch the Supabase CLI pass supabaseCliArgs() and supabaseCliEnv(), so the CLI's target also comes
// only from supabase/config.toml: an explicit --workdir, and no SUPABASE_ variable from the caller's environment.
// The demo project id and ports are read from supabase/config.toml, never guessed. The check runs once per process
// and target (cached, including a refusal) and fails closed: anything it cannot verify is a refusal. Messages are
// fixed text; nothing read from Docker, a file or the database is ever echoed.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** The directory that holds supabase/ (the Supabase CLI's workdir and project root). */
export const PLATFORM_ROOT = dirname(fileURLToPath(new URL('../package.json', import.meta.url)));
const CONFIG_PATH = fileURLToPath(new URL('../supabase/config.toml', import.meta.url));
const DOCKER_DESKTOP = 'C:/Program Files/Docker/Docker/resources/bin/docker.exe';
const LOOPBACK_HOSTS = ['127.0.0.1', 'localhost', '[::1]'];
const LOOPBACK_BINDINGS = ['127.0.0.1', '::1'];

// psql script: prints the number of marked rows, or 0 when ops_settings does not exist (before migration 020000).
export const MARKER_SQL = `select to_regclass('public.ops_settings') is not null as demo_target_has_settings \\gset
\\if :demo_target_has_settings
select count(*) from public.ops_settings where real_data_marker is not null;
\\else
select 0;
\\endif
`;

// psql script: every database in the cluster, templates and databases that refuse connections included (db:reset
// wipes them all), one `oid|name|t` or `oid|name|f` line each by whether it accepts connections (R15b #6). The oid
// tells a database renamed into a checked name apart from the one that was checked (Relief 05:01 P3-2).
export const LIST_DATABASES_SQL = 'select oid, datname, datallowconn from pg_catalog.pg_database order by 2;\n';
// The one database that may refuse connections: Postgres keeps template0 unconnectable. Any other database that
// refuses them cannot be checked, which is a refusal.
const UNCONNECTABLE_TEMPLATE = 'template0';

export class DemoTargetError extends Error {
  constructor(reason) {
    super(`Refusing to run: ${reason} Test and review tooling runs only on the local demo stack (DATA_RULES rule 9). Nothing was changed.`);
    this.name = 'DemoTargetError';
  }
}

const refuse = reason => { throw new DemoTargetError(reason); };

function port(value) {
  return typeof value === 'string' && /^[1-9][0-9]{0,4}$/.test(value) && Number(value) <= 65535 ? Number(value) : null;
}

/** The demo stack's project id, API port and DB port from the text of supabase/config.toml. */
export function parseDemoConfig(text) {
  let section = '';
  const values = new Map();
  for (const raw of String(text ?? '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const header = /^\[([A-Za-z0-9_.-]+)\]\s*(?:#.*)?$/.exec(line);
    if (header) { section = header[1]; continue; }
    const pair = /^([A-Za-z0-9_]+)\s*=\s*("[^"]*"|[0-9]+)\s*(?:#.*)?$/.exec(line);
    const key = pair ? `${section}.${pair[1]}` : '';
    if (pair && !values.has(key)) values.set(key, pair[2]);
  }
  const projectId = /^"([A-Za-z0-9_-]{1,64})"$/.exec(values.get('.project_id') ?? '')?.[1];
  const apiPort = port(values.get('api.port'));
  const dbPort = port(values.get('db.port'));
  if (!projectId || !apiPort || !dbPort) refuse('the demo stack settings in supabase/config.toml could not be read.');
  return { projectId, apiPort, dbPort, container: `supabase_db_${projectId}` };
}

/** An API URL the tooling uses must be plain http on loopback at the demo API port. */
export function checkApiUrl(apiUrl, config) {
  let url;
  try { url = new URL(apiUrl); } catch { refuse('the Supabase API URL is not a local URL.'); }
  if (url.protocol !== 'http:' || !LOOPBACK_HOSTS.includes(url.hostname) || url.username || url.password)
    refuse('the Supabase API URL is not a local URL.');
  if (Number(url.port) !== config.apiPort)
    refuse(`the Supabase API port is not the demo stack's (supabase/config.toml [api] port ${config.apiPort}).`);
}

/** The demo DB container publishes Postgres only on loopback, at the demo DB port. */
export function checkDbPorts(ports, config) {
  const bindings = ports && typeof ports === 'object' ? ports['5432/tcp'] : null;
  if (!Array.isArray(bindings) || bindings.length === 0 || bindings.some(binding =>
    !binding || !LOOPBACK_BINDINGS.includes(binding.HostIp) || port(binding.HostPort) !== config.dbPort))
    refuse(`the database container does not publish the demo DB port (supabase/config.toml [db] port ${config.dbPort}) on loopback only.`);
}

/**
 * The environment for a Supabase CLI child process: the caller's, without any SUPABASE_ variable (the CLI takes
 * SUPABASE_PROJECT_ID, SUPABASE_WORKDIR, SUPABASE_DB_PORT, SUPABASE_ENV, SUPABASE_CLI_BINARY_OVERRIDE and the like
 * over config.toml), with telemetry off. Names are matched in any case, as Windows does.
 */
export function supabaseCliEnv(base = process.env) {
  const env = {};
  for (const [name, value] of Object.entries(base ?? {})) if (!/^SUPABASE_/i.test(name) && value !== undefined) env[name] = value;
  env.SUPABASE_TELEMETRY_DISABLED = '1';
  return env;
}

/** Supabase CLI arguments with an explicit --workdir, so the CLI never searches for another project directory. */
export function supabaseCliArgs(args) {
  return ['--workdir', PLATFORM_ROOT, ...args];
}

/** True when a .env text sets a SUPABASE_ variable other than SUPABASE_TELEMETRY_DISABLED. */
export function envFileSetsSupabase(text) {
  for (const match of String(text ?? '').matchAll(/^[ \t]*(?:export[ \t]+)?(SUPABASE_[A-Za-z0-9_]*)[ \t]*[=:]/gim))
    if (match[1].toUpperCase() !== 'SUPABASE_TELEMETRY_DISABLED') return true;
  return false;
}

/** The texts of the .env files the Supabase CLI (and its runtime) may load: platform/ and platform/supabase/. */
function defaultCliEnvFiles() {
  const texts = [];
  for (const directory of [PLATFORM_ROOT, join(PLATFORM_ROOT, 'supabase')])
    for (const name of readdirSync(directory))
      if (/^\.env(\..+)?$/i.test(name) && name.toLowerCase() !== '.env.example') texts.push(readFileSync(join(directory, name), 'utf8'));
  return texts;
}

/** Rule 3: fail closed except for the explicitly approved, isolated sibling services. */
export function checkOtherStacks(names, config, inspect) {
  if (!Array.isArray(names)) refuse('the running Docker containers could not be listed.');
  const others = names.filter(name => /^supabase_/i.test(name) && !name.endsWith(`_${config.projectId}`));
  if (!others.length) return;
  const reject = () => refuse('another local Supabase stack is running or its isolation could not be verified (DATA_RULES rule 3).');
  if (config.projectId !== 'algorithmics-thailand' || config.apiPort !== 54321 || config.dbPort !== 54322 ||
      !inspect || !others.every(name => /^supabase_(db|kong|auth|rest|edge_runtime)_tripmanager-local$/.test(name))) reject();
  let rows;
  try { rows = inspect(others); } catch { reject(); }
  if (!Array.isArray(rows) || rows.length !== others.length) reject();
  for (const name of others) {
    const matches = rows.filter(row => row?.Name === `/${name}`);
    if (matches.length !== 1) reject();
    const { NetworkSettings, Mounts } = matches[0];
    const ports = NetworkSettings?.Ports;
    if (Object.keys(NetworkSettings?.Networks ?? {}).join() !== 'supabase_network_tripmanager-local' ||
        !ports || typeof ports !== 'object' || Array.isArray(ports) ||
        !Object.values(ports).every(bindings => bindings === null || Array.isArray(bindings) && bindings.every(binding => /^5532[0-9]$/.test(binding?.HostPort))) ||
        !Array.isArray(Mounts) || !Mounts.every(mount => (mount?.Type === 'volume' && mount.Name === name) ||
          (name === 'supabase_edge_runtime_tripmanager-local' && mount?.Type === 'bind' && mount.RW === false && mount.Mode === 'ro' &&
            mount.Source === '/run/desktop/mnt/host/d/TripManager/app/supabase/functions' &&
            mount.Destination === '/TripManager/app/supabase/functions'))) reject();
  }
}

function defaultDocker() {
  const binary = process.platform === 'win32' && existsSync(DOCKER_DESKTOP) ? DOCKER_DESKTOP : 'docker';
  return (args, input) => execFileSync(binary, args, {
    input, encoding: 'utf8', windowsHide: true, timeout: 30_000, maxBuffer: 1_000_000, stdio: ['pipe', 'pipe', 'pipe'],
  });
}

const DATABASE_NAME = /^[A-Za-z0-9_]{1,63}$/;

/**
 * Guards with their own cache. `readConfig()` returns the config.toml text; `docker(args, input)` runs the Docker CLI
 * and returns stdout (throws on failure); `readCliEnvFiles()` returns the texts of the .env files the Supabase CLI
 * may load. Tests pass fakes; tooling uses assertDemoTarget and assertDemoStartAllowed below.
 */
export function createDemoGuards({
  readConfig = () => readFileSync(CONFIG_PATH, 'utf8'), docker = defaultDocker(), readCliEnvFiles = defaultCliEnvFiles,
} = {}) {
  const verdicts = new Map();
  const cached = (key, check) => {
    const verdict = verdicts.get(key);
    if (verdict === true) return;
    if (verdict) throw verdict;
    try {
      check();
      verdicts.set(key, true);
    } catch (error) {
      const refusal = error instanceof DemoTargetError ? error : new DemoTargetError('the demo target could not be verified.');
      verdicts.set(key, refusal);
      throw refusal;
    }
  };
  // What every check needs first: the demo settings, and a Supabase CLI that no .env file can point elsewhere.
  const demoStack = () => {
    let text;
    try { text = readConfig(); } catch { refuse('supabase/config.toml could not be read.'); }
    const config = parseDemoConfig(text);
    let envTexts;
    try { envTexts = readCliEnvFiles(); } catch { refuse('the .env files the Supabase CLI reads could not be checked.'); }
    if (!Array.isArray(envTexts) || envTexts.some(envFileSetsSupabase))
      refuse('a .env file in platform/ or platform/supabase/ sets a SUPABASE_ variable, which the Supabase CLI would use to choose its target; remove it.');
    return config;
  };
  const running = config => {
    let names;
    try { names = String(docker(['ps', '--format', '{{.Names}}'])).split(/\r?\n/).map(name => name.trim()).filter(Boolean); }
    catch { refuse('the running Docker containers could not be listed.'); }
    checkOtherStacks(names, config, others => JSON.parse(docker(['inspect', '--type', 'container', ...others])));
  };
  const psql = (config, database, sql) =>
    String(docker(['exec', '-i', config.container, 'psql', '-U', 'postgres', '-d', database, '-X', '-q', '-At', '-v', 'ON_ERROR_STOP=1'], sql)).trim();
  // Every database of the demo cluster: a Map of name -> { oid, connectable } (whether it accepts connections).
  const listDatabases = config => {
    let rows;
    try { rows = psql(config, 'postgres', LIST_DATABASES_SQL).split(/\r?\n/).map(row => row.trim()).filter(Boolean); }
    catch { refuse('the databases of the demo stack could not be listed.'); }
    const databases = new Map();
    for (const row of rows) {
      const match = /^([1-9][0-9]{0,9})\|([A-Za-z0-9_]{1,63})\|([tf])$/.exec(row);
      if (!match || databases.has(match[2])) refuse('the databases of the demo stack could not be listed.');
      databases.set(match[2], { oid: match[1], connectable: match[3] === 't' });
    }
    if (databases.size === 0) refuse('the databases of the demo stack could not be listed.');
    return databases;
  };

  function assertDemoTarget({ container, database = 'postgres', apiUrl, everyDatabase = false } = {}) {
    cached(JSON.stringify(['target', container ?? null, database, apiUrl ?? null, everyDatabase === true]), () => {
      const config = demoStack();
      if (container !== undefined && container !== config.container) refuse('the database container is not the demo stack\'s.');
      if (typeof database !== 'string' || !DATABASE_NAME.test(database)) refuse('the database name is not valid.');
      if (apiUrl !== undefined) checkApiUrl(apiUrl, config);
      running(config);
      let ports;
      try { ports = JSON.parse(docker(['inspect', config.container, '--format', '{{json .NetworkSettings.Ports}}'])); }
      catch { refuse('the demo database container is not running or could not be inspected.'); }
      checkDbPorts(ports, config);
      const databases = everyDatabase === true ? listDatabases(config) : new Map([[database, { oid: '', connectable: true }]]);
      const passed = new Set();   // `oid|name` of every database whose marker check passed
      for (const [name, { oid, connectable }] of databases) {
        if (!connectable) {
          if (name === UNCONNECTABLE_TEMPLATE) continue;
          refuse('a database of the demo stack does not accept connections, so its real-data marker could not be checked.');
        }
        let marked;
        try { marked = psql(config, name, MARKER_SQL); }
        catch {
          // A database dropped after the listing (a scratch copy, say) is gone rather than unchecked (R15b #7): list
          // again and skip it when it is no longer there. A database that is still listed fails closed.
          if (everyDatabase === true && !listDatabases(config).has(name)) continue;
          refuse('the real-data marker could not be checked.');
        }
        if (/^[1-9][0-9]*$/.test(marked)) refuse('the database carries the real-data marker (ops_settings.real_data_marker).');
        if (marked !== '0') refuse('the real-data marker could not be checked.');
        passed.add(`${oid}|${name}`);
      }
      // Relief 05:01 P3-2: each listing shows only what existed when it ran, and the second one only asks whether a
      // failed name is gone. A database renamed during the checks (skipped under its old name) or created during them
      // was never checked, so list once more: every database there must have passed under the same oid and name,
      // except template0 while it refuses connections.
      if (everyDatabase === true)
        for (const [name, { oid, connectable }] of listDatabases(config))
          if (!(name === UNCONNECTABLE_TEMPLATE && !connectable) && !passed.has(`${oid}|${name}`))
            refuse('the databases of the demo stack changed while they were being checked; run it again.');
    });
  }

  /** Before db:start, when the demo stack may not be running yet: settings readable, CLI not redirected, no other stack. */
  function assertDemoStartAllowed() {
    cached(JSON.stringify(['start']), () => running(demoStack()));
  }

  return { assertDemoTarget, assertDemoStartAllowed };
}

/** assertDemoTarget alone, with its own cache. */
export function createDemoTargetGuard(deps) {
  return createDemoGuards(deps).assertDemoTarget;
}

/** The shared guards for test and review tooling (one cache per process). */
export const { assertDemoTarget, assertDemoStartAllowed } = createDemoGuards();
