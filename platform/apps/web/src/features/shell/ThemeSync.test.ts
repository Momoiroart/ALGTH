import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as auth from '../auth/AuthProvider';
import { FakeDocument } from '../auth/fake-dom';
import { ThemeSync } from './ThemeSync';
import { themeColors } from './themeColors';

// Relief's 2 Oct 22:29 P3 #3: a load of the same signed-in person clears the student until it ends, so a dark-theme
// student's page turned light while Try again tried, and stayed light after a failed try. Synthetic values only.
type Auth = ReturnType<typeof auth.useAuth>;
describe('ThemeSync keeps the signed-in person’s theme through a load', () => {
  const student = (user: string, theme_mode: 'light' | 'dark' | 'system', theme_color: string) =>
    ({ user_id: user, org_id: 'synthetic-org', username: 'test.pupil.1', must_change_password: false, onboarding_complete: true, avatar: {}, theme_color, theme_mode, world_name: 'Test World' });
  let now: Partial<Auth>;
  let root: Root | undefined; let page: { dataset: Record<string, string>; props: Record<string, string> };
  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    page = { dataset: {}, props: {} };
    vi.stubGlobal('document', { activeElement: null, body: null, documentElement: { dataset: page.dataset, style: { setProperty: (name: string, value: string) => { page.props[name] = value; } } } });
    vi.stubGlobal('window', { event: undefined, HTMLIFrameElement: class {}, addEventListener: () => {}, removeEventListener: () => {}, matchMedia: () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }) });
    vi.spyOn(auth, 'useAuth').mockImplementation(() => now as Auth);
    root = createRoot(new FakeDocument().createElement('div') as unknown as HTMLElement);
  });
  afterEach(async () => { await act(async () => { root?.unmount(); }); root = undefined; vi.restoreAllMocks(); vi.unstubAllGlobals(); });
  /** Shows the auth state, as the provider's context change would. */
  const show = async (state: Partial<Auth>) => { now = state; await act(async () => { root!.render(createElement(ThemeSync)); }); };
  it('follows OS dark preference on signed-out login', async () => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true, addEventListener() {}, removeEventListener() {} } as unknown as MediaQueryList);
    await show({ session: null, student: null, status: 'ready' });
    expect(page.dataset.theme).toBe('dark');
  });
  const session = (user: string) => ({ user: { id: user } }) as Auth['session'];
  const dark = { theme: 'dark', primary: themeColors('#126b83', true).primary };
  const light = { theme: 'light', primary: themeColors('#663bc4', false).primary };
  const seen = () => ({ theme: page.dataset.theme, primary: page.props['--color-primary'] });

  it('a try that loads and fails keeps the dark ocean theme; sign-out and another person go back to the default', async () => {
    await show({ session: session('synthetic-a'), student: student('synthetic-a', 'dark', '#126b83'), status: 'ready' });
    expect(seen()).toEqual(dark);
    // Try again: the provider clears the student while it loads, and a failed try leaves it cleared.
    await show({ session: session('synthetic-a'), student: null, status: 'loading' });
    expect(seen(), 'while it tries').toEqual(dark);
    await show({ session: session('synthetic-a'), student: null, status: 'error' });
    expect(seen(), 'after a failed try').toEqual(dark);
    await show({ session: session('synthetic-a'), student: student('synthetic-a', 'dark', '#126b83'), status: 'ready' });
    expect(seen()).toEqual(dark);
    // Signed out: the default. Another person's load starts from the default too, never from the last person's theme.
    await show({ session: null, student: null, status: 'ready' });
    expect(seen(), 'signed out').toEqual(light);
    await show({ session: session('synthetic-a'), student: student('synthetic-a', 'dark', '#126b83'), status: 'ready' });
    await show({ session: session('synthetic-b'), student: null, status: 'loading' });
    expect(seen(), 'another person').toEqual(light);
  });
  it('a person loaded without a student profile (an adult) has the default, even after a student on the same session', async () => {
    await show({ session: session('synthetic-a'), student: student('synthetic-a', 'dark', '#126b83'), status: 'ready' });
    await show({ session: session('synthetic-a'), student: null, status: 'ready' });
    expect(seen()).toEqual(light);
    await show({ session: session('synthetic-a'), student: null, status: 'error' });
    expect(seen(), 'a failed reload after that').toEqual(light);
  });
  it('Relief 08:53 P3 (GPT 09:10): on a dark device an adult follows it, a student keeps a saved light theme, signed out follows the device', async () => {
    vi.stubGlobal('window', { event: undefined, HTMLIFrameElement: class {}, addEventListener: () => {}, removeEventListener: () => {}, matchMedia: () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} }) });
    await show({ session: session('synthetic-staff'), student: null, status: 'ready' });
    expect(seen().theme, 'staff on a dark device').toBe('dark');
    await show({ session: session('synthetic-a'), student: student('synthetic-a', 'light', '#663bc4'), status: 'ready' });
    expect(seen().theme, 'a student who chose light').toBe('light');
    await show({ session: null, student: null, status: 'ready' });
    expect(seen().theme, 'signed out on a dark device').toBe('dark');
  });
  it('Relief 09:48 P3: a reload starts in the theme this device last showed the same person, so a dark adult sees no light flash', async () => {
    const store: Record<string, string> = {};
    vi.stubGlobal('localStorage', { getItem: (key: string) => store[key] ?? null, setItem: (key: string, value: string) => { store[key] = value; } });
    vi.stubGlobal('window', { event: undefined, HTMLIFrameElement: class {}, addEventListener: () => {}, removeEventListener: () => {}, matchMedia: () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} }) });
    await show({ session: session('synthetic-staff'), student: null, status: 'ready' });
    expect(seen().theme).toBe('dark');
    // A fresh page: the account is still loading, nothing kept in memory, only the device's note.
    await act(async () => { root!.unmount(); }); root = createRoot(new FakeDocument().createElement('div') as unknown as HTMLElement); page.dataset.theme = '';
    await show({ session: session('synthetic-staff'), student: null, status: 'loading' });
    expect(seen().theme, 'same person while loading').toBe('dark');
    await show({ session: session('synthetic-other'), student: null, status: 'loading' });
    expect(seen().theme, 'another person while loading').toBe('light');
  });
});
