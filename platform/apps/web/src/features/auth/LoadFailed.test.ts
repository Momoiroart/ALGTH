import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as auth from './AuthProvider';
import { LoadFailed, OpeningSpace, RoleGate } from './RoleGate';
import { FakeDocument, reactProps, type FakeNode } from './fake-dom';
import { authEn } from '../../i18n/auth.en';
import { authTh } from '../../i18n/auth.th';

// Relief's 2 Oct 03:38 review: RoleGate's Try again failed without a word. auth-js keeps a failed refresh for 60 s, so a
// try inside that minute fails at once; every failed try now says so. Synthetic values only.
type Copy = ReturnType<typeof auth.useAuthCopy>;

describe('the view while the space could not be loaded', () => {
  afterEach(() => { vi.restoreAllMocks(); });
  for (const [locale, t] of [['en', authEn], ['th', authTh]] as const) {
    it(`the first failure, a failed try, and while trying (${locale})`, () => {
      const html = (failedTries: number, trying = false) => renderToStaticMarkup(createElement(LoadFailed, { t: t as Copy, failedTries, trying, onRetry: () => {} }));
      expect(html(0)).toBe(`<div class="auth-state"><p role="alert">${t.network}</p><button>${t.retry}</button></div>`);
      expect(html(1)).toBe(`<div class="auth-state"><p role="alert" class="auth-retry-failed">${t.signOutRetry}</p><button>${t.retry}</button></div>`);
      expect(html(3, true)).toBe(`<div class="auth-state"><p role="alert" class="auth-retry-failed">${t.signOutRetry}</p><button disabled="" aria-busy="true">${t.retry}</button></div>`);
    });
  }
  it('the words: "in a minute" after a failed try, as Relief confirmed for the 60 s cooldown', () => {
    expect([authEn.network, authEn.signOutRetry]).toEqual(['We could not connect. Please try again.', 'We could not connect. Please try again in a minute.']);
    expect(authTh.signOutRetry).toBe('ยังเชื่อมต่อไม่ได้ กรุณาลองอีกครั้งในอีกหนึ่งนาที');
  });
  it('RoleGate shows loading and the failure through one component, so a try that passes through loading keeps its count', () => {
    vi.spyOn(auth, 'useAuthCopy').mockReturnValue(authEn as unknown as Copy);
    for (const status of ['loading', 'error'] as const) {
      vi.spyOn(auth, 'useAuth').mockReturnValue({ status } as unknown as ReturnType<typeof auth.useAuth>);
      expect((RoleGate({ children: 'inside the app' }) as { type: unknown }).type, status).toBe(OpeningSpace);
    }
  });
});

describe('Try again, live', () => {
  const ready = {
    session: { user: { id: 'synthetic-student' } }, roles: ['student'],
    profile: { id: 'synthetic-student', org_id: 'synthetic-org', display_name: 'Test Pupil 1', locale: 'en', status: 'active', must_change_password: false },
    student: { user_id: 'synthetic-student', org_id: 'synthetic-org', username: 'test.pupil.1', must_change_password: false, onboarding_complete: true },
  };
  let now: { status: 'loading' | 'error' | 'ready'; refresh: ReturnType<typeof vi.fn<() => Promise<void>>> };
  let root: Root | undefined; let container: FakeNode;
  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    vi.stubGlobal('window', { event: undefined, HTMLIFrameElement: class {}, addEventListener: () => {}, removeEventListener: () => {} });
    // A refresh that loads and fails leaves the status at 'error', as the provider's afterFailedLoad does.
    now = { status: 'error', refresh: vi.fn(async () => {}) };
    vi.spyOn(auth, 'useAuth').mockImplementation(() => ({ ...ready, status: now.status, refresh: now.refresh }) as unknown as ReturnType<typeof auth.useAuth>);
    vi.spyOn(auth, 'useAuthCopy').mockReturnValue(authEn as unknown as Copy);
    container = new FakeDocument().createElement('div');
    root = createRoot(container as unknown as HTMLElement);
  });
  afterEach(async () => { await act(async () => { root?.unmount(); }); root = undefined; vi.restoreAllMocks(); vi.unstubAllGlobals(); });
  /** Renders the gate for the current auth state (the real provider's context change would do this). */
  const show = async () => { await act(async () => { root!.render(createElement(RoleGate, { roles: ['student'], children: 'inside the app' })); }); };
  const view = () => container.firstChild!;
  const alert = () => view().childNodes.find(node => node.attributes.role === 'alert') ?? null;
  const button = () => view().childNodes.find(node => node.nodeName === 'BUTTON')!;
  const press = () => (reactProps(button()).onClick as () => Promise<void>)();
  /** The next try waits until the returned function ends it. */
  const holdNextTry = () => { let end!: () => void; now.refresh.mockImplementationOnce(() => new Promise<void>(resolve => { end = resolve; })); return () => act(async () => { end(); }); };

  it('a failed try is said in a new alert each time, put on the page with its words; Try again is disabled while it tries', async () => {
    await show();
    const first = alert();
    expect(first?.textContent).toBe(authEn.network);
    const end = holdNextTry();
    await act(async () => { void press(); });
    expect(button().attributes.disabled, 'disabled while it tries').toBe('');
    expect(button().attributes['aria-busy']).toBe('true');
    await end();
    const second = alert()!;
    expect(second.textContent).toBe(authEn.signOutRetry);
    expect(second.attributes.class).toBe('auth-retry-failed');
    expect(second, 'a new alert, not the old one changed').not.toBe(first);
    expect(button().attributes.disabled).toBeUndefined();
    expect(button().attributes['aria-busy']).toBeUndefined();
    // Inside auth-js's cooldown the session read fails at once and refresh throws: counted the same way.
    now.refresh.mockRejectedValueOnce(new Error('synthetic'));
    await act(async () => { await press(); });
    const third = alert()!;
    expect(third, 'the same words again, in a new alert').not.toBe(second);
    expect(third.textContent).toBe(authEn.signOutRetry);
    expect(view().inserted.filter(text => text === authEn.signOutRetry), 'each failed try inserted a filled alert').toHaveLength(2);
    expect(now.refresh).toHaveBeenCalledTimes(2);
  });

  it('a try that passes through loading keeps the count; once the space opens, a later failure starts again', async () => {
    await show();
    const end = holdNextTry();
    await act(async () => { void press(); });
    now.status = 'loading'; await show();
    expect(view().attributes.role).toBe('status');
    expect(view().textContent).toBe(authEn.loading);
    now.status = 'error'; await show();
    await end();
    expect(alert()?.textContent, 'the failed try is still counted after loading').toBe(authEn.signOutRetry);
    now.refresh.mockImplementationOnce(async () => { now.status = 'ready'; });
    await act(async () => { await press(); });
    await show();
    expect(container.textContent).toBe('inside the app');
    now.status = 'error'; await show();
    expect(alert()?.textContent).toBe(authEn.network);
  });
});
