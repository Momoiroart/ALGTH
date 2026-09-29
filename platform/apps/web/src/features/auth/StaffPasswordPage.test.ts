import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { thaiAddressWords } from '../../../../../packages/course-sdk/src/thai-address.ts';
import * as auth from './AuthProvider';
import { StaffPasswordPage } from './StaffPasswordPage';
import { AccountControls } from '../shell/AccountControls';
import { authEn } from '../../i18n/auth.en';
import { authTh } from '../../i18n/auth.th';
import { ownPasswordProblemField, type OwnPasswordProblem } from './password';

// C4 (K20). Synthetic values only. The page's interactive states (messages, busy, success) are covered by the e2e spec
// at W4 (tests/foundation.spec.ts); here: the markup each mode starts with, the top-bar link, and the texts.
const copies = [['en', authEn], ['th', authTh]] as const;
function mockAuth(locale: 'en' | 'th', state: { roles: auth.Role[]; flagged: boolean; status?: auth.ProfileStatus }) {
  vi.spyOn(auth, 'useAuth').mockReturnValue({
    status: 'ready', locale, student: null, roles: state.roles,
    session: { user: { id: 'synthetic-user', email: 'synthetic.teacher@example.test' } },
    profile: { id: 'synthetic-user', org_id: 'synthetic-org', display_name: 'Test Teacher 1', locale, status: state.status ?? 'active', must_change_password: state.flagged },
    refresh: async () => {}, signOut: async () => {}, changeOwnPassword: async () => ({ othersSignedOut: true }),
  } as unknown as ReturnType<typeof auth.useAuth>);
  vi.spyOn(auth, 'useAuthCopy').mockReturnValue((locale === 'en' ? authEn : authTh) as unknown as ReturnType<typeof auth.useAuthCopy>);
}
const render = (element: Parameters<typeof createElement>[0]) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(element)));
const inputs = (html: string) => Object.fromEntries([...html.matchAll(/<input[^>]*>/g)].map(match => [match[0].match(/id="([^"]+)"/)?.[1] ?? match[0].match(/name="([^"]+)"/)?.[1], match[0]]));

describe('staff password page markup', () => {
  afterEach(() => { vi.restoreAllMocks(); });
  for (const [locale, t] of copies) {
    it(`${locale}: forced mode asks for the password on the card, has no Cancel, and names the card in the tips`, () => {
      mockAuth(locale, { roles: ['teacher'], flagged: true });
      const html = render(StaffPasswordPage);
      expect(html).toContain(`<h1 id="staff-password-title">${t.staffForcedTitle}</h1>`);
      expect(html).toContain(`<p>${t.staffForcedBody}</p>`);
      expect(html).toContain(`<label for="current-password">${t.cardPassword}</label>`);
      expect(html).toContain(`<label for="new-password">${t.staffNewPassword}</label>`);
      expect(html).toContain(`<label for="confirm-password">${t.confirm}</label>`);
      expect(html).toContain(`<li>${t.tips.card}</li>`);
      expect(html).not.toContain(t.cancel);
      expect(html).not.toContain('staff-password-cancel');
      expect(html).toContain(`>${t.saveNewPassword}</button>`);
      expect(html).toContain(t.othersNotice);
      expect(html).not.toContain('role="alert"');
      expect(html).not.toContain('role="status"');
    });
    it(`${locale}: voluntary mode asks for the current password and offers Cancel back home`, () => {
      mockAuth(locale, { roles: ['teacher'], flagged: false });
      let html = render(StaffPasswordPage);
      expect(html).toContain(`<h1 id="staff-password-title">${t.changePassword}</h1>`);
      expect(html).not.toContain(t.staffForcedBody);
      expect(html).toContain(`<label for="current-password">${t.currentPassword}</label>`);
      expect(html).not.toContain(t.tips.card);
      expect(html).toMatch(new RegExp(`<a class="staff-password-cancel" href="/teach"[^>]*>${t.cancel}</a>`));
      vi.restoreAllMocks(); mockAuth(locale, { roles: ['admin', 'teacher'], flagged: false });
      html = render(StaffPasswordPage);
      expect(html).toMatch(/<a class="staff-password-cancel" href="\/admin"/);
    });
  }
  it('gives password managers what they need: a hidden username and the right autocomplete on each box', () => {
    mockAuth('en', { roles: ['teacher'], flagged: true });
    const html = render(StaffPasswordPage);
    const boxes = inputs(html);
    expect(boxes.username).toMatch(/hidden=""/);
    // React writes the attribute as autoComplete; HTML attribute names are case-insensitive.
    expect(boxes.username).toMatch(/autocomplete="username"/i);
    expect(boxes.username).toContain('value="synthetic.teacher@example.test"');
    expect(boxes['current-password']).toMatch(/autocomplete="current-password"/i);
    expect(boxes['new-password']).toMatch(/autocomplete="new-password"/i);
    expect(boxes['confirm-password']).toMatch(/autocomplete="new-password"/i);
    for (const id of ['current-password', 'new-password', 'confirm-password']) {
      expect(boxes[id]).toContain('type="password"');
      expect(boxes[id]).toContain('required=""');
      expect(boxes[id]).not.toContain('aria-invalid');
    }
    expect(boxes['new-password']).toMatch(/minlength="10"/i);
    expect(boxes['new-password']).toContain('aria-describedby="password-help"');
    expect(html).toMatch(/<form[^>]*novalidate=""/i);
    expect(html).toContain('aria-pressed="false"');
  });
  it('puts the tips in a labelled side region after the card', () => {
    mockAuth('en', { roles: ['teacher'], flagged: false });
    const html = render(StaffPasswordPage);
    expect(html).toContain(`<aside class="staff-password-tips" aria-labelledby="staff-password-tips-title"><h2 id="staff-password-tips-title">${authEn.tipsTitle}</h2>`);
    expect(html.indexOf('staff-password-card')).toBeLessThan(html.indexOf('staff-password-tips'));
  });
});

