import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { isSafeLine } from '../../platform/scripts/migration/output.ts';

const entry = fileURLToPath(new URL('./rehearse-classdb.mjs', import.meta.url));
const valid = ['--enable-synthetic', '--cutoff', '2026-07-21'];
const marker = 'CANARY-ทดสอบ-secret-contact-path';
function run(args = valid, hook = null) {
  const preload = hook ? ['--import', `data:text/javascript,${encodeURIComponent(hook)}`] : [];
  const result = spawnSync(process.execPath, [...preload, entry, ...args], {
    encoding: 'utf8', timeout: 30_000, env: { ...process.env, NODE_OPTIONS: '' },
  });
  assert.ifError(result.error);
  assert.ok(!(result.stdout + result.stderr).includes(marker));
  for (const line of (result.stdout + result.stderr).split(/\r?\n/).filter(Boolean)) {
    assert.ok(isSafeLine(line), line);
  }
  return result;
}
function replaceModule(suffix, source) {
  return `import { registerHooks } from 'node:module'; registerHooks({load(url, context, next) {
    if (url.endsWith(${JSON.stringify(suffix)})) return {format:'module', shortCircuit:true, source:${JSON.stringify(source)}};
    return next(url, context);
  }});`;
}
function counts(result) {
  assert.equal(result.status, 0);
  assert.equal(result.stderr, '');
  return Object.fromEntries(result.stdout.trim().split('\n').filter(line => line !== 'ok')
    .map(line => { const [key, value] = line.split(' '); return [key, Number(value)]; }));
}

test('deterministic 1200 classes/3600 sessions; unknown completeness holds every class', () => {
  const first = run();
  assert.equal(first.stdout, run().stdout);
  assert.deepEqual(counts(first), {
    'archive_candidate.classes': 0, 'archive_candidate.sessions': 0,
    availability_unavailable: 1, classes: 1200,
    'current_candidate.classes': 0, 'current_candidate.sessions': 0,
    end_date_comparison_unavailable: 1, importrange_lag_unavailable: 1,
    'needs_review.classes': 1200, 'needs_review.sessions': 3600,
    operational_writes: 0, production_basis_undecided: 1, sessions: 3600,
    source_freshness_unavailable: 1, synthetic_completeness_acknowledged: 0, synthetic_rehearsal: 1,
  });
});

test('explicit synthetic acknowledgment partitions candidates and reconciles all meetings', () => {
  const result = counts(run([...valid, '--acknowledge-synthetic-completeness']));
  assert.equal(result['archive_candidate.classes'], 600);
  assert.equal(result['current_candidate.classes'], 600);
  assert.equal(result['needs_review.classes'], 0);
  assert.equal(result['archive_candidate.sessions'], 1800);
  assert.equal(result['current_candidate.sessions'], 1800);
  assert.equal(result['needs_review.sessions'], 0);
  assert.equal(result.synthetic_completeness_acknowledged, 1);
});

for (const args of [[], ['--cutoff', '2026-07-21'], ['--enable-synthetic'],
  [...valid, '--watch'], [...valid, '--input', marker], [...valid, '--key', marker],
  [...valid, '--url', marker], [...valid, marker], [...valid, '--enable-synthetic'],
  [...valid, '--cutoff', '2026-07-21'], [...valid, '--acknowledge-synthetic-completeness', '--acknowledge-synthetic-completeness'],
  ['--enable-synthetic', '--cutoff', '2026-02-30'], ['--enable-synthetic', '--cutoff', marker],
  ['--enable-synthetic', '--cutoff', '--acknowledge-synthetic-completeness']]) {
  test(`strict usage rejection case ${JSON.stringify(args).replaceAll(marker, 'canary')}`, () => {
    const result = run(args);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    assert.equal(result.stderr, 'error usage\n');
  });
}

test('ordinary imports are inert and do not install handler listeners', () => {
  const url = new URL('./rehearse-classdb.mjs', import.meta.url).href;
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', `
    const out = process.stdout.write; const listeners = process.listenerCount('uncaughtException');
    await import(${JSON.stringify(url)});
    await import(${JSON.stringify(new URL('./rehearse-classdb-command.mjs', import.meta.url).href)});
    if (out !== process.stdout.write || listeners !== process.listenerCount('uncaughtException')) process.exit(2);
  `], { encoding: 'utf8', env: { ...process.env, NODE_OPTIONS: '' } });
  assert.equal(result.status, 0);
  assert.equal(result.stdout + result.stderr, '');
});

test('accepted source labels and student references never enter aggregate output', () => {
  const original = new URL('./classdb-fixture.mjs?original', import.meta.url).href;
  const result = run(valid, replaceModule('/classdb-fixture.mjs', `
    import { createClassDbFixture as original } from ${JSON.stringify(original)};
    export function createClassDbFixture(options) {
      const fixture = original(options);
      fixture.rows[0][1] = ${JSON.stringify(marker)};
      fixture.rows[0][7] = ${JSON.stringify(marker)};
      fixture.lessonStudent = {username:${JSON.stringify(marker)}, displayName:${JSON.stringify(marker)}};
      return fixture;
    }
  `));
  assert.equal(counts(result).classes, 1200);
});

test('invalid bundled snapshot is held atomically without echoing values', () => {
  const result = run(valid, replaceModule('/classdb-fixture.mjs',
    `export function createClassDbFixture() { return {synthetic:true, headers:[${JSON.stringify(marker)}], rows:[]}; }`));
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.equal(result.stderr, 'error synthetic_snapshot_held\n');
});

for (const [name, source] of [
  ['module load', `throw new Error(${JSON.stringify(marker)}, {cause:${JSON.stringify(marker)}});`],
  ['uncaught exception', `export async function rehearseClassDb() { setImmediate(() => {throw new Error(${JSON.stringify(marker)})}); await new Promise(() => {}); }`],
  ['unhandled rejection', `export async function rehearseClassDb() { void Promise.reject(new Error(${JSON.stringify(marker)})); await new Promise(() => {}); }`],
]) {
  test(`${name} canary remains contained by actual entry handler`, () => {
    const result = run(valid, replaceModule('/rehearse-classdb-command.mjs', source));
    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    assert.equal(result.stderr, 'error internal_error\n');
  });
}
