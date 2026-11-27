import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DemoTargetError, MARKER_SQL, createDemoTargetGuard, parseDemoConfig } from './demo-target.mjs';
// Helpers added for the CLI-target and rule 3 checks, read through the namespace so each test fails on its own
// against a module that lacks them.
import * as demo from './demo-target.mjs';

// Synthetic stand-ins for config.toml, `docker inspect` and psql. No Docker or database is touched.
const CONFIG = `# synthetic
project_id = "demo-stack"

[api]
enabled = true
port = 41001
schemas = ["public"]

[api.tls]
port = 49999

[db]
port = 41002 # published Postgres
shadow_port = 41000

[local_smtp]
# port = 41005
port = 41004
`;
const CONTAINER = 'supabase_db_demo-stack';
const PORTS = JSON.stringify({ '5432/tcp': [{ HostIp: '127.0.0.1', HostPort: '41002' }] });
const SECRET = 'SYNTHETIC_PRIVATE_VALUE';
// `docker ps` names: the demo stack's containers and one that is not Supabase's.
const RUNNING = [CONTAINER, 'supabase_kong_demo-stack', 'synthetic-unrelated'];

// A fake Docker CLI. psql calls answer the database list (LIST_DATABASES_SQL, `oid|name|t` lines) with `databases` (a
// string, or an array of answers for consecutive listings, the last one repeated; an Error entry fails that listing),
// and the marker check with markers[<database>] or `marker`; a database in `unreachable` fails its marker check.
function fakeDocker({ ports = PORTS, marker = '0\n', markers = {}, names = RUNNING, databases = '5|postgres|t\n',
  inspectFails = false, psqlFails = false, psFails = false, listFails = false, unreachable = [] } = {}) {
  const calls = [];
  let listings = 0;
  const docker = (args, input) => {
    calls.push({ args, input });
    if (args[0] === 'ps') {
      if (psFails) throw new Error(`ps failed ${SECRET}`);
      return names.map(name => `${name}\n`).join('');
    }
    if (args[0] === 'inspect') {
      if (inspectFails) throw new Error(`inspect failed ${SECRET}`);
      return `${ports}\n`;
    }
    if (args[0] === 'exec') {
      if (input !== undefined && input === demo.LIST_DATABASES_SQL) {
        if (listFails) throw new Error(`psql: ERROR ${SECRET}`);
        const answers = Array.isArray(databases) ? databases : [databases];
        const answer = answers[Math.min(listings, answers.length - 1)];
        listings += 1;
        if (answer instanceof Error) throw answer;
        return answer;
      }
      if (psqlFails) throw new Error(`psql: ERROR ${SECRET}`);
      const database = args[args.indexOf('-d') + 1];
      if (unreachable.includes(database)) throw new Error(`psql: FATAL: database "${database}" does not exist ${SECRET}`);
      return markers[database] ?? marker;
    }
    throw new Error('unexpected docker call');
  };
  return { docker, calls };
}

function guard(options = {}, config = CONFIG) {
  const fake = fakeDocker(options);
  const readCliEnvFiles = options.envFiles instanceof Error ? () => { throw options.envFiles; } : () => options.envFiles ?? [];
  return { assert: createDemoTargetGuard({ readConfig: () => config, docker: fake.docker, readCliEnvFiles }), calls: fake.calls };
}

const execDatabases = calls => calls.filter(call => call.args[0] === 'exec' && call.input === MARKER_SQL).map(call => call.args[call.args.indexOf('-d') + 1]);

function refusal(run) {
  try { run(); } catch (error) { return error; }
  throw new Error('expected a refusal');
}

