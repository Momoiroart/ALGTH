import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as auth from './AuthProvider';
import { RoleGate } from './RoleGate';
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
      expect(html).toContain(t.setupTitle);
      expect(html).toContain(t.setupBody);
      expect(html).not.toContain('inside the app');
    });
    it(`lets an active student account in (${locale})`, () => {
      const html = render({
        profile: { id: 'synthetic-user', org_id: 'synthetic-org', display_name: 'Test Pupil 1', locale, status: 'active' }, roles: ['student'],
        student: { user_id: 'synthetic-user', org_id: 'synthetic-org', username: 'test.pupil.1', must_change_password: false, onboarding_complete: true } as auth.StudentProfile,
      }, locale);
      expect(html).toBe('inside the app');
    });
  }
});
