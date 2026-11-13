import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { thaiAddressWords } from '../../../../../packages/course-sdk/src/thai-address.ts';
import * as auth from './AuthProvider';
import {
  CurrentPasswordField, StaffPasswordPage, isPlainClick, keptOwnPasswordDone, ownPasswordFocus, ownPasswordSaveFailed, ownPasswordText, staffPasswordStart,
} from './StaffPasswordPage';
import PlatformApp, { brandTarget } from '../../PlatformApp';
import { PasswordFields } from './PasswordFields';
import { AccountControls } from '../shell/AccountControls';
import { RoleSwitcher } from '../shell/RoleSwitcher';
import { OWN_PASSWORD_MEMORY_MS, forgetOwnPasswordMemory, readReloadMarker, readUnconfirmed, rememberUnconfirmed } from './own-password-memory';
import { authEn } from '../../i18n/auth.en';
import { authTh } from '../../i18n/auth.th';
import { OwnPasswordChangeError, ownPasswordProblemField, type OwnPasswordProblem } from './password';

// C4 (K20). Synthetic values only. The page's submit and retry decisions are pure functions tested in password.test.ts
// (ownPasswordSavePlan, ownPasswordAfterFailure, changeOwnPassword); the interactive states in a real browser, a lost
// reply included, are in the e2e spec at W4 (tests/foundation.spec.ts). Here: the markup each mode starts with, the
// top-bar link, the return paths, and the texts.
const copies = [['en', authEn], ['th', authTh]] as const;
function mockAuth(locale: 'en' | 'th', state: { roles: auth.Role[]; flagged: boolean; status?: auth.ProfileStatus; passwordSaving?: boolean; passwordSavingForced?: boolean; passwordChangeAvailable?: boolean }) {
  vi.spyOn(auth, 'useAuth').mockReturnValue({
    status: 'ready', locale, student: null, roles: state.roles, passwordSaving: state.passwordSaving ?? false, passwordSavingForced: state.passwordSavingForced ?? false,
    passwordChangeAvailable: state.passwordChangeAvailable ?? true, ownPasswordDone: null, ownPasswordDoneSeen: () => {},
    session: { user: { id: 'synthetic-user', email: 'synthetic.teacher@example.test' } },
    profile: { id: 'synthetic-user', org_id: 'synthetic-org', display_name: 'Test Teacher 1', locale, status: state.status ?? 'active', must_change_password: state.flagged },
    refresh: async () => {}, signOut: async () => {}, changeOwnPassword: async () => ({ othersSignedOut: true, earlier: false }),
  } as unknown as ReturnType<typeof auth.useAuth>);
  vi.spyOn(auth, 'useAuthCopy').mockReturnValue((locale === 'en' ? authEn : authTh) as unknown as ReturnType<typeof auth.useAuthCopy>);
}
const render = (element: Parameters<typeof createElement>[0], entry: string | { pathname: string; state?: unknown } = '/account/password') =>
  renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: [entry] }, createElement(element)));
const inputs = (html: string) => Object.fromEntries([...html.matchAll(/<input[^>]*>/g)].map(match => [match[0].match(/id="([^"]+)"/)?.[1] ?? match[0].match(/name="([^"]+)"/)?.[1], match[0]]));

