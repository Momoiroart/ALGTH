import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as auth from './AuthProvider';
import { LoginPage } from './LoginPage';
import { authEn } from '../../i18n/auth.en';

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
  it('after a Sign out that could not reach the server, says this device is signed out but other devices may not be (Relief 2 Oct 01:00 P3 #2)', () => {
    const html = render({ signOutNotice: 'offline' } as never);
    expect(html).toContain(`<p class="auth-notice" role="status">${authEn.signedOutOffline}</p>`);
    expect(render({}), 'not after an ordinary sign-out').not.toContain('auth-notice');
  });
  it('sends an admin who also teaches to the admin space', () => {
    expect(render({ session, profile: profile(false), roles: ['admin', 'teacher'] } as never)).toBe('<test-navigate>/admin</test-navigate>');
  });
});
