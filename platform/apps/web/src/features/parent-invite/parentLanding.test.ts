import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as auth from '../auth/AuthProvider';
import { RoleGate } from '../auth/RoleGate';
import { brandTarget } from '../../PlatformApp';
import { authEn } from '../../i18n/auth.en';
import { FAMILY_HOME } from './parentInvite';

// P3 (GPT, logic only). PLAN_NOW P3: after sign-in the parent lands on the child's progress, and no child data shows
// before sign-in. /family itself (FamilyPage, its reads through guardian_links RLS) is Claude's; these tests pin only the
// way in: the home a parent is sent to, and the gate in front of /family (PlatformApp: RoleGate roles={['parent']}).
// Synthetic values only.
const CHILD = 'synthetic-child-progress';
function signedIn(state: { status?: 'loading' | 'ready'; session?: boolean; roles?: auth.Role[] }) {
  vi.spyOn(auth, 'useAuth').mockReturnValue({
    status: state.status ?? 'ready', locale: 'en', student: null, roles: state.roles ?? [], codeNeeded: false,
    session: state.session === false ? null : { user: { id: 'synthetic-parent', email: 'synthetic.parent@example.test' } },
    profile: { id: 'synthetic-parent', org_id: 'synthetic-org', display_name: 'Test Parent 1', locale: 'en', status: 'active', must_change_password: false },
    refresh: async () => {}, signOut: async () => {},
  } as unknown as ReturnType<typeof auth.useAuth>);
  vi.spyOn(auth, 'useAuthCopy').mockReturnValue(authEn as unknown as ReturnType<typeof auth.useAuthCopy>);
}
const familyGate = () => renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: [FAMILY_HOME] },
  createElement(RoleGate, { roles: ['parent'], children: createElement('p', null, CHILD) })));

describe('where a parent lands', () => {
  it('sends a signed-in parent to the child progress page', () => {
    expect(brandTarget(true, false, ['parent'], 'parent', { pathname: '/invite' })).toEqual({ to: FAMILY_HOME });
    // Whatever space was shown last, a parent-only account still goes home to /family.
    expect(brandTarget(true, false, ['parent'], 'teacher', { pathname: '/invite' })).toEqual({ to: FAMILY_HOME });
  });
  it('sends anyone signed out to sign in first', () => {
    expect(brandTarget(false, false, [], 'parent', { pathname: '/invite' })).toEqual({ to: '/login' });
  });
});

describe('no child data before sign-in', () => {
  afterEach(() => { vi.restoreAllMocks(); });
  it('shows nothing of the child while the account is still loading', () => {
    signedIn({ status: 'loading', roles: ['parent'] });
    expect(familyGate()).not.toContain(CHILD);
  });
  it('shows nothing of the child to someone signed out', () => {
    signedIn({ session: false });
    expect(familyGate()).not.toContain(CHILD);
  });
  it('shows nothing of the child to a teacher or admin account', () => {
    for (const role of ['teacher', 'admin'] as const) {
      signedIn({ roles: [role] });
      expect(familyGate()).not.toContain(CHILD);
      vi.restoreAllMocks();
    }
  });
  it('opens the child side for a signed-in parent', () => {
    signedIn({ roles: ['parent'] });
    expect(familyGate()).toContain(CHILD);
  });
});
