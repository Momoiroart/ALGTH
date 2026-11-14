import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as auth from '../auth/AuthProvider';
import { authEn } from '../../i18n/auth.en';
import { authTh } from '../../i18n/auth.th';
import { parentInviteEn } from '../../i18n/parent-invite.en';
import { parentInviteTh } from '../../i18n/parent-invite.th';
import { ParentInvitePage, inviteStepIndex } from './ParentInvitePage';

// T1 P3 screen (GPT). The first picture of /invite for each way in, from the page itself (static render: no effects, no
// network). Synthetic values only.
const CODE = 'a'.repeat(48);
const HASH = 'synthetic_hash_0123456789';
function account(state: { status?: 'loading' | 'ready'; session?: boolean; roles?: auth.Role[]; locale?: 'th' | 'en' }) {
  const locale = state.locale ?? 'en';
  vi.spyOn(auth, 'useAuth').mockReturnValue({
    status: state.status ?? 'ready', locale, student: null, roles: state.roles ?? [], codeNeeded: false,
    session: state.session ? { user: { id: 'synthetic-parent', email: 'synthetic.parent@example.test' } } : null,
    profile: state.session ? { id: 'synthetic-parent', org_id: 'synthetic-org', display_name: 'Test Parent 1', locale, status: 'active', must_change_password: false } : null,
    refresh: async () => {}, signOut: async () => {}, signIn: async () => {},
  } as unknown as ReturnType<typeof auth.useAuth>);
  vi.spyOn(auth, 'useAuthCopy').mockReturnValue((locale === 'en' ? authEn : authTh) as unknown as ReturnType<typeof auth.useAuthCopy>);
}
const page = (path = '/invite') => renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: [path] }, createElement(ParentInvitePage)));
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;|&#39;/g, '\'').replace(/\s+/g, ' ');

describe('/invite, signed out', () => {
  afterEach(() => { vi.restoreAllMocks(); });

  it('says where the parent is, the three steps and the sign-in, with sign-in as the step now', () => {
    account({});
    const html = page();
    expect(html).toContain(`>${parentInviteEn.badge}<`);
    expect(text(html)).toContain(parentInviteEn.title);
    for (const step of parentInviteEn.steps) expect(text(html)).toContain(step);
    expect(html).toMatch(/<li class="pi-step" data-state="now" aria-current="step">.*?<span class="pi-step-text">Sign in and see/);
    expect(html).toContain('type="email"');
    expect(html).toMatch(/autocomplete="current-password"/i);
    expect(text(html)).toContain(parentInviteEn.signIn);
    expect(text(html)).toContain(parentInviteEn.staffNote);
  });

  it('puts the sign-in button before the three steps, so it is in view without scrolling', () => {
    account({});
    const html = page();
    expect(html.indexOf('type="email"')).toBeGreaterThan(-1);
    expect(html.indexOf('type="email"')).toBeLessThan(html.indexOf('class="pi-steps"'));
  });

  it('keeps the three steps before the code box once signed in', () => {
    account({ session: true, roles: ['parent'] });
    const html = page();
    expect(html.indexOf('class="pi-steps"')).toBeGreaterThan(-1);
    expect(html.indexOf('class="pi-steps"')).toBeLessThan(html.indexOf('id="pi-code"'));
  });

  it('shows what comes after sign-in with nothing of any child, and LINE as coming soon and off', () => {
    account({});
    const html = page();
    expect(text(html)).toContain(parentInviteEn.preview.title);
    expect(text(html)).toContain(parentInviteEn.preview.locked);
    expect(html).not.toContain('pi-child');
    expect(text(html)).toContain(parentInviteEn.comingSoon);
    expect(html).toMatch(/role="switch" aria-checked="false" aria-disabled="true"/);
  });

  it('speaks Thai for a Thai account', () => {
    account({ locale: 'th' });
    const words = text(page());
    expect(words).toContain(parentInviteTh.title);
    expect(words).toContain(parentInviteTh.badge);
    expect(words).toContain(parentInviteTh.comingSoon);
    expect(words).not.toContain(parentInviteEn.title);
  });

  it('waits, showing nothing to act on, while the account is still loading', () => {
    account({ status: 'loading' });
    const html = page();
    expect(text(html)).toContain(parentInviteEn.checking);
    expect(html).not.toContain('type="email"');
  });

  it('checks the email link first when the page was opened from it', () => {
    account({});
    const html = page(`/invite?code=${CODE}&token_hash=${HASH}&type=invite`);
    expect(text(html)).toContain(parentInviteEn.verifying);
    expect(html).not.toContain('type="email"');
  });
});

describe('/invite, signed in', () => {
  afterEach(() => { vi.restoreAllMocks(); });

  it('asks a parent with no code for the invite code, with the first two steps ticked', () => {
    account({ session: true, roles: ['parent'] });
    const html = page();
    expect(text(html)).toContain(parentInviteEn.enterCodeTitle);
    expect(text(html)).toContain(parentInviteEn.codeLabel);
    expect(text(html)).toContain(parentInviteEn.linkButton);
    expect(html.match(/data-state="done"/g)).toHaveLength(2);
  });

  it('tells a teacher or admin account it cannot be a parent, and reads no child data', () => {
    for (const role of ['teacher', 'admin'] as const) {
      account({ session: true, roles: [role] });
      const html = page();
      expect(text(html)).toContain(parentInviteEn.staff);
      expect(html).toContain(`id="pi-side-title">${parentInviteEn.preview.title}<`);
      expect(html).not.toContain('pi-child');
      vi.restoreAllMocks();
    }
  });
});

describe('which step is "now"', () => {
  it('is the password line while setting it, and the sign-in line otherwise', () => {
    for (const step of ['verifying', 'setPassword', 'saving', 'linkExpired'] as const) expect(inviteStepIndex(step)).toBe(1);
    for (const step of ['welcome', 'enterCode', 'linking', 'linkFailed', 'staff', 'done', 'checking'] as const) expect(inviteStepIndex(step)).toBe(2);
  });
});
