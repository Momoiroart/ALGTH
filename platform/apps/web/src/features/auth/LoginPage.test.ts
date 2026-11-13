import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as auth from './AuthProvider';
import { LoginPage } from './LoginPage';
import { authEn } from '../../i18n/auth.en';
import { authTh } from '../../i18n/auth.th';
import { readFileSync } from 'node:fs';

// A <Navigate> renders nothing on the server, so it is replaced by an element that says where it goes.
vi.mock('react-router', async importOriginal => {
  const actual = await importOriginal<typeof import('react-router')>();
  return { ...actual, Navigate: ({ to }: { to: unknown }) => createElement('test-navigate', null, String(to)) };
});

// C4 (K20). Synthetic values only.
describe('the login page', () => {
  afterEach(() => { vi.restoreAllMocks(); });
  const profile = (must_change_password: boolean): auth.Profile => ({ id: 'synthetic-user', org_id: 'synthetic-org', display_name: 'Test Adult 1', locale: 'en', status: 'active', must_change_password });
  const render = (state: Partial<ReturnType<typeof auth.useAuth>>) => {
    vi.spyOn(auth, 'useAuth').mockReturnValue({ status: 'ready', session: null, profile: null, student: null, roles: [], locale: 'en', ...state } as unknown as ReturnType<typeof auth.useAuth>);
    vi.spyOn(auth, 'useAuthCopy').mockReturnValue(authEn as unknown as ReturnType<typeof auth.useAuthCopy>);
    return renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: ['/login'] }, createElement(LoginPage)));
  };
  const session = { user: { id: 'synthetic-user' } };
  it('sends a signed-in teacher or admin who still has the card password to the password step, everyone else home', () => {
    for (const roles of [['teacher'], ['admin'], ['admin', 'teacher']] as auth.Role[][]) {
      expect(render({ session, profile: profile(true), roles } as never), roles.join()).toBe('<test-navigate>/account/password</test-navigate>');
    }
    expect(render({ session, profile: profile(false), roles: ['teacher'] } as never)).toBe('<test-navigate>/teach</test-navigate>');
    expect(render({ session, profile: profile(false), roles: ['parent'] } as never)).toBe('<test-navigate>/family</test-navigate>');
    expect(render({ session, profile: profile(false), roles: ['student'], student: { must_change_password: true } } as never)).toBe('<test-navigate>/first-password</test-navigate>');
  });
  it('waits for the profile before sending anyone anywhere', () => {
    expect(render({ session, status: 'loading', profile: null, roles: [] } as never)).not.toContain('test-navigate');
  });
  it('keeps phone keyboards from changing the password, and its show button is a toggle with one fixed name', () => {
    const html = render({});
    const box = html.match(/<input[^>]*id="login-password"[^>]*>/)?.[0] ?? '';
    expect(box).toMatch(/autocapitalize="none"/i);
    expect(box).toMatch(/autocorrect="off"/i);
    expect(box).toMatch(/spellcheck="false"/i);
    expect(html).toContain(`aria-label="${authEn.show}" aria-pressed="false"`);
    expect(html).not.toContain(authEn.hide);
  });
  it('uses the kit fields: the line under the password box holds the help before any error, and a student never reads "email" (gate S #2, #11)', () => {
    const html = render({});
    expect(html).toContain('class="kit-field-input"');
    expect(html).toContain(`<p class="kit-field-note" id="login-password-note">${authEn.accountHelp}</p>`);
    expect(html).toContain('aria-describedby="login-password-note"');
    expect(html).toContain(`<h1>${authEn.login}</h1>`);
    expect(authEn.invalidStudent).not.toMatch(/email/i);
    expect(authEn.login).toBe('Welcome back');
  });
  it('shows the offline sign-out notice at once (aria-hidden) and keeps its spoken twin empty from the start (Relief 01:39 P3 #4, 12:15 P3 #1)', () => {
    // A server render runs no effects: the visible copy is there at once, so the form never jumps when it appears; the
    // status region that a screen reader hears is there and empty (SignOutNotice.test.ts fills it after mount).
    expect(render({ signOutNotice: 'offline' } as never)).toContain(`<p class="auth-notice" aria-hidden="true">${authEn.signedOutOffline}</p><p class="auth-sr-only" role="status"></p>`);
    const none = render({});
    expect(none).toContain('<p class="auth-sr-only" role="status"></p>');
    expect(none).not.toContain('auth-notice');
    expect(none).not.toContain(authEn.signedOutOffline);
  });
  it('sends an admin who also teaches to the admin space', () => {
    expect(render({ session, profile: profile(false), roles: ['admin', 'teacher'] } as never)).toBe('<test-navigate>/admin</test-navigate>');
  });
  it('the sign-out copy, word for word in both languages (Relief 03:38 P3 #3)', () => {
    expect(authEn.signedOutOffline).toBe('Signed out on this device. Other devices signed in to this account may still be signed in.');
    expect(authTh.signedOutOffline).toBe('ออกจากระบบบนเครื่องนี้แล้ว อุปกรณ์อื่นที่เข้าสู่ระบบบัญชีนี้ไว้อาจยังอยู่ในระบบ');
    expect(authEn.signOutRetry).toBe('We could not connect. Please try again in a minute.');
    expect(authTh.signOutRetry).toBe('ยังเชื่อมต่อไม่ได้ กรุณาลองอีกครั้งในอีกหนึ่งนาที');
  });
  it('wiring by source: both failed-Sign-out paths say signOutRetry, and the sign-in page passes the notice and its text (Relief 03:38 P3 #3)', () => {
    // These spots need a browser to click through; their wiring is pinned by their source (the deck shows them live).
    const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
    expect(read('../shell/AccountControls.tsx')).toContain('{error && <p role="alert">{t.signOutRetry}</p>}');
    expect(read('./RoleGate.tsx')).toContain('{failed && <p role="alert">{t.signOutRetry}</p>}');
    expect(read('./LoginPage.tsx')).toContain('<SignOutNotice notice={auth.signOutNotice} text={t.signedOutOffline}/>');
  });
  it('a sign-in that got no answer says "We could not connect" (Relief 03:38): the form says t.network for every error but invalid and busy', () => {
    // The provider now throws 'network' for no answer or a server error (signInFailure; AuthProvider.state.test.ts).
    const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
    expect(read('./LoginPage.tsx')).toContain("setError(e instanceof Error && e.message === 'invalid' ? invalid : e instanceof Error && e.message === 'busy' ? t.tooMany : t.network);");
    expect(read('./LoginPage.tsx')).toContain("const invalid = kind === 'student' ? t.invalidStudent : t.invalid;");
    expect([authEn.network, authTh.network]).toEqual(['We could not connect. Please try again.', 'ยังเชื่อมต่อไม่ได้ กรุณาลองอีกครั้ง']);
  });
});
