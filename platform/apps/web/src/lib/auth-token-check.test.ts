import { describe, expect, it, vi } from 'vitest';
import { cancelableTokenCheck, signOutWithoutNetwork, withCancelableTokenChecks } from './auth-token-check';
import { appClientGlobal } from './backend-client';

// C4, review of 3c59802: only the handover's own token check (GET /auth/v1/user with the handed-over access token) can
// be cancelled; every other request of the app's client passes unchanged. Synthetic values only.
const USER = 'http://127.0.0.1:54321/auth/v1/user';
const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

describe('the cancelable token check of the app\'s client', () => {
  it('cancels a registered GET /auth/v1/user at once when its signal fires, even if the fetch itself ignores it', async () => {
    let answer!: (response: Response) => void;
    const inner = vi.fn((_input: RequestInfo | URL, _init?: RequestInit) => new Promise<Response>(resolve => { answer = resolve; }));
    const fetch = withCancelableTokenChecks(inner);
    const cancel = new AbortController();
    const release = cancelableTokenCheck('synthetic-access-2', cancel.signal);
    const check = fetch(USER, { method: 'GET', headers: bearer('synthetic-access-2') });
    expect(inner.mock.calls[0]?.[1]?.signal, 'a real fetch gets the signal too').toBe(cancel.signal);
    cancel.abort();
    await expect(check).rejects.toMatchObject({ name: 'AbortError' });
    answer(new Response('{}', { status: 200 })); // a reply after the cancel changes nothing
    await expect(fetch(USER, { method: 'GET', headers: bearer('synthetic-access-2') }), 'already cancelled: refused before sending').rejects.toMatchObject({ name: 'AbortError' });
    expect(inner).toHaveBeenCalledTimes(1);
    release();
    inner.mockResolvedValueOnce(new Response('{}', { status: 200 }));
    await expect(fetch(USER, { method: 'GET', headers: bearer('synthetic-access-2') }), 'released: passes again').resolves.toBeInstanceOf(Response);
  });

  it('leaves every other request alone: another token, another path, another method, no token, nothing registered', async () => {
    const inner = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response('{}', { status: 200 }));
    const fetch = withCancelableTokenChecks(inner);
    const cancel = new AbortController(); cancel.abort();
    const release = cancelableTokenCheck('synthetic-access-2', cancel.signal);
    const others: [RequestInfo | URL, RequestInit][] = [
      [USER, { method: 'GET', headers: bearer('synthetic-access-3') }],
      ['http://127.0.0.1:54321/rest/v1/profiles', { method: 'GET', headers: bearer('synthetic-access-2') }],
      ['http://127.0.0.1:54321/auth/v1/logout?scope=local', { method: 'POST', headers: bearer('synthetic-access-2') }],
      [USER, { method: 'PUT', headers: bearer('synthetic-access-2') }],
      [USER, { method: 'GET' }],
      [new URL('http://127.0.0.1:54321/functions/v1/change-own-password'), { method: 'POST', headers: bearer('synthetic-access-2') }],
    ];
    for (const [input, init] of others) await expect(fetch(input, init), String(input)).resolves.toBeInstanceOf(Response);
    expect(inner.mock.calls.map(call => call[1]?.signal), 'passed on unchanged').toEqual(others.map(() => undefined));
    release();
    // A release only removes its own registration.
    const newer = new AbortController(); newer.abort();
    const releaseNewer = cancelableTokenCheck('synthetic-access-2', newer.signal);
    release();
    await expect(fetch(USER, { method: 'GET', headers: bearer('synthetic-access-2') })).rejects.toMatchObject({ name: 'AbortError' });
    releaseNewer();
  });

  it('refuses a registered token\'s POST /auth/v1/logout at once, without the network, until released (Relief\'s 11:23 P3 #2)', async () => {
    const inner = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(null, { status: 204 }));
    const fetch = withCancelableTokenChecks(inner);
    const LOGOUT = 'http://127.0.0.1:54321/auth/v1/logout?scope=local';
    const release = signOutWithoutNetwork('synthetic-access-2');
    await expect(fetch(LOGOUT, { method: 'POST', headers: bearer('synthetic-access-2') })).rejects.toMatchObject({ name: 'AbortError' });
    expect(inner, 'never sent').not.toHaveBeenCalled();
    // Only that token's /logout: another token, another path or method, and the token check all pass.
    for (const [input, init] of [
      [LOGOUT, { method: 'POST', headers: bearer('synthetic-access-3') }],
      [LOGOUT, { method: 'POST' }],
      [USER, { method: 'GET', headers: bearer('synthetic-access-2') }],
      ['http://127.0.0.1:54321/rest/v1/profiles', { method: 'POST', headers: bearer('synthetic-access-2') }],
      [LOGOUT, { method: 'GET', headers: bearer('synthetic-access-2') }],
    ] as const) await expect(fetch(input, init), `${String(input)} ${init.method}`).resolves.toBeInstanceOf(Response);
    release(); release(); // a second release changes nothing
    await expect(fetch(LOGOUT, { method: 'POST', headers: bearer('synthetic-access-2') }), 'released: sent again').resolves.toBeInstanceOf(Response);
    // Two registrations of one token: the first release leaves the second in force.
    const first = signOutWithoutNetwork('synthetic-access-4'); const second = signOutWithoutNetwork('synthetic-access-4');
    first();
    await expect(fetch(LOGOUT, { method: 'POST', headers: bearer('synthetic-access-4') })).rejects.toMatchObject({ name: 'AbortError' });
    second();
    await expect(fetch(LOGOUT, { method: 'POST', headers: bearer('synthetic-access-4') })).resolves.toBeInstanceOf(Response);
  });

  it('is the fetch of the app\'s client (backend-client), which sends through the global fetch of the moment', async () => {
    const pending = vi.fn((_input: RequestInfo | URL, _init?: RequestInit) => new Promise<Response>(() => {}));
    vi.stubGlobal('fetch', pending);
    try {
      const cancel = new AbortController();
      const release = cancelableTokenCheck('synthetic-access-2', cancel.signal);
      const check = appClientGlobal.fetch(USER, { method: 'GET', headers: bearer('synthetic-access-2') });
      expect(pending).toHaveBeenCalledTimes(1);
      cancel.abort();
      await expect(check).rejects.toMatchObject({ name: 'AbortError' });
      release();
      vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 200 })));
      await expect(appClientGlobal.fetch(USER, { method: 'GET', headers: bearer('synthetic-access-2') })).resolves.toBeInstanceOf(Response);
    } finally { vi.unstubAllGlobals(); }
  });

  it('getSupabaseClient builds the app\'s client with it; a probe client keeps the plain fetch', async () => {
    vi.resetModules();
    vi.stubEnv('VITE_SUPABASE_URL', 'http://127.0.0.1:54321/');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', `sb_publishable_${'synthetic0key0'.repeat(2)}`);
    const made: { url: string; options: { global?: unknown; auth?: unknown } }[] = [];
    vi.doMock('@supabase/supabase-js', () => ({ createClient: (url: string, _key: string, options: { global?: unknown }) => { made.push({ url, options }); return {}; } }));
    try {
      const fresh = await import('./backend-client');
      await fresh.getSupabaseClient();
      await fresh.createProbeClient();
      expect(made.map(item => item.url)).toEqual(['http://127.0.0.1:54321/', 'http://127.0.0.1:54321/']);
      expect(made[0]?.options.global, 'the app\'s client').toBe(fresh.appClientGlobal);
      expect(made[1]?.options.global, 'a probe never hands anything over itself').toBeUndefined();
    } finally { vi.doUnmock('@supabase/supabase-js'); vi.unstubAllEnvs(); vi.resetModules(); }
  });
});
