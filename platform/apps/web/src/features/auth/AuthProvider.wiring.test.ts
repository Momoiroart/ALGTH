import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// C4 (K20), Relief's 11:23 P3 #6: the provider's wiring of the staff password change. The staff page's memory of an
// unconfirmed change is forgotten at every load (the person signed in now, or nobody) and at Sign out, and every sign-in
// with the new password runs on a throwaway probe client (createProbeClient), never on the app's. The provider is
// rendered on the server (no effects) and its functions are called directly. Synthetic values only.
const backend = vi.hoisted(() => ({ session: null as { user: { id: string; email?: string } } | null, signOutError: null as unknown }));
vi.mock('../../lib/backend-client', () => {
  const query = () => {
    const chain: Record<string, unknown> = {};
    for (const name of ['select', 'eq']) chain[name] = () => chain;
    chain.maybeSingle = async () => ({ data: null, error: null });
    chain.then = (resolve: (value: unknown) => void) => resolve({ data: [], error: null });
    return chain;
  };
  const client = {
    auth: {
      getSession: vi.fn(async () => ({ data: { session: backend.session }, error: null })),
      signOut: vi.fn(async () => ({ error: backend.signOutError })),
      onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: () => {} } } })),
    },
    from: vi.fn(() => query()),
  };
  return { getSupabaseClient: vi.fn(async () => client), createProbeClient: vi.fn(async () => ({ probe: true })), client };
});
vi.mock('../../lib/pending-saves', () => ({ flushPendingSaves: vi.fn(async () => {}) }));
vi.mock('./own-password-memory', async importOriginal => {
  const real = await importOriginal<typeof import('./own-password-memory')>();
  return { ...real, forgetOwnPasswordMemory: vi.fn(real.forgetOwnPasswordMemory) };
});
vi.mock('./password', async importOriginal => {
  const real = await importOriginal<typeof import('./password')>();
  return { ...real, changeOwnPassword: vi.fn(async () => ({ othersSignedOut: false, earlier: false })) };
});

const backendClient = await import('../../lib/backend-client');
const memory = await import('./own-password-memory');
const password = await import('./password');
const { AuthProvider, useAuth } = await import('./AuthProvider');

/** The provider's context value, from a server render. */
function provider() {
  let value: ReturnType<typeof useAuth> | undefined;
  function Capture() { value = useAuth(); return null; }
  renderToStaticMarkup(createElement(AuthProvider, { locale: 'en', children: createElement(Capture) }));
  if (!value) throw new Error('no context');
  return value;
}
const forget = vi.mocked(memory.forgetOwnPasswordMemory);

describe('the provider\'s staff password wiring (Relief\'s 11:23 P3 #6)', () => {
  beforeEach(() => { forget.mockClear(); backend.session = null; backend.signOutError = null; });
  afterEach(() => { vi.clearAllMocks(); });

  it('forgets the page\'s memory of anyone but the person each load brings: that person, or nobody', async () => {
    const auth = provider();
    backend.session = { user: { id: 'synthetic-teacher-a' } };
    await auth.refresh();
    expect(forget.mock.calls).toEqual([['synthetic-teacher-a']]);
    backend.session = null;
    await auth.refresh();
    expect(forget.mock.calls.at(-1)).toEqual([null]);
  });

  it('forgets it at Sign out, after the sign-out went through; a failed sign-out that left this device signed in keeps it', async () => {
    const auth = provider();
    await auth.signOut();
    expect(forget.mock.calls).toEqual([[null]]);
    // The request failed and this device still holds the session: nothing changed here, so "We could not connect".
    forget.mockClear(); backend.signOutError = { status: 0, message: 'synthetic' }; backend.session = { user: { id: 'synthetic-teacher-a' } };
    await expect(auth.signOut()).rejects.toThrow('network');
    expect(forget).not.toHaveBeenCalled();
  });

  it('a failed request after which auth-js had already signed this device out is a sign-out, with the offline notice (Relief 2 Oct 01:00 P3 #2)', async () => {
    const auth = provider();
    backend.signOutError = { status: 0, message: 'synthetic' }; backend.session = null;
    await expect(auth.signOut(), 'not thrown to account controls that are gone by then').resolves.toBeUndefined();
    expect(forget.mock.calls, 'the memory goes as at any sign-out').toEqual([[null]]);
  });

  it('forgets a form kept for another person when the next load brings someone else', async () => {
    const storage = new Map<string, string>();
    vi.stubGlobal('window', { sessionStorage: { getItem: (key: string) => storage.get(key) ?? null, setItem: (key: string, value: string) => { storage.set(key, value); }, removeItem: (key: string) => { storage.delete(key); } } });
    try {
      const auth = provider();
      backend.session = { user: { id: 'synthetic-teacher-a' } };
      await auth.refresh();
      memory.rememberUnconfirmed({ userId: 'synthetic-teacher-a', form: { current: 'SYNTHCARD234', password: 'garden-river-lamp' } }, true);
      expect(memory.readUnconfirmed()?.userId).toBe('synthetic-teacher-a');
      backend.session = { user: { id: 'synthetic-teacher-b' } };
      await auth.refresh();
      expect([memory.readUnconfirmed(), memory.readReloadMarker()]).toEqual([null, null]);
    } finally { memory.forgetOwnPasswordMemory(null); vi.unstubAllGlobals(); }
  });

  it('changes the password with the app\'s client for the change and a new probe client (createProbeClient) for every sign-in', async () => {
    const auth = provider();
    await auth.changeOwnPassword('SYNTHCARD234', 'garden-river-lamp', { readBackFirst: true });
    const change = vi.mocked(password.changeOwnPassword);
    expect(change).toHaveBeenCalledTimes(1);
    const [clients, , current, next, plan] = change.mock.calls[0]!;
    expect(clients.app).toBe(backendClient.getSupabaseClient);
    expect(clients.probe).toBe(backendClient.createProbeClient);
    expect(clients.probe).not.toBe(clients.app);
    expect([current, next, plan]).toEqual(['SYNTHCARD234', 'garden-river-lamp', { readBackFirst: true }]);
  });
});