describe('staff password page markup', () => {
  afterEach(() => { vi.restoreAllMocks(); });
  for (const [locale, t] of copies) {
    it(`${locale}: forced mode asks for the password on the card, has no Cancel, and names the card in the tips`, () => {
      mockAuth(locale, { roles: ['teacher'], flagged: true });
      const html = render(StaffPasswordPage);
      // The heading takes the focus when the page opens (tabindex -1: focusable by script only).
      expect(html).toContain(`<h1 id="staff-password-title" tabindex="-1">${t.staffForcedTitle}</h1>`);
      expect(html).toContain(`<p>${t.staffForcedBody}</p>`);
      expect(html).toContain(`<label for="current-password">${t.cardPassword}</label>`);
      // The card box says it is the password used to sign in (still true if a change went through unrecorded).
      expect(inputs(html)['current-password']).toContain('aria-describedby="current-password-help"');
      expect(html).toContain(`<small id="current-password-help">${t.cardHint}</small>`);
      expect(html).toContain(`<label for="new-password">${t.staffNewPassword}</label>`);
      expect(html).toContain(`<label for="confirm-password">${t.staffConfirm}</label>`);
      expect(html).toContain(`<li>${t.tips.card}</li>`);
      expect(html).toContain(`<li>${t.tips.cardLost}</li>`);
      expect(html).not.toContain(t.tips.forgot);
      expect(html).not.toContain(t.cancel);
      expect(html).not.toContain('staff-password-cancel');
      // Save is never `disabled` (it keeps the focus while saving; aria-disabled then), and a polite live region is
      // there from the start, empty, so "Saving…" is announced when it appears (Relief's P3 #10).
      expect(html).toContain(`<button class="auth-primary">${t.saveNewPassword}</button>`);
      expect(html).toContain('<p class="staff-password-live" aria-live="polite"></p>');
      expect(html).toContain(t.othersNotice);
      expect(html).not.toContain('role="alert"');
      expect(html).not.toContain('role="status"');
    });
    it(`${locale}: voluntary mode asks for the current password and offers Cancel back home`, () => {
      mockAuth(locale, { roles: ['teacher'], flagged: false });
      let html = render(StaffPasswordPage);
      expect(html).toContain(`<h1 id="staff-password-title" tabindex="-1">${t.changePassword}</h1>`);
      expect(html).not.toContain(t.staffForcedBody);
      expect(html).toContain(`<label for="current-password">${t.currentPassword}</label>`);
      expect(html).not.toContain('current-password-help');
      expect(html).not.toContain(t.tips.card);
      expect(html).not.toContain(t.tips.cardLost);
      expect(html).toContain(`<li>${t.tips.forgot}</li>`);
      expect(html).toMatch(new RegExp(`<a class="staff-password-cancel" href="/teach"[^>]*>${t.cancel}</a>`));
      expect(html).not.toContain('aria-disabled');
      vi.restoreAllMocks(); mockAuth(locale, { roles: ['admin', 'teacher'], flagged: false });
      html = render(StaffPasswordPage);
      expect(html).toMatch(/<a class="staff-password-cancel" href="\/admin"/);
      // Opened from the teaching space (the top-bar link passes {from}), a teacher+admin goes back there.
      html = render(StaffPasswordPage, { pathname: '/account/password', state: { from: '/teach/calendar' } });
      expect(html).toMatch(/<a class="staff-password-cancel" href="\/teach\/calendar"/);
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
    // Phone keyboards never change a password, also when it shows as text: no capital, no autocorrect, no spell check.
    for (const id of ['current-password', 'new-password', 'confirm-password']) {
      expect(boxes[id], id).toMatch(/autocapitalize="none"/i);
      expect(boxes[id], id).toMatch(/autocorrect="off"/i);
      expect(boxes[id], id).toMatch(/spellcheck="false"/i);
    }
  });
  it('gives each password row its own show button, a toggle with one fixed name', () => {
    for (const [flagged, cardName] of [[true, authEn.showCard], [false, authEn.showCurrent]] as const) {
      vi.restoreAllMocks(); mockAuth('en', { roles: ['teacher'], flagged });
      const html = render(StaffPasswordPage);
      // The card (or current) box and its button share one row, right after the box.
      expect(html).toMatch(new RegExp(`<div class="auth-password"><input[^>]*id="current-password"[^>]*/><button type="button" aria-label="${cardName}" aria-pressed="false">`));
      expect(html).toMatch(new RegExp(`<button type="button" class="auth-toggle" aria-pressed="false"><svg[^>]*aria-hidden="true"[^>]*>.*?</svg><span>${authEn.showNew}</span></button>`));
      expect(html).not.toContain(authEn.hide);
    }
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
        const html = render(AccountControls, '/teach');
        const link = html.match(/<a[^>]*class="account-password"[^>]*>.*?<\/a>/)?.[0] ?? '';
        expect(html).not.toContain('aria-disabled');
        expect(link).toContain('href="/account/password"');
        expect(link).toContain(`title="${t.changePassword}"`);
        expect(link).toMatch(/<svg[^>]*class="lucide lucide-lock-keyhole"[^>]*aria-hidden="true"/);
        expect(link).toContain(`<span>${t.changePassword}</span>`);
        expect(html).toContain('class="auth-role-switcher"');
      }
    });
    it(`${locale}: is hidden while the card password is still to be replaced, and for pupils and paused accounts`, () => {
      for (const state of [{ roles: ['teacher'], flagged: true }, { roles: ['admin'], flagged: true }, { roles: ['student'], flagged: false }, { roles: ['parent'], flagged: true }, { roles: ['teacher'], flagged: false, status: 'frozen' }] as const) {
        vi.restoreAllMocks(); mockAuth(locale, { ...state, roles: [...state.roles] });
        const html = render(AccountControls, '/teach');
        expect(html, JSON.stringify(state)).not.toContain('account-password');
        expect(html).toContain(t.signOut);
        // While flagged, the space switcher is hidden too: its links would only lead back to the password step.
        if (state.flagged) expect(html, JSON.stringify(state)).not.toContain('auth-role-switcher');
      }
    });
  }
});

describe('parent self-service password access',()=>{
  afterEach(()=>vi.restoreAllMocks());
  for(const [locale,t] of copies) it(`${locale}: parents have forced first change and later self-service without staff access`,()=>{
    mockAuth(locale,{roles:['parent'],flagged:true});
    expect(auth.isStaff(['parent'])).toBe(false);
    expect(auth.needsStaffPassword(auth.useAuth().profile,['parent'])).toBe(true);
    expect(render(StaffPasswordPage)).toContain(t.staffForcedTitle);
    expect(render(StaffPasswordPage)).not.toContain('staff-password-cancel');
    vi.restoreAllMocks();mockAuth(locale,{roles:['parent'],flagged:false});
    expect(render(AccountControls,'/family')).toContain('href="/account/password"');
    expect(render(StaffPasswordPage)).toContain('href="/family"');
    expect(auth.staffReturn({from:'/family?child=synthetic#progress'},['parent'])).toBe('/family?child=synthetic#progress');
    expect(auth.staffReturn({from:'/admin'},['parent'])).toBe('/family');
    expect(auth.staffReturn({from:'/family-extra'},['parent'])).toBe('/family');
  });
});

describe('Sign out while a staff password change is on its way (Relief\'s P3 #9)', () => {
  afterEach(() => { vi.restoreAllMocks(); });
  it('is aria-disabled: it keeps the focus, looks paused, and a press does nothing until the answer', () => {
    mockAuth('en', { roles: ['teacher'], flagged: false, passwordSaving: true });
    expect(render(AccountControls, '/account/password')).toMatch(/<button class="account-signout" aria-disabled="true">/);
    vi.restoreAllMocks(); mockAuth('en', { roles: ['teacher'], flagged: true, passwordSaving: true });
    expect(render(AccountControls, '/account/password')).toMatch(/<button class="account-signout" aria-disabled="true">/);
  });
});

