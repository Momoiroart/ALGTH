import { test } from 'vitest';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { APP_URL, PORTS, PROJECT_ID, prepare, realDataConfig } from './real-data-stack.mjs';
import { bindCreate } from './docker-loopback.mjs';

const platform = fileURLToPath(new URL('..', import.meta.url));
const demo = readFileSync(join(platform, 'supabase', 'config.toml'), 'utf8');
const section = (text, name) => {
  const start = text.indexOf(`\n[${name}]\n`);
  const end = text.indexOf('\n[', start + 1);
  return text.slice(start, end < 0 ? undefined : end);
};

test('the real-data config has its own project, ports, no Studio, mail catcher, analytics, pooler or seeds', () => {
  const config = realDataConfig(demo);
  assert.match(config, new RegExp(`^project_id = "${PROJECT_ID}"$`, 'm'));
  for (const name of ['studio', 'local_smtp', 'analytics', 'db.seed', 'db.pooler']) assert.match(section(config, name), /\nenabled = false\n/, name);
  assert.match(section(config, 'db.seed'), /\nsql_paths = \[\]\n/);
  for (const [demoPort, realPort] of Object.entries(PORTS)) {
    assert.doesNotMatch(config, new RegExp(`port = ${demoPort}\\b`), `demo port ${demoPort} is gone`);
    assert.match(config, new RegExp(`port = ${realPort}\\b`), `real-data port ${realPort} is set`);
  }
  assert.match(section(config, 'auth'), new RegExp(`\nsite_url = "${APP_URL}"\n`));
  assert.match(section(config, 'auth'), /\nenable_signup = false\n/);
  assert.match(section(config, 'edge_runtime'), /\nenabled = true\n/);
});

test('a demo config the transform does not recognize is refused', () => {
  assert.throws(() => realDataConfig(demo.replace('port = 54329', 'port = 54330')), /Unmapped port/);
  assert.throws(() => realDataConfig(demo.replace('[analytics]', '[analytics_renamed]')), /review the real-data transform/);
});

test('prepare copies migrations and functions without test or integration runners, and records their digest', () => {
  const stack = mkdtempSync(join(tmpdir(), 'real-data-stack-'));
  try {
    const count = prepare(platform, stack);
    assert.equal(count, readdirSync(join(platform, 'supabase', 'migrations')).filter(name => name.endsWith('.sql')).length);
    assert.equal(readdirSync(join(stack, 'supabase', 'functions', '_shared')).some(name => /\.(test|integration)\.mjs$/.test(name)), false);
    assert.match(readFileSync(join(stack, 'migrations.sha256'), 'utf8'), /^[0-9a-f]{64} {2}\d+ migrations\n$/);
    assert.match(readFileSync(join(stack, 'supabase', 'config.toml'), 'utf8'), new RegExp(`project_id = "${PROJECT_ID}"`));
  } finally {
    rmSync(stack, { recursive: true, force: true });
  }
});

test('the loopback boundary lets only the real-data project publish ports when asked to', () => {
  const body = JSON.stringify({ HostConfig: { PortBindings: { '80/tcp': [{ HostIp: '', HostPort: '55321' }] } } });
  const bound = JSON.parse(bindCreate(body, '/containers/create?name=supabase_kong_algth-realdata', '_algth-realdata'));
  assert.equal(bound.HostConfig.PortBindings['80/tcp'][0].HostIp, '127.0.0.1');
  assert.throws(() => bindCreate(body, '/containers/create?name=supabase_kong_algorithmics-thailand', '_algth-realdata'));
  assert.throws(() => bindCreate(body, '/containers/create?name=supabase_kong_algth-realdata'));
  assert.throws(() => bindCreate(body, '/containers/create?name=x', 'bad suffix'));
});
