import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Navigate } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as auth from './AuthProvider';
import { AdminCodeRedirect, RoleGate, StaffPasswordRedirect, adminCodeRedirect, staffPasswordRedirect } from './RoleGate';
import { authEn } from '../../i18n/auth.en';
import { authTh } from '../../i18n/auth.th';

// Only an active account uses the app. RLS hides a frozen or roster_only account's own profile and roles
// (current_org() admits only active accounts), so AuthProvider loads { profile: null, roles: [] } for such an account
// if it still holds a session. roster_only people are banned with an unknown password and should never have one.
describe('account gate', () => {
  afterEach(() => { vi.restoreAllMocks(); });
  const render = (state: { profile: auth.Profile | null; roles: auth.Role[]; student: auth.StudentProfile | null }, locale: 'en' | 'th') => {
    vi.spyOn(auth, 'useAuth').mockReturnValue({
      status: 'ready', session: { user: { id: 'synthetic-user' } }, locale, ...state,
      refresh: async () => {}, signOut: async () => {},
    } as unknown as ReturnType<typeof auth.useAuth>);
    vi.spyOn(auth, 'useAuthCopy').mockReturnValue((locale === 'en' ? authEn : authTh) as unknown as ReturnType<typeof auth.useAuthCopy>);
    return renderToStaticMarkup(createElement(MemoryRouter, null, createElement(RoleGate, { roles: ['student'], children: 'inside the app' })));
  };
  for (const [locale, t] of [['en', authEn], ['th', authTh]] as const) {
    it(`shows the generic unavailable screen to an account that is not active, as the app really loads it (${locale})`, () => {
      const html = render({ profile: null, roles: [], student: null }, locale);
      // The heading takes the focus when the view appears (tabindex -1: by script only), so a screen reader hears it
      // (a paused account reached straight from the staff password form; review of 31f699e).
      expect(html).toContain(`<h1 tabindex="-1">${t.setupTitle}</h1>`);
      expect(html).toContain(t.setupBody);
      expect(html).not.toContain('inside the app');
    });
    it(`lets an active student account in (${locale})`, () => {
      const html = render({
        profile: { id: 'synthetic-user', org_id: 'synthetic-org', display_name: 'Test Pupil 1', locale, status: 'active', must_change_password: false }, roles: ['student'],
        student: { user_id: 'synthetic-user', org_id: 'synthetic-org', username: 'test.pupil.1', must_change_password: false, onboarding_complete: true } as auth.StudentProfile,
      }, locale);
      expect(html).toBe('inside the app');
    });
  }
});

// C4 (K20): a teacher or admin who still has the card password goes to /account/password from every page except that
// page itself; pupils keep /first-password. RoleGate's own hooks are the mocked useAuth/useAuthCopy, so it is called as
// a plain function and the element it returns is inspected (a <Navigate> renders nothing on the server).
describe('the staff password step', () => {
  afterEach(() => { vi.restoreAllMocks(); });
  const profile = (must_change_password: boolean): auth.Profile => ({ id: 'synthetic-user', org_id: 'synthetic-org', display_name: 'Test Teacher 1', locale: 'en', status: 'active', must_change_password });
  const gate = (state: { profile: auth.Profile; roles: auth.Role[]; student?: auth.StudentProfile | null }, props: { roles?: auth.Role[]; allowPasswordChange?: boolean }) => {
    vi.spyOn(auth, 'useAuth').mockReturnValue({ status: 'ready', session: { user: { id: 'synthetic-user' } }, locale: 'en', student: null, ...state } as unknown as ReturnType<typeof auth.useAuth>);
    vi.spyOn(auth, 'useAuthCopy').mockReturnValue(authEn as unknown as ReturnType<typeof auth.useAuthCopy>);
    return RoleGate({ ...props, children: 'inside the app' }) as { type: unknown; props: { to?: string } } | string;
  };
  const redirect = (element: ReturnType<typeof gate>) => typeof element !== 'object' || !element ? null
    : element.type === Navigate ? element.props.to : element.type === StaffPasswordRedirect ? auth.STAFF_PASSWORD_PATH : null;
  it('sends a flagged teacher and a flagged admin to the password step from their spaces', () => {
    expect(redirect(gate({ profile: profile(true), roles: ['teacher'] }, { roles: ['teacher'] }))).toBe('/account/password');
    expect(redirect(gate({ profile: profile(true), roles: ['admin', 'teacher'] }, { roles: ['admin'] }))).toBe('/account/password');
    expect(redirect(gate({ profile: profile(true), roles: ['teacher'] }, { roles: ['admin'] }))).toBe('/account/password');
  });
  it('lets a flagged teacher or admin stay on the staff password page, but not on the pupil one', () => {
    expect(gate({ profile: profile(true), roles: ['teacher'] }, { roles: ['teacher', 'admin'], allowPasswordChange: true })).toBe('inside the app');
    expect(gate({ profile: profile(true), roles: ['admin'] }, { roles: ['teacher', 'admin'], allowPasswordChange: true })).toBe('inside the app');
    expect(redirect(gate({ profile: profile(true), roles: ['teacher'] }, { roles: ['student'], allowPasswordChange: true }))).toBe('/account/password');
  });
  it('lets an unflagged teacher in, also on the voluntary password page', () => {
    expect(gate({ profile: profile(false), roles: ['teacher'] }, { roles: ['teacher'] })).toBe('inside the app');
    expect(gate({ profile: profile(false), roles: ['teacher'] }, { roles: ['teacher', 'admin'], allowPasswordChange: true })).toBe('inside the app');
  });
  it('routes flagged pupils to /first-password and flagged parents to /account/password', () => {
    const student = { user_id: 'synthetic-user', org_id: 'synthetic-org', username: 'test.pupil.1', must_change_password: true, onboarding_complete: false } as auth.StudentProfile;
    expect(redirect(gate({ profile: profile(false), roles: ['student'], student }, { roles: ['student'] }))).toBe('/first-password');
    expect(gate({ profile: profile(false), roles: ['student'], student }, { roles: ['student'], allowPasswordChange: true })).toBe('inside the app');
    expect(redirect(gate({ profile: profile(true), roles: ['parent'] }, { roles: ['parent'] }))).toBe('/account/password');
    expect(gate({ profile: profile(true), roles: ['parent'] }, { roles: ['parent'], allowPasswordChange: true })).toBe('inside the app');
  });
  it('remembers the page that was opened, with its query and hash, and replaces it (Relief\'s P3 #11)', () => {
    expect(staffPasswordRedirect({ pathname: '/teach/calendar', search: '?date=2026-10-05', hash: '#today' }))
      .toEqual({ to: '/account/password', replace: true, state: { from: '/teach/calendar?date=2026-10-05#today' } });
    // No `back`: Continue then replaces the password page with that page instead of going back to the redirect.
    expect(auth.staffLeave(staffPasswordRedirect({ pathname: '/teach/calendar', search: '?date=2026-10-05' }).state, 'k1', ['teacher']))
      .toEqual({ to: '/teach/calendar?date=2026-10-05' });
  });
  it('checks a paused account before the password step', () => {
    const element = gate({ profile: { ...profile(true), status: 'frozen' }, roles: ['teacher'] }, { roles: ['teacher'] });
    expect(redirect(element)).toBeNull();
  });
});

