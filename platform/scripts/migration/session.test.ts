import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { mapError } from './errors.ts';
import { AdminSession } from './session.ts';
import { checkMarker, chooseTarget, loadAllowList, type Listed } from './targets.ts';

type Call = { url: string; method: string; headers: Record<string, string>; body: unknown };
/** A fake target: answers by path, records every call (URL, headers, body). */
function fake(routes: Record<string, (call: Call) => [number, unknown]>) {
  const calls: Call[] = [];
  const fetchImpl = async (url: string, init: RequestInit) => {
    const call = { url, method: String(init.method), headers: init.headers as Record<string, string>, body: init.body ? JSON.parse(String(init.body)) : null };
    calls.push(call);
    const path = new URL(url).pathname + new URL(url).search;
    const route = Object.entries(routes).find(([prefix]) => path.startsWith(prefix));
    const [status, body] = route ? route[1](call) : [404, { message: 'not found' }];
    return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  };
  return { calls, fetchImpl };
}
const target = { url: 'http://127.0.0.1:54321', anonKey: 'synthetic-anon-key-000000' };
const token = (expires = 3600) => (): [number, unknown] => [200, { access_token: 'synthetic-access', refresh_token: 'synthetic-refresh', expires_in: expires }];
const caught = async (work: () => Promise<unknown>) => { try { await work(); } catch (error) { return mapError(error, new Map([['Run has reports', 'run_has_reports']])); } return null; };

describe('AdminSession', () => {
  it('signs in with the password grant and calls only its target with the bearer token', async () => {
    const f = fake({ '/auth/v1/token?grant_type=password': token(), '/rest/v1/rpc/migration_verify': () => [200, { classes: 3 }] });
    const session = new AdminSession(target, f.fetchImpl);
    await session.signIn('synthetic.admin@example.test', 'Synthetic-Password-1');
    expect(await session.rpc('migration_verify', { p_run: 'x' })).toEqual({ classes: 3 });
    expect(f.calls.map(call => new URL(call.url).origin)).toEqual([target.url, target.url]);
    expect(f.calls[1].headers).toMatchObject({ apikey: target.anonKey, authorization: 'Bearer synthetic-access' });
  });
  it('maps failures to codes: bad credentials, SQLSTATEs, fixed texts, Edge refusals and HTTP errors', async () => {
    const f = fake({
      '/auth/v1/token': () => [400, { error: 'invalid_grant', error_description: 'Synthetic value' }],
    });
    expect(await caught(() => new AdminSession(target, f.fetchImpl).signIn('a@example.test', 'x'))).toEqual({ code: 'auth_invalid_credentials' });
    const g = fake({
      '/auth/v1/token': token(),
      '/rest/v1/rpc/undo_migration_run': () => [403, { code: '42501', message: 'Run has reports', details: 'Synthetic value' }],
      '/rest/v1/rpc/import_rooms': () => [409, { code: '23505', message: 'duplicate key value violates unique constraint "rooms_org_id_name_key"', details: 'Key (name)=(Synthetic value)' }],
      '/rest/v1/rpc/other': () => [502, 'Synthetic value'],
      '/functions/v1/bulk-people': () => [409, { error: 'account_not_eligible' }],
      '/functions/v1/remove-nologin-people': () => [500, { error: 'Synthetic value' }],
    });
    const session = new AdminSession(target, g.fetchImpl);
    await session.signIn('a@example.test', 'x');
    expect(await caught(() => session.rpc('undo_migration_run', {}))).toEqual({ code: 'run_has_reports' });
    expect(await caught(() => session.rpc('import_rooms', {}))).toEqual({ code: 'db_unique_violation' });
    expect(await caught(() => session.rpc('other', {}))).toEqual({ code: 'http_failed' });
    expect(await caught(() => session.edge('bulk-people', {}))).toEqual({ code: 'account_not_eligible' });
    expect(await caught(() => session.edge('remove-nologin-people', {}))).toEqual({ code: 'edge_failed' });
  });
  it('keeps no value from an error body, even in the error object', async () => {
    const g = fake({ '/auth/v1/token': token(), '/rest/v1/rpc/import_rooms': () => [409, { code: '23505', message: 'Key (name)=(Synthetic value)', hint: 'Synthetic value' }] });
    const session = new AdminSession(target, g.fetchImpl);
    await session.signIn('a@example.test', 'x');
    let error: (Error & Record<string, unknown>) | undefined;
    try { await session.rpc('import_rooms', {}); } catch (caught) { error = caught as Error & Record<string, unknown>; }
    expect(error?.code).toBe('23505');
    expect(JSON.stringify({ ...error, message: error?.message })).not.toContain('Synthetic value');
  });
  it('refreshes the token when less than 5 minutes are left, and forgets it on sign-out even if the server fails', async () => {
    let clock = 0;
    const f = fake({ '/auth/v1/token?grant_type=password': token(600), '/auth/v1/token?grant_type=refresh_token': token(3600),
      '/rest/v1/rpc/migration_verify': () => [200, {}], '/auth/v1/logout': () => [500, {}] });
    const session = new AdminSession(target, f.fetchImpl, () => clock);
    await session.signIn('a@example.test', 'x');
    clock = 400_000;
    await session.rpc('migration_verify', {});
    expect(f.calls.map(call => new URL(call.url).search)).toEqual(['?grant_type=password', '?grant_type=refresh_token', '']);
    await session.signOut();
    expect(await caught(() => session.rpc('migration_verify', {}))).toEqual({ code: 'auth_session_expired' });
  });
  it('refuses a target URL with a path, query or credentials, and unsafe RPC or function names', async () => {
    for (const url of ['http://127.0.0.1:54321/rest', 'http://127.0.0.1:54321?x=1', 'http://user:pass@127.0.0.1:54321']) {
      expect(() => new AdminSession({ url, anonKey: 'k' })).toThrow();
    }
    const f = fake({ '/auth/v1/token': token() });
    const session = new AdminSession(target, f.fetchImpl);
    await session.signIn('a@example.test', 'x');
    expect(await caught(() => session.rpc('x/../y', {}))).toEqual({ code: 'internal_error' });
    expect(await caught(() => session.edge('../x', {}))).toEqual({ code: 'internal_error' });
  });
});

