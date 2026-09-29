// Test and review tooling runs only on the local demo stack (DATA_RULES rule 9; MIGRATION_PLAN C6).
// Every entry point that talks to a local database or serves the app for tests calls assertDemoTarget first:
//   - the database must not carry the real-data marker (a row in public.ops_settings with real_data_marker set;
//     the table may not exist yet, which counts as no marker);
//   - the database container must be the demo stack's (supabase_db_<project_id>) and publish Postgres only on
//     loopback at the demo DB port; an API URL, when the caller uses one, must be loopback at the demo API port.
// The demo project id and ports are read from supabase/config.toml, never guessed. The check runs once per process
// and target (cached, including a refusal) and fails closed: anything it cannot verify is a refusal. Messages are
// fixed text; nothing read from Docker or the database is ever echoed.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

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

function defaultDocker() {
  const binary = process.platform === 'win32' && existsSync(DOCKER_DESKTOP) ? DOCKER_DESKTOP : 'docker';
  return (args, input) => execFileSync(binary, args, {
    input, encoding: 'utf8', windowsHide: true, timeout: 30_000, maxBuffer: 1_000_000, stdio: ['pipe', 'pipe', 'pipe'],
  });
}

/**
 * A guard with its own cache. `readConfig()` returns the config.toml text; `docker(args, input)` runs the Docker CLI and
 * returns stdout (throws on failure). Tests pass fakes; tooling uses assertDemoTarget below.
 */
export function createDemoTargetGuard({ readConfig = () => readFileSync(CONFIG_PATH, 'utf8'), docker = defaultDocker() } = {}) {
  const verdicts = new Map();
  return function assertDemoTarget({ container, database = 'postgres', apiUrl } = {}) {
    const key = JSON.stringify([container ?? null, database, apiUrl ?? null]);
    const verdict = verdicts.get(key);
    if (verdict === true) return;
    if (verdict) throw verdict;
    try {
      let text;
      try { text = readConfig(); } catch { refuse('supabase/config.toml could not be read.'); }
      const config = parseDemoConfig(text);
      if (container !== undefined && container !== config.container) refuse('the database container is not the demo stack\'s.');
      if (typeof database !== 'string' || !/^[A-Za-z0-9_]{1,63}$/.test(database)) refuse('the database name is not valid.');
      if (apiUrl !== undefined) checkApiUrl(apiUrl, config);
      let ports;
      try { ports = JSON.parse(docker(['inspect', config.container, '--format', '{{json .NetworkSettings.Ports}}'])); }
      catch { refuse('the demo database container is not running or could not be inspected.'); }
      checkDbPorts(ports, config);
      let marked;
      try {
        marked = String(docker(['exec', '-i', config.container, 'psql', '-U', 'postgres', '-d', database, '-X', '-q', '-At', '-v', 'ON_ERROR_STOP=1'], MARKER_SQL)).trim();
      } catch { refuse('the real-data marker could not be checked.'); }
      if (/^[1-9][0-9]*$/.test(marked)) refuse('the database carries the real-data marker (ops_settings.real_data_marker).');
      if (marked !== '0') refuse('the real-data marker could not be checked.');
      verdicts.set(key, true);
    } catch (error) {
      const refusal = error instanceof DemoTargetError ? error : new DemoTargetError('the demo target could not be verified.');
      verdicts.set(key, refusal);
      throw refusal;
    }
  };
}

/** The shared guard for test and review tooling (one cache per process). */
export const assertDemoTarget = createDemoTargetGuard();
