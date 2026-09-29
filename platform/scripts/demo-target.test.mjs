import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DemoTargetError, MARKER_SQL, createDemoTargetGuard, parseDemoConfig } from './demo-target.mjs';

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

function fakeDocker({ ports = PORTS, marker = '0\n', inspectFails = false, psqlFails = false } = {}) {
  const calls = [];
  const docker = (args, input) => {
    calls.push({ args, input });
    if (args[0] === 'inspect') {
      if (inspectFails) throw new Error(`inspect failed ${SECRET}`);
      return `${ports}\n`;
    }
    if (args[0] === 'exec') {
      if (psqlFails) throw new Error(`psql: ERROR ${SECRET}`);
      return marker;
    }
    throw new Error('unexpected docker call');
  };
  return { docker, calls };
}

function guard(options, config = CONFIG) {
  const fake = fakeDocker(options);
  return { assert: createDemoTargetGuard({ readConfig: () => config, docker: fake.docker }), calls: fake.calls };
}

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
  it('passes a clean demo database, checking the ports and the marker once', () => {
    const { assert, calls } = guard();
    expect(() => assert()).not.toThrow();
    expect(calls.map(call => call.args[0])).toEqual(['inspect', 'exec']);
    expect(calls[0].args).toContain(CONTAINER);
    expect(calls[1].args).toEqual(expect.arrayContaining([CONTAINER, 'psql', '-d', 'postgres']));
    expect(calls[1].input).toBe(MARKER_SQL);
    assert();
    assert({ database: 'postgres' });
    expect(calls).toHaveLength(2);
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
    expect(calls).toHaveLength(2);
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
