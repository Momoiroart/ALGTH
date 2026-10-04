import { spawn, spawnSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { isSafeLine } from './output.ts';
import type { LoadPlan } from './project.ts';
import { TABS } from './tabs.ts';
import { tabText } from './workbook.ts';

// R8 canary: the real CLI runs `apply` in its own process against a local fake target. Every value it handles
// (emails, labels, names, the card the server returns, error bodies) holds a marker; none may reach stdout, stderr,
// the state file or a file name, and every printed line must be safe.
const cli = fileURLToPath(new URL('./cli.ts', import.meta.url));
const temp = mkdtempSync(join(tmpdir(), 'migration-test-'));
const token = Array.from(randomBytes(10), byte => String.fromCharCode(97 + byte % 26)).join('');
const mark = (label: string) => `mk${label}${token}`;
let server: Server, url = '', mode: 'ok' | 'marked' | 'error' | 'clean' = 'ok';
let healthReply: unknown = null, cutoverReply: unknown = null, cutoverBody: unknown = null, roomsReply: unknown = [], onBegin: (() => void) | null = null;
let sweepReply: unknown = undefined, classlessPages: unknown[][] = [], classlessBodies: unknown[] = [];
// nologin-check: E5's reply, the probe answers in call order, every body sent, ops_health replies in order, E7's reply.
// E5 and E7 answer from their lists in call order, the last answer repeating.
let nologinRecords: unknown[] = [], nologinAnswers: [number, unknown][] = [], nologinBodies: [string, unknown][] = [];
let healthReplies: unknown[] = [], removeReplies: unknown[] | undefined = undefined, removeTimes: number[] = [];
// purge-pupil's profile reads (GET profiles, one row by id): the answers in call order, the last repeating, and each query.
let profileReplies: unknown[] = [], profileReads: string[] = [];
const next = (list: unknown[]) => (list.length > 1 ? list.shift() : list[0]);
// An E7 or profile-read answer that is not a 200 reply: another status, or status 0 for a dropped connection (Claude 09:04 P3 #2).
const rawReplies = new WeakSet<object>();
const raw = (status: number, value: unknown = null) => { const reply = { status, value }; rawReplies.add(reply); return reply; };
const PEOPLE = ['a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002'];
const seen: string[] = [];

beforeAll(async () => {
  server = createServer((request, response) => {
    let body = '';
    request.on('data', chunk => { body += chunk; });
    request.on('end', () => {
      const path = request.url ?? '';
      seen.push(`${request.method} ${path.split('?')[0]}`);
      const send = (status: number, value: unknown) => { response.writeHead(status, { 'content-type': 'application/json' }); response.end(JSON.stringify(value)); };
      // A 200 reply, or a raw() one: another status, or status 0 for a dropped connection.
      const answer = (reply: unknown) => {
        if (!reply || typeof reply !== 'object' || !rawReplies.has(reply)) return send(200, reply);
        const { status, value } = reply as { status: number; value: unknown };
        return status === 0 ? void request.socket.destroy() : send(status, value);
      };
      if (path.startsWith('/auth/v1/token')) return send(200, { access_token: mark('access'), refresh_token: mark('refresh'), expires_in: 3600 });
      if (path.startsWith('/auth/v1/logout')) return send(204, {});
      if (path.startsWith('/rest/v1/ops_settings')) return send(200, [{ real_data_marker: mode === 'marked' ? 'real-data' : null }]);
      if (path === '/rest/v1/rooms?select=id,allow_shared') return send(200, roomsReply);
      if (path === '/rest/v1/rpc/begin_migration_run') { onBegin?.(); return send(200, 'e0000000-0000-4000-8000-000000000001'); }
      if (path === '/functions/v1/provision-teacher') return send(200, { ok: true, card: { email: mark('cardemail'), temporary_password: mark('cardpassword') } });
      if (path === '/rest/v1/rpc/generate_class_sessions' && mode === 'error') return send(400, { code: '22023', message: mark('refused') });
      if (path === '/rest/v1/rpc/generate_class_sessions' && mode === 'clean') return send(200, { created: 4, skipped: 0, clash_count: 0, closed_days: 0, clashes: [] });
      if (path === '/rest/v1/rpc/generate_class_sessions') return send(200, { created: 4, skipped: 0, clash_count: 1, closed_days: 0, dry_run: true,
        clashes: [{ date: '2026-10-10', start: '10:00', type: 'room', other_code: 'cd34' }] });
      if (path === '/rest/v1/rpc/undo_migration_run') return send(200, { classes: 1, rooms: 0, links: 1, people: [PEOPLE[0], PEOPLE[1], mark('person')] });
      // R16: a failing check, a registered key with a bad value and a marked key the CLI does not know.
      if (path === '/rest/v1/rpc/ops_health') return send(200, healthReplies.length ? healthReplies.shift() : healthReply);
      if (path === '/functions/v1/bulk-people') { nologinBodies.push(['POST bulk-people', JSON.parse(body)]); return send(200, next(nologinRecords)); }
      if (request.method === 'GET' && path.startsWith('/rest/v1/profiles?')) { profileReads.push(path); return answer(next(profileReplies)); }
      if (['/functions/v1/reset-student-password', '/functions/v1/invite-parent', '/functions/v1/freeze-account', '/rest/v1/guardian_links'].includes(path)
        || path.startsWith('/rest/v1/profiles')) {
        nologinBodies.push([`${request.method} ${path.replace(/^\/(?:functions\/v1|rest\/v1)\//, '')}`, JSON.parse(body)]);
        const [status, value] = nologinAnswers.shift() ?? [500, { message: mark('none') }];
        return send(status, value);
      }
      if (path === '/rest/v1/rpc/set_ops_settings') { cutoverBody = JSON.parse(body); return send(200, cutoverReply); }
      if (path === '/functions/v1/sweep-nologin-orphans') return send(200, sweepReply === undefined ? { ok: true, deleted: 2, failed: [PEOPLE[0], mark('orphan')] } : sweepReply);
      if (path === '/rest/v1/rpc/roster_pupils_without_class') return send(200, classlessPages.shift() ?? []);
      if (path === '/functions/v1/remove-nologin-people' && removeReplies !== undefined) {
        nologinBodies.push(['POST remove-nologin-people', JSON.parse(body)]);
        removeTimes.push(performance.now());
        return answer(next(removeReplies));
      }
      if (path === '/functions/v1/remove-nologin-people') {
        classlessBodies.push(JSON.parse(body));
        return send(200, { removed: [PEOPLE[0]], failed: [{ user_id: PEOPLE[1], code: mark('code') }] });
      }
      if (path === '/rest/v1/rpc/import_link_teachers') {
        if (mode === 'error') return send(409, { code: '23505', message: `Key (email)=(${mark('dberror')})`, details: mark('details'), hint: mark('hint') });
        if (mode === 'clean') return send(200, { linked: 1, existing: 0, missing: [], errors: [] });
        return send(200, { linked: 1, existing: 0, missing: [], errors: [{ row: 1, sqlstate: mark('state') }] });
      }
      send(404, { message: mark('notfound') });
    });
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(async () => { await new Promise(resolve => server.close(resolve)); rmSync(temp, { recursive: true, force: true }); });

function runFolder(name: string, duplicate = false) {
  const folder = join(temp, name);
  mkdirSync(join(folder, 'workbook'), { recursive: true });
  const ref = 'app:00000000000000a1';
  const plan: LoadPlan = {
    version: 1, go_live: '2026-10-06', as_of: '2026-10-04', drift_from: '2026-08-01',
    classes: [{ row_id: 'cls:ab12', code: 'ab12', course_row: null, branch_row: null, room_row: null, teacher_row: ref,
      pattern: [{ day: 6, start: '10:00', minutes: 90 }], parts: { days: [6], start: '10:00', minutes: 90 }, starts_on: '2026-08-10', ends_on: null, end_suspect: false, members: [], suggested: true, hash: 'h' }],
    teachers: [{ row_id: ref, ref, email: `${mark('email')}@example.test`, label: mark('label'), hash: 't' }],
    pupils: [], rooms: [], branches: [], courses: [], clashes: [],
  };
  if (duplicate) plan.classes.push({ ...plan.classes[0], row_id: 'row:bbbbbbbbbbbb', code: '', hash: 'h2' });
  writeFileSync(join(folder, 'load-plan.json'), JSON.stringify(plan));
  writeFileSync(join(folder, 'manifest.json'), JSON.stringify({ files: [{ role: 'classdb', sha256: 'c'.repeat(64) }], ref_key_fingerprint: '00000000000000f1',
    load_plan_sha256: createHash('sha256').update(readFileSync(join(folder, 'load-plan.json'))).digest('hex') }));
  const rows: Record<string, Record<string, string>[]> = { running: [{ row_id: 'cls:ab12', decision: 'run' }], teachers: [{ row_id: ref, decision: 'load', label: mark('tablabel') }] };
  if (duplicate) rows.codes = [{ row_id: 'row:bbbbbbbbbbbb', decision: 'run', code_fix: 'AB12' }];
  for (const [tab, spec] of Object.entries(TABS)) {
    if (!spec.decisions.length) continue;
    writeFileSync(join(folder, 'workbook', `${spec.name}.csv`), tabText({ ...spec, rows: rows[tab] ?? [] }));
  }
  return folder;
}
function run(folder: string, command: string[] = ['apply', '--step', 'teachers']) {
  return cliRun([...command, '--run', folder, '--url', url, '--anon-key', 'synthetic-anon-key-000000']);
}
function cliRun(args: string[], cwd?: string) {
  return new Promise<{ status: number | null; out: string[]; err: string[] }>(resolve => {
    const child = spawn(process.execPath, [cli, ...args], { env: { ...process.env, NODE_OPTIONS: '' }, cwd });
    let stdout = '', stderr = '';
    child.stdout.on('data', chunk => { stdout += chunk; });
    child.stderr.on('data', chunk => { stderr += chunk; });
    child.stdin.end(`${mark('admin')}@example.test\n${mark('password')}\n`);
    child.on('close', status => {
      const lines = (text: string) => text.split('\n').filter(Boolean);
      expect(stdout + stderr).not.toContain(token);
      for (const line of [...lines(stdout), ...lines(stderr)]) expect(isSafeLine(line), line).toBe(true);
      resolve({ status, out: lines(stdout), err: lines(stderr) });
    });
  });
}

describe('R8 canary: apply', { timeout: 60_000 }, () => {
  it('provisions, links and prints counts only; the card and every value stay out of output and files', async () => {
    const folder = runFolder('run-ok');
    const result = await run(folder);
    expect(result).toEqual({ status: 0, out: ['teachers.errors 1', 'teachers.existing 0', 'teachers.linked 1', 'teachers.missing 0', 'teachers.provisioned 1', 'ok'], err: [] });
    expect(seen).toEqual(expect.arrayContaining(['POST /auth/v1/token', 'GET /rest/v1/ops_settings', 'POST /rest/v1/rpc/begin_migration_run',
      'POST /functions/v1/provision-teacher', 'POST /rest/v1/rpc/import_link_teachers', 'POST /auth/v1/logout']));
    const state = readFileSync(join(folder, 'apply-state.json'), 'utf8'), issues = readFileSync(join(folder, 'apply-teachers-issues.json'), 'utf8');
    expect(state + issues).not.toContain(token);
    expect(JSON.parse(issues)).toEqual([{ step: 'teachers', row_id: 'app:00000000000000a1', code: 'error' }]);
    for (const name of readdirSync(folder, { recursive: true, encoding: 'utf8' })) expect(name).not.toContain(token);
  });
  it('maps a server error to its code without any of the body', async () => {
    mode = 'error';
    expect(await run(runFolder('run-error'))).toEqual({ status: 1, out: [], err: ['error db_unique_violation'] });
  });
  it('refuses two classes that end with the same code before it signs in, listing their row IDs (R15a F1)', async () => {
    const folder = runFolder('run-duplicate', true), before = seen.length;
    expect(await run(folder)).toEqual({ status: 1, out: [], err: ['error duplicate_code'] });
    expect(seen.length, 'no request reached the target').toBe(before);
    expect(JSON.parse(readFileSync(join(folder, 'duplicate-codes.json'), 'utf8'))).toEqual([['cls:ab12', 'row:bbbbbbbbbbbb']]);
  });
  it('refuses a load plan written before the schedule parts existed (plan_changed)', async () => {
    const folder = runFolder('run-old-plan');
    const plan = JSON.parse(readFileSync(join(folder, 'load-plan.json'), 'utf8'));
    delete plan.classes[0].parts;
    const text = JSON.stringify(plan);
    writeFileSync(join(folder, 'load-plan.json'), text);
    const manifest = JSON.parse(readFileSync(join(folder, 'manifest.json'), 'utf8'));
    writeFileSync(join(folder, 'manifest.json'), JSON.stringify({ ...manifest, load_plan_sha256: createHash('sha256').update(text).digest('hex') }));
    const before = seen.length;
    expect(await run(folder)).toEqual({ status: 1, out: [], err: ['error plan_changed'] });
    expect(seen.length).toBe(before);
  });
  it('lets only one apply work in a run folder at a time (review P3)', async () => {
    const folder = runFolder('run-locked'), before = seen.length;
    writeFileSync(join(folder, 'apply.lock'), '');
    expect(await run(folder)).toEqual({ status: 1, out: [], err: ['error run_busy'] });
    expect(seen.length).toBe(before);
  });
  // A state as the classes step leaves it, tied to this plan and this target.
  const loadedState = (folder: string) => writeFileSync(join(folder, 'apply-state.json'), JSON.stringify({
    version: 1, run_id: 'e0000000-0000-4000-8000-000000000001', rooms: {}, classes: { 'cls:ab12': 'c0000000-0000-4000-8000-000000000001' },
    counts: { 'classes.created': 1 }, plan_sha256: createHash('sha256').update(readFileSync(join(folder, 'load-plan.json'))).digest('hex'),
    target: createHash('sha256').update(url).digest('hex').slice(0, 16),
  }));
  it('takes over a lock whose process is gone, and never a lock it cannot read (Claude 01:06 P3)', async () => {
    mode = 'ok';   // the server-error test above leaves the fake target failing
    const folder = runFolder('run-stale-lock');
    const gone = spawnSync(process.execPath, ['-e', '']).pid;
    writeFileSync(join(folder, 'apply.lock'), JSON.stringify({ pid: gone, started: '2026-09-30T00:00:00Z' }));
    const result = await run(folder);
    expect(result.status).toBe(0);
    expect(readdirSync(folder)).not.toContain('apply.lock');
  });
  it('refuses a dry run before the classes step made a run (Claude 01:06 P3)', async () => {
    const folder = runFolder('run-dry-first'), before = seen.length;
    expect(await run(folder, ['apply', '--step', 'sessions', '--dry-run'])).toEqual({ status: 1, out: [], err: ['error run_state_invalid'] });
    expect(seen.slice(before)).not.toContain('POST /rest/v1/rpc/begin_migration_run');
  });
  it('replaces a step\'s counts on a re-run instead of adding them (Claude 01:06 P3)', async () => {
    const folder = runFolder('run-twice');
    loadedState(folder);
    for (let attempt = 0; attempt < 2; attempt++) expect((await run(folder, ['apply', '--step', 'sessions'])).status).toBe(0);
    expect(JSON.parse(readFileSync(join(folder, 'apply-state.json'), 'utf8')).counts)
      .toEqual({ 'classes.created': 1, 'sessions.clash_count': 1, 'sessions.closed_days': 0, 'sessions.created': 4, 'sessions.skipped': 0 });
    expect(JSON.parse(readFileSync(join(folder, 'apply-sessions-clashes.json'), 'utf8'))).toHaveLength(1);
  });
  it('sessions --dry-run writes the clash list and keeps no counts (review P2 #7)', async () => {
    const folder = runFolder('run-dry');
    loadedState(folder);
    const result = await run(folder, ['apply', '--step', 'sessions', '--dry-run']);
    expect(result).toEqual({ status: 0, out: ['sessions.clash_count 1', 'sessions.closed_days 0', 'sessions.created 4', 'sessions.skipped 0', 'ok'], err: [] });
    expect(JSON.parse(readFileSync(join(folder, 'apply-sessions-dry-run-clashes.json'), 'utf8')))
      .toEqual([{ row_id: 'cls:ab12', date: '2026-10-10', start: '10:00', type: 'room', other_code: 'cd34' }]);
    expect(JSON.parse(readFileSync(join(folder, 'apply-state.json'), 'utf8')).counts).toEqual({ 'classes.created': 1 });
    expect(await run(folder, ['apply', '--step', 'rooms', '--dry-run'])).toEqual({ status: 1, out: [], err: ['error usage'] });
  });
  it("reads each room's sharing from the server for the dry run, and refuses a reply of another shape (Claude 04:22 R8 P3 #1)", async () => {
    const folder = runFolder('run-dry-rooms');
    loadedState(folder);
    const before = seen.length;
    expect((await run(folder, ['apply', '--step', 'sessions', '--dry-run'])).status).toBe(0);
    expect(seen.slice(before)).toContain('GET /rest/v1/rooms');
    // The real step does not need it.
    const real = seen.length;
    expect((await run(folder, ['apply', '--step', 'sessions'])).status).toBe(0);
    expect(seen.slice(real)).not.toContain('GET /rest/v1/rooms');
    for (const reply of [{ id: 'x' }, [{ id: 'f0000000-0000-4000-8000-000000000001', allow_shared: 'yes' }], [{ id: 1, allow_shared: true }]]) {
      roomsReply = reply;
      expect(await run(folder, ['apply', '--step', 'sessions', '--dry-run'])).toEqual({ status: 1, out: [], err: ['error db_request_failed'] });
    }
    roomsReply = [];
  });
  it('refuses room rows that would become one room with different sharing before it signs in (Claude 04:22 R8 P3 #1)', async () => {
    const folder = runFolder('run-room-sharing');
    const plan = JSON.parse(readFileSync(join(folder, 'load-plan.json'), 'utf8'));
    plan.rooms = [{ row_id: 'room:r1', branch_row: null, hash: 'r1' }, { row_id: 'room:r2', branch_row: null, hash: 'r2' }];
    const text = JSON.stringify(plan);
    writeFileSync(join(folder, 'load-plan.json'), text);
    const manifest = JSON.parse(readFileSync(join(folder, 'manifest.json'), 'utf8'));
    writeFileSync(join(folder, 'manifest.json'), JSON.stringify({ ...manifest, load_plan_sha256: createHash('sha256').update(text).digest('hex') }));
    writeFileSync(join(folder, 'workbook', `${TABS.rooms.name}.csv`), tabText({ ...TABS.rooms,
      rows: [{ row_id: 'room:r1', room: 'Test Room 1', shared: 'yes' }, { row_id: 'room:r2', room: 'Test Room 1', shared: 'no' }] }));
    const before = seen.length;
    expect(await run(folder, ['apply', '--step', 'rooms'])).toEqual({ status: 1, out: [], err: ['error room_shared_mismatch'] });
    expect(seen.length, 'no request reached the target').toBe(before);
    expect(JSON.parse(readFileSync(join(folder, 'room-sharing.json'), 'utf8'))).toEqual([['room:r1', 'room:r2']]);
    // Any step is refused the same way (Claude 06:21 R8 P3), and once the rows agree the old list is removed.
    expect(await run(folder, ['apply', '--step', 'teachers'])).toEqual({ status: 1, out: [], err: ['error room_shared_mismatch'] });
    writeFileSync(join(folder, 'workbook', `${TABS.rooms.name}.csv`), tabText({ ...TABS.rooms,
      rows: [{ row_id: 'room:r1', room: 'Test Room 1', shared: 'yes' }, { row_id: 'room:r2', room: 'Test Room 1', shared: 'yes' }] }));
    mode = 'clean';
    expect((await run(folder, ['apply', '--step', 'teachers'])).status).toBe(0);
    mode = 'ok';
    expect(readdirSync(folder)).not.toContain('room-sharing.json');
  });
  it("removes the last attempt's clash list when a re-run has none (Claude 04:22 R8 P3 #4)", async () => {
    const folder = runFolder('run-clashes-cleared');
    loadedState(folder);
    for (const dry of [[], ['--dry-run']]) {
      const file = `apply-sessions${dry.length ? '-dry-run' : ''}-clashes.json`;
      mode = 'ok';
      expect((await run(folder, ['apply', '--step', 'sessions', ...dry])).status).toBe(0);
      expect(readdirSync(folder)).toContain(file);
      mode = 'clean';
      expect((await run(folder, ['apply', '--step', 'sessions', ...dry])).status).toBe(0);
      expect(readdirSync(folder)).not.toContain(file);
    }
    mode = 'ok';
  });
  it('leaves a lock another apply took while this one ran (Claude 04:22 R8 P3 #2)', async () => {
    const folder = runFolder('run-lock-taken'), theirs = JSON.stringify({ pid: process.pid, started: '2026-09-30T00:00:00Z' });
    onBegin = () => writeFileSync(join(folder, 'apply.lock'), theirs);
    try {
      expect((await run(folder)).status).toBe(0);
    } finally {
      onBegin = null;
    }
    expect(readFileSync(join(folder, 'apply.lock'), 'utf8')).toBe(theirs);
  });
  it('refuses a load plan changed after projection, and a state made for another plan (review P3)', async () => {
    const folder = runFolder('run-replanned');
    loadedState(folder);
    const changed = readFileSync(join(folder, 'load-plan.json'), 'utf8').replace('"h"', '"h2"');
    writeFileSync(join(folder, 'load-plan.json'), changed);
    expect(await run(folder, ['apply', '--step', 'sessions'])).toEqual({ status: 1, out: [], err: ['error plan_changed'] });
    // With the manifest re-written to the new plan, the state (made for the old plan) still refuses it.
    const manifest = JSON.parse(readFileSync(join(folder, 'manifest.json'), 'utf8'));
    writeFileSync(join(folder, 'manifest.json'), JSON.stringify({ ...manifest, load_plan_sha256: createHash('sha256').update(changed).digest('hex') }));
    const before = seen.length;
    expect(await run(folder, ['apply', '--step', 'sessions'])).toEqual({ status: 1, out: [], err: ['error plan_changed'] });
    expect(seen.slice(before)).toContain('POST /auth/v1/token');
  });
  it('undo records the people to remove before E7 and keeps the ones E7 could not remove (review P2 #6)', async () => {
    const folder = runFolder('run-undo');
    loadedState(folder);
    const result = await run(folder, ['undo']);
    expect(result).toEqual({ status: 0, out: ['undo.classes 1', 'undo.failed 1', 'undo.linked 1', 'undo.removed 1', 'undo.rooms 0', 'ok'], err: [] });
    expect(JSON.parse(readFileSync(join(folder, 'undo-people.json'), 'utf8')))
      .toEqual({ run_id: 'e0000000-0000-4000-8000-000000000001', pending: [], failed: [PEOPLE[1]] });
  });
  it('refuses a load plan that no longer matches the manifest before it signs in (Claude 02:18 R8)', async () => {
    const folder = runFolder('run-tampered'), before = seen.length;
    writeFileSync(join(folder, 'load-plan.json'), readFileSync(join(folder, 'load-plan.json'), 'utf8').replace('"h"', '"h2"'));
    expect(await run(folder)).toEqual({ status: 1, out: [], err: ['error plan_changed'] });
    expect(seen.length, 'no request reached the target').toBe(before);
  });
  it('never takes over a lock whose process is alive (Claude 02:18 R8)', async () => {
    const folder = runFolder('run-live-lock'), before = seen.length, lock = JSON.stringify({ pid: process.pid, started: '2026-09-30T00:00:00Z' });
    writeFileSync(join(folder, 'apply.lock'), lock);
    expect(await run(folder)).toEqual({ status: 1, out: [], err: ['error run_busy'] });
    expect(readFileSync(join(folder, 'apply.lock'), 'utf8')).toBe(lock);
    expect(seen.length).toBe(before);
  });
  it("removes the last attempt's issue list when a re-run has none (Claude 02:18 R8)", async () => {
    mode = 'ok';
    const folder = runFolder('run-issues-cleared');
    expect((await run(folder)).status).toBe(0);
    expect(readdirSync(folder)).toContain('apply-teachers-issues.json');
    mode = 'clean';
    expect((await run(folder)).status).toBe(0);
    expect(readdirSync(folder)).not.toContain('apply-teachers-issues.json');
    mode = 'ok';
  });
  it("keeps a dry run's issues in their own file (Claude 02:18 R8)", async () => {
    const folder = runFolder('run-dry-issues');
    loadedState(folder);
    mode = 'error';
    expect((await run(folder, ['apply', '--step', 'sessions', '--dry-run'])).status).toBe(0);
    mode = 'ok';
    expect(JSON.parse(readFileSync(join(folder, 'apply-sessions-dry-run-issues.json'), 'utf8'))).toEqual([{ step: 'sessions', row_id: 'cls:ab12', code: '22023' }]);
    expect(readdirSync(folder)).not.toContain('apply-sessions-issues.json');
  });
  it('refuses a synthetic run against a target that carries the real-data marker', async () => {
    mode = 'marked';
    expect(await run(runFolder('run-marked'))).toEqual({ status: 1, out: [], err: ['error target_marker_found'] });
    mode = 'ok';
  });
});

describe('R16 canary: health', { timeout: 60_000 }, () => {
  const KEYS = ['reports_waiting', 'reports_waiting_over_48h', 'reports_returned', 'reports_draft_over_48h', 'sessions_unreported_over_48h',
    'teachers_active', 'teachers_never_signed_in', 'classes_without_session_next_7d', 'classes_sessions_end_within_14d',
    'roster_pupils_without_class', 'nologin_bad_account_must_be_0', 'nologin_orphans_must_be_0', 'migration_runs_open_must_be_0',
    'pay_locks_enabled_must_be_0', 'imports_enabled_must_be_0'];
  const health = (cwd?: string) => cliRun(['health', '--url', url, '--anon-key', 'synthetic-anon-key-000000'], cwd);
  it('prints the 15 counts and flags a failing check; nothing is written to disk; it signs out', async () => {
    mode = 'ok';
    healthReply = Object.fromEntries(KEYS.map((key, index) => [key, key === 'nologin_orphans_must_be_0' ? 1 : key.endsWith('_must_be_0') ? 0 : index]));
    const before = seen.length, cwd = mkdtempSync(join(temp, 'health-cwd-'));
    const result = await health(cwd);
    expect(result.status).toBe(0);
    expect(result.out).toEqual([...KEYS.map((key, index) => `health.${key} ${key === 'nologin_orphans_must_be_0' ? 1 : key.endsWith('_must_be_0') ? 0 : index}`),
      'health.attention 1'].sort().concat('ok'));
    expect(readdirSync(cwd)).toEqual([]);
    expect(seen.slice(before)).toEqual(['POST /auth/v1/token', 'GET /rest/v1/ops_settings', 'POST /rest/v1/rpc/ops_health', 'POST /auth/v1/logout']);
  });
  it('counts a missing, negative or fractional value and any extra key as attention, and never prints an extra key (Claude 03:13)', async () => {
    healthReply = { ...Object.fromEntries(KEYS.slice(2).map(key => [key, 0])), reports_returned: -1, reports_draft_over_48h: 1.5,
      attention: 7, unknown_key: 3, [mark('key')]: 5, teachers_active: mark('value') };
    const result = await health();
    expect(result.status).toBe(0);
    // reports_waiting and reports_waiting_over_48h missing, -1, 1.5 and the marked value: 5; three extra keys.
    expect(result.out).toContain('health.missing 5');
    expect(result.out).toContain('health.unknown_key 3');
    expect(result.out).toContain('health.attention 8');
    expect(result.out.filter(line => line.startsWith('health.attention '))).toHaveLength(1);
  });
  it('refuses a reply that is not one object of counts', async () => {
    for (const reply of [null, [], 42, 'page']) {
      healthReply = reply;
      expect(await health(), JSON.stringify(reply)).toEqual({ status: 1, out: [], err: ['error db_request_failed'] });
    }
  });
  it('signs out when the marker check refuses the target (Claude 03:13)', async () => {
    mode = 'marked';
    const before = seen.length;
    expect(await health()).toEqual({ status: 1, out: [], err: ['error target_marker_found'] });
    mode = 'ok';
    expect(seen.slice(before)).toEqual(['POST /auth/v1/token', 'GET /rest/v1/ops_settings', 'POST /auth/v1/logout']);
  });
  it('takes no run folder', async () => {
    const before = seen.length;
    expect(await cliRun(['health', '--run', temp, '--url', url, '--anon-key', 'synthetic-anon-key-000000'])).toEqual({ status: 1, out: [], err: ['error usage'] });
    expect(seen.length, 'no request reached the target').toBe(before);
  });
});

describe('R14 canary: cutover (Claude 03:13 R14 P2 #3)', { timeout: 60_000 }, () => {
  const folder = runFolder('run-cutover');
  const cutover = (extra: string[] = ['--run', folder]) => cliRun(['cutover', ...extra, '--url', url, '--anon-key', 'synthetic-anon-key-000000']);
  it('sets T to 00:00 Bangkok on the go-live day with pay locks off, checks the saved row and prints no value of it', async () => {
    mode = 'ok';
    cutoverReply = { org_id: mark('org'), cutover_at: '2026-10-05T17:00:00+00:00', pay_locks_enabled: false, imports_enabled: false,
      real_data_marker: null, updated_by: mark('actor') };
    const before = seen.length;
    expect(await cutover()).toEqual({ status: 0, out: ['cutover.checked 1', 'cutover.go_live.2026-10-06 1', 'ok'], err: [] });
    expect(seen.slice(before)).toEqual(['POST /auth/v1/token', 'GET /rest/v1/ops_settings', 'POST /rest/v1/rpc/set_ops_settings', 'POST /auth/v1/logout']);
    // T from the run's load plan (go-live 2026-10-06), at 00:00 Bangkok, with pay locks off (Claude 05:07 P3).
    expect(cutoverBody).toEqual({ p_cutover_at: '2026-10-06T00:00:00+07:00', p_pay_locks_enabled: false });
  });
  it('refuses a saved row that does not match, and a missing run or a typed date before it signs in', async () => {
    for (const reply of [{ cutover_at: '2026-10-06T00:00:00+00:00', pay_locks_enabled: false }, { cutover_at: '2026-10-05T17:00:00Z', pay_locks_enabled: true }, null]) {
      cutoverReply = reply;
      expect(await cutover(), JSON.stringify(reply)).toEqual({ status: 1, out: [], err: ['error db_request_failed'] });
    }
    const before = seen.length;
    for (const extra of [[], ['--go-live', '2026-10-06'], ['--run', folder, '--go-live', '2026-10-06']]) expect(await cutover(extra)).toEqual({ status: 1, out: [], err: ['error usage'] });
    expect(seen.length, 'no request reached the target').toBe(before);
  });
});

describe('R16 canary: sweep-orphans (Claude 03:13 runbook P3)', { timeout: 60_000 }, () => {
  it('calls the orphan sweep as the signed-in admin and prints counts only, never an ID', async () => {
    mode = 'ok';
    const before = seen.length;
    expect(await cliRun(['sweep-orphans', '--url', url, '--anon-key', 'synthetic-anon-key-000000']))
      .toEqual({ status: 0, out: ['orphans.failed 2', 'orphans.removed 2', 'ok'], err: [] });
    expect(seen.slice(before)).toEqual(['POST /auth/v1/token', 'GET /rest/v1/ops_settings', 'POST /functions/v1/sweep-nologin-orphans', 'POST /auth/v1/logout']);
  });
  it('refuses a reply of another shape without a crash, and signs out (Claude 05:07 P3)', async () => {
    for (const reply of [null, [], { ok: true }, { ok: true, deleted: -1, failed: [] }, { ok: true, deleted: 1.5, failed: [] }, { ok: true, deleted: 1, failed: 'x' }]) {
      sweepReply = reply;
      const before = seen.length;
      expect(await cliRun(['sweep-orphans', '--url', url, '--anon-key', 'synthetic-anon-key-000000']), JSON.stringify(reply))
        .toEqual({ status: 1, out: [], err: ['error edge_failed'] });
      expect(seen.slice(before).at(-1)).toBe('POST /auth/v1/logout');
    }
    sweepReply = undefined;
  });
});

describe('R17 P2 canary: sweep-classless (Claude 06:21)', { timeout: 60_000 }, () => {
  const sweep = (extra: string[]) => cliRun(['sweep-classless', ...extra, '--url', url, '--anon-key', 'synthetic-anon-key-000000']);
  it('purges the pupils an undo left in no class through E7 with the DR number, and prints counts only', async () => {
    mode = 'ok';
    const folder = runFolder('run-classless');
    classlessPages = [[PEOPLE[0], PEOPLE[1]], [PEOPLE[1]]];
    classlessBodies = [];
    expect(await sweep(['--run', folder, '--request', 'DR-2026-001'])).toEqual({ status: 0, out: ['classless.failed 1', 'classless.removed 1', 'ok'], err: [] });
    expect(classlessBodies).toEqual([{ user_ids: [PEOPLE[0], PEOPLE[1]], reason: 'request', request: 'DR-2026-001' }]);
  });
  it('refuses a missing or malformed request number, or no run, before it signs in', async () => {
    const folder = runFolder('run-classless-refused'), before = seen.length;
    for (const extra of [['--run', folder], ['--run', folder, '--request', 'DR-26-1'], ['--run', folder, '--request', 'dr-2026-001'], ['--request', 'DR-2026-001']])
      expect(await sweep(extra), JSON.stringify(extra)).toEqual({ status: 1, out: [], err: ['error usage'] });
    expect(seen.length).toBe(before);
  });
  it('refuses a list of another shape', async () => {
    const folder = runFolder('run-classless-shape');
    for (const page of [[mark('person')], [{ id: PEOPLE[0] }]]) {
      classlessPages = [page as unknown[]];
      expect(await sweep(['--run', folder, '--request', 'DR-2026-001'])).toEqual({ status: 1, out: [], err: ['error db_request_failed'] });
    }
    classlessPages = [];
  });
});

// One deletion request for one pupil. The profile read answers from profileReplies (before E7, then after it), E7 from
// removeReplies, and every body E7 gets goes to nologinBodies.
describe('purge-pupil: one deletion request (Claude 30 Sep 19:47 privacy P2 #2; the profile read before and after E7)', { timeout: 60_000 }, () => {
  const pupil = PEOPLE[0], other = PEOPLE[1], request = ['--request', 'DR-2026-007'];
  const purge = (extra: string[], cwd?: string) => cliRun(['purge-pupil', ...extra, '--url', url, '--anon-key', 'synthetic-anon-key-000000'], cwd);
  const row = (who = pupil, status = 'roster_only') => [{ id: who, status }];
  const gone = { ok: true, removed: [pupil], failed: [] };
  // E7's reply, and the profile reads in order: by default the pupil before E7, and no row after it.
  const arm = (reply: unknown, profiles: unknown[] = [row(), []]) => { removeReplies = [reply]; profileReplies = profiles; nologinBodies = []; profileReads = []; };
  const removal = (who = pupil) => ['POST remove-nologin-people', { user_ids: [who], reason: 'request', request: 'DR-2026-007' }];
  // The one read the CLI makes: columns id and status, filtered by the exact lower-case UUID.
  const read = `/rest/v1/profiles?select=id,status&id=eq.${pupil}`;
  afterAll(() => { removeReplies = undefined; profileReplies = []; });

  it('reads the profile, purges exactly this pupil through E7, finds the profile gone, and prints counts only, never the UUID', async () => {
    mode = 'ok';
    arm(gone);
    const before = seen.length, cwd = mkdtempSync(join(temp, 'purge-cwd-'));
    const result = await purge(['--user', pupil, ...request], cwd);
    expect(result).toEqual({ status: 0, out: ['purge.failed 0', 'purge.removed 1', 'ok'], err: [] });
    expect(JSON.stringify(result)).not.toContain(pupil.slice(-12));
    expect(nologinBodies).toEqual([removal()]);
    expect(profileReads).toEqual([read, read]);
    expect(seen.slice(before)).toEqual(['POST /auth/v1/token', 'GET /rest/v1/ops_settings', 'GET /rest/v1/profiles',
      'POST /functions/v1/remove-nologin-people', 'GET /rest/v1/profiles', 'POST /auth/v1/logout']);
    // No run folder, and nothing is written to disk.
    expect(readdirSync(cwd)).toEqual([]);
  });
  it('reads an upper-case UUID as the lower-case one E7 answers with', async () => {
    arm(gone);
    expect(await purge(['--user', pupil.toUpperCase(), ...request])).toEqual({ status: 0, out: ['purge.failed 0', 'purge.removed 1', 'ok'], err: [] });
    expect(nologinBodies).toEqual([removal()]);
    expect(profileReads).toEqual([read, read]);
  });
  it('refuses a missing or malformed UUID or DR number, --run and a repeated option before it signs in', async () => {
    const before = seen.length;
    for (const extra of [request, ['--user', pupil.slice(0, -1), ...request], ['--user', pupil.replaceAll('-', ''), ...request],
      ['--user', `{${pupil}}`, ...request], ['--user', `${pupil.slice(0, -1)}g`, ...request], ['--user', `${pupil},${other}`, ...request],
      ['--user', pupil], ['--user', pupil, '--request', 'DR-26-1'], ['--user', pupil, '--request', 'dr-2026-007'],
      ['--user', pupil, '--request', 'DR-2026-0071'], ['--user', pupil, ...request, other],
      // No run folder any more (its load plan is deleted after go-live, DATA_RULES rule 30).
      ['--run', temp, '--user', pupil, ...request],
      // A repeat is refused, never read as its last value: another pupil first, the same pupil twice, a second DR
      // number, and a second --url (the helper adds one).
      ['--user', other, '--user', pupil, ...request], [`--user=${other}`, '--user', pupil, ...request], ['--user', pupil, '--user', pupil, ...request],
      ['--user', pupil, ...request, '--request', 'DR-2026-008'], ['--user', pupil, ...request, '--url', url]])
      expect(await purge(extra), JSON.stringify(extra)).toEqual({ status: 1, out: [], err: ['error usage'] });
    expect(seen.length, 'no request reached the target').toBe(before);
  });
  it('stops with pupil_not_found before E7 unless the read finds exactly this pupil, roster_only; nothing is deleted', async () => {
    // No row (a wrong ID, or another school's pupil), a pupil with a login or paused, another person, two rows, and
    // replies of another shape.
    for (const profiles of [[], row(pupil, 'active'), row(pupil, 'frozen'), row(other), [...row(), ...row()], [{ id: pupil }],
      row()[0], null, [null], mark('page')]) {
      arm(gone, [profiles]);
      const before = seen.length;
      expect(await purge(['--user', pupil, ...request]), JSON.stringify(profiles)).toEqual({ status: 1, out: [], err: ['error pupil_not_found'] });
      expect(nologinBodies, 'E7 is never called').toEqual([]);
      expect(profileReads).toEqual([read]);
      expect(seen.slice(before)).toEqual(['POST /auth/v1/token', 'GET /rest/v1/ops_settings', 'GET /rest/v1/profiles', 'POST /auth/v1/logout']);
    }
  });
  it('ends with pupil_not_removed when E7 names the pupil but the profile is still there (E7 also names IDs Auth does not know)', async () => {
    for (const after of [row(), row(pupil, 'active'), null, mark('page')]) {
      arm(gone, [row(), after]);
      const before = seen.length;
      expect(await purge(['--user', pupil, ...request]), JSON.stringify(after))
        .toEqual({ status: 1, out: ['purge.failed 1', 'purge.removed 0'], err: ['error pupil_not_removed'] });
      expect(nologinBodies).toEqual([removal()]);
      expect(profileReads).toEqual([read, read]);
      expect(seen.slice(before).at(-1)).toBe('POST /auth/v1/logout');
    }
  });
  it('a failed purge, another pupil or a reply of another shape is not counted as removed; it still signs out', async () => {
    for (const reply of [{ ok: false, removed: [], failed: [{ id: pupil, code: 'purge_failed' }] },
      { ok: false, removed: [], failed: [{ id: pupil, code: 'auth_delete_failed' }] }, { ok: true, removed: [other], failed: [] },
      { ok: true, removed: pupil, failed: [] }, { ok: true }, null, [pupil], mark('reply')]) {
      arm(reply);
      const before = seen.length;
      expect(await purge(['--user', pupil, ...request]), JSON.stringify(reply))
        .toEqual({ status: 1, out: ['purge.failed 1', 'purge.removed 0'], err: ['error pupil_not_removed'] });
      expect(nologinBodies).toEqual([removal()]);
      // The profile is read again only after E7 names the pupil as removed.
      expect(profileReads).toEqual([read]);
      expect(seen.slice(before).at(-1)).toBe('POST /auth/v1/logout');
    }
  });
  it('an E7 or read error, or a dropped connection, prints its code only, never a count', async () => {
    for (const [reply, code] of [[raw(500, { error: mark('crash') }), 'edge_failed'], [raw(403, { error: 'admin_required' }), 'admin_required'],
      [raw(0), 'network_failed']] as [unknown, string][]) {
      arm(reply);
      expect(await purge(['--user', pupil, ...request]), code).toEqual({ status: 1, out: [], err: [`error ${code}`] });
      expect(nologinBodies).toEqual([removal()]);
    }
    // The read before E7 fails (E7 is never called), or the read after it.
    for (const [profiles, code, bodies] of [[[raw(500, { message: mark('down') })], 'http_failed', []], [[raw(0)], 'network_failed', []],
      [[row(), raw(0)], 'network_failed', [removal()]]] as [unknown[], string, unknown[]][]) {
      arm(gone, profiles);
      const before = seen.length;
      expect(await purge(['--user', pupil, ...request]), code).toEqual({ status: 1, out: [], err: [`error ${code}`] });
      expect(nologinBodies).toEqual(bodies);
      expect(seen.slice(before).at(-1)).toBe('POST /auth/v1/logout');
    }
  });
  it('refuses a target that carries the real-data marker before any read or E7, and signs out', async () => {
    arm(gone);
    mode = 'marked';
    try {
      const before = seen.length;
      expect(await purge(['--user', pupil, ...request])).toEqual({ status: 1, out: [], err: ['error target_marker_found'] });
      expect(seen.slice(before)).toEqual(['POST /auth/v1/token', 'GET /rest/v1/ops_settings', 'POST /auth/v1/logout']);
      expect(nologinBodies).toEqual([]);
      expect(profileReads).toEqual([]);
    } finally { mode = 'ok'; }
  });
});

describe('nologin-check: E1, E2 and G1 on a live target (Claude 30 Sep 06:50, 08:12)', { timeout: 60_000 }, () => {
  const pupil = PEOPLE[0], leftover = PEOPLE[1], ref = 'new:000000000000c4ec';
  const check = () => cliRun(['nologin-check', '--url', url, '--anon-key', 'synthetic-anon-key-000000']);
  const health = (classless: number, bad = 0) => ({ roster_pupils_without_class: classless, nologin_bad_account_must_be_0: bad, reports_waiting: mark('extra') });
  const refused: [number, unknown] = [409, { error: 'account_not_eligible', message: mark('edge') }];
  const denied: [number, unknown] = [403, { code: '42501', message: mark('denied'), details: mark('details') }];
  const six = (): [number, unknown][] => [refused, refused, refused, refused, denied, denied];
  const made = (who: string, created: boolean) => ({ ok: true, created: created ? 1 : 0, existing: created ? 0 : 1, members_added: 0,
    people: [{ source_ref: ref, person_id: who, created }] });
  const gone = (who: string) => ({ ok: true, removed: [who], failed: [] });
  // Health reads of a clean run: before, after E5, after the six probes, after E7.
  function arm({ records = [made(pupil, true)] as unknown[], answers = six(), healths = [health(3), health(4), health(4), health(3)] as unknown[],
    removes = [gone(pupil)] as unknown[] } = {}) {
    nologinRecords = records; nologinAnswers = answers; healthReplies = healths; removeReplies = removes; nologinBodies = []; removeTimes = [];
  }
  const probes = [
    ['POST reset-student-password', { student_id: pupil }],
    ['POST invite-parent', { student_id: pupil, email: 'nologin.check.parent@example.test' }],
    ['POST freeze-account', { user_id: pupil, frozen: true }],
    ['POST freeze-account', { user_id: pupil, frozen: false }],
    [`PATCH profiles?id=eq.${pupil}`, { status: 'active' }],
    ['POST guardian_links', { guardian_id: pupil, student_id: pupil }],
  ];
  const record = ['POST bulk-people', { people: [{ source_ref: ref, display_name: 'Check Pupil' }] }];
  const removal = (who = pupil) => ['POST remove-nologin-people', { user_ids: [who], reason: 'undo' }];
  afterAll(() => { removeReplies = undefined; healthReplies = []; });

  it('records the pupil, gets six refusals in order, checks they changed nothing, removes it with an undo, and prints counts only', async () => {
    arm();
    expect(await check()).toEqual({ status: 0, err: [], out: ['health.nologin_bad_account_must_be_0 0', 'nologin.after_bad 0', 'nologin.expected 6',
      'nologin.recorded 1', 'nologin.refused 6', 'nologin.removed 1', 'ok'] });
    expect(nologinBodies).toEqual([record, ...probes, removal()]);
    expect(healthReplies).toEqual([]);
  });
  it('stops at the first answer that is not a refusal, prints its step, and still removes the pupil', async () => {
    arm({ answers: [refused, refused, [200, { ok: true, note: mark('ok') }]], healths: [health(3), health(4), health(3)] });
    expect(await check()).toEqual({ status: 1, err: ['error nologin_not_refused'], out: ['health.nologin_bad_account_must_be_0 0',
      'nologin.expected 6', 'nologin.recorded 1', 'nologin.refused 2', 'nologin.removed 1', 'nologin.step 3'] });
    expect(nologinBodies).toEqual([record, ...probes.slice(0, 3), removal()]);
    arm({ answers: [refused, refused, refused, refused, [204, null]], healths: [health(3), health(4), health(3)] });
    expect(await check()).toMatchObject({ status: 1, err: ['error nologin_not_refused'] });
    expect(nologinBodies).toEqual([record, ...probes.slice(0, 5), removal()]);
  });
  it("another refusal is not the expected one (a wrong code, a wrong status, a server error, anon's 401): nologin_probe_failed", async () => {
    for (const answer of [[403, { error: 'student_access_denied' }], [400, { error: 'account_not_eligible' }], [409, { error: 'operation_failed' }],
      [500, { error: mark('crash') }]] as [number, unknown][]) {
      arm({ answers: [answer], healths: [health(3), health(4), health(3)] });
      const result = await check();
      expect(result).toMatchObject({ status: 1, err: ['error nologin_probe_failed'] });
      expect(result.out).toEqual(expect.arrayContaining(['nologin.refused 0', 'nologin.step 1', 'nologin.removed 1']));
    }
    // A 401 with 42501 means the write ran as anon: the admin's wall was not tested (Claude 08:12 P3 #4).
    for (const [fifth, step] of [[[403, { code: '42P01' }], 'nologin.step 5'], [[401, { code: '42501' }], 'nologin.step 5']] as [[number, unknown], string][]) {
      arm({ answers: [refused, refused, refused, refused, fifth, denied], healths: [health(3), health(4), health(3)] });
      const result = await check();
      expect(result).toMatchObject({ status: 1, err: ['error nologin_probe_failed'] });
      expect(result.out).toEqual(expect.arrayContaining(['nologin.refused 4', step]));
    }
    arm({ answers: [refused, refused, refused, refused, denied, [409, { code: '42501' }]], healths: [health(3), health(4), health(3)] });
    const last = await check();
    expect(last).toMatchObject({ status: 1, err: ['error nologin_probe_failed'] });
    expect(last.out).toContain('nologin.step 6');
  });
  it('an Auth user that is not locked, or a pupil that is not a classless roster pupil, stops before any refusal is tried', async () => {
    for (const healths of [[health(3), health(4, 1), health(3)], [health(3), health(3), health(3)]]) {
      arm({ healths });
      const result = await check();
      expect(result).toMatchObject({ status: 1, err: ['error nologin_account_unsafe'] });
      expect(nologinBodies).toEqual([record, removal()]);
    }
  });
  it('checks that the six refusals changed nothing: the Auth user still locked, the pupil still classless (Claude 08:12 P3 #3)', async () => {
    for (const [checked, bad] of [[health(4, 1), 1], [health(4, 3), 3], [health(3), 0], [health(5), 0]] as [unknown, number][]) {
      arm({ healths: [health(3), health(4), checked, health(3)] });
      const result = await check();
      expect(result).toMatchObject({ status: 1, err: ['error nologin_account_unsafe'] });
      // The bad count read after the refusals prints beside the one read before them (Claude 09:04 P3 #1).
      expect(result.out).toEqual(expect.arrayContaining(['health.nologin_bad_account_must_be_0 0', `nologin.after_bad ${bad}`, 'nologin.refused 6', 'nologin.removed 1']));
      expect(nologinBodies).toEqual([record, ...probes, removal()]);
    }
  });
  it('removes a pupil an earlier run left behind first, then checks a pupil of its own (Claude 08:12 P3 #2)', async () => {
    arm({ records: [made(leftover, false), made(pupil, true)], removes: [gone(leftover), gone(pupil)],
      healths: [health(4), health(3), health(4), health(4), health(3)] });
    expect(await check()).toEqual({ status: 0, err: [], out: ['health.nologin_bad_account_must_be_0 0', 'nologin.after_bad 0', 'nologin.expected 6',
      'nologin.leftover 1', 'nologin.recorded 1', 'nologin.refused 6', 'nologin.removed 1', 'ok'] });
    expect(nologinBodies).toEqual([record, removal(leftover), record, ...probes, removal()]);
    // A leftover that cannot be removed: no probe runs.
    arm({ records: [made(leftover, false)], removes: [{ ok: false, removed: [], failed: [{ id: leftover, code: 'purge_failed' }] }], healths: [health(4)] });
    expect(await check()).toEqual({ status: 1, err: ['error nologin_not_removed'], out: ['nologin.removed 0'] });
    expect(nologinBodies).toEqual([record, removal(leftover), removal(leftover), removal(leftover)]);
    // Removed, but E5 then still finds it: nothing is probed.
    arm({ records: [made(leftover, false), made(leftover, false)], removes: [gone(leftover)], healths: [health(4), health(3)] });
    expect(await check()).toMatchObject({ status: 1, err: ['error edge_failed'] });
    expect(nologinBodies).toEqual([record, removal(leftover), record]);
    // E7 names the leftover, but the classless count does not go down by one: not removed, nothing is probed (09:04 P3 #2).
    for (const after of [health(4), health(2)]) {
      arm({ records: [made(leftover, false)], removes: [gone(leftover)], healths: [health(4), after] });
      expect(await check()).toEqual({ status: 1, err: ['error nologin_not_removed'], out: ['nologin.removed 0'] });
      expect(nologinBodies).toEqual([record, removal(leftover)]);
    }
  });
  it('tries E7 up to three times, 2 s and then 5 s apart, also after a server or network error (Claude 08:12 P3 #1, 09:04 P3 #2, #3)', async () => {
    // A purge whose Auth delete failed, then a server error: the third try completes it, after the two waits.
    const failed = { ok: false, removed: [], failed: [{ id: pupil, code: 'auth_delete_failed' }] };
    arm({ removes: [failed, raw(500, { error: mark('crash') }), gone(pupil)] });
    expect(await check()).toMatchObject({ status: 0, out: expect.arrayContaining(['nologin.refused 6', 'nologin.removed 1', 'ok']) });
    expect(nologinBodies.slice(-3)).toEqual([removal(), removal(), removal()]);
    expect(removeTimes[1] - removeTimes[0]).toBeGreaterThanOrEqual(1_900);
    expect(removeTimes[2] - removeTimes[1]).toBeGreaterThanOrEqual(4_900);
    // A dropped connection is tried again too.
    arm({ removes: [raw(0), gone(pupil)] });
    expect(await check()).toMatchObject({ status: 0, out: expect.arrayContaining(['nologin.removed 1', 'ok']) });
    expect(nologinBodies.slice(-2)).toEqual([removal(), removal()]);
  });
  it('an ops_health failure after E7 is not counted as removed (Claude 09:04 P3 #2)', async () => {
    arm({ healths: [health(3), health(4), health(4), mark('broken')] });
    const result = await check();
    expect(result).toMatchObject({ status: 1, err: ['error nologin_not_removed'] });
    expect(result.out).toEqual(expect.arrayContaining(['nologin.refused 6', 'nologin.removed 0']));
    expect(nologinBodies).toEqual([record, ...probes, removal()]);
  });
  it('a removal that does not happen prints removed 0 and nologin_not_removed', async () => {
    // E7 never names the pupil in 3 tries, or the classless count does not go back. Which replies name the pupil
    // (not a failed purge, another pupil or an odd shape) is unit-tested with removedBy in apply.test.ts, so the
    // 7 s of waits run once here.
    for (const [removes, healths] of [
      [[{ ok: false, removed: [], failed: [{ id: pupil, code: 'purge_failed' }] }], [health(3), health(4), health(4), health(3)]],
      [[gone(pupil)], [health(3), health(4), health(4), health(4)]]] as [unknown[], unknown[]][]) {
      arm({ removes, healths });
      const result = await check();
      expect(result).toMatchObject({ status: 1, err: ['error nologin_not_removed'] });
      expect(result.out).toEqual(expect.arrayContaining(['nologin.refused 6', 'nologin.removed 0']));
    }
  });
  it('an E5 reply that is not exactly the check pupil stops before any refusal; a marked target is refused before any write', async () => {
    for (const odd of [{ ok: true, people: [{ source_ref: ref, person_id: mark('id'), created: true }] },
      { ok: true, people: [{ source_ref: 'new:00000000000000aa', person_id: pupil, created: true }] },
      { ok: true, people: [{ source_ref: ref, person_id: pupil, created: 'yes' }] },
      { ok: true, people: [made(pupil, true).people[0], made(leftover, true).people[0]] }]) {
      arm({ records: [odd] });
      expect(await check()).toMatchObject({ status: 1, err: ['error edge_failed'] });
      expect(nologinBodies).toEqual([record]);
    }
    arm();
    mode = 'marked';
    try {
      expect(await check()).toMatchObject({ status: 1, err: ['error target_marker_found'] });
      expect(nologinBodies).toEqual([]);
    } finally { mode = 'ok'; }
  });
});