describe('while a staff password change is on its way, nothing leaves the page (review of 31f699e)', () => {
  afterEach(() => { vi.restoreAllMocks(); });
  it('holds "Change my password" and the space switcher like Sign out; nothing is held otherwise', () => {
    mockAuth('en', { roles: ['admin', 'teacher'], flagged: false, passwordSaving: true });
    let html = render(AccountControls, '/account/password');
    expect(html).toMatch(/<a [^>]*aria-disabled="true"[^>]*class="account-password/);
    expect(render(RoleSwitcher, '/account/password').match(/aria-disabled="true"/g)).toHaveLength(2);
    vi.restoreAllMocks(); mockAuth('en', { roles: ['admin', 'teacher'], flagged: false });
    html = render(AccountControls, '/teach');
    expect(html).not.toContain('aria-disabled');
    expect(render(RoleSwitcher, '/teach')).not.toContain('aria-disabled');
  });
  it('a page opened while an earlier page\'s change is still on its way waits for it: "Saving…", and Save and Cancel held', () => {
    // The browser's Back during "Saving…" and then the page again: a second change must not start meanwhile.
    mockAuth('en', { roles: ['teacher'], flagged: false, passwordSaving: true });
    const html = render(StaffPasswordPage);
    expect(html).toContain(`<button class="auth-primary" aria-disabled="true">${authEn.saving}</button>`);
    expect(html).toMatch(/<a class="staff-password-cancel" aria-disabled="true" href="\/teach"/);
    expect(html).toContain(`<p class="staff-password-live" aria-live="polite">${authEn.saving}</p>`);
  });
});

describe('a forced change on its way keeps the forced step in the shell (Relief\'s 09:18 P3 #4)', () => {
  afterEach(() => { vi.restoreAllMocks(); });
  const profile = (flag: boolean) => ({ id: 'u1', org_id: 'o1', display_name: 'Test Teacher 1', locale: 'en' as const, status: 'active' as const, must_change_password: flag });
  it('counts a forced change on its way as the forced step, even when a refresh already reads the flag as false; a voluntary one never', () => {
    expect(auth.staffPasswordStep({ profile: profile(true), roles: ['teacher'] })).toBe(true);
    expect(auth.staffPasswordStep({ profile: profile(false), roles: ['teacher'], passwordSavingForced: true })).toBe(true);
    expect(auth.staffPasswordStep({ profile: profile(false), roles: ['admin'], passwordSavingForced: true })).toBe(true);
    expect(auth.staffPasswordStep({ profile: profile(false), roles: ['teacher'], passwordSavingForced: false })).toBe(false);
    expect(auth.staffPasswordStep({ profile: profile(false), roles: ['teacher'] })).toBe(false);
    expect(auth.staffPasswordStep({ profile: profile(false), roles: ['student'], passwordSavingForced: true }), 'staff only').toBe(false);
  });
  it('keeps the space switcher and "Change my password" hidden while that change is on its way; a voluntary change only holds them', () => {
    mockAuth('en', { roles: ['admin', 'teacher'], flagged: false, passwordSaving: true, passwordSavingForced: true });
    let html = render(AccountControls, '/account/password');
    expect(html).not.toContain('auth-role-switcher');
    expect(html).not.toContain('account-password');
    expect(html).toMatch(/<button class="account-signout" aria-disabled="true">/);
    vi.restoreAllMocks(); mockAuth('en', { roles: ['admin', 'teacher'], flagged: false, passwordSaving: true });
    html = render(AccountControls, '/account/password');
    expect(html).toContain('auth-role-switcher');
    expect(html).toMatch(/<a [^>]*aria-disabled="true"[^>]*class="account-password/);
  });
});

describe('the brand and Cancel keep the way back (Relief\'s 09:18 P3 #8)', () => {
  it('the brand to the password step keeps the password page\'s router state; elsewhere it carries none', () => {
    const state = { from: '/teach/calendar?date=2026-10-05', back: true };
    expect(brandTarget(true, true, ['teacher'], 'teacher', { pathname: '/account/password', state })).toEqual({ to: '/account/password', state });
    expect(brandTarget(true, true, ['teacher'], 'teacher', { pathname: '/invite', state: { other: 1 } })).toEqual({ to: '/account/password' });
    expect(brandTarget(true, false, ['teacher'], 'teacher', { pathname: '/account/password', state })).toEqual({ to: '/teach' });
    expect(brandTarget(true, false, ['admin', 'teacher'], 'admin', { pathname: '/admin', state: null })).toEqual({ to: '/admin' });
    expect(brandTarget(true, false, ['parent'], 'teacher', { pathname: '/family', state: null })).toEqual({ to: '/family' });
    expect(brandTarget(false, false, [], 'student', { pathname: '/login', state: null })).toEqual({ to: '/login' });
  });
  it('Cancel handles only a plain click; a click with Ctrl/⌘, Shift or Alt, or another button, is left to the browser', () => {
    const click = (extra: Partial<{ button: number; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean }> = {}) =>
      ({ button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, ...extra });
    expect(isPlainClick(click())).toBe(true);
    for (const modified of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }, { button: 2 }]) {
      expect(isPlainClick(click(modified)), JSON.stringify(modified)).toBe(false);
    }
  });
});

describe('a result that arrives after the page was left (the browser Back during "Saving…"; review of 31f699e)', () => {
  const kept = (extra: Partial<auth.OwnPasswordDone> = {}): auth.OwnPasswordDone => ({ userId: 'u1', forced: true, othersSignedOut: true, earlier: false, at: 1000, ...extra });
  it('is shown by the next page of the same person, in the mode it was saved in, for up to 55 minutes', () => {
    expect(keptOwnPasswordDone(kept(), 'u1', 1000)).toEqual({ forced: true, done: { othersSignedOut: true, earlier: false } });
    expect(keptOwnPasswordDone(kept({ forced: false, earlier: true }), 'u1', 1000 + OWN_PASSWORD_MEMORY_MS - 1)).toEqual({ forced: false, done: { othersSignedOut: true, earlier: true } });
  });
  it('is never shown to another person, with no one signed in, after 55 minutes, or when there is none', () => {
    expect(keptOwnPasswordDone(kept(), 'u2', 1000)).toBeNull();
    expect(keptOwnPasswordDone(kept(), '', 1000)).toBeNull();
    expect(keptOwnPasswordDone(kept(), 'u1', 1000 + OWN_PASSWORD_MEMORY_MS)).toBeNull();
    expect(keptOwnPasswordDone(null, 'u1', 1000)).toBeNull();
    expect(keptOwnPasswordDone(undefined, 'u1', 1000)).toBeNull();
  });
});