describe('demo stack settings come from config.toml', () => {
  it('reads project_id and the [api] and [db] ports only', () => {
    expect(parseDemoConfig(CONFIG)).toEqual({ projectId: 'demo-stack', apiPort: 41001, dbPort: 41002, container: CONTAINER });
  });
  it('reads the repository config (the demo stack the tooling uses)', () => {
    const text = readFileSync(new URL('../supabase/config.toml', import.meta.url), 'utf8');
    expect(parseDemoConfig(text)).toEqual({ projectId: 'algorithmics-thailand', apiPort: 54321, dbPort: 54322, container: 'supabase_db_algorithmics-thailand' });
  });
  it.each([
    ['no project id', CONFIG.replace('project_id = "demo-stack"', '')],
    ['no api port', CONFIG.replace('port = 41001', '')],
    ['no db port', CONFIG.replace('port = 41002 # published Postgres', '')],
    ['a port out of range', CONFIG.replace('41002', '70000')],
    ['empty text', ''],
  ])('refuses %s', (_label, text) => {
    expect(() => parseDemoConfig(text)).toThrow(DemoTargetError);
  });
});

describe('assertDemoTarget', () => {
  it('passes a clean demo database, checking the running stacks, the ports and the marker once', () => {
    const { assert, calls } = guard();
    expect(() => assert()).not.toThrow();
    expect(calls.map(call => call.args[0])).toEqual(['ps', 'inspect', 'exec']);
    expect(calls[1].args).toContain(CONTAINER);
    expect(calls[2].args).toEqual(expect.arrayContaining([CONTAINER, 'psql', '-d', 'postgres']));
    expect(calls[2].input).toBe(MARKER_SQL);
    assert();
    assert({ database: 'postgres' });
    expect(calls).toHaveLength(3);
  });

  it('checks each database and API URL separately', () => {
    const { assert, calls } = guard();
    assert({ container: CONTAINER, database: 'claude_scratch_1' });
    assert({ apiUrl: 'http://127.0.0.1:41001' });
    expect(calls.filter(call => call.args[0] === 'exec').map(call => call.args[call.args.indexOf('-d') + 1]))
      .toEqual(['claude_scratch_1', 'postgres']);
  });

  it('refuses a database with the real-data marker, and keeps refusing without asking again', () => {
    const { assert, calls } = guard({ marker: `1\n` });
    const error = refusal(() => assert());
    expect(error).toBeInstanceOf(DemoTargetError);
    expect(error.message).toMatch(/real-data marker/);
    expect(() => assert()).toThrow(error.message);
    expect(calls).toHaveLength(3);
  });

  it('asks for the marker in a way that works before ops_settings exists', () => {
    expect(MARKER_SQL).toMatch(/to_regclass\('public\.ops_settings'\)/);
    expect(MARKER_SQL).toMatch(/real_data_marker is not null/);
    expect(MARKER_SQL).toMatch(/\\else\nselect 0;/);
  });

  it.each([
    ['psql fails', { psqlFails: true }],
    ['psql prints something else', { marker: `${SECRET}\n` }],
    ['psql prints nothing', { marker: '' }],
    ['the container cannot be inspected', { inspectFails: true }],
    ['the inspect output is not JSON', { ports: SECRET }],
    ['Postgres is published on all interfaces', { ports: JSON.stringify({ '5432/tcp': [{ HostIp: '0.0.0.0', HostPort: '41002' }] }) }],
    ['Postgres is published on another port', { ports: JSON.stringify({ '5432/tcp': [{ HostIp: '127.0.0.1', HostPort: '41003' }] }) }],
    ['one binding is not the demo port', { ports: JSON.stringify({ '5432/tcp': [{ HostIp: '127.0.0.1', HostPort: '41002' }, { HostIp: '::1', HostPort: '5432' }] }) }],
    ['Postgres is not published', { ports: JSON.stringify({ '5432/tcp': null }) }],
  ])('fails closed when %s, without echoing what it read', (_label, options) => {
    const { assert } = guard(options);
    const error = refusal(() => assert());
    expect(error).toBeInstanceOf(DemoTargetError);
    expect(error.message).not.toContain(SECRET);
    expect(error.message).toMatch(/^Refusing to run: /);
  });

  it.each([
    'http://127.0.0.1:41099',
    'http://localhost',
    'https://127.0.0.1:41001',
    'http://demo.example.test:41001',
    `http://user:${SECRET}@127.0.0.1:41001`,
    SECRET,
  ])('refuses the API URL %s before touching Docker', apiUrl => {
    const { assert, calls } = guard();
    const error = refusal(() => assert({ apiUrl }));
    expect(error).toBeInstanceOf(DemoTargetError);
    expect(error.message).not.toContain(SECRET);
    expect(calls).toHaveLength(0);
  });

  it('accepts every loopback spelling of the demo API port', () => {
    const { assert } = guard();
    for (const apiUrl of ['http://127.0.0.1:41001', 'http://localhost:41001/', 'http://[::1]:41001']) expect(() => assert({ apiUrl })).not.toThrow();
  });

  it('refuses a container that is not the demo stack\'s, and a bad database name', () => {
    const { assert, calls } = guard();
    expect(() => assert({ container: 'supabase_db_realdata-stack' })).toThrow(/not the demo stack's/);
    expect(() => assert({ database: 'postgres; drop' })).toThrow(/database name/);
    expect(calls).toHaveLength(0);
  });

  it('refuses when config.toml cannot be read', () => {
    const assert = createDemoTargetGuard({ readConfig: () => { throw new Error(SECRET); }, docker: fakeDocker().docker });
    const error = refusal(() => assert());
    expect(error.message).toMatch(/config\.toml could not be read/);
    expect(error.message).not.toContain(SECRET);
  });
});

describe('the Supabase CLI takes its target only from config.toml (DATA_RULES rules 3 and 9)', () => {
  it('drops every SUPABASE_ variable from the CLI environment, in any case, and keeps the rest', () => {
    const base = {
      PATH: 'synthetic-path', DOCKER_HOST: 'npipe:////./pipe/synthetic', VITE_SUPABASE_URL: 'http://127.0.0.1:41001',
      SUPABASE_PROJECT_ID: 'realdata-stack', SUPABASE_WORKDIR: 'X:/synthetic/stack', SUPABASE_DB_PORT: '55322',
      SUPABASE_API_PORT: '55321', SUPABASE_ENV: 'production', SUPABASE_CLI_BINARY_OVERRIDE: 'X:/synthetic.exe',
      supabase_project_id: 'realdata-stack', SUPABASE_TELEMETRY_DISABLED: '0',
    };
    const copy = { ...base };
    expect(demo.supabaseCliEnv(base)).toEqual({
      PATH: 'synthetic-path', DOCKER_HOST: 'npipe:////./pipe/synthetic', VITE_SUPABASE_URL: 'http://127.0.0.1:41001',
      SUPABASE_TELEMETRY_DISABLED: '1',
    });
    expect(base).toEqual(copy);
  });

  it('gives the CLI an explicit --workdir: the directory that holds supabase/config.toml', () => {
    const args = demo.supabaseCliArgs(['db', 'reset', '--local', '--yes']);
    expect(args.slice(2)).toEqual(['db', 'reset', '--local', '--yes']);
    expect(args[0]).toBe('--workdir');
    expect(existsSync(join(args[1], 'supabase', 'config.toml'))).toBe(true);
    expect(args[1]).not.toMatch(/[\\/]$/);
  });

  it.each([
    ['SUPABASE_PROJECT_ID=realdata-stack\n'],
    ['# local\nexport SUPABASE_WORKDIR=X:/synthetic/stack\n'],
    ['supabase_db_port = 55322\n'],
    ['SUPABASE_TELEMETRY_DISABLED=1\nSUPABASE_API_PORT=55321\n'],
  ])('refuses when a .env file the CLI reads sets a SUPABASE_ variable (%j), before touching Docker', text => {
    const { assert, calls } = guard({ envFiles: ['VITE_X=1\n', `${text}# ${SECRET}\n`] });
    const error = refusal(() => assert());
    expect(error).toBeInstanceOf(DemoTargetError);
    expect(error.message).toMatch(/\.env file/);
    expect(error.message).not.toMatch(/realdata|55322|55321|synthetic/i);
    expect(calls).toHaveLength(0);
  });

  it('accepts .env files that only turn telemetry off or mention SUPABASE_ in a comment or a value', () => {
    const { assert } = guard({ envFiles: ['SUPABASE_TELEMETRY_DISABLED=1\n# SUPABASE_PROJECT_ID=x\nVITE_NOTE=SUPABASE_PROJECT_ID=x\n'] });
    expect(() => assert()).not.toThrow();
  });

  it('refuses when the .env files cannot be checked', () => {
    const { assert, calls } = guard({ envFiles: new Error(SECRET) });
    const error = refusal(() => assert());
    expect(error).toBeInstanceOf(DemoTargetError);
    expect(error.message).not.toContain(SECRET);
    expect(calls).toHaveLength(0);
  });
});

describe('only one local stack runs at a time (DATA_RULES rule 3)', () => {
  it.each([
    ['a real-data stack', ['supabase_db_realdata-stack', 'supabase_kong_realdata-stack']],
    ['another project\'s service', ['supabase_studio_other']],
  ])('refuses while %s is running, before inspecting or querying anything', (_label, others) => {
    const { assert, calls } = guard({ names: [...RUNNING, ...others] });
    const error = refusal(() => assert());
    expect(error).toBeInstanceOf(DemoTargetError);
    expect(error.message).toMatch(/another local Supabase stack/);
    expect(error.message).not.toMatch(/realdata|_other/);
    expect(calls.map(call => call.args[0])).toEqual(['ps']);
  });

  it('allows only verified isolated TripManager services alongside the real demo config', () => {
    const config = { projectId: 'algorithmics-thailand', apiPort: 54321, dbPort: 54322 };
    const name = 'supabase_db_tripmanager-local';
    const inspect = [{ Name: `/${name}`, NetworkSettings: { Networks: { 'supabase_network_tripmanager-local': {} }, Ports: { '5432/tcp': [{ HostPort: '55322' }] } }, Mounts: [{ Type: 'volume', Name: name }] }];
    expect(() => demo.checkOtherStacks([name], config, () => inspect)).not.toThrow();
    expect(() => demo.checkOtherStacks([name], config)).toThrow();
    for (const mutate of [
      row => { row.NetworkSettings.Ports['5432/tcp'][0].HostPort = '54322'; },
      row => { row.NetworkSettings.Networks.shared = {}; },
      row => { row.Mounts[0].Name = 'supabase_db_algorithmics-thailand'; },
    ]) {
      const bad = structuredClone(inspect); mutate(bad[0]);
      expect(() => demo.checkOtherStacks([name], config, () => bad)).toThrow();
    }
    expect(() => demo.checkOtherStacks(['supabase_unknown_tripmanager-local'], config, () => inspect)).toThrow();
  });

  it('allows the known read-only TripManager edge functions mount, but not a writable or different bind', () => {
    const config = { projectId: 'algorithmics-thailand', apiPort: 54321, dbPort: 54322 };
    const name = 'supabase_edge_runtime_tripmanager-local';
    const bind = { Type: 'bind', Source: '/run/desktop/mnt/host/d/TripManager/app/supabase/functions', Destination: '/TripManager/app/supabase/functions', Mode: 'ro', RW: false };
    const check = mount => demo.checkOtherStacks([name], config, () => [{ Name: `/${name}`, NetworkSettings: { Networks: { 'supabase_network_tripmanager-local': {} }, Ports: {} }, Mounts: [mount] }]);
    expect(() => check(bind)).not.toThrow();
    expect(() => check({ ...bind, RW: true })).toThrow();
    expect(() => check({ ...bind, Source: '/other/functions' })).toThrow();
  });

  it('refuses when the running containers cannot be listed', () => {
    const { assert } = guard({ psFails: true });
    const error = refusal(() => assert());
    expect(error.message).toMatch(/containers could not be listed/);
    expect(error.message).not.toContain(SECRET);
  });

  it('checks db:start before the demo stack runs: no other stack, no redirecting .env file, nothing else', () => {
    const start = options => {
      const fake = fakeDocker(options);
      const guards = demo.createDemoGuards({ readConfig: () => CONFIG, docker: fake.docker, readCliEnvFiles: () => options.envFiles ?? [] });
      return { check: guards.assertDemoStartAllowed, calls: fake.calls };
    };
    const clean = start({ names: [] });
    expect(() => clean.check()).not.toThrow();
    expect(clean.calls.map(call => call.args[0])).toEqual(['ps']);
    expect(() => start({ names: ['supabase_db_realdata-stack'] }).check()).toThrow(/another local Supabase stack/);
    expect(() => start({ names: [], envFiles: ['SUPABASE_PROJECT_ID=realdata-stack\n'] }).check()).toThrow(/\.env file/);
  });
});

describe('db:reset checks every database in the demo cluster', () => {
  const cluster = '16384|_supabase|t\n5|postgres|t\n16500|scratch_copy|t\n4|template0|f\n1|template1|t\n';
  const listings = calls => calls.filter(call => call.input === demo.LIST_DATABASES_SQL).length;

  it('lists every database, templates and unconnectable ones included, with its oid and whether it accepts connections', () => {
    // db:reset wipes the templates too; the listing must not leave any database out (R15b #6).
    expect(demo.LIST_DATABASES_SQL).toMatch(/^select oid, datname, datallowconn from pg_catalog\.pg_database order by 2;\n$/);
  });

  it('checks each database for the marker, template1 included, skips only an unconnectable template0, and lists once more at the end', () => {
    const { assert, calls } = guard({ databases: cluster });
    expect(() => assert({ everyDatabase: true })).not.toThrow();
    expect(execDatabases(calls)).toEqual(['_supabase', 'postgres', 'scratch_copy', 'template1']);
    expect(calls.find(call => call.input === demo.LIST_DATABASES_SQL)?.args).toEqual(expect.arrayContaining([CONTAINER, '-d', 'postgres']));
    expect(listings(calls)).toBe(2);
    expect(calls.at(-1).input).toBe(demo.LIST_DATABASES_SQL);
  });

  // Relief 05:01 P3-2: the last listing, after every check, holds only databases that passed under the same oid and
  // name; anything else was never checked. Each case changes the cluster only after the first listing.
  it.each([
    ['one renamed during the check (skipped under its old name, never checked under the new one)',
      { databases: [cluster, cluster.replace('16500|scratch_copy|', '16500|scratch_keep|')], unreachable: ['scratch_copy'] }],
    ['one created during the check', { databases: [cluster, `${cluster}16600|scratch_new|t\n`] }],
    ['one dropped after its check and another renamed into its name (a new oid)',
      { databases: [cluster, cluster.replace('16500|scratch_copy|', '16700|scratch_copy|')] }],
    ['template0 accepting connections by the end (never checked)', { databases: [cluster, cluster.replace('4|template0|f', '4|template0|t')] }],
  ])('refuses when the cluster holds %s', (_label, options) => {
    const { assert, calls } = guard(options);
    const error = refusal(() => assert({ everyDatabase: true }));
    expect(error).toBeInstanceOf(DemoTargetError);
    expect(error.message).toMatch(/changed while they were being checked/);
    expect(error.message).not.toMatch(/scratch|template0|16[0-9]{3}/);
    expect(execDatabases(calls)).not.toContain('scratch_keep');
    expect(execDatabases(calls)).not.toContain('scratch_new');
    expect(calls.at(-1).input).toBe(demo.LIST_DATABASES_SQL);
  });

  it('refuses when the last listing fails or cannot be read', () => {
    for (const last of [new Error(`psql: ERROR ${SECRET}`), `${SECRET}\n`, '5|postgres|t\n5|postgres|t\n']) {
      const error = refusal(() => guard({ databases: [cluster, last] }).assert({ everyDatabase: true }));
      expect(error).toBeInstanceOf(DemoTargetError);
      expect(error.message).toMatch(/could not be listed/);
      expect(error.message).not.toContain(SECRET);
    }
  });

  it('refuses a marked template1', () => {
    const error = refusal(() => guard({ databases: cluster, markers: { template1: '1\n' } }).assert({ everyDatabase: true }));
    expect(error).toBeInstanceOf(DemoTargetError);
    expect(error.message).toMatch(/real-data marker/);
  });

  it.each([
    ['a scratch database', '5|postgres|t\n16501|scratch_locked|f\n'],
    ['template1', '5|postgres|t\n4|template0|f\n1|template1|f\n'],
  ])('refuses when %s does not accept connections, so its marker cannot be checked', (_label, databases) => {
    const { assert, calls } = guard({ databases });
    const error = refusal(() => assert({ everyDatabase: true }));
    expect(error).toBeInstanceOf(DemoTargetError);
    expect(error.message).toMatch(/does not accept connections/);
    expect(error.message).not.toMatch(/scratch_locked|template1/);
    expect(execDatabases(calls)).toEqual(['postgres']);
  });

  it('checks template0 like any other database when it accepts connections', () => {
    const error = refusal(() => guard({ databases: '5|postgres|t\n4|template0|t\n', markers: { template0: '1\n' } }).assert({ everyDatabase: true }));
    expect(error.message).toMatch(/real-data marker/);
  });

  it('skips a database dropped between the listing and its check, once a second listing shows it gone', () => {
    // R15b #7: a scratch database dropped mid-check made db:reset refuse; it is gone, not unchecked. The last listing
    // (Relief 05:01 P3-2) shows it gone too.
    const { assert, calls } = guard({ databases: [cluster, cluster.replace('16500|scratch_copy|t\n', '')], unreachable: ['scratch_copy'] });
    expect(() => assert({ everyDatabase: true })).not.toThrow();
    expect(execDatabases(calls)).toEqual(['_supabase', 'postgres', 'scratch_copy', 'template1']);
    expect(listings(calls)).toBe(3);
  });

  it.each([
    ['it is still listed', { databases: cluster, unreachable: ['scratch_copy'] }, /real-data marker could not be checked/],
    ['the second listing fails', { databases: [cluster, new Error(`psql: ERROR ${SECRET}`)], unreachable: ['scratch_copy'] }, /could not be listed/],
    ['the second listing cannot be read', { databases: [cluster, `${SECRET}\n`], unreachable: ['scratch_copy'] }, /could not be listed/],
  ])('still fails closed when a database cannot be checked and %s', (_label, options, message) => {
    const { assert, calls } = guard(options);
    const error = refusal(() => assert({ everyDatabase: true }));
    expect(error).toBeInstanceOf(DemoTargetError);
    expect(error.message).toMatch(message);
    expect(error.message).not.toMatch(new RegExp(`${SECRET}|scratch_copy`));
    expect(execDatabases(calls)).not.toContain('template1');
  });

  it('does not skip an unreachable database outside db:reset (a single target that cannot be checked is refused)', () => {
    const error = refusal(() => guard({ unreachable: ['claude_scratch_1'] }).assert({ database: 'claude_scratch_1' }));
    expect(error.message).toMatch(/real-data marker could not be checked/);
  });

  it('refuses a marked sibling database that the postgres-only check does not see', () => {
    const options = { databases: cluster, markers: { scratch_copy: '1\n' } };
    expect(() => guard(options).assert()).not.toThrow();
    const error = refusal(() => guard(options).assert({ everyDatabase: true }));
    expect(error).toBeInstanceOf(DemoTargetError);
    expect(error.message).toMatch(/real-data marker/);
    expect(error.message).not.toMatch(/scratch_copy/);
  });

  it.each([
    ['the list cannot be read', { listFails: true }],
    ['the list is empty', { databases: '' }],
    ['a name is not a plain identifier', { databases: `5|postgres|t\n16500|${SECRET}; x|t\n` }],
    ['a line has no connection flag', { databases: '5|postgres|t\n16500|scratch_copy\n' }],
    ['a line has another flag', { databases: '5|postgres|t\n16500|scratch_copy|x\n' }],
    ['a line has an extra field', { databases: '5|postgres|t|t\n' }],
    ['a line has no oid', { databases: '5|postgres|t\nscratch_copy|t\n' }],
    ['an oid is not a number', { databases: '5|postgres|t\nx|scratch_copy|t\n' }],
    ['a name is listed twice', { databases: '5|postgres|t\n6|postgres|t\n' }],
  ])('fails closed when %s', (_label, options) => {
    const error = refusal(() => guard(options).assert({ everyDatabase: true }));
    expect(error).toBeInstanceOf(DemoTargetError);
    expect(error.message).not.toContain(SECRET);
  });
});
