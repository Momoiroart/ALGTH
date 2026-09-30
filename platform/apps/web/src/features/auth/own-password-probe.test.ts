import { createClient } from '@supabase/supabase-js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { probeAuthOptions } from '../../lib/backend-client';
import { OWN_PASSWORD_TIMEOUT_MS, OwnPasswordChangeError, changeOwnPassword, type OwnPasswordClients } from './password';

// C4 (K20), Relief's 09:18 P1, with the REAL auth-js of supabase-js 2.117.2 and a fake backend behind its fetch (no
// network, synthetic values only). auth-js signInWithPassword saves the session it gets and announces SIGNED_IN whenever
// the reply comes, so a sign-in probe on the app's own client that answers after the page stopped waiting signs the
// account in again. The staff change probes on throwaway clients (probeAuthOptions) instead; these tests drive a slow
// reply through the real clients, and a control shows that the old design (probing on the app's client) fails them.
const URL_BASE = 'http://127.0.0.1:54321';
const KEY = 'synthetic-publishable-key';
const teacher = { id: '00000000-0000-4000-8000-0000000c4a01', email: 'synthetic.teacher@example.test' };
const other = { id: '00000000-0000-4000-8000-0000000c4b02', email: 'synthetic.other@example.test' };
const card = 'SYNTHCARD234'; const chosen = 'garden-river-lamp';
const b64 = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');

