import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Relief's 2 Oct 01:39 review: the provider's sign-out notice and role order, read from the LIVE context after each
// call. The provider renders no element of its own (only its context and a child that renders nothing), so React mounts
// it into a minimal container: an element that takes event listeners, in a document that does too. Synthetic values only.
type Row = { role: string; org_id: string };
const backend = vi.hoisted(() => ({
  session: null as { user: { id: string; email?: string } } | null,
  sessionError: null as unknown,
  signOutError: null as unknown,
  profile: null as Record<string, unknown> | null,
  roles: [] as { role: string; org_id: string }[],
  getSessionThrows: false,
  listener: null as ((event: string, session: unknown) => void) | null,
  signInError: null as unknown,
  profileError: null as unknown,
  aal: { data: { currentLevel: 'aal1', nextLevel: 'aal1' }, error: null } as { data: { currentLevel: string; nextLevel: string } | null; error: unknown },
}));
vi.mock('../../lib/backend-client', () => {
  const client = {
    auth: {
      getSession: vi.fn(async () => { if (backend.getSessionThrows) throw new Error('synthetic'); return { data: { session: backend.session }, error: backend.sessionError }; }),
      signOut: vi.fn(async () => ({ error: backend.signOutError })),
      signInWithPassword: vi.fn(async () => (backend.signInError ? { data: { session: null }, error: backend.signInError } : { data: { session: backend.session }, error: null })),
      onAuthStateChange: vi.fn((listener: (event: string, session: unknown) => void) => { backend.listener = listener; return { data: { subscription: { unsubscribe: () => {} } } }; }),
      // O52: by default an admin with no authenticator app (the wiring is the last describe below).
      mfa: { getAuthenticatorAssuranceLevel: vi.fn(async (_jwt?: string) => backend.aal) },
    },
    from: vi.fn((table: string) => {
      const chain: Record<string, unknown> = {};
      for (const name of ['select', 'eq']) chain[name] = () => chain;
      chain.maybeSingle = async () => ({ data: table === 'profiles' ? backend.profile : null, error: table === 'profiles' ? backend.profileError : null });
      chain.then = (resolve: (value: unknown) => void) => resolve({ data: table === 'user_roles' ? backend.roles : [], error: null });
      return chain;
    }),
  };
  return { getSupabaseClient: vi.fn(async () => client), createProbeClient: vi.fn(async () => ({})), client };
});
vi.mock('../../lib/pending-saves', () => ({ flushPendingSaves: vi.fn(async () => {}) }));
vi.mock('./own-password-memory', async importOriginal => {
  const real = await importOriginal<typeof import('./own-password-memory')>();
  return { ...real, forgetOwnPasswordMemory: vi.fn() };
});

const memory = await import('./own-password-memory');
const { AuthProvider, useAuth } = await import('./AuthProvider');
const forget = vi.mocked(memory.forgetOwnPasswordMemory);
const ORG = 'synthetic-org-a';
const teacher = { user: { id: 'synthetic-teacher-a', email: 'synthetic.teacher@example.test' } };

let root: Root | undefined;
let value: ReturnType<typeof useAuth> | undefined;
async function mount() {
  const listeners = { addEventListener: () => {}, removeEventListener: () => {} };
  const document = { nodeType: 9, nodeName: '#document', ...listeners };
  const container = { nodeType: 1, nodeName: 'DIV', tagName: 'DIV', ownerDocument: document, textContent: '', ...listeners };
  function Capture() { value = useAuth(); return null; }
  root = createRoot(container as unknown as HTMLElement);
  await act(async () => { root!.render(createElement(AuthProvider, { locale: 'en', children: createElement(Capture) })); });
  return () => value!;
}
/** Runs a provider call inside act, so its state updates render before the context is read again. */
async function call<T>(work: () => Promise<T>): Promise<T> {
  let result!: T; let failure: unknown; let failed = false;
  await act(async () => { try { result = await work(); } catch (error) { failure = error; failed = true; } });
  if (failed) throw failure;
  return result;
}