describe('before migration 20260930050000 (review of 31f699e)', () => {
  afterEach(() => { vi.restoreAllMocks(); });
  it('offers no password change: no top-bar link, and the page returns to the staff space instead of showing the form', () => {
    mockAuth('en', { roles: ['teacher'], flagged: false, passwordChangeAvailable: false });
    const controls = render(AccountControls, '/teach');
    expect(controls).not.toContain('account-password');
    expect(controls).toContain(authEn.signOut);
    expect(render(StaffPasswordPage)).not.toContain('<form');
  });
});

describe('after a reload that followed "not confirmed" (review of 31f699e)', () => {
  const marker = (userId: string, forced: boolean) => ({ userId, forced });
  it('opens a forced change that went through on its success panel; a forced page still flagged gets the reload line', () => {
    expect(staffPasswordStart(false, 'u1', marker('u1', true), false)).toEqual({ forced: true, done: { othersSignedOut: false, earlier: true }, reloadHint: false, clearMarker: true });
    expect(staffPasswordStart(true, 'u1', marker('u1', true), false)).toEqual({ forced: true, done: null, reloadHint: true, clearMarker: false });
    expect(staffPasswordStart(true, 'u1', marker('u1', false), false), 'an admin reset since a voluntary try').toEqual({ forced: true, done: null, reloadHint: true, clearMarker: false });
  });
  it('changes nothing without a reload of this person: no marker, another person\'s, the form still in memory, a voluntary one', () => {
    for (const [flagged, userId, found, inMemory] of [
      [false, 'u1', null, false], [true, 'u1', null, false], [false, 'u1', marker('u2', true), false], [true, 'u1', marker('u2', true), false],
      [false, 'u1', marker('u1', true), true], [true, 'u1', marker('u1', true), true], [false, 'u1', marker('u1', false), false], [false, '', marker('', true), false],
    ] as const) {
      expect(staffPasswordStart(flagged, userId, found, inMemory), JSON.stringify([flagged, userId, found, inMemory]))
        .toEqual({ forced: flagged, done: null, reloadHint: false, clearMarker: false });
    }
  });
  for (const [locale, t] of copies) {
    it(`${locale}: the success panel names "the earlier try" in the heading's description, with the card tips`, () => {
      const storage = new Map<string, string>();
      vi.stubGlobal('window', { sessionStorage: { getItem: (key: string) => storage.get(key) ?? null, setItem: (key: string, value: string) => { storage.set(key, value); }, removeItem: (key: string) => { storage.delete(key); } } });
      try {
        rememberUnconfirmed({ userId: 'synthetic-user', form: { current: 'SYNTHCARD234', password: 'garden-river-lamp' } }, true);
        rememberUnconfirmed(null, true); // the reload loses the form in memory ...
        storage.set('c4.staffPasswordUnconfirmed', JSON.stringify({ userId: 'synthetic-user', at: Date.now(), forced: true })); // ... not the marker
        mockAuth(locale, { roles: ['teacher'], flagged: false });
        const html = render(StaffPasswordPage);
        expect(html).toContain('<div class="staff-password-done" role="status">');
        expect(html).toContain(`<h1 id="staff-password-title" tabindex="-1" aria-describedby="staff-password-earlier">${t.savedForced}</h1>`);
        expect(html).toContain(`<p id="staff-password-earlier">${t.savedEarlier}</p>`);
        expect(html).toContain(`>${t.continueOn}</button>`);
        expect(html).toContain(`<li>${t.tips.card}</li>`);
        expect(html).toContain(`<li>${t.tips.cardLost}</li>`);
        expect(html).not.toContain('<form');
      } finally { vi.unstubAllGlobals(); vi.restoreAllMocks(); }
    });
    it(`${locale}: "the earlier new password works now" is one text in both modes, naming this box and the Save button`, () => {
      expect(ownPasswordText(t, 'earlierIsCurrent', true, true)).toBe(t.earlierIsCurrent);
      expect(ownPasswordText(t, 'earlierIsCurrent', false, false)).toBe(t.earlierIsCurrent);
      expect(t.earlierIsCurrent).toContain(t.saveNewPassword);
    });
    it(`${locale}: "does not match the card" after a reload says to type the same passwords again; nothing else changes`, () => {
      expect(ownPasswordText(t, 'currentWrong', true, true)).toBe(`${t.cardWrong} ${t.reloadRetry}`);
      expect(ownPasswordText(t, 'currentWrong', true, false)).toBe(t.cardWrong);
      expect(ownPasswordText(t, 'currentWrong', false, true)).toBe(t.currentWrong);
      expect(ownPasswordText(t, 'tooManyTries', true, true)).toBe(t.cardTooManyTries);
      expect(t.reloadRetry).toContain(t.saveNewPassword);
    });
  }
});

