import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as auth from './AuthProvider';
import { RoleGate } from './RoleGate';
import { authEn } from '../../i18n/auth.en';
import { authTh } from '../../i18n/auth.th';

// Only an active account uses the app (the database already hides everything from the others). A frozen account is
// paused; a roster_only record (a pupil on a class roster with no login) gets its own wording.
describe('account gate by profile status', () => {
  afterEach(() => { vi.restoreAllMocks(); });
  const render = (status: auth.ProfileStatus, locale: 'en' | 'th') => {
    vi.spyOn(auth, 'useAuth').mockReturnValue({
      status: 'ready', session: { user: { id: 'synthetic-user' } }, locale,
      profile: { id: 'synthetic-user', org_id: 'synthetic-org', display_name: 'Test Pupil 1', locale, status },
      roles: ['student'], student: { user_id: 'synthetic-user', org_id: 'synthetic-org', username: null, must_change_password: false, onboarding_complete: true },
      refresh: async () => {}, signOut: async () => {},
    } as unknown as ReturnType<typeof auth.useAuth>);
    vi.spyOn(auth, 'useAuthCopy').mockReturnValue((locale === 'en' ? authEn : authTh) as unknown as ReturnType<typeof auth.useAuthCopy>);
    return renderToStaticMarkup(createElement(MemoryRouter, null, createElement(RoleGate, { roles: ['student'], children: 'inside the app' })));
  };
  for (const [locale, t] of [['en', authEn], ['th', authTh]] as const) {
    it(`blocks a roster_only record with the no-sign-in wording (${locale})`, () => {
      const html = render('roster_only', locale);
      expect(html).toContain(t.noLoginTitle);
      expect(html).toContain(t.noLoginBody);
      expect(html).not.toContain(t.frozenTitle);
      expect(html).not.toContain('inside the app');
    });
    it(`keeps the paused wording for a frozen account (${locale})`, () => {
      const html = render('frozen', locale);
      expect(html).toContain(t.frozenTitle);
      expect(html).not.toContain(t.noLoginTitle);
      expect(html).not.toContain('inside the app');
    });
    it(`lets an active account in (${locale})`, () => {
      expect(render('active', locale)).toBe('inside the app');
    });
  }
});
