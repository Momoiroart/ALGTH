// The platform health check on a browser without AbortSignal.any / AbortSignal.timeout (Relief 19 Nov 11:05).
// Synthetic backend URL and key only; no network: fetch and the Supabase client are stubbed.
import { afterEach, describe, expect, it, vi } from 'vitest';

const rpc = vi.hoisted(() => ({ reply: { data: null as unknown, error: null as unknown }, seen: [] as AbortSignal[] }));
vi.mock('./backend-client', () => ({
 backendConfig: null,
 getSupabaseClient: async () => ({ rpc: () => ({ abortSignal: async (signal: AbortSignal) => { rpc.seen.push(signal); return rpc.reply; } }) }),
}));

import { healthQuery } from './backend';

const hosted = { url: 'https://synthetic.example.test', publicKey: 'synthetic-public-key' } as Parameters<typeof healthQuery>[0];
const local = { url: 'http://127.0.0.1:54321', publicKey: 'synthetic-public-key' } as Parameters<typeof healthQuery>[0];
const keep = { any: (AbortSignal as { any?: unknown }).any, timeout: (AbortSignal as { timeout?: unknown }).timeout };
const oldBrowser = () => Object.assign(AbortSignal, { any: undefined, timeout: undefined });

afterEach(() => { Object.assign(AbortSignal, keep); vi.unstubAllGlobals(); rpc.seen.length = 0; });

describe('platform health check on an older school browser', () => {
 it('a hosted backend answers its Auth handshake with no AbortSignal.any or AbortSignal.timeout', async () => {
  oldBrowser();
  const settings = { external: { email: true } };
  const fetch = vi.fn(async (_url: string, init: { signal: AbortSignal }) => { expect(init.signal).toBeInstanceOf(AbortSignal); return { ok: true, json: async () => settings }; });
  vi.stubGlobal('fetch', fetch);
  expect(await healthQuery(hosted, { signal: new AbortController().signal })).toEqual(settings);
  expect(fetch).toHaveBeenCalledWith('https://synthetic.example.test/auth/v1/settings', expect.objectContaining({ headers: { apikey: 'synthetic-public-key' } }));
 });
 it('a local backend reads platform_health with the hand-made signal', async () => {
  oldBrowser();
  const health = { service: 'algorithmics-thailand', status: 'ok', phase: 0 };
  rpc.reply = { data: health, error: null };
  expect(await healthQuery(local, { signal: new AbortController().signal })).toEqual(health);
  expect(rpc.seen).toHaveLength(1);
  expect(rpc.seen[0]).toBeInstanceOf(AbortSignal);
  // An arbitrary answer is still not a working database.
  rpc.reply = { data: { status: 'ok' }, error: null };
  await expect(healthQuery(local, { signal: new AbortController().signal })).rejects.toThrow('backend_unavailable');
 });
 it('gives up after the time limit, and when the caller aborts', async () => {
  oldBrowser();
  vi.stubGlobal('fetch', vi.fn((_url: string, init: { signal: AbortSignal }) => new Promise((_, reject) => init.signal.addEventListener('abort', () => reject(Error('AbortError'))))));
  await expect(healthQuery(hosted, { signal: new AbortController().signal }, 20)).rejects.toThrow('AbortError');
  const caller = new AbortController();
  const pending = healthQuery(hosted, { signal: caller.signal }, 60_000);
  caller.abort();
  await expect(pending).rejects.toThrow('AbortError');
 });
 it('says the backend is not set up when there is no configuration', async () => {
  await expect(healthQuery(null, { signal: new AbortController().signal })).rejects.toThrow('backend_configuration');
 });
});