describe('staff password texts', () => {
  const staffProblems = ['currentEmpty', 'currentWrong', 'samePassword', 'tooManyTries', 'staffPending', 'sessionEnded', 'staffBlocked', 'earlierIsCurrent'] as const;
  for (const [name, t] of copies) {
    it(`${name}: every staff message has its own clear text, with a card version for the forced change`, () => {
      const problems = Object.keys(ownPasswordProblemField) as OwnPasswordProblem[];
      const texts = [...problems.map(problem => t[problem]), t.cardEmpty, t.cardWrong, t.cardSame, t.cardTooManyTries, t.staffMismatch];
      for (const text of texts) expect(text.length).toBeGreaterThan(8);
      expect(new Set(texts).size).toBe(texts.length);
      for (const problem of staffProblems) expect(t[problem]).toBeTruthy();
      expect(t.tooManyTries).toContain('15');
      expect(t.cardTooManyTries.startsWith(t.tooManyTries)).toBe(true);
      // Staff "not confirmed" never suggests another password: Auth may already hold the new one.
      expect(t.staffPending).toContain(t.saveNewPassword);
      expect(t.staffPending).not.toBe(t.passwordPending);
    });
  }
  it('says exactly the agreed words', () => {
    expect([authEn.changePassword, authEn.staffForcedTitle, authEn.cardPassword, authEn.currentPassword, authEn.staffNewPassword, authEn.saveNewPassword]).toEqual(
      ['Change my password', 'Choose a new password', 'Temporary password', 'Current password', 'New password', 'Save new password']);
    expect([authTh.changePassword, authTh.staffForcedTitle, authTh.cardPassword, authTh.currentPassword, authTh.staffNewPassword, authTh.saveNewPassword]).toEqual(
      ['เปลี่ยนรหัสผ่าน', 'ตั้งรหัสผ่านใหม่', 'รหัสผ่านชั่วคราว', 'รหัสผ่านปัจจุบัน', 'รหัสผ่านใหม่', 'บันทึกรหัสผ่านใหม่']);
    expect(authEn.staffForcedBody).toBe('The temporary password from the school works for the first sign-in only. Choose a new password to continue.');
    expect(authTh.staffForcedBody).toBe('รหัสผ่านชั่วคราวที่โรงเรียนให้มาใช้ได้เฉพาะการเข้าสู่ระบบครั้งแรก กรุณาตั้งรหัสผ่านใหม่เพื่อใช้งานต่อ');
    expect(authEn.savedForced).toBe('New password saved. The temporary password no longer works.');
    expect(authTh.savedForced).toBe('บันทึกรหัสผ่านใหม่แล้ว รหัสผ่านชั่วคราวใช้ไม่ได้อีกต่อไป');
    expect(authTh.cardWrong).toBe('รหัสผ่านนี้ไม่ใช่รหัสผ่านชั่วคราว กรุณาตรวจสอบแล้วลองอีกครั้ง');
    expect([authEn.cardSame, authTh.cardSame]).toEqual(['Choose a password different from the temporary one.', 'กรุณาตั้งรหัสผ่านใหม่ที่ไม่ซ้ำกับรหัสผ่านชั่วคราว']);
    expect([authEn.staffConfirm, authTh.staffConfirm]).toEqual(['Type the new password again', 'พิมพ์รหัสผ่านใหม่อีกครั้ง']);
    expect([authEn.cardHint, authTh.cardHint]).toEqual(['The same password used to sign in.', 'รหัสผ่านเดียวกับที่ใช้เข้าสู่ระบบ']);
    expect(authTh.tips.manager).toBe('ให้ตัวจัดการรหัสผ่านของโทรศัพท์ช่วยจำได้');
    expect(authEn.tooManyTries).toBe('Too many tries. Please wait 15 minutes and try again.');
    expect(authTh.tooManyTries).toBe('ลองหลายครั้งเกินไป กรุณารอ 15 นาทีแล้วลองอีกครั้ง');
    // Relief's P3 #7: refusals that saving again never changes.
    expect(authEn.staffBlocked).toBe("This account can't change its password now. Ask an admin.");
    expect(authTh.staffBlocked).toBe('ขณะนี้บัญชีนี้เปลี่ยนรหัสผ่านไม่ได้ กรุณาติดต่อผู้ดูแล');
    // P3 #8: the change that went through was an earlier Save's, not the boxes typed last.
    expect(authEn.savedEarlier).toBe('The new password saved is the one from the earlier try, not the one typed last.');
    expect(authTh.savedEarlier).toBe('รหัสผ่านใหม่ที่บันทึกไว้คือรหัสผ่านที่พิมพ์ในครั้งก่อน ไม่ใช่ที่พิมพ์ล่าสุด');
    // Review of 31f699e: after a reload, "does not match the card" may mean the change reached Auth before the reload.
    expect(authEn.reloadRetry).toBe('If a new password was typed before this page reloaded, type the same passwords again and press “Save new password”.');
    expect(authTh.reloadRetry).toBe('หากพิมพ์รหัสผ่านใหม่ไว้ก่อนที่หน้านี้จะโหลดใหม่ กรุณาพิมพ์รหัสผ่านชุดเดิมอีกครั้ง แล้วกด “บันทึกรหัสผ่านใหม่”');
    // Relief's 09:18 P2 (b): the earlier new password works, but that change can no longer be completed.
    expect(authEn.earlierIsCurrent).toBe('The new password from the earlier try now works. Type it in this box, then choose another new password and press “Save new password”.');
    expect(authTh.earlierIsCurrent).toBe('รหัสผ่านใหม่ที่พิมพ์ในครั้งก่อนใช้ได้แล้ว กรุณาพิมพ์รหัสผ่านนั้นในช่องนี้ แล้วตั้งรหัสผ่านใหม่อีกชุด จากนั้นกด “บันทึกรหัสผ่านใหม่”');
  });
  it('Thai staff texts use no pronouns', () => {
    const thai = [authTh.changePassword, authTh.staffForcedTitle, authTh.staffForcedBody, authTh.othersNotice, authTh.cardPassword, authTh.currentPassword,
      authTh.staffNewPassword, authTh.saveNewPassword, authTh.currentEmpty, authTh.cardEmpty, authTh.currentWrong, authTh.cardWrong, authTh.samePassword,
      authTh.tooManyTries, authTh.savedForced, authTh.continueOn, authTh.changedOthers, authTh.changed, authTh.back, authTh.cancel, authTh.tipsTitle, ...Object.values(authTh.tips),
      authTh.cardHint, authTh.staffConfirm, authTh.showCard, authTh.showCurrent, authTh.showNew, authTh.cardSame, authTh.staffMismatch, authTh.cardTooManyTries,
      authTh.staffPending, authTh.sessionEnded, authTh.staffBlocked, authTh.savedEarlier, authTh.reloadRetry, authTh.earlierIsCurrent];
    expect(thai.flatMap(thaiAddressWords)).toEqual([]);
    expect(thai.join(' ')).not.toMatch(/ฉัน|ของคุณ|ท่าน/);
  });
});

