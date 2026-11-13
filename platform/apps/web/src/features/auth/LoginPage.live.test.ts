import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as auth from './AuthProvider';
import { LoginPage } from './LoginPage';
import { FakeDocument, reactProps, type FakeNode } from './fake-dom';
import { authEn } from '../../i18n/auth.en';
import { playCue } from '../../lib/sound';

// Relief's 2 Oct 17:00 P3 #1: after a half-done sign-in (the password was right, the space did not load) the session
// stays, the top bar offers Sign out, and the form says it could not connect. Once that session ends, the line must
// go. Live (createRoot in the fake DOM), so the effect that clears it runs. The animated scene is left out: it needs
// matchMedia and animation frames, and it has nothing to do with the form. Synthetic values only.
vi.mock('../../lib/sound', () => ({ playCue: vi.fn(), stopCues: vi.fn(), unlockCues: vi.fn() }));

describe('the sign-in form’s error line, live', () => {
  let now: { session: unknown; status: 'ready' | 'error'; signIn: ReturnType<typeof vi.fn>; signOutNotice?: 'offline' | null };
  let root: Root | undefined; let container: FakeNode;
  beforeEach(() => {
    vi.mocked(playCue).mockReset();
    vi.mocked(playCue).mockImplementation(name => { if (name === 'look') expect(errorLine()).toBe(authEn.invalidStudent); return true; });
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    vi.stubGlobal('window', { event: undefined, HTMLIFrameElement: class {}, addEventListener: () => {}, removeEventListener: () => {} });
    now = { session: null, status: 'ready', signIn: vi.fn() };
    vi.spyOn(auth, 'useAuth').mockImplementation(() =>
      ({ session: now.session, status: now.status, signIn: now.signIn, signOutNotice: now.signOutNotice, profile: null, student: null, roles: [], locale: 'en' }) as unknown as ReturnType<typeof auth.useAuth>);
    vi.spyOn(auth, 'useAuthCopy').mockReturnValue(authEn as unknown as ReturnType<typeof auth.useAuthCopy>);
    container = new FakeDocument().createElement('div');
    root = createRoot(container as unknown as HTMLElement);
  });
  afterEach(async () => { await act(async () => { root?.unmount(); }); root = undefined; vi.restoreAllMocks(); vi.unstubAllGlobals(); });

  /** Renders the page for the current auth state (the real provider's context change would do this). */
  const show = () => act(async () => { root!.render(createElement(MemoryRouter, { initialEntries: ['/login'] }, createElement(LoginPage))); });
  const find = (node: FakeNode, test: (node: FakeNode) => boolean): FakeNode | null =>
    (test(node) ? node : node.childNodes.reduce<FakeNode | null>((hit, child) => hit ?? find(child, test), null));
  // The error takes the place of the help line under the password box (kit SignInField), read out at once.
  const errorLine = () => find(container, node => node.attributes.class === 'kit-field-note' && node.attributes.role === 'alert')?.textContent ?? null;
  /** Sends the form through its own onSubmit, as pressing Sign in would, and lets the attempt settle. */
  const submit = () => act(async () => {
    const form = find(container, node => node.nodeName === 'FORM')!;
    await (reactProps(form).onSubmit as (event: { preventDefault: () => void }) => Promise<void>)({ preventDefault: () => {} });
  });

  it('a half-done sign-in says it could not connect; when its session ends (Sign out), the line goes', async () => {
    // The password is accepted (a session appears) but the space does not load: the provider throws 'network'.
    now.signIn.mockImplementation(async () => { now.session = { user: { id: 'synthetic-adult' } }; now.status = 'error'; throw new Error('network'); });
    await show();
    await submit();
    await show();
    expect(errorLine(), 'the half-done sign-in keeps its line while the session lasts').toBe(authEn.network);
    now.session = null; now.status = 'ready';
    await show();
    expect(errorLine(), 'after Sign out, nothing from the attempt that is over').toBeNull();
  });

  it('a wrong password leaves no session, and its line stays through later renders', async () => {
    now.signIn.mockRejectedValue(new Error('invalid'));
    await show();
    await submit();
    await show();
    await show();
    expect(errorLine()).toBe(authEn.invalidStudent);
    expect(playCue).toHaveBeenCalledExactlyOnceWith('look');
    expect(container.ownerDocument?.activeElement?.attributes.id, 'focus stays on the password box (gate S #11)').toBe('login-password');
  });
  it('keeps the adult login quiet on the same wrong password', async () => {
    now.signIn.mockRejectedValue(new Error('invalid'));
    await show();
    const adult = find(container, node => node.nodeName === 'BUTTON' && node.textContent === authEn.adult)!;
    await act(async () => { (reactProps(adult).onClick as () => void)(); });
    await submit();
    expect(errorLine()).toBe(authEn.invalid);
    expect(playCue).not.toHaveBeenCalled();
  });
  it('after offline sign-out opens the form sheet so the notice is visible instead of hidden', async () => {
    now.signOutNotice = 'offline'; await show();
    expect(find(container, node => node.attributes.class === 'boat-journey')!.attributes['data-panel']).toBe('login');
    expect(find(container, node => node.attributes.class === 'auth-notice')!.textContent).toBe(authEn.signedOutOffline);
    expect(find(container, node => node.attributes.class === 'journey-sheet')!.attributes.hidden).toBeUndefined();
  });
});
