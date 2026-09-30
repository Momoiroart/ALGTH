import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { withCancelableTokenChecks } from '../../lib/auth-token-check';
import { probeAuthOptions } from '../../lib/backend-client';
import { forgetOwnPasswordMemory, readReloadMarker, readUnconfirmed, rememberUnconfirmed } from './own-password-memory';
import { OWN_PASSWORD_TIMEOUT_MS, OwnPasswordChangeError, changeOwnPassword, ownPasswordAfterFailure, type OwnPasswordClients } from './password';

// C4 (K20), Relief's 09:18 P1, with the REAL auth-js of supabase-js 2.117.2 and a fake backend behind its fetch (no
// network, synthetic values only). auth-js signInWithPassword saves the session it gets and announces SIGNED_IN whenever
// the reply comes, so a sign-in probe on the app's own client that answers after the page stopped waiting signs the
// account in again. The staff change probes on throwaway clients (probeAuthOptions) instead; these tests drive a slow
// reply through the real clients, and a control shows that the old design (probing on the app's client) fails them.
// Review of 3c59802: the handover's own token check (setSession's GET /user) is cancelled when the app's client moves
// on (the app's client sends it through withCancelableTokenChecks, as backend-client does); the Save stops when the app's
// client changes person; every probe client is disposed.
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
    /** How a sign-out (POST /logout) answers, by the session the token names. */
    logoutReply: (_session: string | undefined): Promise<Response> | null => null,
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
    if (url.pathname === '/auth/v1/logout') {
      const session = sessionOf(authorization)?.session_id;
      log.push(`logout:${url.searchParams.get('scope')}:${session}`);
      return control.logoutReply(session) ?? new Response(null, { status: 204 });
    }
    // Whose token each Edge call and flag read carries: 'teacher', 'other', or 'anon' (the public key).
    const bearer = () => { const sub = sessionOf(authorization)?.sub; return sub === teacher.id ? 'teacher' : sub === other.id ? 'other' : 'anon'; };
    if (url.pathname === '/functions/v1/change-own-password') { log.push(`invoke:${bearer()}`); return control.functionReply(); }
    if (url.pathname === '/rest/v1/profiles') { log.push(`read:${bearer()}`); return json(200, [{ must_change_password: control.flag }]); }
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
    global: { fetch: withCancelableTokenChecks(server.fetch) },
  });
  const events: string[] = [];
  app.auth.onAuthStateChange((event, session) => { events.push(`${event}:${session ? session.user.id === teacher.id ? 'teacher' : 'other' : '-'}`); });
  const first = await app.auth.signInWithPassword({ email: teacher.email, password: card });
  expect(first.error).toBeNull();
  const probes: SupabaseClient[] = [];
  const probe = vi.fn(async () => {
    const made = createClient(URL_BASE, KEY, { auth: probeAuthOptions(), global: { fetch: server.fetch } });
    probes.push(made); return made;
  });
  const clients: OwnPasswordClients = { app: async () => app, probe };
  const who = async () => { const { data } = await app.auth.getSession(); return data.session ? data.session.user.id === teacher.id ? 'teacher' : 'other' : null; };
  return { server, app, stored, events, clients, probe, probes, who };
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

  it('a handover whose token check is still on its way when the person signs out, or another person signs in, never lands', async () => {
    // Review of 3c59802 (B1, B2): taking the handover back after it landed announced SIGNED_IN for the teacher, and
    // replaced the other person's stored session, until the take-back's /logout answered. Now the check is cancelled at
    // once, so nothing is saved or announced, and the probe's session is ended (a slow /logout changes nothing).
    for (const next of [null, other] as const) {
      const t = await setUp();
      t.server.control.functionReply = async () => new Response(JSON.stringify({ ok: true, others_signed_out: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      const check = later<Response>();
      t.server.control.userReply = session => session === 'session-2' ? check.promise : null; // the probe's session
      const logout = later<Response>();
      t.server.control.logoutReply = session => session === 'session-2' ? logout.promise : null;
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      const saved = changeOwnPassword(t.clients, teacher, card, chosen);
      await vi.advanceTimersByTimeAsync(OWN_PASSWORD_TIMEOUT_MS);
      await expect(saved).resolves.toEqual({ othersSignedOut: true, earlier: false });
      vi.useRealTimers();
      await t.app.auth.signOut();
      if (next) expect((await t.app.auth.signInWithPassword({ email: next.email, password: 'synthetic-other-pass' })).error).toBeNull();
      const theirs = (await t.app.auth.getSession()).data.session?.refresh_token ?? null;
      const mark = t.events.length;
      check.resolve(new Response(JSON.stringify({ id: teacher.id, aud: 'authenticated', role: 'authenticated', email: teacher.email, app_metadata: {}, user_metadata: {}, created_at: '2026-09-30T00:00:00Z' }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
      await settle();
      const label = next ? 'another person signed in' : 'signed out';
      expect(await t.who(), label).toBe(next ? 'other' : null);
      expect(t.events.slice(mark), `${label}: nothing announced (no SIGNED_IN:teacher, no SIGNED_OUT of the other person)`).toEqual([]);
      expect(t.events.filter(event => event === 'SIGNED_IN:teacher'), 'only the first sign-in: the handover never landed').toEqual(['SIGNED_IN:teacher']);
      expect((await t.app.auth.getSession()).data.session?.refresh_token ?? null, 'the stored session is unchanged').toBe(theirs);
      if (next) expect(theirs).toBe('refresh-3');
      logout.resolve(new Response(null, { status: 204 })); await settle();
      expect(await t.who(), label).toBe(next ? 'other' : null);
      expect(t.server.log.filter(line => line.startsWith('logout:local:')), 'the probe\'s session is ended on the server').toEqual(['logout:local:session-2']);
    }
  });

  it('the app\'s client changes person during a Save (another tab): nothing is sent or read under the other token, and nothing is kept', async () => {
    // Review of 3c59802 (E1). The first Edge call is still on its way when another tab signs out and another person signs
    // in (the tabs share the stored session); then it answers 409. Before, the flag read and the resend went on with the
    // other person's token, and the page kept the teacher's form in that person's session.
    const t = await setUp();
    forgetOwnPasswordMemory(teacher.id); // AuthProvider loaded the teacher
    const first = later<Response>();
    t.server.control.functionReply = () => first.promise;
    t.server.control.flag = true;
    const saved = changeOwnPassword(t.clients, teacher, card, chosen).then(() => null, (error: unknown) => error as OwnPasswordChangeError);
    await settle();
    await t.app.auth.signOut({ scope: 'local' });
    expect((await t.app.auth.signInWithPassword({ email: other.email, password: 'synthetic-other-pass' })).error).toBeNull();
    forgetOwnPasswordMemory(other.id); // AuthProvider loads the other person
    first.resolve(new Response(JSON.stringify({ error: 'operation_failed' }), { status: 409, headers: { 'Content-Type': 'application/json' } }));
    const failure = await saved;
    expect([failure?.problem, failure?.form]).toEqual(['sessionEnded', undefined]);
    expect(t.server.log.filter(line => /^(invoke|read):/.test(line)), 'only the first call, with the teacher\'s token').toEqual(['invoke:teacher']);
    expect(await t.who()).toBe('other');
    // The page's catch after such a Save (StaffPasswordPage): nothing is kept for anyone.
    const after = ownPasswordAfterFailure(failure!.problem, teacher.id, failure!.form);
    rememberUnconfirmed(after.pending, true);
    expect([readUnconfirmed(), readReloadMarker()]).toEqual([null, null]);
    // Even a form that reached the page's catch is never kept once another person's session loaded.
    rememberUnconfirmed({ userId: teacher.id, form: { current: card, password: chosen } }, true);
    expect(readUnconfirmed()).toBeNull();
    forgetOwnPasswordMemory(null);
  });

  it('every probe client is disposed: its window listener goes (auth-js adds one per client, and only dispose() removes it)', async () => {
    // Review of 3c59802 (D1): window and document are stubbed, so auth-js takes its browser path.
    const added: string[] = []; const removed: string[] = [];
    vi.stubGlobal('window', {
      addEventListener: (type: string) => { added.push(type); }, removeEventListener: (type: string) => { removed.push(type); },
      location: { href: 'http://127.0.0.1:5175/account/password' },
    });
    vi.stubGlobal('document', { visibilityState: 'visible' });
    let app: SupabaseClient | undefined;
    try {
      const t = await setUp();
      app = t.app;
      const own = added.filter(type => type === 'visibilitychange').length; // the app's own client
      // A confirmed change (the sign-in again is handed over), a lost reply whose new password does not sign in, and a
      // probe that answers after the page stopped waiting.
      t.server.control.functionReply = async () => new Response(JSON.stringify({ ok: true, others_signed_out: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      t.server.control.flag = false;
      await changeOwnPassword(t.clients, teacher, card, chosen);
      t.server.control.functionReply = () => Promise.reject(new TypeError('offline'));
      t.server.control.tokenReply = body => body.password === 'meadow-stone-kite' ? Promise.resolve(new Response(JSON.stringify({ code: 'invalid_credentials', error_code: 'invalid_credentials', msg: 'synthetic' }), { status: 400, headers: { 'Content-Type': 'application/json' } })) : null;
      expect(await problemOf(changeOwnPassword(t.clients, teacher, chosen, 'meadow-stone-kite'))).toBe('staffPending');
      const reply = later<Response>();
      t.server.control.tokenReply = body => body.password === 'window-cloud-tree' ? reply.promise : null;
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      const outcome = problemOf(changeOwnPassword(t.clients, teacher, chosen, 'window-cloud-tree'));
      await vi.advanceTimersByTimeAsync(OWN_PASSWORD_TIMEOUT_MS);
      expect(await outcome).toBe('staffPending');
      vi.useRealTimers();
      reply.resolve(new Response(JSON.stringify(t.server.sessionFor(teacher)), { status: 200, headers: { 'Content-Type': 'application/json' } }));
      await settle();
      expect(t.probe).toHaveBeenCalledTimes(3);
      const probeAdded = added.filter(type => type === 'visibilitychange').length - own;
      expect(probeAdded, 'each probe added its listener').toBe(3);
      expect(removed.filter(type => type === 'visibilitychange').length, 'and each one was removed').toBe(probeAdded);
    } finally {
      vi.useRealTimers();
      await app?.auth.dispose();
      vi.unstubAllGlobals();
    }
  });
});