describe('where the staff password page returns, and what a reload does after a change', () => {
  it('keeps the staff space the person came from, if the person may use it; otherwise the staff home', () => {
    expect(auth.staffReturn({ from: '/teach/calendar' }, ['admin', 'teacher'])).toBe('/teach/calendar');
    // With its query and hash (Relief's P3 #11): a link to a day, or to the accounts section of a class.
    expect(auth.staffReturn({ from: '/teach/calendar?date=2026-10-05' }, ['teacher'])).toBe('/teach/calendar?date=2026-10-05');
    expect(auth.staffReturn({ from: '/admin/classes#accounts' }, ['admin'])).toBe('/admin/classes#accounts');
    expect(auth.staffReturn({ from: '/teach?date=2026-10-05#today' }, ['teacher'])).toBe('/teach?date=2026-10-05#today');
    expect(auth.staffReturn({ from: '/teacher?x=1' }, ['teacher'])).toBe('/teach');
    expect(auth.staffReturn({ from: '/teach' }, ['admin', 'teacher'])).toBe('/teach');
    expect(auth.staffReturn({ from: '/admin/classes' }, ['admin', 'teacher'])).toBe('/admin/classes');
    expect(auth.staffReturn(undefined, ['admin', 'teacher'])).toBe('/admin');
    expect(auth.staffReturn({ from: '/admin' }, ['teacher'])).toBe('/teach');
    expect(auth.staffReturn({ from: '/teach' }, ['admin'])).toBe('/admin');
    for (const from of ['/learn', '/family', '//evil.example/teach', '/teacher-x', 'https://evil.example/admin', 42, null]) {
      expect(auth.staffReturn({ from }, ['teacher']), String(from)).toBe('/teach');
    }
  });
  it('builds the return path from the whole location: path, query and hash', () => {
    expect(auth.locationPath({ pathname: '/teach/calendar', search: '?date=2026-10-05', hash: '#accounts' })).toBe('/teach/calendar?date=2026-10-05#accounts');
    expect(auth.locationPath({ pathname: '/admin', search: '', hash: '' })).toBe('/admin');
  });
  it('Cancel, Back and Continue go one step back after the top-bar link, and replace the page otherwise', () => {
    const roles: auth.Role[] = ['teacher'];
    // Opened with the top-bar link from a page the person may return to: one step back (no copy of the form ahead).
    expect(auth.staffLeave({ from: '/teach/calendar?date=2026-10-05', back: true }, 'k2', roles)).toEqual({ back: true });
    // The first entry of a tab (a reload keeps the key; a new tab has 'default'): never back out of the app.
    expect(auth.staffLeave({ from: '/teach', back: true }, 'default', roles)).toEqual({ to: '/teach' });
    // RoleGate's redirect (no back): replace, to the page that was opened.
    expect(auth.staffLeave({ from: '/teach/calendar?date=2026-10-05' }, 'k3', roles)).toEqual({ to: '/teach/calendar?date=2026-10-05' });
    // A return path the person may not use: replace, to the staff home.
    expect(auth.staffLeave({ from: '/admin', back: true }, 'k4', roles)).toEqual({ to: '/teach' });
    expect(auth.staffLeave(null, 'k5', ['admin', 'teacher'])).toEqual({ to: '/admin' });
    expect(auth.staffLeave(undefined, 'default', roles)).toEqual({ to: '/teach' });
  });
  const session = (id: string) => ({ user: { id } }) as unknown as NonNullable<auth.AuthState['session']>;
  const ready: auth.AuthState = {
    status: 'ready', session: session('synthetic-user'), student: null, roles: ['teacher'],
    profile: { id: 'synthetic-user', org_id: 'synthetic-org', display_name: 'Test Teacher 1', locale: 'en', status: 'active', must_change_password: true },
  };
  it('a failed reload of the same user keeps the page (the success panel stays); a first load or another user shows the error', () => {
    expect(auth.afterFailedLoad(ready, session('synthetic-user'))).toBe(ready);
    expect(auth.afterFailedLoad({ ...ready, status: 'loading' }, session('synthetic-user')).status).toBe('error');
    const other = auth.afterFailedLoad(ready, session('other-user'));
    expect([other.status, other.profile, other.session?.user.id]).toEqual(['error', null, 'other-user']);
  });
  it('after a confirmed change the flag is cleared on screen at once, for that person only', () => {
    expect(auth.withStaffPasswordChanged(ready, 'synthetic-user').profile?.must_change_password).toBe(false);
    expect(auth.withStaffPasswordChanged(ready, 'other-user')).toBe(ready);
    expect(auth.withStaffPasswordChanged({ ...ready, profile: null }, 'synthetic-user').profile).toBeNull();
  });
});