describe('targets', () => {
  const temp = mkdtempSync(join(tmpdir(), 'migration-test-'));
  afterAll(() => rmSync(temp, { recursive: true, force: true }));
  const places = { originals: join(temp, 'data'), realData: join(temp, 'real'), repo: join(temp, 'repo'), synthetic: [temp] };
  mkdirSync(places.realData);
  const listed: Listed[] = [
    { name: 'real-data', kind: 'real-data', url: 'http://127.0.0.1:55321', anon_key: 'synthetic-anon-key-000001' },
    { name: 'production', kind: 'production', url: 'https://abcdefghijklmnopqrst.supabase.co', anon_key: 'synthetic-anon-key-000002', project_ref: 'abcdefghijklmnopqrst' },
  ];
  it('reads a valid allow-list and refuses a malformed one', async () => {
    writeFileSync(join(places.realData, 'targets.json'), JSON.stringify(listed));
    expect(await loadAllowList(places)).toEqual(listed);
    for (const bad of [[{ ...listed[0], url: 'http://10.0.0.5:55321' }], [{ ...listed[1], project_ref: 'zzzzzzzzzzzzzzzzzzzz' }], [{ ...listed[0], name: 'Real Data' }], { not: 'a list' }]) {
      writeFileSync(join(places.realData, 'targets.json'), JSON.stringify(bad));
      expect(await caught(() => loadAllowList(places))).toEqual({ code: 'target_invalid' });
    }
  });
  it('sends real runs only to listed targets and synthetic runs never to them', () => {
    expect(chooseTarget(true, listed, { name: 'real-data' }).target.url).toBe('http://127.0.0.1:55321');
    expect(() => chooseTarget(true, listed, { name: 'elsewhere' })).toThrow();
    expect(() => chooseTarget(true, listed, { name: 'real-data', url: 'http://127.0.0.1:1' })).toThrow();
    expect(chooseTarget(false, listed, { url: 'http://127.0.0.1:54321/', anonKey: 'k' }).target.url).toBe('http://127.0.0.1:54321');
    expect(() => chooseTarget(false, listed, { url: 'http://127.0.0.1:55321', anonKey: 'k' })).toThrow();
    expect(() => chooseTarget(false, listed, { name: 'real-data' })).toThrow();
  });
  it('checks the real-data marker after sign-in', async () => {
    const withMarker = (marker: string | null) => fake({ '/auth/v1/token': token(), '/rest/v1/ops_settings': () => [200, [{ real_data_marker: marker }]] });
    const signedIn = async (f: ReturnType<typeof fake>) => { const s = new AdminSession(target, f.fetchImpl); await s.signIn('a@example.test', 'x'); return s; };
    expect(await caught(async () => checkMarker(await signedIn(withMarker('real-data')), listed[0]))).toBeNull();
    expect(await caught(async () => checkMarker(await signedIn(withMarker(null)), listed[0]))).toEqual({ code: 'target_marker_missing' });
    expect(await caught(async () => checkMarker(await signedIn(withMarker('real-data')), listed[1]))).toEqual({ code: 'target_marker_missing' });
    expect(await caught(async () => checkMarker(await signedIn(withMarker('real-data')), null))).toEqual({ code: 'target_marker_found' });
    expect(await caught(async () => checkMarker(await signedIn(withMarker(null)), null))).toBeNull();
  });
});