/** A fake GoTrue, Edge Function and PostgREST behind one fetch. Every token it issues names its session number. */
function backend() {
  const log: string[] = [];
  let issued = 0;
  const users = new Map([[teacher.email, teacher], [other.email, other]]);
  const userJson = (person: { id: string; email: string }) => ({ id: person.id, aud: 'authenticated', role: 'authenticated', email: person.email, app_metadata: {}, user_metadata: {}, created_at: '2026-09-30T00:00:00Z' });
  const sessionFor = (person: { id: string; email: string }) => {
    issued += 1;
    const exp = Math.floor(Date.now() / 1000) + 3600;
    return {
      access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: person.id, email: person.email, exp, role: 'authenticated', aal: 'aal1', session_id: `session-${issued}` })}.c2lnbmF0dXJl`,
      token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: `refresh-${issued}`, user: userJson(person),
    };
  };
  const sessionOf = (authorization: string) => {
    try { return JSON.parse(Buffer.from(authorization.slice(7).split('.')[1] ?? '', 'base64url').toString()) as { sub: string; session_id: string }; } catch { return null; }
  };
  const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  const control = {
    /** How a password sign-in answers: at once (the default), or when the test says. */
    tokenReply: (_body: { email: string; password: string }): Promise<Response> | null => null,
    /** How setSession's token check (GET /user) answers, by the session the token names. */
    userReply: (_session: string | undefined): Promise<Response> | null => null,
    functionReply: (): Promise<Response> => Promise.reject(new TypeError('offline')),
    flag: false,
  };
  const fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
    const authorization = new Headers(init?.headers).get('authorization') ?? '';
    if (url.pathname === '/auth/v1/token') {
      const body = JSON.parse(String(init?.body)) as { email: string; password: string };
      log.push(`token:${body.email === teacher.email ? 'teacher' : 'other'}`);
      const custom = control.tokenReply(body);
      if (custom) return custom;
      const person = users.get(body.email);
      return person ? json(200, sessionFor(person)) : json(400, { code: 'invalid_credentials', error_code: 'invalid_credentials', msg: 'synthetic' });
    }
    if (url.pathname === '/auth/v1/user') {
      log.push(`user:${sessionOf(authorization)?.session_id}`);
      const custom = control.userReply(sessionOf(authorization)?.session_id);
      if (custom) return custom;
      const claims = sessionOf(authorization);
      const person = [...users.values()].find(item => item.id === claims?.sub);
      return person ? json(200, userJson(person)) : json(401, { msg: 'synthetic' });
    }
    if (url.pathname === '/auth/v1/logout') { log.push(`logout:${url.searchParams.get('scope')}:${sessionOf(authorization)?.session_id}`); return new Response(null, { status: 204 }); }
    if (url.pathname === '/functions/v1/change-own-password') { log.push('invoke'); return control.functionReply(); }
    if (url.pathname === '/rest/v1/profiles') { log.push('read'); return json(200, [{ must_change_password: control.flag }]); }
    throw new Error(`unexpected request ${url.pathname}`);
  };
  return { fetch, log, control, sessionFor };
}

/** The app's client as backend-client makes it (a stored session), on a memory store; and the production probe options. */
async function setUp() {
  const server = backend();
  const stored = new Map<string, string>();
  const app = createClient(URL_BASE, KEY, {
    auth: {
      persistSession: true, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'synthetic-app',
      storage: { getItem: key => stored.get(key) ?? null, setItem: (key, value) => { stored.set(key, value); }, removeItem: key => { stored.delete(key); } },
    },
    global: { fetch: server.fetch },
  });
  const events: string[] = [];
  app.auth.onAuthStateChange((event, session) => { events.push(`${event}:${session ? session.user.id === teacher.id ? 'teacher' : 'other' : '-'}`); });
  const first = await app.auth.signInWithPassword({ email: teacher.email, password: card });
  expect(first.error).toBeNull();
  const probe = vi.fn(async () => createClient(URL_BASE, KEY, { auth: probeAuthOptions(), global: { fetch: server.fetch } }));
  const clients: OwnPasswordClients = { app: async () => app, probe };
  const who = async () => { const { data } = await app.auth.getSession(); return data.session ? data.session.user.id === teacher.id ? 'teacher' : 'other' : null; };
  return { server, app, stored, events, clients, probe, who };
}
/** Lets the fake backend's replies and auth-js's follow-up steps run (only setTimeout is faked). */
const settle = async () => { for (let i = 0; i < 30; i += 1) await new Promise(resolve => setImmediate(resolve)); };
const problemOf = (promise: Promise<unknown>) => promise.then(() => 'resolved', (error: unknown) => error instanceof OwnPasswordChangeError ? error.problem : `other:${String(error)}`);
function later<T>() { let resolve!: (value: T) => void; const promise = new Promise<T>(done => { resolve = done; }); return { promise, resolve }; }

describe('the sign-in probe with the real auth-js client (Relief\'s 09:18 P1)', () => {
  afterEach(() => { vi.useRealTimers(); });

  /** A Save whose Edge call gets no reply and whose probe answers only after the page stopped waiting. */
  async function slowSave(t: Awaited<ReturnType<typeof setUp>>, clients: OwnPasswordClients) {
    const reply = later<Response>();
    t.server.control.tokenReply = body => body.password === chosen ? reply.promise : null;
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const outcome = problemOf(changeOwnPassword(clients, teacher, card, chosen));
    await vi.advanceTimersByTimeAsync(OWN_PASSWORD_TIMEOUT_MS);
    expect(await outcome).toBe('staffPending');
    return () => { reply.resolve(new Response(JSON.stringify(t.server.sessionFor(teacher)), { status: 200, headers: { 'Content-Type': 'application/json' } })); };
  }

  it('a sign-in that answers after the timeout and after Sign out leaves the app\'s client signed out', async () => {
    const t = await setUp();
    const answer = await slowSave(t, t.clients);
    await t.app.auth.signOut();
    expect(await t.who()).toBeNull();
    answer(); await settle();
    expect(await t.who()).toBeNull();
    expect([...t.stored.keys()], 'nothing stored for the app').toEqual([]);
    expect(t.events.slice(t.events.indexOf('SIGNED_OUT:-')), 'no SIGNED_IN after the sign-out').toEqual(['SIGNED_OUT:-']);
    expect(t.probe).toHaveBeenCalledTimes(1);
    expect(t.server.log.filter(line => line.startsWith('logout:local:')), 'the late probe session is ended on the server').toEqual(['logout:local:session-2']);
  });

  it('after another person signed in, the late answer never replaces that person\'s session', async () => {
    const t = await setUp();
    const answer = await slowSave(t, t.clients);
    await t.app.auth.signOut();
    expect((await t.app.auth.signInWithPassword({ email: other.email, password: 'synthetic-other-pass' })).error).toBeNull();
    answer(); await settle();
    expect(await t.who()).toBe('other');
    expect(t.events.at(-1)).toBe('SIGNED_IN:other');
  });

  it('control: a sign-in on the app\'s own client that answers after Sign out signs it in again (the design before this fix)', async () => {
    // What newPasswordWorks did before (228fabd password.ts:270): the app's client, and only the waiting stopped.
    for (const next of [null, other] as const) {
      const t = await setUp();
      const reply = later<Response>();
      t.server.control.tokenReply = body => body.password === chosen ? reply.promise : null;
      const onApp = t.app.auth.signInWithPassword({ email: teacher.email, password: chosen });
      await t.app.auth.signOut();
      if (next) await t.app.auth.signInWithPassword({ email: next.email, password: 'synthetic-other-pass' });
      reply.resolve(new Response(JSON.stringify(t.server.sessionFor(teacher)), { status: 200, headers: { 'Content-Type': 'application/json' } }));
      await onApp; await settle();
      expect(await t.who(), next ? 'over the next person' : 'after Sign out').toBe('teacher');
    }
  });

  it('a probe that answers in time hands its session to the app\'s client (this device stays signed in)', async () => {
    const t = await setUp();
    t.server.control.functionReply = () => Promise.reject(new TypeError('offline'));
    t.server.control.flag = false;
    await expect(changeOwnPassword(t.clients, teacher, card, chosen)).resolves.toEqual({ othersSignedOut: false, earlier: false });
    const { data } = await t.app.auth.getSession();
    expect(data.session?.refresh_token, 'the probe\'s session (session-2) is now the app\'s').toBe('refresh-2');
    expect(t.server.log.some(line => line.startsWith('logout:')), 'the session handed over is never ended').toBe(false);
  });

  it('a handover whose token check answers after the person signed out, or another person signed in, is taken back', async () => {
    for (const next of [null, other] as const) {
      const t = await setUp();
      t.server.control.functionReply = async () => new Response(JSON.stringify({ ok: true, others_signed_out: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      const check = later<Response>();
      t.server.control.userReply = session => session === 'session-2' ? check.promise : null; // the probe's session
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      const saved = changeOwnPassword(t.clients, teacher, card, chosen);
      await vi.advanceTimersByTimeAsync(OWN_PASSWORD_TIMEOUT_MS);
      await expect(saved).resolves.toEqual({ othersSignedOut: true, earlier: false });
      await t.app.auth.signOut();
      if (next) await t.app.auth.signInWithPassword({ email: next.email, password: 'synthetic-other-pass' });
      check.resolve(new Response(JSON.stringify({ id: teacher.id, aud: 'authenticated', role: 'authenticated', email: teacher.email, app_metadata: {}, user_metadata: {}, created_at: '2026-09-30T00:00:00Z' }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
      await settle();
      expect(await t.who(), `${next ? 'another person' : 'nobody'} signed in meanwhile: never this teacher`).toBeNull();
      expect(t.server.log.at(-1), 'only the session handed over is signed out').toBe('logout:local:session-2');
      vi.useRealTimers();
    }
  });
});