describe('the staff page messages and the shown new password', () => {
  afterEach(() => { vi.restoreAllMocks(); });
  for (const [locale, t] of copies) {
    it(`${locale}: the card wording in forced mode, the staff wording for a mismatch, the rest as they are`, () => {
      expect(['currentEmpty', 'currentWrong', 'samePassword', 'tooManyTries'].map(problem => ownPasswordText(t, problem as OwnPasswordProblem, true)))
        .toEqual([t.cardEmpty, t.cardWrong, t.cardSame, t.cardTooManyTries]);
      expect(['currentEmpty', 'currentWrong', 'samePassword', 'tooManyTries'].map(problem => ownPasswordText(t, problem as OwnPasswordProblem, false)))
        .toEqual([t.currentEmpty, t.currentWrong, t.samePassword, t.tooManyTries]);
      for (const forced of [true, false]) {
        expect(ownPasswordText(t, 'mismatch', forced)).toBe(t.staffMismatch);
        expect(ownPasswordText(t, 'staffPending', forced)).toBe(t.staffPending);
        expect(ownPasswordText(t, 'sessionEnded', forced)).toBe(t.sessionEnded);
        expect(ownPasswordText(t, 'staffBlocked', forced)).toBe(t.staffBlocked);
        expect(ownPasswordText(t, 'pwned', forced)).toBe(t.pwned);
      }
    });
  }
  it('when shown, both new boxes are plain text that a phone keyboard still leaves alone, and the toggle keeps its name', () => {
    mockAuth('en', { roles: ['teacher'], flagged: true });
    const html = renderToStaticMarkup(createElement(PasswordFields, {
      newLabel: authEn.staffNewPassword, confirmLabel: authEn.staffConfirm, toggleLabel: authEn.showNew, password: 'garden-river-lamp', confirm: 'garden-river-lamp',
      show: true, errorField: null, errorId: 'own-password-error', message: () => null, onEdit: () => {}, onToggleShow: () => {},
      passwordInput: { current: null }, confirmInput: { current: null },
    }));
    const boxes = inputs(html);
    for (const id of ['new-password', 'confirm-password']) {
      expect(boxes[id], id).toContain('type="text"');
      expect(boxes[id], id).toMatch(/autocapitalize="none"/i);
      expect(boxes[id], id).toMatch(/autocorrect="off"/i);
      expect(boxes[id], id).toMatch(/spellcheck="false"/i);
    }
    expect(html).toMatch(new RegExp(`<button type="button" class="auth-toggle" aria-pressed="true"><svg[^>]*lucide-eye-off[^>]*>.*?</svg><span>${authEn.showNew}</span></button>`));
    expect(html).not.toContain(authEn.hide);
  });
});

describe('"the earlier new password works now" on the first box (Relief\'s 11:23 P3 #5 and #6)', () => {
  afterEach(() => { vi.restoreAllMocks(); });
  const field = (forced: boolean, problem: OwnPasswordProblem | null) => {
    mockAuth('en', { roles: ['teacher'], flagged: forced });
    const message = problem ? createElement('p', { id: 'own-password-error', role: 'alert', className: 'auth-error' }, ownPasswordText(authEn, problem, forced)) : null;
    return renderToStaticMarkup(createElement(CurrentPasswordField, {
      forced, value: 'garden-river-lamp', show: false, problem, message, onEdit: () => {}, onToggleShow: () => {}, input: { current: null },
    }));
  };
  it('is not marked aria-invalid while its message asks for the earlier new password there; the message still describes the box', () => {
    for (const forced of [true, false]) {
      const html = field(forced, 'earlierIsCurrent');
      const box = inputs(html)['current-password'] ?? '';
      expect(box, `forced ${forced}`).not.toContain('aria-invalid');
      expect(box).toContain(`aria-describedby="${forced ? 'own-password-error current-password-help' : 'own-password-error'}"`);
      expect(html).toContain(`</div><p id="own-password-error" role="alert" class="auth-error">${authEn.earlierIsCurrent}</p>`);
    }
  });
  it('a problem with what the box holds still marks it invalid; a message elsewhere or none leaves it alone', () => {
    for (const problem of ['currentEmpty', 'currentWrong'] as const) {
      const box = inputs(field(false, problem))['current-password'] ?? '';
      expect(box, problem).toContain('aria-invalid="true"');
      expect(box, problem).toContain('aria-describedby="own-password-error"');
    }
    for (const problem of [null, 'mismatch', 'staffPending', 'samePassword'] as const) {
      const box = inputs(field(true, problem))['current-password'] ?? '';
      expect(box, String(problem)).not.toContain('aria-invalid');
      expect(box, String(problem)).toContain('aria-describedby="current-password-help"');
    }
  });
  it('takes the focus with its text selected, so the earlier new password can be typed over it at once', () => {
    expect(ownPasswordFocus('earlierIsCurrent')).toEqual({ field: 'current', select: true });
    expect(ownPasswordFocus('currentWrong')).toEqual({ field: 'current', select: true });
    expect(ownPasswordFocus('currentEmpty')).toEqual({ field: 'current', select: false });
    expect(ownPasswordFocus('pwned')).toEqual({ field: 'password', select: true });
    expect(ownPasswordFocus('mismatch')).toEqual({ field: 'confirm', select: false });
    expect(ownPasswordFocus('staffPending')).toEqual({ field: 'form', select: false });
  });
});