describe('the provider\'s sign-out notice and role order, read live (Relief 2 Oct 01:39)', () => {
  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    vi.stubGlobal('window', { event: undefined, HTMLIFrameElement: class {}, addEventListener: () => {}, removeEventListener: () => {} });
    Object.assign(backend, { session: null, sessionError: null, signOutError: null, profile: null, roles: [], getSessionThrows: false, listener: null, signInError: null, profileError: null });
    forget.mockClear();
  });
  afterEach(async () => {
    await act(async () => { root?.unmount(); });
    root = undefined; value = undefined;
    vi.unstubAllGlobals();
  });

  it('an ordinary sign-out leaves no notice', async () => {
    const auth = await mount();
    await call(() => auth().signOut());
    expect(auth().signOutNotice ?? null).toBeNull();
  });

  it('a failed request after which auth-js had already signed this device out: signed out, with the offline notice', async () => {
    const auth = await mount();
    backend.signOutError = { status: 0, message: 'synthetic' };
    await call(() => auth().signOut());
    expect(auth().signOutNotice).toBe('offline');
    expect(auth().session).toBeNull();
    expect(forget).toHaveBeenLastCalledWith(null);
  });

  it('P1: an expired token offline: getSession answers no session WITH an error, so it is "We could not connect", no notice', async () => {
    // auth-js tried only the refresh, sent no /logout and kept the session stored (Relief reproduced it with 2.117.2).
    const auth = await mount();
    backend.signOutError = { name: 'AuthRetryableFetchError', status: 0, message: 'synthetic' };
    backend.sessionError = { name: 'AuthRetryableFetchError', status: 0, message: 'synthetic' };
    forget.mockClear();
    await expect(call(() => auth().signOut())).rejects.toThrow('network');
    expect(auth().signOutNotice ?? null, 'never "signed out on this device" here').toBeNull();
    expect(forget, 'the memory stays: nothing changed here').not.toHaveBeenCalled();
  });

  it('the notice ends as soon as a load brings a session, whichever tab signed in (P3 #1)', async () => {
    const auth = await mount();
    backend.signOutError = { status: 0, message: 'synthetic' };
    await call(() => auth().signOut());
    expect(auth().signOutNotice).toBe('offline');
    backend.signOutError = null;
    // Another tab signs in: this tab only loads the session that its event brings.
    backend.session = teacher; backend.profile = { id: teacher.user.id, org_id: ORG, display_name: 'Test Teacher A', locale: 'en', status: 'active', must_change_password: false };
    backend.roles = [{ role: 'teacher', org_id: ORG }];
    await call(() => auth().refresh());
    expect(auth().signOutNotice ?? null).toBeNull();
    // And this tab's own sign-in clears it too.
    backend.session = null; backend.signOutError = { status: 0, message: 'synthetic' };
    await call(() => auth().signOut());
    expect(auth().signOutNotice).toBe('offline');
    backend.signOutError = null; backend.session = teacher;
    await call(() => auth().signIn('adult', 'synthetic.teacher@example.test', 'synthetic-pass-1234'));
    expect(auth().signOutNotice ?? null).toBeNull();
  });

  it('loads roles in the fixed order, so an admin who also teaches is home in the admin space (P3 #5)', async () => {
    const auth = await mount();
    backend.session = teacher; backend.profile = { id: teacher.user.id, org_id: ORG, display_name: 'Test Admin A', locale: 'en', status: 'active', must_change_password: false };
    for (const rows of [[{ role: 'teacher', org_id: ORG }, { role: 'admin', org_id: ORG }], [{ role: 'admin', org_id: ORG }, { role: 'teacher', org_id: ORG }]] as Row[][]) {
      backend.roles = rows;
      await call(() => auth().refresh());
      expect(auth().roles, rows.map(row => row.role).join()).toEqual(['admin', 'teacher']);
    }
  });

  it('a failed request after which this device still holds the session: "We could not connect", no notice (Relief 02:46 P3 #1)', async () => {
    const auth = await mount();
    backend.signOutError = { status: 0, message: 'synthetic' }; backend.session = teacher;
    forget.mockClear();
    await expect(call(() => auth().signOut())).rejects.toThrow('network');
    expect(auth().signOutNotice ?? null).toBeNull();
    expect(forget).not.toHaveBeenCalled();
  });

  it('a session read that throws after a failed sign-out counts as still signed in here (Relief 02:46 P3 #1)', async () => {
    const auth = await mount();
    backend.signOutError = { status: 0, message: 'synthetic' }; backend.getSessionThrows = true;
    await expect(call(() => auth().signOut())).rejects.toThrow('network');
    expect(auth().signOutNotice ?? null).toBeNull();
  });

  it('the SIGNED_OUT event that follows an offline sign-out loads no session, so the notice stays (Relief 02:46 P3 #1)', async () => {
    const auth = await mount();
    backend.signOutError = { status: 0, message: 'synthetic' };
    await call(() => auth().signOut());
    expect(auth().signOutNotice).toBe('offline');
    expect(backend.listener).not.toBeNull();
    // auth-js announces SIGNED_OUT; the provider loads that (no session) in a microtask.
    await act(async () => { backend.listener!('SIGNED_OUT', null); await Promise.resolve(); await Promise.resolve(); });
    expect(auth().signOutNotice, 'a load without a session keeps it').toBe('offline');
  });
});