describe('"Change my password" in the top bar', () => {
  afterEach(() => { vi.restoreAllMocks(); });
  for (const [locale, t] of copies) {
    it(`${locale}: shows for a teacher and an admin, links to the page and keeps its name when only the icon shows`, () => {
      for (const roles of [['teacher'], ['admin', 'teacher']] as auth.Role[][]) {
        vi.restoreAllMocks(); mockAuth(locale, { roles, flagged: false });
        const html = render(AccountControls);
        const link = html.match(/<a[^>]*class="account-password"[^>]*>.*?<\/a>/)?.[0] ?? '';
        expect(link).toContain('href="/account/password"');
        expect(link).toContain(`title="${t.changePassword}"`);
        expect(link).toMatch(/<svg[^>]*class="lucide lucide-lock-keyhole"[^>]*aria-hidden="true"/);
        expect(link).toContain(`<span>${t.changePassword}</span>`);
      }
    });
    it(`${locale}: is hidden while the card password is still to be replaced, and for pupils, parents and paused accounts`, () => {
      for (const state of [{ roles: ['teacher'], flagged: true }, { roles: ['admin'], flagged: true }, { roles: ['student'], flagged: false }, { roles: ['parent'], flagged: false }, { roles: ['teacher'], flagged: false, status: 'frozen' }] as const) {
        vi.restoreAllMocks(); mockAuth(locale, { ...state, roles: [...state.roles] });
        const html = render(AccountControls);
        expect(html, JSON.stringify(state)).not.toContain('account-password');
        expect(html).toContain(t.signOut);
      }
    });
  }
});

describe('staff password texts', () => {
  const staffProblems = ['currentEmpty', 'currentWrong', 'samePassword', 'tooManyTries'] as const;
  for (const [name, t] of copies) {
    it(`${name}: every staff message has its own clear text, with a card version for the forced change`, () => {
      const problems = Object.keys(ownPasswordProblemField) as OwnPasswordProblem[];
      const texts = [...problems.map(problem => t[problem]), t.cardEmpty, t.cardWrong];
      for (const text of texts) expect(text.length).toBeGreaterThan(8);
      expect(new Set(texts).size).toBe(texts.length);
      for (const problem of staffProblems) expect(t[problem]).toBeTruthy();
      expect(t.tooManyTries).toContain('15');
    });
  }
  it('says exactly the agreed words', () => {
    expect([authEn.changePassword, authEn.staffForcedTitle, authEn.cardPassword, authEn.currentPassword, authEn.staffNewPassword, authEn.saveNewPassword]).toEqual(
      ['Change my password', 'Choose a new password', 'Password on the card', 'Current password', 'New password', 'Save new password']);
    expect([authTh.changePassword, authTh.staffForcedTitle, authTh.cardPassword, authTh.currentPassword, authTh.staffNewPassword, authTh.saveNewPassword]).toEqual(
      ['เปลี่ยนรหัสผ่าน', 'ตั้งรหัสผ่านใหม่', 'รหัสผ่านบนบัตร', 'รหัสผ่านปัจจุบัน', 'รหัสผ่านใหม่', 'บันทึกรหัสผ่านใหม่']);
    expect(authEn.staffForcedBody).toBe('The password on the card works for the first sign-in only. Choose a new password to continue.');
    expect(authTh.staffForcedBody).toBe('รหัสผ่านบนบัตรใช้ได้เฉพาะการเข้าสู่ระบบครั้งแรก กรุณาตั้งรหัสผ่านใหม่เพื่อใช้งานต่อ');
    expect(authEn.savedForced).toBe('New password saved. Please destroy the card now.');
    expect(authTh.savedForced).toBe('บันทึกรหัสผ่านใหม่แล้ว กรุณาทำลายบัตรได้เลย');
    expect(authEn.tooManyTries).toBe('Too many tries. Please wait 15 minutes and try again.');
    expect(authTh.tooManyTries).toBe('ลองหลายครั้งเกินไป กรุณารอ 15 นาทีแล้วลองอีกครั้ง');
  });
  it('Thai staff texts use no pronouns', () => {
    const thai = [authTh.changePassword, authTh.staffForcedTitle, authTh.staffForcedBody, authTh.othersNotice, authTh.cardPassword, authTh.currentPassword,
      authTh.staffNewPassword, authTh.saveNewPassword, authTh.currentEmpty, authTh.cardEmpty, authTh.currentWrong, authTh.cardWrong, authTh.samePassword,
      authTh.tooManyTries, authTh.savedForced, authTh.continueOn, authTh.changedOthers, authTh.changed, authTh.back, authTh.cancel, authTh.tipsTitle, ...Object.values(authTh.tips)];
    expect(thai.flatMap(thaiAddressWords)).toEqual([]);
    expect(thai.join(' ')).not.toMatch(/ฉัน|ของคุณ|ท่าน/);
  });
});