describe('the page\'s catch after a failed Save writes the memory (Relief\'s 11:23 P3 #6)', () => {
  const form = { current: 'SYNTHCARD234', password: 'garden-river-lamp' };
  const typed = { current: 'SYNTHCARD234', password: 'window-cloud-tree' };
  let storage: Map<string, string>;
  beforeEach(() => {
    storage = new Map();
    vi.stubGlobal('window', { sessionStorage: { getItem: (key: string) => storage.get(key) ?? null, setItem: (key: string, value: string) => { storage.set(key, value); }, removeItem: (key: string) => { storage.delete(key); } } });
    forgetOwnPasswordMemory('synthetic-user'); // AuthProvider loaded this person
  });
  afterEach(() => { rememberUnconfirmed(null, false); forgetOwnPasswordMemory(null); vi.unstubAllGlobals(); });
  it('"not confirmed" keeps the form the error carries (or the boxes, for an error without one), and a marker with the mode', async () => {
    const refresh = vi.fn(async () => {});
    expect(await ownPasswordSaveFailed(new OwnPasswordChangeError('staffPending', form), 'synthetic-user', typed, true, refresh)).toBe('staffPending');
    expect(readUnconfirmed()).toEqual({ userId: 'synthetic-user', form });
    expect(readReloadMarker()).toEqual({ userId: 'synthetic-user', forced: true });
    rememberUnconfirmed(null, false);
    expect(await ownPasswordSaveFailed(new TypeError('offline'), 'synthetic-user', typed, false, refresh)).toBe('staffPending');
    expect(readUnconfirmed(), 'no reply at all: the boxes typed').toEqual({ userId: 'synthetic-user', form: typed });
    expect(readReloadMarker()).toEqual({ userId: 'synthetic-user', forced: false });
    rememberUnconfirmed(null, false);
    expect(await ownPasswordSaveFailed(new OwnPasswordChangeError('tooManyTries', form), 'synthetic-user', typed, true, refresh)).toBe('tooManyTries');
    expect(readUnconfirmed(), 'too many tries with a form whose new password works').toEqual({ userId: 'synthetic-user', form, knownWorks: true });
    expect(refresh).not.toHaveBeenCalled();
    // The error's 'not recorded yet' reaches the memory, so the next Save sends the recording resend (Relief 01:35 P3 #3).
    rememberUnconfirmed(null, false);
    expect(await ownPasswordSaveFailed(new OwnPasswordChangeError('staffPending', form, true), 'synthetic-user', typed, false, refresh)).toBe('staffPending');
    expect(readUnconfirmed(), 'not confirmed, and not recorded yet').toEqual({ userId: 'synthetic-user', form, unrecorded: true });
    rememberUnconfirmed(null, false);
    expect(await ownPasswordSaveFailed(new OwnPasswordChangeError('tooManyTries', form, true), 'synthetic-user', typed, true, refresh)).toBe('tooManyTries');
    expect(readUnconfirmed()).toEqual({ userId: 'synthetic-user', form, knownWorks: true, unrecorded: true });
  });
  it('a known outcome forgets the form and the marker; a refusal no Save changes also reloads the account', async () => {
    for (const [problem, reloads] of [['earlierIsCurrent', false], ['currentWrong', false], ['sessionEnded', false], ['tooManyTries', false], ['staffBlocked', true]] as const) {
      rememberUnconfirmed({ userId: 'synthetic-user', form }, true);
      const refresh = vi.fn(async () => {});
      expect(await ownPasswordSaveFailed(new OwnPasswordChangeError(problem), 'synthetic-user', typed, true, refresh), problem).toBe(problem);
      expect([readUnconfirmed(), readReloadMarker()], problem).toEqual([null, null]);
      expect(storage.size, problem).toBe(0);
      expect(refresh, problem).toHaveBeenCalledTimes(reloads ? 1 : 0);
    }
    // A failed reload is swallowed (the message still shows).
    const failing = vi.fn(() => Promise.reject(new Error('offline')));
    await expect(ownPasswordSaveFailed(new OwnPasswordChangeError('staffBlocked'), 'synthetic-user', typed, true, failing)).resolves.toBe('staffBlocked');
  });
  it('keeps nothing once another person\'s session loaded, or nobody is signed in', async () => {
    for (const now of ['synthetic-other', null]) {
      forgetOwnPasswordMemory(now);
      await ownPasswordSaveFailed(new OwnPasswordChangeError('staffPending', form), 'synthetic-user', typed, true, async () => {});
      expect([readUnconfirmed(), readReloadMarker()], String(now)).toEqual([null, null]);
    }
  });
});

describe('the shell during a forced Save (Relief\'s 09:18 P3 #4; 11:23 P3 #6)', () => {
  afterEach(() => { vi.restoreAllMocks(); });
  const shell = (entry: string | { pathname: string; state?: unknown } = '/account/password') => renderToStaticMarkup(
    createElement(QueryClientProvider, { client: new QueryClient() }, createElement(MemoryRouter, { initialEntries: [entry] }, createElement(PlatformApp))));
  const brandOf = (html: string) => html.match(/<a [^>]*class="brand[^"]*"[^>]*>/)?.[0] ?? '';
  it('hides the menu and leads the brand to the password step while a forced change is on its way, even with the flag read as false', () => {
    mockAuth('en', { roles: ['admin', 'teacher'], flagged: false, passwordSaving: true, passwordSavingForced: true });
    const html = shell();
    expect(html).toContain('<main class="app-content"');
    expect(html).not.toContain('app-navigation');
    expect(brandOf(html)).toContain('href="/account/password"');
    expect(brandOf(html)).toContain('aria-disabled="true"');
    expect(html).not.toContain('auth-role-switcher');
    expect(html).toContain(`<button class="auth-primary" aria-disabled="true">${authEn.saving}</button>`);
  });
  it('shows the menu, held, during a voluntary change; and as usual once nothing is on its way', () => {
    mockAuth('en', { roles: ['admin', 'teacher'], flagged: false, passwordSaving: true });
    let html = shell();
    let nav = html.match(/<nav class="app-navigation[^"]*"[^>]*>.*?<\/nav>/)?.[0] ?? '';
    expect(nav).not.toBe('');
    expect(nav.match(/<a /g)?.length).toBe(nav.match(/aria-disabled="true"/g)?.length);
    expect(brandOf(html)).toContain('href="/admin"');
    vi.restoreAllMocks(); mockAuth('en', { roles: ['admin', 'teacher'], flagged: false });
    html = shell({ pathname: '/account/password', state: { from: '/admin' } });
    nav = html.match(/<nav class="app-navigation[^"]*"[^>]*>.*?<\/nav>/)?.[0] ?? '';
    expect(nav).toContain('href="/admin/classes"');
    expect(nav).not.toContain('aria-disabled');
    vi.restoreAllMocks(); mockAuth('en', { roles: ['admin', 'teacher'], flagged: true });
    expect(shell(), 'flagged: no menu').not.toContain('app-navigation');
  });
});