describe('a sign-in without an answer, read live (Relief 2 Oct 03:38)', () => {
  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    vi.stubGlobal('window', { event: undefined, HTMLIFrameElement: class {}, addEventListener: () => {}, removeEventListener: () => {} });
    Object.assign(backend, { session: null, sessionError: null, signOutError: null, profile: null, roles: [], getSessionThrows: false, listener: null, signInError: null, profileError: null });
  });
  afterEach(async () => {
    await act(async () => { root?.unmount(); });
    root = undefined; value = undefined;
    vi.unstubAllGlobals();
  });
  const teacherProfile = { id: teacher.user.id, org_id: ORG, display_name: 'Test Teacher A', locale: 'en', status: 'active', must_change_password: false };
  const signedIn = () => { backend.session = teacher; backend.profile = teacherProfile; backend.roles = [{ role: 'teacher', org_id: ORG }]; };

  it('an accepted password whose profile read then fails says "We could not connect" instead of nothing (Relief 15:37 P2 #2)', async () => {
    // A 503 or 504 at class start, or Wi-Fi dropping between the token and the profile reads: the space cannot be read.
    const auth = await mount();
    signedIn(); backend.profileError = { code: 'synthetic', message: 'synthetic' };
    await expect(call(() => auth().signIn('adult', 'synthetic.teacher@example.test', 'synthetic-pass-1234'))).rejects.toThrow('network');
    expect(auth().status, 'the page shows the failure, not a silent form').toBe('error');
    backend.profileError = null;
    await call(() => auth().signIn('adult', 'synthetic.teacher@example.test', 'synthetic-pass-1234'));
    expect(auth().status, 'the next sign-in opens the space').toBe('ready');
  });
  it('a sign-in that gets no answer, or a server error, says "We could not connect"; a wrong password and too many tries stay as they were', async () => {
    const auth = await mount();
    signedIn();
    const tries: [unknown, string][] = [
      [{ name: 'AuthRetryableFetchError', status: 0, message: 'Failed to fetch' }, 'network'],
      [{ name: 'AuthRetryableFetchError', status: 503, message: 'synthetic' }, 'network'],
      [{ name: 'AuthApiError', status: 500, message: 'synthetic' }, 'network'],
      [{ name: 'AuthApiError', status: 400, code: 'invalid_credentials', message: 'Invalid login credentials' }, 'invalid'],
      [{ name: 'AuthApiError', status: 429, message: 'synthetic' }, 'busy'],
    ];
    for (const [error, said] of tries) {
      backend.signInError = error;
      await expect(call(() => auth().signIn('adult', 'synthetic.teacher@example.test', 'synthetic-pass-1234')), said).rejects.toThrow(said);
      expect(auth().session, 'still signed out').toBeNull();
    }
    backend.signInError = null;
    await call(() => auth().signIn('adult', 'synthetic.teacher@example.test', 'synthetic-pass-1234'));
    expect(auth().status).toBe('ready');
    expect(auth().session?.user.id).toBe(teacher.user.id);
  });
});

describe('O52: the admin code check, read live (Relief 26 Oct 23:23 N6)', () => {
  const admin = { user: { id: 'synthetic-admin-a', email: 'synthetic.admin@example.test' }, access_token: 'synthetic-token' };
  const aalCheck = async () => vi.mocked((await import('../../lib/backend-client') as unknown as { client: { auth: { mfa: { getAuthenticatorAssuranceLevel: ReturnType<typeof vi.fn> } } } }).client.auth.mfa.getAuthenticatorAssuranceLevel);
  beforeEach(async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    vi.stubGlobal('window', { event: undefined, HTMLIFrameElement: class {}, addEventListener: () => {}, removeEventListener: () => {} });
    Object.assign(backend, { session: null, sessionError: null, signOutError: null, profile: null, roles: [], getSessionThrows: false, listener: null, signInError: null, profileError: null, aal: { data: { currentLevel: 'aal1', nextLevel: 'aal1' }, error: null } });
    (await aalCheck()).mockClear();
  });
  afterEach(async () => {
    await act(async () => { root?.unmount(); });
    root = undefined; value = undefined;
    vi.unstubAllGlobals();
  });
  const signedIn = (role: string) => {
    backend.session = admin as unknown as typeof backend.session;
    backend.profile = { id: admin.user.id, org_id: ORG, display_name: 'Test Admin A', locale: 'en', status: 'active', must_change_password: false };
    backend.roles = [{ role, org_id: ORG }];
  };

  it('an admin with a device asks the server (the access token) and needs the code; the reload says it worked', async () => {
    const auth = await mount(); signedIn('admin');
    backend.aal = { data: { currentLevel: 'aal1', nextLevel: 'aal2' }, error: null };
    expect(await call(() => auth().refresh())).toBe(true);
    expect(auth().codeNeeded).toBe(true);
    expect(await aalCheck()).toHaveBeenLastCalledWith('synthetic-token');
    backend.aal = { data: { currentLevel: 'aal2', nextLevel: 'aal2' }, error: null };
    await call(() => auth().refresh());
    expect(auth().codeNeeded, 'the code was typed').toBe(false);
  });
  it('a failed check fails closed: the error view, and refresh reports false', async () => {
    const auth = await mount(); signedIn('admin');
    backend.aal = { data: null, error: { status: 0, message: 'synthetic' } };
    expect(await call(() => auth().refresh())).toBe(false);
    expect(auth().status).toBe('error');
  });
  it('other roles are never checked', async () => {
    const auth = await mount();
    for (const role of ['teacher', 'parent', 'student']) { signedIn(role); await call(() => auth().refresh()); }
    expect(await aalCheck()).not.toHaveBeenCalled();
  });
});
