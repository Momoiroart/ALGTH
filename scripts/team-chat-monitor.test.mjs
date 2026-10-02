import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, appendFile, rename, unlink } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { entries, initialState, ingest, nextBatch, notification, takeLock, dispatch, alive, watcherHealth } from './team-chat-monitor.mjs';

const execute = promisify(execFile);
const script = resolve('scripts/team-chat-monitor.mjs');
const thread = '00000000-0000-4000-8000-000000000001';
const message = (sender = 'Relief', kind = 'DONE', body = 'What: isolated fixture.', recipient = 'GPT') =>
  `### 2026-10-02 16:00 · ${sender} → ${recipient} · ${kind}\n${body}\n\n`;
const sleep = ms => new Promise(done => setTimeout(done, ms));
async function json(path) { return JSON.parse(await readFile(path, 'utf8')); }
async function until(fn, label) {
  const deadline = Date.now() + 12000;
  while (Date.now() < deadline) {
    const result = await fn();
    if (result) return result;
    await sleep(100);
  }
  throw new Error(`Timed out: ${label}`);
}
async function fixture() {
  const base = resolve('tmp/team-chat-monitor-tests'); await mkdir(base, { recursive: true });
  const root = await mkdtemp(join(base, 'Synthetic project '));
  await mkdir(join(root, 'docs'));
  await writeFile(join(root, 'docs/TEAM_SETUP.md'), '# Synthetic unit-test fixture only\n');
  const chat = join(root, 'docs/TEAM_CHAT.md');
  await writeFile(chat, '# Test chat\n\n' + message('Claude', 'DONE', 'What: already handled before startup.'));
  const cli = join(root, 'fake codex.mjs');
  await writeFile(cli, `import {appendFile,access} from 'node:fs/promises';
    const a=process.argv.slice(2); await appendFile('calls.jsonl',JSON.stringify(a)+'\\n');
    if(a[0]!=='queue') process.exit(2);
    try {await access('fail-queue'); process.exit(1);} catch {}
    console.log('Queued message 00000000-0000-4000-8000-000000000099 for thread '+a[a.indexOf('--thread')+1]+'.');`);
  return { root, chat, cli, stateFile: join(root, 'tmp/team-chat-monitor/state.json') };
}
async function command(f, cmd, extra = []) {
  return execute(process.execPath, [script, cmd, '--root', f.root, ...extra], { windowsHide: true });
}
async function watch(f, extra = []) {
  const args = [script, 'watch', '--root', f.root, '--thread', thread, '--codex-cli', f.cli,
    '--poll-ms', '1000', '--settle-ms', '1000', '--cooldown-ms', '1000', ...extra];
  const child = spawn(process.execPath, args, { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  let stderr = ''; child.stderr.on('data', data => { stderr += data; });
  child.stdout.resume();
  const ended = new Promise(done => child.once('exit', (code, signal) => done({ code, signal, stderr })));
  await until(async () => {
    if (child.exitCode !== null) throw new Error(stderr || 'Watcher exited');
    try { return (await json(f.stateFile)).pid === child.pid; } catch { return false; }
  }, 'watcher startup');
  return { child, ended, args };
}
async function stop(f, process) {
  if (process.child.exitCode !== null) {
    const result = await process.ended;
    assert.equal(result.code, 0, result.stderr); return;
  }
  await command(f, 'stop');
  const result = await Promise.race([process.ended, sleep(5000).then(() => null)]);
  if (!result) { process.child.kill(); throw new Error('Stop did not end the watcher'); }
  assert.equal(result.code, 0, result.stderr);
}
async function calls(f) {
  try { return (await readFile(join(f.root, 'calls.jsonl'), 'utf8')).trim().split('\n').map(JSON.parse); }
  catch (error) { if (error.code === 'ENOENT') return []; throw error; }
}

test('parses real header shapes, Thai bodies, and normalizes BOM / CRLF', () => {
  const text = message('CLAUDE', 'DONE', 'What: ภาษาไทย') + message('Owner', 'OWNER APPROVAL');
  assert.equal(entries(text).length, 2);
  assert.deepEqual(entries('\uFEFF' + text.replace(/\n/g, '\r\n')), entries(text));
  assert.equal(entries(message().replace('→', '->').replaceAll('·', '•'))[0].sender, 'RELIEF');
  assert.equal(entries('### 2026-10-02 16:00 · Relief → GPT · DONE\n').length, 0);
  assert.equal(entries('### Invalid heading\nWhat: not a team entry.').length, 0);
  assert.equal(entries(message() + message('Relief', 'DONE', 'What: another task.')).length, 2);
});

test('old backlog and GPT posts stay quiet; repeated polling and restarts deduplicate', () => {
  const old = message('Claude', 'DONE', 'What: old');
  const state = initialState(old, 'root', thread, 1);
  const text = old + message('GPT') + message('Relief') + message('Claude', 'REVIEW');
  assert.equal(ingest(state, text).length, 2);
  assert.equal(ingest(state, text).length, 0);
  const restored = JSON.parse(JSON.stringify(state));
  assert.equal(ingest(restored, text.replace(/\n/g, '\r\n')).length, 0);
  assert.equal(restored.pending.length, 2);
  assert.equal(restored.seen.length, 4);
});

test('START only wakes for GPT/All; actionable posts to other agents still inform GPT', () => {
  const state = initialState('', 'root', thread);
  ingest(state, message('Claude', 'START', 'What: 1', 'Relief')
    + message('Claude', 'START', 'What: 2', 'All')
    + message('Relief', 'DONE', 'What: 3', 'Claude')
    + message('GPT', 'OWNER APPROVAL', 'What: own')
    + message('Owner', 'OWNER APPROVAL', 'What: owner'));
  assert.deepEqual(state.pending.map(entry => entry.kind), ['START', 'DONE', 'OWNER APPROVAL']);
});

test('coalesces posts, permits only one outstanding batch, and enforces cooldown', () => {
  const state = initialState('', 'root', thread);
  ingest(state, message('Claude') + message('Relief'));
  assert.equal(nextBatch(state, 500, 1000), null);
  const batch = nextBatch(state, 2000, 1000);
  assert.equal(batch.entries.length, 2);
  assert.equal(state.pending.length, 0);
  ingest(state, message('Owner', 'QUESTION'));
  assert.equal(nextBatch(state, 9000, 1000), null);
  state.batch = null; state.lastQueuedAt = 9000;
  assert.equal(nextBatch(state, 9500, 1000), null);
  assert.equal(nextBatch(state, 10000, 1000).entries.length, 1);
});

test('wake message retains ownership, approval and QA limits; never pastes team body into prompt', () => {
  const state = initialState('', 'D:\\prototype1', thread);
  ingest(state, message('Relief', 'DONE', 'What: arbitrary body not included'));
  const prompt = notification(nextBatch(state, Date.now(), 1000), state.root, script);
  for (const text of [' ack --root ', 'already-approved GPT-owned', 'Relief-only QA', 'Do not merge', 'Do not create another monitor']) {
    assert.ok(prompt.includes(text), text);
  }
  assert.ok(!prompt.includes('arbitrary body'));
});

test('queued and uncertain batches recover the same ID after a deadline, with two automatic retries only', () => {
  for (const status of ['queued', 'uncertain']) {
    const state = initialState('', 'root', thread, 1000);
    state.ackTimeoutMs = 25000;
    ingest(state, message('Relief'));
    const batch = nextBatch(state, 2000, 1000);
    Object.assign(batch, { status, attemptedAt: 2000, attempts: 1 });
    ingest(state, message('Owner', 'REQUEST'));
    assert.equal(nextBatch(state, 26999, 1000), null);
    assert.equal(nextBatch(state, 27000, 1000), batch);
    assert.equal(batch.status, 'ready');
    Object.assign(batch, { status, attemptedAt: 27000, attempts: 2 });
    assert.equal(nextBatch(state, 52000, 1000), batch);
    Object.assign(batch, { status, attemptedAt: 52000, attempts: 3 });
    const restored = JSON.parse(JSON.stringify(state));
    assert.equal(nextBatch(restored, 77000, 1000), null);
    assert.equal(nextBatch(restored, 999999, 1000), null);
    assert.equal(restored.batch.id, batch.id);
    assert.equal(restored.pending.length, 1);
    assert.equal(restored.batch.autoRetries, 2);
  }
});

test('EPERM is a live PID and never permits stealing its lock', async t => {
  const f = await fixture(), path = join(f.root, 'watcher.lock');
  await writeFile(path, JSON.stringify({ pid: 123, token: 'elevated-owner' }));
  t.mock.method(process, 'kill', () => { throw Object.assign(new Error('Denied'), { code: 'EPERM' }); });
  assert.equal(alive(123), true);
  await assert.rejects(takeLock(path), /already running/);
  assert.equal((await json(path)).token, 'elevated-owner');
});

test('a live PID with a stale heartbeat is not healthy and Start refuses to replace its lock', async () => {
  const f = await fixture(), runtime = join(f.root, 'tmp/team-chat-monitor');
  await mkdir(runtime, { recursive: true });
  const state = initialState(await readFile(f.chat, 'utf8'), f.root, thread);
  Object.assign(state, { pid: process.pid, pollMs: 1000, heartbeatAt: Date.now() - 60000 });
  await writeFile(f.stateFile, JSON.stringify(state));
  await writeFile(join(runtime, 'watcher.lock'), JSON.stringify({ pid: process.pid, token: 'stale-heartbeat' }));
  const status = JSON.parse((await command(f, 'status')).stdout);
  assert.equal(status.running, false);
  assert.equal(status.pidAlive, true);
  assert.ok(status.heartbeatAgeMs >= 60000);
  await assert.rejects(command(f, 'watch', ['--thread', thread, '--codex-cli', f.cli]), /heartbeat.*stale|stale.*heartbeat/);
  assert.equal((await json(join(runtime, 'watcher.lock'))).token, 'stale-heartbeat');
});

test('healthy status requires the same live PID and a heartbeat younger than three polls', () => {
  const lock = { pid: process.pid }, state = { pid: process.pid, heartbeatAt: 10000, pollMs: 1000 };
  assert.equal(watcherHealth(state, lock, 12999).running, true);
  assert.equal(watcherHealth(state, lock, 13000).running, false);
  assert.equal(watcherHealth({ ...state, pid: 2147483647 }, lock, 10000).running, false);
  assert.equal(watcherHealth({ pid: process.pid }, lock, 10000).running, false);
  assert.equal(watcherHealth(state, { pid: 2147483647 }, 10000).running, false);
});

test('single-instance lock refuses a live owner and recovers a stale PID', async () => {
  const f = await fixture(); const path = join(f.root, 'watcher.lock');
  const release = await takeLock(path);
  await assert.rejects(takeLock(path), /already running/);
  await release();
  await writeFile(path, JSON.stringify({ pid: 2147483647, token: 'stale' }));
  const recovered = await takeLock(path); await recovered();
  await writeFile(path, '{');
  await assert.rejects(takeLock(path), SyntaxError);
});

test('dispatch passes literal arguments without shell expansion and requires correct-thread receipt', async () => {
  const f = await fixture(); const payload = 'Literal $() `text` "quotes"\nnext line';
  assert.equal(await dispatch(f.cli, thread, payload, f.root), '00000000-0000-4000-8000-000000000099');
  assert.deepEqual((await calls(f))[0], ['queue', '--thread', thread, '--message', payload]);
  await assert.rejects(dispatch(f.cli, 'not-a-thread', payload, f.root), /Invalid thread/);
  await writeFile(f.cli, 'console.log("Queued message a for thread b.");');
  await assert.rejects(dispatch(f.cli, thread, payload, f.root), /confirm the target thread/);
});

test('real watcher process: pause, partial writes, temporary missing file, queue, ack, stop/restart', { timeout: 45000 }, async t => {
  const f = await fixture(); let running = await watch(f);
  t.after(async () => { await stop(f, running); });
  await assert.rejects(execute(process.execPath, running.args, { windowsHide: true }), /already running/);
  await command(f, 'pause');
  await until(async () => (await json(f.stateFile)).status === 'paused', 'pause');
  await appendFile(f.chat, message('GPT') + message('Relief', 'DONE', 'What: new one')
    + '### 2026-10-02 16:00 · Claude → GPT · DONE\n');
  await until(async () => (await json(f.stateFile)).pending.length === 1, 'partial header ignored');
  await appendFile(f.chat, 'What: finished entry\n\n');
  await until(async () => (await json(f.stateFile)).pending.length === 2, 'two pending posts');
  assert.equal((await calls(f)).length, 0);
  await rename(f.chat, f.chat + '.editing');
  await until(async () => Boolean((await json(f.stateFile)).readError), 'transient missing file noticed');
  await rename(f.chat + '.editing', f.chat);
  await until(async () => !(await json(f.stateFile)).readError, 'file recovered');
  await command(f, 'resume');
  const queued = await until(async () => { const s = await json(f.stateFile); return s.batch?.status === 'queued' && s; }, 'queued batch');
  assert.equal(queued.batch.entries.length, 2);
  assert.equal((await calls(f)).length, 1);
  const status = JSON.parse((await command(f, 'status')).stdout);
  assert.equal(status.running, true); assert.equal(status.seen, undefined); assert.equal(status.seenCount, 4);
  assert.match((await command(f, 'ack', ['--batch', queued.batch.id])).stdout, /acknowledged/);
  assert.match((await command(f, 'ack', ['--batch', queued.batch.id])).stdout, /Already acknowledged/);
  await until(async () => !(await json(f.stateFile)).batch, 'ack consumed');
  assert.match((await command(f, 'ack', ['--batch', 'stale'])).stdout, /Stale batch/);
  await stop(f, running);
  await appendFile(f.chat, message('Owner', 'REQUEST', 'What: posted while offline'));
  running = await watch(f);
  await until(async () => (await calls(f)).length === 2, 'offline post delivered after restart');
  assert.equal((await json(f.stateFile)).batch.entries.length, 1);
  assert.equal((await json(f.stateFile)).acknowledged.length, 1);
});

test('unconfirmed delivery stays held without blind retries, explicit retry reuses batch', { timeout: 30000 }, async t => {
  const f = await fixture(); const running = await watch(f);
  t.after(async () => { await stop(f, running); });
  await writeFile(join(f.root, 'fail-queue'), 'fixture\n');
  await appendFile(f.chat, message('Relief', 'REVIEW', 'What: new review'));
  const uncertain = await until(async () => { const s = await json(f.stateFile); return s.batch?.status === 'uncertain' && s; }, 'uncertain receipt');
  await sleep(2200); assert.equal((await calls(f)).length, 1);
  await unlink(join(f.root, 'fail-queue'));
  await command(f, 'retry');
  const queued = await until(async () => { const s = await json(f.stateFile); return s.batch?.status === 'queued' && s; }, 'explicit retry');
  assert.equal(queued.batch.id, uncertain.batch.id);
  assert.equal(queued.batch.attempts, 2);
  assert.equal((await calls(f)).length, 2);
  assert.equal(queued.error, undefined);
});

for (const failed of [false, true]) test(`real process bounds ${failed ? 'uncertain' : 'queued'} retries, preserves them on restart, and recovers later posts`, { timeout: 45000 }, async t => {
  const f = await fixture();
  if (failed) await writeFile(join(f.root, 'fail-queue'), 'fixture\n');
  let running = await watch(f, ['--ack-timeout-ms', '3000']);
  t.after(async () => { await stop(f, running); });
  await appendFile(f.chat, message('Relief', 'REVIEW', 'What: needs a receipt'));
  const first = await until(async () => { const s = await json(f.stateFile); return ['queued', 'uncertain'].includes(s.batch?.status) && s; }, 'first delivery');
  await appendFile(f.chat, message('Owner', 'REQUEST', 'What: later pending work'));
  const stalled = await until(async () => { const s = await json(f.stateFile); return s.status === 'stalled' && s; }, 'bounded retries exhausted');
  assert.equal(stalled.batch.attempts, 3);
  assert.equal(stalled.batch.autoRetries, 2);
  assert.equal(stalled.pending.length, 1);
  assert.equal((await calls(f)).length, 3);
  const status = JSON.parse((await command(f, 'status')).stdout);
  assert.equal(status.stalled, true); assert.equal(status.status, 'stalled');
  assert.ok(status.ackAgeMs >= 3000); assert.equal(status.automaticRetriesRemaining, 0);
  await stop(f, running);
  running = await watch(f, ['--ack-timeout-ms', '3000']);
  await sleep(1200); assert.equal((await calls(f)).length, 3);
  if (failed) await unlink(join(f.root, 'fail-queue'));
  await command(f, 'pause');
  await until(async () => (await json(f.stateFile)).status === 'paused', 'pause before explicit retry');
  await command(f, 'retry');
  await sleep(1200); assert.equal((await calls(f)).length, 3);
  await command(f, 'resume');
  const retried = await until(async () => { const s = await json(f.stateFile); return s.batch?.attempts === 4 && s.batch.status === 'queued' && s; }, 'manual queued retry');
  assert.equal(retried.batch.id, first.batch.id);
  assert.equal(retried.batch.manualRetries, 1);
  const deliveries = await calls(f);
  assert.equal(deliveries.length, 4);
  assert.ok(deliveries.every(call => call.at(-1).includes(`batch ${first.batch.id}:`)));
  await command(f, 'ack', ['--batch', first.batch.id]);
  const next = await until(async () => { const s = await json(f.stateFile); return s.batch?.status === 'queued' && s.batch.id !== first.batch.id && s; }, 'pending work proceeds');
  assert.equal(next.batch.entries.length, 1);
  assert.equal(next.acknowledged.length, 1);
  assert.match((await command(f, 'ack', ['--batch', first.batch.id])).stdout, /Already acknowledged/);
});

test('Windows reader briefly blocking checkpoint replacement does not kill the watcher',
  { skip: process.platform !== 'win32', timeout: 20000 }, async t => {
    const f = await fixture(); const running = await watch(f);
    t.after(async () => { await stop(f, running); });
    const locker = join(f.root, 'hold-checkpoint.ps1');
    await writeFile(locker, `param([string]$Path, [string]$Ready)
      $handle = [System.IO.File]::Open($Path, 'Open', 'Read', 'ReadWrite')
      try { [System.IO.File]::WriteAllText($Ready, 'locked'); Start-Sleep -Milliseconds 1700 }
      finally { $handle.Dispose() }`);
    const held = execute('powershell.exe', ['-NoProfile', '-File', locker, '-Path', f.stateFile,
      '-Ready', join(f.root, 'lock-ready')], { windowsHide: true });
    // Observe the result immediately so an unexpected PowerShell failure is not unhandled.
    const holdResult = held.then(value => ({ value }), error => ({ error }));
    await until(async () => { try { return await readFile(join(f.root, 'lock-ready'), 'utf8'); } catch { return false; } }, 'reader lock');
    await command(f, 'pause');
    const result = await holdResult; if (result.error) throw result.error;
    await until(async () => (await json(f.stateFile)).status === 'paused', 'checkpoint recovered after reader lock');
    assert.equal(running.child.exitCode, null);
  });