// O52: the authenticator code is optional. Only an admin who added a device (codeNeeded, from adminCodeNeeded) is sent
// to the code page, from every page including the password step; everyone else passes as before.
describe('the optional admin code step', () => {
  afterEach(() => { vi.restoreAllMocks(); });
  const profile: auth.Profile = { id: 'synthetic-user', org_id: 'synthetic-org', display_name: 'Test Admin 1', locale: 'en', status: 'active', must_change_password: false };
  const gate = (state: { roles: auth.Role[]; codeNeeded?: boolean; profile?: auth.Profile }, props: { roles?: auth.Role[]; allowCode?: boolean; allowPasswordChange?: boolean }) => {
    vi.spyOn(auth, 'useAuth').mockReturnValue({ status: 'ready', session: { user: { id: 'synthetic-user' } }, locale: 'en', student: null, profile, ...state } as unknown as ReturnType<typeof auth.useAuth>);
    vi.spyOn(auth, 'useAuthCopy').mockReturnValue(authEn as unknown as ReturnType<typeof auth.useAuthCopy>);
    return RoleGate({ ...props, children: 'inside the app' }) as { type: unknown } | string;
  };
  const toCode = (element: ReturnType<typeof gate>) => typeof element === 'object' && element !== null && element.type === AdminCodeRedirect;
  it('sends an admin with a device to the code page from every other page', () => {
    expect(toCode(gate({ roles: ['admin'], codeNeeded: true }, { roles: ['admin'] }))).toBe(true);
    expect(toCode(gate({ roles: ['admin', 'teacher'], codeNeeded: true }, { roles: ['teacher'] }))).toBe(true);
    expect(toCode(gate({ roles: ['admin'], codeNeeded: true, profile: { ...profile, must_change_password: true } }, { roles: ['admin'], allowPasswordChange: true }))).toBe(true);
    expect(gate({ roles: ['admin'], codeNeeded: true }, { roles: ['admin'], allowCode: true })).toBe('inside the app');
  });
  it('lets an admin with no device, or after the code, in as before', () => {
    expect(gate({ roles: ['admin'], codeNeeded: false }, { roles: ['admin'] })).toBe('inside the app');
    expect(gate({ roles: ['admin'] }, { roles: ['admin'] })).toBe('inside the app');
  });
  it('leaves teachers and parents unchanged', () => {
    expect(gate({ roles: ['teacher'] }, { roles: ['teacher'] })).toBe('inside the app');
    expect(gate({ roles: ['parent'] }, { roles: ['parent'] })).toBe('inside the app');
  });
  it('checks a paused account before the code', () => {
    expect(toCode(gate({ roles: ['admin'], codeNeeded: true, profile: { ...profile, status: 'frozen' } }, { roles: ['admin'] }))).toBe(false);
  });
  it('remembers the page that was opened, and replaces it', () => {
    expect(adminCodeRedirect({ pathname: '/admin/queue', search: '?x=1', hash: '#top' })).toEqual({ to: '/sign-in/code', replace: true, state: { from: '/admin/queue?x=1#top' } });
  });
});
