import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { AuthWeakPasswordError, FunctionsFetchError, FunctionsHttpError, type SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it, vi } from 'vitest';
import { thaiAddressWords } from '../../../../../packages/course-sdk/src/thai-address.ts';
import { withCancelableTokenChecks } from '../../lib/auth-token-check';
import { authEn } from '../../i18n/auth.en';
import { authTh } from '../../i18n/auth.th';
import { AuthProvider } from './AuthProvider';
import { FirstPasswordPage } from './FirstPasswordPage';
import {
  LONG_PASSWORD_LENGTH, MAX_PASSWORD_BYTES, MIN_PASSWORD_LENGTH, OWN_PASSWORD_TIMEOUT_MS, OwnPasswordChangeError, PasswordChangeError, changeFirstPassword,
  changeOwnPassword, clearsOwnProblem, clearsProblem, firstPasswordProblem, ownPasswordAfterFailure, ownPasswordFailure, ownPasswordProblem,
  ownPasswordProblemField, ownPasswordSavePlan, passwordFailure, passwordProblemField, passwordRuleProblem, passwordStrength, strengthMeterValue,
  weakPasswordReasons, type OwnPasswordProblem, type PasswordProblem,
} from './password';

// Synthetic values only. Relief's REQUEST (TEAM_CHAT 2026-09-30 01:41): hosted Auth requires 10 characters,
// and a refused password must say why instead of "not confirmed".
const nine = 'garden-99'; const ten = 'garden-100';
const edgeReply = (body: unknown, status = 422) => new FunctionsHttpError(new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }));

function fakeClient(invoke: { data: unknown; error: unknown }, verified: { data: unknown; error: unknown } = { data: { must_change_password: false }, error: null }) {
  const calls = { invoke: vi.fn(async () => invoke), eq: vi.fn(() => ({ maybeSingle: async () => verified })) };
  const client = { functions: { invoke: calls.invoke }, from: vi.fn(() => ({ select: () => ({ eq: calls.eq }) })) } as unknown as SupabaseClient;
  return { getClient: vi.fn(async () => client), ...calls };
}
const problemOf = async (promise: Promise<unknown>) => {
  try { await promise; return 'resolved'; } catch (error) { return error instanceof PasswordChangeError ? error.problem : `other:${String(error)}`; }
};

describe('one password minimum for every role', () => {
  it('is 10, with the meter top at 16 and GoTrue\'s 72-byte bcrypt limit', () => {
    expect(MIN_PASSWORD_LENGTH).toBe(10);
    expect(LONG_PASSWORD_LENGTH).toBe(16);
    expect(MAX_PASSWORD_BYTES).toBe(72);
  });
  it('refuses an empty box with its own problem, 9 characters as short, and accepts 10 (Latin and Thai)', () => {
    expect(nine).toHaveLength(9); expect(ten).toHaveLength(10);
    expect(passwordRuleProblem('')).toBe('empty');
    expect(passwordRuleProblem(nine)).toBe('short');
    expect(passwordRuleProblem(ten)).toBeNull();
    expect(passwordRuleProblem('สวนดอกไม้ส')).toBeNull(); // 10 Thai code units
    expect(passwordRuleProblem('สวนดอกไม้')).toBe('short'); // 9
  });
  it('refuses more than 72 UTF-8 bytes, which GoTrue cannot hash (a Thai letter is 3 bytes)', () => {
    expect(passwordRuleProblem('a'.repeat(72))).toBeNull();
    expect(passwordRuleProblem('a'.repeat(73))).toBe('long');
    expect(passwordRuleProblem('ก'.repeat(24))).toBeNull();
    expect(passwordRuleProblem('ก'.repeat(25))).toBe('long');
  });
  it('refuses the control characters the Edge Function refuses (a pasted tab), and nothing else', () => {
    const tab = String.fromCharCode(9);
    for (const pasted of [`garden${tab}flower7`, `สวนดอก${tab}ไม้สวย`, `garden${String.fromCharCode(0)}flower`, `garden${String.fromCharCode(0x1f)}flower`]) {
      expect(passwordRuleProblem(pasted), JSON.stringify(pasted)).toBe('hiddenCharacter');
    }
    for (const typed of ['garden flower7', 'garden~flower7', `garden${String.fromCharCode(0x7f)}flower`, 'สวนดอกไม้สวย 12']) {
      expect(passwordRuleProblem(typed), JSON.stringify(typed)).toBeNull();
    }
    expect(passwordRuleProblem(`pw${tab}1`)).toBe('short'); // the length is still said first
  });
  it('checks the new password before the second box', () => {
    const tabbed = `garden${String.fromCharCode(9)}flower7`;
    expect(firstPasswordProblem('', '')).toBe('empty');
    expect(firstPasswordProblem('', ten)).toBe('empty');
    expect(firstPasswordProblem(nine, nine)).toBe('short');
    expect(firstPasswordProblem(nine, 'different')).toBe('short');
    expect(firstPasswordProblem(tabbed, tabbed)).toBe('hiddenCharacter');
    expect(firstPasswordProblem(ten, `${ten}x`)).toBe('mismatch');
    expect(firstPasswordProblem(ten, '')).toBe('mismatch');
    expect(firstPasswordProblem(ten, ten)).toBeNull();
  });
  it('rates by length only: empty, below 10, 10-15, from 16', () => {
    expect([0, 1, 9, 10, 15, 16, 40].map(n => passwordStrength('x'.repeat(n)))).toEqual(['empty', 'tooShort', 'tooShort', 'enough', 'enough', 'nice', 'nice']);
    expect(strengthMeterValue).toEqual({ empty: 0, tooShort: 1, enough: 2, nice: 3, tooLong: 1 });
  });
  it('never shows green for a password the page refuses as too long', () => {
    expect(passwordStrength('ก'.repeat(24))).toBe('nice'); // 72 bytes: accepted
    expect(passwordStrength('ก'.repeat(25))).toBe('tooLong'); // 75 bytes: refused
    expect(passwordStrength('a'.repeat(72))).toBe('nice');
    expect(passwordStrength('a'.repeat(73))).toBe('tooLong');
    // The meter says "too long" exactly when the rules refuse the password as 'long' (Thai, Latin, emoji).
    for (let n = 1; n <= 40; n++) {
      for (const password of ['ก'.repeat(n), 'a'.repeat(n * 2), '\u{1F642}'.repeat(n)]) {
        expect(passwordStrength(password) === 'tooLong', `${n} ${password.length}`).toBe(passwordRuleProblem(password) === 'long');
      }
    }
    expect(strengthMeterValue.tooLong).toBeLessThan(2); // below low=2: the red region
  });
});

describe('a message goes away when its box is edited', () => {
  it('the new password clears its own problems and a mismatch; the second box clears only a mismatch; "not confirmed" stays', () => {
    const problems = Object.keys(passwordProblemField) as PasswordProblem[];
    expect(problems.filter(problem => clearsProblem('password', problem)).sort()).toEqual(['empty', 'hiddenCharacter', 'long', 'mismatch', 'pwned', 'short', 'weak']);
    expect(problems.filter(problem => clearsProblem('confirm', problem))).toEqual(['mismatch']);
    expect(clearsProblem('password', 'passwordPending')).toBe(false);
    expect(clearsProblem('confirm', 'passwordPending')).toBe(false);
  });
});

describe('the first-password change', () => {
  it('refuses an empty box, 9 characters, too many bytes and a pasted tab before any network call', async () => {
    const fake = fakeClient({ data: { ok: true }, error: null });
    expect(await problemOf(changeFirstPassword(fake.getClient, 'synthetic-user', ''))).toBe('empty');
    expect(await problemOf(changeFirstPassword(fake.getClient, 'synthetic-user', nine))).toBe('short');
    expect(await problemOf(changeFirstPassword(fake.getClient, 'synthetic-user', 'ก'.repeat(25)))).toBe('long');
    expect(await problemOf(changeFirstPassword(fake.getClient, 'synthetic-user', `garden${String.fromCharCode(9)}flower7`))).toBe('hiddenCharacter');
    expect(fake.getClient).not.toHaveBeenCalled();
    expect(fake.invoke).not.toHaveBeenCalled();
  });
  it('sends 10 characters to change-student-password, then reads the flag back', async () => {
    const fake = fakeClient({ data: { ok: true }, error: null });
    await expect(changeFirstPassword(fake.getClient, 'synthetic-user', ten)).resolves.toBeUndefined();
    expect(fake.invoke).toHaveBeenCalledWith('change-student-password', { body: { password: ten } });
    expect(fake.eq).toHaveBeenCalledWith('user_id', 'synthetic-user');
  });
  it('maps an Edge weak_password reply to its own problem', async () => {
    for (const [reasons, problem] of [[['length'], 'short'], [['pwned'], 'pwned'], [['characters'], 'weak'], [[], 'weak'], [['length', 'pwned'], 'short'], [['characters', 'pwned'], 'pwned'], [['something-new'], 'weak']] as const) {
      const fake = fakeClient({ data: null, error: edgeReply({ error: 'weak_password', reasons }) });
      expect(await problemOf(changeFirstPassword(fake.getClient, 'synthetic-user', ten)), reasons.join()).toBe(problem);
    }
  });
  it('keeps "not confirmed" for every other failure', async () => {
    const failures = [
      { data: null, error: edgeReply({ error: 'operation_failed' }, 409) }, // today's Edge reply to any Auth refusal
      { data: null, error: edgeReply({ error: 'invalid_request' }, 400) },
      { data: null, error: new FunctionsHttpError(new Response('not json', { status: 500 })) },
      { data: null, error: new FunctionsFetchError(new TypeError('offline')) },
      { data: { ok: false }, error: null },
      { data: 'unexpected', error: null },
    ];
    for (const failure of failures) expect(await problemOf(changeFirstPassword(fakeClient(failure).getClient, 'synthetic-user', ten))).toBe('passwordPending');
    expect(await problemOf(changeFirstPassword(fakeClient({ data: { ok: true }, error: null }, { data: { must_change_password: true }, error: null }).getClient, 'synthetic-user', ten))).toBe('passwordPending');
    expect(await problemOf(changeFirstPassword(fakeClient({ data: { ok: true }, error: null }, { data: null, error: { message: 'synthetic' } }).getClient, 'synthetic-user', ten))).toBe('passwordPending');
  });
});

describe('GoTrue weak_password reasons', () => {
  it('reads supabase-js AuthWeakPasswordError (a direct Auth call)', async () => {
    for (const [reasons, problem] of [[['length'], 'short'], [['pwned'], 'pwned'], [['characters'], 'weak'], [[], 'weak']] as const) {
      expect(await passwordFailure(new AuthWeakPasswordError('synthetic', 422, [...reasons])), reasons.join()).toBe(problem);
    }
    expect(await passwordFailure({ code: 'weak_password', reasons: ['pwned'] })).toBe('pwned');
  });
  it('reads an Edge reply without consuming it, and keeps only known reason words', async () => {
    const error = edgeReply({ error: 'weak_password', reasons: ['pwned', 'Password is known to be weak', 7] });
    expect(await weakPasswordReasons(error)).toEqual(['pwned']);
    expect(await weakPasswordReasons(error)).toEqual(['pwned']);
    expect(await (error.context as Response).json()).toMatchObject({ error: 'weak_password' });
  });
  it('is not a weak password for other errors', async () => {
    for (const error of [null, undefined, 'weak_password', new Error('weak_password'), { code: 'over_request_rate_limit' }, { context: {} }]) {
      expect(await weakPasswordReasons(error)).toBeNull();
      expect(await passwordFailure(error)).toBe('passwordPending');
    }
    expect(await passwordFailure(new PasswordChangeError('long'))).toBe('long');
  });
});

describe('where each message goes', () => {
  it('shows password problems under the new password, a mismatch under the second box, the rest by the button', () => {
    expect(passwordProblemField).toEqual({
      empty: 'password', short: 'password', long: 'password', hiddenCharacter: 'password', pwned: 'password', weak: 'password',
      mismatch: 'confirm', passwordPending: 'form',
    });
  });
});

describe('password texts in both languages', () => {
  const problems = Object.keys(passwordProblemField) as PasswordProblem[];
  for (const [name, t] of [['en', authEn], ['th', authTh]] as const) {
    it(`${name}: the hint, "too short" and "empty" say ${MIN_PASSWORD_LENGTH}, never 6`, () => {
      for (const text of [t.passwordHint, t.short, t.empty]) {
        expect(text).toContain(String(MIN_PASSWORD_LENGTH));
        expect(text).not.toMatch(/(^|\D)6(\D|$)/);
      }
    });
    it(`${name}: every problem has its own clear text`, () => {
      const texts = problems.map(problem => t[problem]);
      for (const text of texts) expect(text.length).toBeGreaterThan(15);
      expect(new Set(texts).size).toBe(problems.length);
    });
    it(`${name}: a distinct word for each meter state and a meter label`, () => {
      expect(Object.keys(t.strength).sort()).toEqual(['enough', 'nice', 'tooLong', 'tooShort']);
      expect(new Set(Object.values(t.strength)).size).toBe(4);
      expect(t.strengthLabel.length).toBeGreaterThan(3);
    });
    it(`${name}: a leaked password is not described as a data leak, and "weak" assumes no character rule`, () => {
      // HIBP only means the text is on public lists; a child or parent must not read it as a breach notice.
      expect(t.pwned).not.toMatch(/leak|breach|รั่ว|หลุด/i);
      // config.toml has password_requirements = "" and MIGRATION_PLAN 8.1 sets none, so no digit advice.
      expect(t.weak).not.toMatch(/number|digit|ตัวเลข/i);
    });
  }
  it('says what each problem is in plain words', () => {
    expect(authEn.passwordHint).toBe('Use at least 10 characters. A few words together can help.');
    expect(authEn.short).toBe('This password is too short. Use at least 10 characters.');
    expect(authEn.empty).toBe('Type a new password of at least 10 characters.');
    expect(authEn.pwned).toBe('This password is on a list of easy-to-guess passwords. Choose a different one, for example a few words together.');
    expect(authEn.weak).toBe('This password is not strong enough. Choose a stronger one that is harder to guess.');
    expect(authEn.hiddenCharacter).toContain('Type the password instead of pasting it');
    expect(authEn.strength.tooLong).toBe('Too long for the system');
    // A leaked password still arrives as a plain 409 until the Edge passes GoTrue's reasons through, so
    // "not confirmed" also offers another password. It stays true when the password was saved but the
    // read-back failed, so it never says "not saved".
    expect(authEn.passwordPending).toBe('Your new password could not be confirmed. Try again, or choose a different password.');
    // Thai: "a few words" (ไม่กี่คำ), like the English and the too-long message: 25 Thai letters is over the limit.
    expect(authTh.passwordHint).toBe('ใช้อย่างน้อย 10 ตัวอักษร ลองนำคำไม่กี่คำมาต่อกันเพื่อให้จำง่าย');
    expect(authTh.short).toContain('ใช้อย่างน้อย 10 ตัวอักษร');
    expect(authTh.empty).toBe('พิมพ์รหัสผ่านใหม่อย่างน้อย 10 ตัวอักษร');
    expect(authTh.pwned).toBe('รหัสผ่านนี้อยู่ในรายการรหัสผ่านที่เดาได้ง่าย ลองเลือกรหัสผ่านอื่น เช่น นำคำไม่กี่คำมาต่อกัน');
    expect(authTh.weak).toBe('รหัสผ่านนี้ยังเดาได้ง่ายเกินไป ลองเลือกรหัสผ่านที่เดายากขึ้น');
    expect(authTh.hiddenCharacter).toContain('แทนการวาง');
    expect(authTh.strength.tooLong).toBe('ยาวเกินกว่าที่ระบบรับได้');
    expect(authTh.passwordPending).toBe('ยังยืนยันรหัสผ่านใหม่ไม่ได้ ลองอีกครั้ง หรือเลือกรหัสผ่านอื่น');
  });
  it('Thai password texts stay pronoun-free', () => {
    const thai = [authTh.passwordHint, authTh.strengthLabel, ...Object.values(authTh.strength), ...problems.map(problem => authTh[problem])];
    expect(thai.flatMap(thaiAddressWords)).toEqual([]);
  });
});

describe('first-password page markup', () => {
  const render = (locale: 'en' | 'th') => renderToStaticMarkup(createElement(MemoryRouter, { children: createElement(AuthProvider, { locale, children: createElement(FirstPasswordPage) }) }));
  for (const [locale, t] of [['en', authEn], ['th', authTh]] as const) {
    it(`${locale}: the input's minLength is the shared minimum and the form shows its own messages`, () => {
      const html = render(locale);
      const input = html.match(/<input[^>]*id="new-password"[^>]*>/)?.[0] ?? '';
      expect(input).toMatch(new RegExp(`minlength="${MIN_PASSWORD_LENGTH}"`, 'i'));
      expect(input).toContain('required=""');
      expect(input).toContain('aria-describedby="password-help"');
      expect(input).not.toContain('aria-invalid');
      expect(html).toMatch(/<form[^>]*novalidate=""/i);
      expect(html).toContain(`<small id="password-help">${t.passwordHint}</small>`);
      expect(html).toMatch(new RegExp(`<meter[^>]*aria-label="${t.strengthLabel}"`));
      expect(html).not.toContain('aria-valuetext'); // empty box: no value text yet
      expect(html).toContain('<small class="auth-strength" aria-live="polite"></small>');
      expect(html).not.toContain('role="alert"');
    });
  }
});

// C4 (K20): the staff page (change-own-password). Synthetic values only.
describe('the staff password checks', () => {
  const card = 'SYNTHCARD234'; const chosen = 'garden-river-lamp';
  it("come in this order: current typed, the new password's rules, not the current one, then the second box", () => {
    expect(ownPasswordProblem('', '', '')).toBe('currentEmpty');
    expect(ownPasswordProblem('', chosen, 'other')).toBe('currentEmpty');
    expect(ownPasswordProblem(card, '', '')).toBe('empty');
    expect(ownPasswordProblem(card, nine, nine)).toBe('short');
    expect(ownPasswordProblem(card, 'ก'.repeat(25), 'ก'.repeat(25))).toBe('long');
    expect(ownPasswordProblem(card, `garden${String.fromCharCode(9)}flower7`, '')).toBe('hiddenCharacter');
    expect(ownPasswordProblem(card, card, card)).toBe('samePassword');
    expect(ownPasswordProblem(card, card, 'different')).toBe('samePassword');
    expect(ownPasswordProblem(card, chosen, `${chosen}x`)).toBe('mismatch');
    expect(ownPasswordProblem(card, chosen, chosen)).toBeNull();
    expect(ownPasswordProblem(card, chosen)).toBeNull(); // no second box: the provider call
  });
  it('call a current password over 72 bytes wrong without asking anyone (no password can be that long)', () => {
    expect(ownPasswordProblem('ก'.repeat(25), chosen, chosen)).toBe('currentWrong');
    expect(ownPasswordProblem('ก'.repeat(24), chosen, chosen)).toBeNull();
  });
  it('put each message under its own box', () => {
    expect(ownPasswordProblemField).toEqual({
      empty: 'password', short: 'password', long: 'password', hiddenCharacter: 'password', pwned: 'password', weak: 'password', samePassword: 'password',
      mismatch: 'confirm', currentEmpty: 'current', currentWrong: 'current', tooManyTries: 'form', staffPending: 'form', sessionEnded: 'form', staffBlocked: 'form',
      earlierIsCurrent: 'current',
    });
  });
  it('clear a message when the box it is about is edited, and keep the form-level ones ("too many tries", "not confirmed", "sign-in ended", "ask an admin") and "the earlier new password works" (its steps name all three boxes)', () => {
    const problems = Object.keys(ownPasswordProblemField) as OwnPasswordProblem[];
    const cleared = (box: 'current' | 'password' | 'confirm') => problems.filter(problem => clearsOwnProblem(box, problem)).sort();
    expect(cleared('current')).toEqual(['currentEmpty', 'currentWrong', 'samePassword']);
    expect(cleared('password')).toEqual(['empty', 'hiddenCharacter', 'long', 'mismatch', 'pwned', 'samePassword', 'short', 'weak']);
    expect(cleared('confirm')).toEqual(['mismatch']);
  });
});

describe('the staff password change', () => {
  const card = 'SYNTHCARD234'; const chosen = 'garden-river-lamp';
  const user = { id: 'synthetic-teacher', email: 'synthetic.teacher@example.test' };
  /**
   * A fake app client and a fake probe factory. `invokes` and `flags` are the replies in turn (the last one repeats);
   * `signIn` is what a sign-in with the new password gives, always on a new PROBE client (Relief's 09:18 P1): 'ok',
   * 'wrong' (invalid_credentials), 'busy' (429), 'throw' (offline), 'hang' (never answers), or a function of the password.
   * The app client starts signed in as `user`; a probe session that signs in in time is handed to it with setSession
   * (`handOver`), and `appSignIn` must never be called.
   */
  function staffClient({ invokes, flags = [{ data: { must_change_password: false }, error: null }], signIn = 'ok', lateHandOver = false, move, moveWhileLanding, signInAfterLanding, logoutHangs = false, probeLogoutHangs = false }: {
    invokes: { data: unknown; error: unknown }[]; flags?: { data: unknown; error: unknown }[];
    signIn?: 'ok' | 'wrong' | 'busy' | 'throw' | 'hang' | 'late' | ((password: string) => 'ok' | 'wrong' | 'throw');
    /** setSession answers only when `landHandOver()` is called (it checks the token over the network first). */
    lateHandOver?: boolean;
    /** The app's client changes person (another tab: nobody, or another person) at the first step of this kind, before
     * its reply (review of 3c59802). */
    move?: { at: 'invoke' | 'read' | 'signIn'; to: string | null };
    /** The app's client changes person in the instant after the handover's token check answered and before its session
     * is saved (the take-back; Relief's 11:23 P3 #2): nobody (null), or another person. */
    moveWhileLanding?: string | null;
    /** Right after the session landed, and before the take-back reads the stored session, another person signs in on
     * the shared storage (Relief's 00:44 P3 #2: the take-back's own token check). */
    signInAfterLanding?: string;
    /** The app's POST /logout (auth-js signOut) never answers. */
    logoutHangs?: boolean;
    /** A probe's signOut (its /logout) never answers (Relief's 11:23 P3 #3). */
    probeLogoutHangs?: boolean;
  }) {
    let invoked = 0; let read = 0; const order: string[] = [];
    const step = (name: 'invoke' | 'read' | 'signIn') => { order.push(name); if (move?.at === name && order.filter(item => item === name).length === 1) moveTo(move.to); };
    const calls = {
      invoke: vi.fn(async (_name: string, _options: unknown) => { step('invoke'); return invokes[Math.min(invoked++, invokes.length - 1)]; }),
      abortSignal: vi.fn(),
      eq: vi.fn((_column: string, _value: string) => {
        const query = { maybeSingle: async () => { step('read'); return flags[Math.min(read++, flags.length - 1)]; }, abortSignal: (signal: AbortSignal) => { calls.abortSignal(signal); return query; } };
        return query;
      }),
      signIn: vi.fn(async (_credentials: { email: string; password: string }) => {
        step('signIn');
        if (signIn === 'throw') throw new TypeError('offline');
        if (signIn === 'hang') return new Promise<never>(() => {});
        // 'late': answers (as 'ok') only when answerLate() is called, e.g. after the page stopped waiting.
        if (signIn === 'late') { const n = probes; return new Promise(resolve => { lateAnswers.push(() => resolve(okSession(n))); }); }
        const outcome = typeof signIn === 'function' ? signIn(_credentials.password) : signIn;
        if (outcome === 'throw') throw new TypeError('offline');
        if (outcome === 'wrong') return { data: { user: null, session: null }, error: { status: 400, code: 'invalid_credentials', message: 'synthetic' } };
        if (outcome === 'busy') return { data: { user: null, session: null }, error: { status: 429, code: 'over_request_rate_limit', message: 'synthetic' } };
        return okSession(probes);
      }),
      probeSignOut: vi.fn((_options: unknown) => probeLogoutHangs ? new Promise<never>(() => {}) : Promise.resolve({ error: null })),
      probeDispose: vi.fn(async () => {}),
      select: vi.fn(),
      handOver: vi.fn(async (tokens: { access_token: string; refresh_token: string }) => {
        // As auth-js setSession: the token is checked over the network first (GET /auth/v1/user, sent through the app's
        // cancelable fetch, as backend-client does); only then is the session saved and SIGNED_IN announced.
        try { await appFetch('http://127.0.0.1:54321/auth/v1/user', { method: 'GET', headers: { Authorization: `Bearer ${tokens.access_token}` } }); } catch {
          return { data: { session: null, user: null }, error: { name: 'AuthRetryableFetchError', status: 0, message: 'synthetic' } };
        }
        if (moveWhileLanding !== undefined) moveTo(moveWhileLanding);
        const next = { access_token: tokens.access_token, refresh_token: tokens.refresh_token, user: { id: user.id } };
        announce('SIGNED_IN', next);
        if (signInAfterLanding) announce('SIGNED_IN', { access_token: `${signInAfterLanding}-access`, user: { id: signInAfterLanding } });
        return { data: { session: next, user: next.user }, error: null };
      }),
      appSignIn: vi.fn(),
      // As auth-js 2.117.2 signOut: POST /logout (through the app's fetch) first; the stored session is removed and
      // SIGNED_OUT announced once that answers, also when it fails (only a /logout that never answers keeps it).
      appSignOut: vi.fn(async (_options: unknown) => {
        const token = signedIn?.access_token;
        if (token) {
          try { await appFetch('http://127.0.0.1:54321/auth/v1/logout?scope=local', { method: 'POST', headers: { Authorization: `Bearer ${token}` } }); } catch { /* removed anyway */ }
        }
        announce('SIGNED_OUT', null); return { error: null };
      }),
    };
    /** The tokens whose /logout reached the network from the app's client. */
    const appLogouts: string[] = [];
    const appFetch = withCancelableTokenChecks(async (input, init) => {
      if (String(input).includes('/auth/v1/logout')) {
        appLogouts.push(new Headers(init?.headers).get('authorization')?.slice(7) ?? '');
        return logoutHangs ? new Promise<never>(() => {}) : new Response(null, { status: 204 });
      }
      if (lateHandOver) await new Promise<void>(resolve => { lateHandOvers.push(resolve); });
      return new Response('{}', { status: 200 });
    });
    let probes = 0; const lateAnswers: (() => void)[] = []; const lateHandOvers: (() => void)[] = [];
    const okSession = (n: number) => ({ data: { user: { id: user.id }, session: { access_token: `probe-access-${n}`, refresh_token: `probe-refresh-${n}`, user: { id: user.id } } }, error: null });
    let signedIn: { access_token: string; user: { id: string } } | null = { access_token: 'app-access', user: { id: user.id } };
    const listeners = new Set<(event: string, session: typeof signedIn) => void>();
    /** Every auth event of the app's client, as '<event>:<user id or ->' (what AuthProvider would load). */
    const events: string[] = [];
    const announce = (event: string, session: typeof signedIn) => {
      signedIn = session; events.push(`${event}:${session?.user.id ?? '-'}`);
      for (const listener of [...listeners]) listener(event, session);
    };
    /** Another tab signs out (to: null), or signs out and another person signs in; the tabs share the session. */
    const moveTo = (to: string | null) => { announce('SIGNED_OUT', null); if (to) announce('SIGNED_IN', { access_token: `${to}-access`, user: { id: to } }); };
    const client = {
      functions: { invoke: calls.invoke },
      auth: {
        signInWithPassword: calls.appSignIn, setSession: calls.handOver, signOut: calls.appSignOut,
        getSession: async () => ({ data: { session: signedIn }, error: null }),
        onAuthStateChange: (listener: (event: string, session: typeof signedIn) => void) => {
          listeners.add(listener); return { data: { subscription: { unsubscribe: () => { listeners.delete(listener); } } } };
        },
      },
      from: vi.fn((table: string) => ({ select: (columns: string) => { calls.select(table, columns); return { eq: calls.eq }; } })),
    } as unknown as SupabaseClient;
    const getClient = vi.fn(async () => client);
    const getProbe = vi.fn(async () => { probes += 1; return { auth: { signInWithPassword: calls.signIn, signOut: calls.probeSignOut, dispose: calls.probeDispose } } as unknown as SupabaseClient; });
    /** Another person signs in on the app's client (the next person at a shared PC). */
    const otherSignsIn = (id: string) => { announce('SIGNED_IN', { access_token: `${id}-access`, user: { id } }); };
    const answerLate = () => { for (const answer of lateAnswers.splice(0)) answer(); };
    const landHandOver = () => { for (const land of lateHandOvers.splice(0)) land(); };
    /** The shared storage now holds this session, with no event yet (another tab saved it). */
    const store = (session: typeof signedIn) => { signedIn = session; };
    /** An event reaches this tab late, whatever the storage holds by now (a delayed broadcast). */
    const announceOnly = (event: string, session: typeof signedIn) => { events.push(`${event}:${session?.user.id ?? '-'}`); for (const listener of [...listeners]) listener(event, session); };
    return { getClient, getProbe, clients: { app: getClient, probe: getProbe }, order, events, appLogouts, signedInAs: () => signedIn, otherSignsIn, answerLate, landHandOver, store, announceOnly, ...calls };
  }
  const ok = (othersSignedOut = true) => ({ data: { ok: true, others_signed_out: othersSignedOut }, error: null });
  const flagIs = (value: boolean) => ({ data: { must_change_password: value }, error: null });
  const offline = () => ({ data: null, error: new FunctionsFetchError(new TypeError('offline')) });
  const problemOfOwn = async (promise: Promise<unknown>) => {
    try { await promise; return 'resolved'; } catch (error) { return error instanceof OwnPasswordChangeError ? error.problem : `other:${String(error)}`; }
  };
  /** The form an unconfirmed change carries (for the next Save to test first), or undefined. */
  const formOf = async (promise: Promise<unknown>) => {
    try { await promise; return 'resolved'; } catch (error) { return error instanceof OwnPasswordChangeError ? error.form : `other:${String(error)}`; }
  };
  it('refuses before any network call', async () => {
    const fake = staffClient({ invokes: [ok()] });
    for (const [current, next, problem] of [['', chosen, 'currentEmpty'], [card, nine, 'short'], [card, card, 'samePassword'], ['ก'.repeat(25), chosen, 'currentWrong']] as const) {
      expect(await problemOfOwn(changeOwnPassword(fake.clients, user, current, next))).toBe(problem);
    }
    expect(fake.getClient).not.toHaveBeenCalled();
  });
  it('sends both passwords to change-own-password, reads the flag back, then signs in again with the new password', async () => {
    const fake = staffClient({ invokes: [ok()] });
    await expect(changeOwnPassword(fake.clients, user, card, chosen)).resolves.toEqual({ othersSignedOut: true, earlier: false });
    expect(fake.invoke).toHaveBeenCalledWith('change-own-password', { body: { current_password: card, new_password: chosen }, timeout: OWN_PASSWORD_TIMEOUT_MS });
    expect(fake.select).toHaveBeenCalledWith('profiles', 'must_change_password');
    expect(fake.eq).toHaveBeenCalledWith('id', user.id);
    expect(fake.signIn).toHaveBeenCalledWith({ email: user.email, password: chosen });
    expect(fake.order).toEqual(['invoke', 'read', 'signIn']);
  });
  it('says only what the function says about other devices, and a failed sign-in again does not undo the success', async () => {
    let fake = staffClient({ invokes: [ok(false)] });
    await expect(changeOwnPassword(fake.clients, user, card, chosen)).resolves.toEqual({ othersSignedOut: false, earlier: false });
    fake = staffClient({ invokes: [{ data: { ok: true }, error: null }], signIn: 'throw' });
    await expect(changeOwnPassword(fake.clients, user, card, chosen)).resolves.toEqual({ othersSignedOut: false, earlier: false });
    fake = staffClient({ invokes: [ok()] });
    await changeOwnPassword(fake.clients, { id: user.id, email: null }, card, chosen);
    expect(fake.signIn).not.toHaveBeenCalled();
  });
  it('maps each refusal that changed nothing to its own message, without trying the new password', async () => {
    for (const [body, status, problem] of [
      [{ error: 'current_password_incorrect' }, 403, 'currentWrong'], [{ error: 'same_password' }, 422, 'samePassword'],
      [{ error: 'too_many_attempts' }, 429, 'tooManyTries'], [{ error: 'weak_password', reasons: ['pwned'] }, 422, 'pwned'],
      [{ error: 'weak_password', reasons: ['length'] }, 422, 'short'], [{ error: 'weak_password', reasons: ['characters'] }, 422, 'weak'],
      // Relief's P3 #7: refusals that a second Save never changes get their own text ("ask an admin"), not "not confirmed".
      [{ error: 'adult_required' }, 403, 'staffBlocked'], [{ error: 'staff_required' }, 403, 'staffBlocked'], [{ error: 'mfa_required' }, 403, 'staffBlocked'],
      [{ error: 'invalid_request' }, 400, 'staffBlocked'], [{ error: 'active_account_required' }, 403, 'staffBlocked'],
      // An admin's new card is on its way to Auth: nothing changed, and the password typed as the current one is
      // being replaced, so saving again would not help either.
      [{ error: 'try_again' }, 409, 'staffBlocked'],
    ] as const) {
      const fake = staffClient({ invokes: [{ data: null, error: edgeReply(body, status) }] });
      expect(await problemOfOwn(changeOwnPassword(fake.clients, user, card, chosen)), body.error).toBe(problem);
      expect(fake.signIn).not.toHaveBeenCalled();
      expect(fake.invoke).toHaveBeenCalledTimes(1);
      expect(await formOf(changeOwnPassword(staffClient({ invokes: [{ data: null, error: edgeReply(body, status) }] }).clients, user, card, chosen)), body.error)
        .toBeUndefined(); // an outcome that is known: nothing to test again on the next Save
    }
    expect(await ownPasswordFailure(new FunctionsFetchError(new TypeError('offline')))).toBe('staffPending');
    expect(await ownPasswordFailure(new PasswordChangeError('long'))).toBe('long');
    expect(await ownPasswordFailure(new PasswordChangeError('passwordPending'))).toBe('staffPending');
  });
  it('is "not confirmed" when the reply is not ok, or the flag does not read back false (an error, no row, or true)', async () => {
    for (const fake of [
      staffClient({ invokes: [{ data: { ok: false }, error: null }] }),
      staffClient({ invokes: [ok()], flags: [flagIs(true)] }),
      staffClient({ invokes: [ok()], flags: [{ data: null, error: { message: 'synthetic' } }] }),
      staffClient({ invokes: [ok()], flags: [{ data: null, error: null }] }),
    ]) {
      expect(await problemOfOwn(changeOwnPassword(fake.clients, user, card, chosen))).toBe('staffPending');
      expect(fake.signIn).not.toHaveBeenCalled();
    }
  });
  it('no reply: when the new password signs in and the flag reads false, the change went through (nothing sent twice)', async () => {
    const fake = staffClient({ invokes: [offline()] });
    await expect(changeOwnPassword(fake.clients, user, card, chosen)).resolves.toEqual({ othersSignedOut: false, earlier: false });
    expect(fake.order).toEqual(['invoke', 'signIn', 'read']);
  });
  it('no reply and still flagged: the same form is sent once more (the resend), then the flag must read false', async () => {
    let fake = staffClient({ invokes: [offline(), ok(true)], flags: [flagIs(true), flagIs(false)] });
    await expect(changeOwnPassword(fake.clients, user, card, chosen)).resolves.toEqual({ othersSignedOut: true, earlier: false });
    expect(fake.order).toEqual(['invoke', 'signIn', 'read', 'invoke', 'read']);
    expect(fake.invoke).toHaveBeenLastCalledWith('change-own-password', { body: { current_password: card, new_password: chosen }, timeout: OWN_PASSWORD_TIMEOUT_MS });
    fake = staffClient({ invokes: [offline(), { data: null, error: edgeReply({ error: 'current_password_incorrect' }, 403) }], flags: [flagIs(true)] });
    expect(await problemOfOwn(changeOwnPassword(fake.clients, user, card, chosen))).toBe('staffPending');
  });
  it('409 changed_not_recorded: Auth has the new password, so the resend records it even when the flag already reads false', async () => {
    const fake = staffClient({ invokes: [{ data: null, error: edgeReply({ error: 'changed_not_recorded' }, 409) }, ok(true)] });
    await expect(changeOwnPassword(fake.clients, user, card, chosen)).resolves.toEqual({ othersSignedOut: true, earlier: false });
    expect(fake.order).toEqual(['invoke', 'signIn', 'read', 'invoke', 'read']);
  });
  it('a 409 or no reply when the new password does not sign in: nothing changed, "not confirmed"; a 401 then: the sign-in has ended', async () => {
    for (const [invoke, signIn, problem] of [
      [{ data: null, error: edgeReply({ error: 'operation_failed' }, 409) }, 'wrong', 'staffPending'],
      [offline(), 'wrong', 'staffPending'], [offline(), 'throw', 'staffPending'], [offline(), 'busy', 'staffPending'],
      [{ data: null, error: edgeReply({ error: 'authentication_required' }, 401) }, 'wrong', 'sessionEnded'],
      [{ data: null, error: edgeReply({ error: 'authentication_required' }, 401) }, 'throw', 'staffPending'],
    ] as const) {
      const fake = staffClient({ invokes: [invoke], signIn });
      expect(await problemOfOwn(changeOwnPassword(fake.clients, user, card, chosen)), `${signIn}`).toBe(problem);
      expect(fake.invoke).toHaveBeenCalledTimes(1);
    }
  });
  it('a retry of an unconfirmed form first checks whether it went through, and sends it as a new change only if not', async () => {
    const same = { earlier: { current: card, password: chosen } };
    let fake = staffClient({ invokes: [ok()] });
    await expect(changeOwnPassword(fake.clients, user, card, chosen, same)).resolves.toEqual({ othersSignedOut: false, earlier: false });
    expect(fake.order).toEqual(['signIn', 'read']);
    fake = staffClient({ invokes: [ok()], signIn: 'wrong' });
    await expect(changeOwnPassword(fake.clients, user, card, chosen, same)).resolves.toEqual({ othersSignedOut: true, earlier: false });
    expect(fake.order).toEqual(['signIn', 'invoke', 'read', 'signIn']);
    fake = staffClient({ invokes: [ok()], signIn: 'throw' });
    expect(await problemOfOwn(changeOwnPassword(fake.clients, user, card, chosen, same))).toBe('staffPending');
    expect(fake.invoke).not.toHaveBeenCalled();
  });

  // Relief's P3 #8: after "not confirmed" the next Save tests the EARLIER new password first, even with edited boxes.
  const later = 'window-cloud-tree';
  const earlierForm = { current: card, password: chosen };
  it('edited boxes after "not confirmed": the earlier change went through, so it is completed and nothing new is sent', async () => {
    // The earlier new password signs in and the flag still reads true: the earlier form is resent (the function's resend).
    const fake = staffClient({ invokes: [ok(true)], flags: [flagIs(true), flagIs(false)], signIn: password => password === chosen ? 'ok' : 'wrong' });
    await expect(changeOwnPassword(fake.clients, user, card, later, { earlier: earlierForm })).resolves.toEqual({ othersSignedOut: true, earlier: true });
    expect(fake.order).toEqual(['signIn', 'read', 'invoke', 'read']);
    expect(fake.signIn).toHaveBeenCalledWith({ email: user.email, password: chosen });
    expect(fake.invoke).toHaveBeenCalledWith('change-own-password', { body: { current_password: card, new_password: chosen }, timeout: OWN_PASSWORD_TIMEOUT_MS });
  });
  it('only the current box edited after "not confirmed": the password saved is the one typed last, so no "earlier try" line', async () => {
    // Review of 31f699e: fixing a typo in the current (card) box keeps the new password; the earlier change is completed
    // and the success panel must not say that the password saved is not the one typed last.
    let fake = staffClient({ invokes: [ok(true)], flags: [flagIs(true), flagIs(false)], signIn: password => password === chosen ? 'ok' : 'wrong' });
    await expect(changeOwnPassword(fake.clients, user, 'SYNTHCARD235', chosen, { earlier: earlierForm })).resolves.toEqual({ othersSignedOut: true, earlier: false });
    expect(fake.invoke).toHaveBeenCalledWith('change-own-password', { body: { current_password: card, new_password: chosen }, timeout: OWN_PASSWORD_TIMEOUT_MS });
    fake = staffClient({ invokes: [ok()], flags: [flagIs(false)], signIn: password => password === chosen ? 'ok' : 'wrong' });
    await expect(changeOwnPassword(fake.clients, user, 'SYNTHCARD235', chosen, { earlier: earlierForm })).resolves.toEqual({ othersSignedOut: false, earlier: false });
    expect(fake.invoke).not.toHaveBeenCalled();
  });
  it('edited boxes after "not confirmed": the earlier change never happened, so the boxes are sent as a new change', async () => {
    const fake = staffClient({ invokes: [ok()], signIn: password => password === later ? 'ok' : 'wrong' });
    await expect(changeOwnPassword(fake.clients, user, card, later, { earlier: earlierForm })).resolves.toEqual({ othersSignedOut: true, earlier: false });
    expect(fake.order).toEqual(['signIn', 'invoke', 'read', 'signIn']);
    expect(fake.invoke).toHaveBeenCalledWith('change-own-password', { body: { current_password: card, new_password: later }, timeout: OWN_PASSWORD_TIMEOUT_MS });
  });
  it('edited boxes after "not confirmed", and the earlier change still cannot be told: still not confirmed, and the earlier form is kept', async () => {
    const fake = staffClient({ invokes: [ok()], signIn: 'throw' });
    expect(await formOf(changeOwnPassword(fake.clients, user, card, later, { earlier: earlierForm }))).toEqual(earlierForm);
    expect(fake.invoke).not.toHaveBeenCalled();
  });
  it('"not confirmed" carries the form whose outcome is unknown; a known outcome carries none', async () => {
    expect(await formOf(changeOwnPassword(staffClient({ invokes: [offline()], signIn: 'throw' }).clients, user, card, chosen))).toEqual({ current: card, password: chosen });
    expect(await formOf(changeOwnPassword(staffClient({ invokes: [ok()], flags: [flagIs(true)] }).clients, user, card, chosen))).toEqual({ current: card, password: chosen });
    expect(await formOf(changeOwnPassword(staffClient({ invokes: [offline()], signIn: 'wrong' }).clients, user, card, chosen))).toEqual({ current: card, password: chosen });
    expect(await formOf(changeOwnPassword(staffClient({ invokes: [{ data: null, error: edgeReply({ error: 'authentication_required' }, 401) }], signIn: 'wrong' }).clients, user, card, chosen))).toBeUndefined();
  });
  it('a resend refused for good (the account paused meanwhile) is "ask an admin", not "not confirmed"', async () => {
    const fake = staffClient({ invokes: [offline(), { data: null, error: edgeReply({ error: 'active_account_required' }, 403) }], flags: [flagIs(true)] });
    expect(await problemOfOwn(changeOwnPassword(fake.clients, user, card, chosen))).toBe('staffBlocked');
  });
  it('after a reload (forced change): a flag that already reads false means the earlier change went through; nothing is sent', async () => {
    let fake = staffClient({ invokes: [ok()], flags: [flagIs(false)] });
    await expect(changeOwnPassword(fake.clients, user, card, later, { readBackFirst: true })).resolves.toEqual({ othersSignedOut: false, earlier: true });
    expect(fake.order).toEqual(['read']);
    fake = staffClient({ invokes: [ok()], flags: [flagIs(true), flagIs(false)] });
    await expect(changeOwnPassword(fake.clients, user, card, later, { readBackFirst: true })).resolves.toEqual({ othersSignedOut: true, earlier: false });
    expect(fake.order).toEqual(['read', 'invoke', 'read', 'signIn']);
  });
  it('every network step has a time limit, so "Saving…" never hangs (Relief\'s P3 #6)', async () => {
    let fake = staffClient({ invokes: [ok()] });
    await changeOwnPassword(fake.clients, user, card, chosen);
    expect(fake.invoke.mock.calls[0]?.[1]).toMatchObject({ timeout: OWN_PASSWORD_TIMEOUT_MS });
    expect(fake.abortSignal).toHaveBeenCalledWith(expect.any(AbortSignal));
    expect(OWN_PASSWORD_TIMEOUT_MS).toBe(20000);
    // Relief 19 Nov 11:05: the flag read works on a browser without AbortSignal.timeout (older school laptops).
    const keep = (AbortSignal as { timeout?: unknown }).timeout;
    Object.assign(AbortSignal, { timeout: undefined });
    try {
      fake = staffClient({ invokes: [ok()], flags: [flagIs(true), flagIs(false)] });
      await expect(changeOwnPassword(fake.clients, user, card, later, { readBackFirst: true })).resolves.toEqual({ othersSignedOut: true, earlier: false });
      expect(fake.abortSignal).toHaveBeenCalledWith(expect.any(AbortSignal));
    } finally { Object.assign(AbortSignal, { timeout: keep }); }
    // A sign-in probe that never answers counts as "cannot tell" once the time is up: not confirmed, and no resend.
    vi.useFakeTimers();
    try {
      fake = staffClient({ invokes: [offline()], signIn: 'hang' });
      const outcome = problemOfOwn(changeOwnPassword(fake.clients, user, card, chosen));
      await vi.advanceTimersByTimeAsync(OWN_PASSWORD_TIMEOUT_MS);
      expect(await outcome).toBe('staffPending');
      expect(fake.invoke).toHaveBeenCalledTimes(1);
    } finally { vi.useRealTimers(); }
  });
  // Relief's 09:18 P1: auth-js signInWithPassword saves its session and announces SIGNED_IN whenever the reply comes, so
  // every sign-in with the new password runs on a throwaway probe client, and only a session that came in time reaches
  // the app's client (setSession), while the same person is still signed in there.
  const flush = async () => { for (let i = 0; i < 20; i += 1) await Promise.resolve(); };
  it('signs in with the new password on a new throwaway client each time, never on the app\'s; a session that came in time is handed over', async () => {
    let fake = staffClient({ invokes: [offline(), ok(true)], flags: [flagIs(true), flagIs(false)] });
    await expect(changeOwnPassword(fake.clients, user, card, chosen)).resolves.toEqual({ othersSignedOut: true, earlier: false });
    expect(fake.getProbe).toHaveBeenCalledTimes(1);
    expect(fake.appSignIn).not.toHaveBeenCalled();
    expect(fake.handOver).toHaveBeenCalledWith({ access_token: 'probe-access-1', refresh_token: 'probe-refresh-1' });
    expect(fake.signedInAs()?.access_token, 'this device stays signed in, with the new session').toBe('probe-access-1');
    expect(fake.probeSignOut, 'the session handed over is never ended').not.toHaveBeenCalled();
    // The sign-in again after a confirmed change: a probe too.
    fake = staffClient({ invokes: [ok()] });
    await changeOwnPassword(fake.clients, user, card, chosen);
    expect([fake.getProbe.mock.calls.length, fake.appSignIn.mock.calls.length, fake.handOver.mock.calls.length]).toEqual([1, 0, 1]);
    // Each probe is a new client (a late answer of one can never reach another).
    fake = staffClient({ invokes: [ok()], signIn: password => password === chosen ? 'ok' : 'wrong' });
    await changeOwnPassword(fake.clients, user, card, 'window-cloud-tree', { earlier: { current: card, password: 'lake-stone-bird' } });
    expect(fake.getProbe).toHaveBeenCalledTimes(2);
  });
  it('a probe answer that comes after the page stopped waiting stays in the probe: after Sign out the app\'s client stays signed out', async () => {
    vi.useFakeTimers();
    try {
      const fake = staffClient({ invokes: [offline()], signIn: 'late' });
      const outcome = problemOfOwn(changeOwnPassword(fake.clients, user, card, chosen));
      await vi.advanceTimersByTimeAsync(OWN_PASSWORD_TIMEOUT_MS);
      expect(await outcome).toBe('staffPending');
      // "Not confirmed" on a slow network, then Sign out on a shared PC; the sign-in reply arrives after that.
      await (await fake.getClient()).auth.signOut();
      fake.answerLate(); await flush();
      expect(fake.signedInAs()).toBeNull();
      expect(fake.handOver).not.toHaveBeenCalled();
      expect(fake.appSignIn).not.toHaveBeenCalled();
      expect(fake.probeSignOut, 'the late session is ended on the server, not kept').toHaveBeenCalledWith({ scope: 'local' });
    } finally { vi.useRealTimers(); }
  });
  it('a probe answer that comes after another person signed in never replaces that person\'s session', async () => {
    vi.useFakeTimers();
    try {
      const fake = staffClient({ invokes: [offline()], signIn: 'late' });
      const outcome = problemOfOwn(changeOwnPassword(fake.clients, user, card, chosen));
      await vi.advanceTimersByTimeAsync(OWN_PASSWORD_TIMEOUT_MS);
      expect(await outcome).toBe('staffPending');
      await (await fake.getClient()).auth.signOut();
      fake.otherSignsIn('synthetic-teacher-b');
      fake.answerLate(); await flush();
      expect(fake.signedInAs()).toEqual({ access_token: 'synthetic-teacher-b-access', user: { id: 'synthetic-teacher-b' } });
      expect(fake.handOver).not.toHaveBeenCalled();
    } finally { vi.useRealTimers(); }
  });
  it('a handover still on its way when the person signs out, or another person signs in, never lands: its token check is cancelled', async () => {
    // setSession checks the token over the network first, so it can answer after the Save gave up waiting for it. Taking
    // it back after it landed let the account show, and replace the other person's session, until a /logout answered
    // (review of 3c59802): the check is cancelled at once instead, and the probe's session is ended.
    vi.useFakeTimers();
    try {
      for (const other of [null, 'synthetic-teacher-b']) {
        const fake = staffClient({ invokes: [ok()], lateHandOver: true });
        const saved = changeOwnPassword(fake.clients, user, card, chosen);
        await vi.advanceTimersByTimeAsync(OWN_PASSWORD_TIMEOUT_MS);
        await expect(saved, 'the change itself is confirmed').resolves.toEqual({ othersSignedOut: true, earlier: false });
        await (await fake.getClient()).auth.signOut();
        if (other) fake.otherSignsIn(other);
        const mark = fake.events.length;
        fake.landHandOver(); await flush();
        expect(fake.signedInAs(), `${other}: never this person's session`).toEqual(other ? { access_token: `${other}-access`, user: { id: other } } : null);
        expect(fake.events.slice(mark), 'nothing is announced after the move (no SIGNED_IN of this person)').toEqual([]);
        expect(fake.events.filter(event => event === `SIGNED_IN:${user.id}`), 'the handover never landed').toEqual([]);
        expect(fake.appSignOut, 'nothing to take back: only the person\'s own Sign out').toHaveBeenCalledTimes(1);
        expect(fake.probeSignOut, 'the probe\'s session is ended on the server').toHaveBeenCalledWith({ scope: 'local' });
        expect(fake.probeDispose).toHaveBeenCalledTimes(1);
      }
      // With nobody signing out meanwhile, a late handover simply stays.
      const fake = staffClient({ invokes: [ok()], lateHandOver: true });
      const saved = changeOwnPassword(fake.clients, user, card, chosen);
      await vi.advanceTimersByTimeAsync(OWN_PASSWORD_TIMEOUT_MS);
      await saved;
      fake.landHandOver(); await flush();
      expect(fake.signedInAs()?.access_token).toBe('probe-access-1');
      expect(fake.appSignOut).not.toHaveBeenCalled();
    } finally { vi.useRealTimers(); }
  });
  it('no handover when the app\'s client is no longer this person\'s: the probe session is ended, and the Save stops ("sign-in ended")', async () => {
    // Another tab signs out (and another person signs in) while the new password is tried (review of 3c59802).
    for (const other of [null, 'synthetic-teacher-b']) {
      const fake = staffClient({ invokes: [offline()], move: { at: 'signIn', to: other } });
      const failure = await changeOwnPassword(fake.clients, user, card, chosen).then(() => null, (error: unknown) => error as OwnPasswordChangeError);
      expect([failure?.problem, failure?.form], `${other}`).toEqual(['sessionEnded', undefined]);
      expect(fake.handOver).not.toHaveBeenCalled();
      expect(fake.order, 'no flag read and no resend under another token').toEqual(['invoke', 'signIn']);
      expect(fake.probeSignOut).toHaveBeenCalledWith({ scope: 'local' });
      expect(fake.probeDispose).toHaveBeenCalledTimes(1);
    }
    // Signed out before the Save: nothing is sent at all.
    const fake = staffClient({ invokes: [ok()] });
    await (await fake.getClient()).auth.signOut();
    expect(await problemOfOwn(changeOwnPassword(fake.clients, user, card, chosen))).toBe('sessionEnded');
    expect(fake.order).toEqual([]);
  });
  it('the app\'s client changes person during a Save (another tab): no later step runs under the new token, and the Save keeps nothing', async () => {
    // Review of 3c59802, E1: the first reply is a 409 that comes after another tab signed out and another person signed
    // in. Before, the flag read and the resend went on with the other person's token (the teacher's passwords, and a
    // wrong-password try on that person's account), and the page kept the form for that person's session.
    for (const other of [null, 'synthetic-teacher-b']) {
      for (const [move, invokes, flags, steps] of [
        [{ at: 'invoke', to: other }, [{ data: null, error: edgeReply({ error: 'operation_failed' }, 409) }], [flagIs(true)], ['invoke']],
        [{ at: 'invoke', to: other }, [ok()], [flagIs(false)], ['invoke']],
        [{ at: 'read', to: other }, [offline(), ok()], [flagIs(true)], ['invoke', 'signIn', 'read']],
        [{ at: 'read', to: other }, [ok()], [flagIs(true)], ['read']],
      ] as const) {
        const fake = staffClient({ invokes: [...invokes], flags: [...flags], move });
        const plan = move.at === 'read' && steps.length === 1 ? { readBackFirst: true } : {};
        const failure = await changeOwnPassword(fake.clients, user, card, chosen, plan).then(() => null, (error: unknown) => error as OwnPasswordChangeError);
        expect([failure?.problem, failure?.form], `${other} ${move.at} ${steps.join(',')}`).toEqual(['sessionEnded', undefined]);
        expect(fake.order, `${other} ${move.at}`).toEqual(steps);
      }
    }
  });
  it('every probe client is disposed when it is finished with (review of 3c59802: auth-js keeps a window listener per client)', async () => {
    vi.useFakeTimers();
    try {
      for (const [options, probes] of [
        [{ invokes: [ok()] }, 1], // the sign-in again after a confirmed change: handed over
        [{ invokes: [offline(), ok(true)], flags: [flagIs(true), flagIs(false)] }, 1],
        [{ invokes: [offline()], signIn: 'wrong' }, 1],
        [{ invokes: [offline()], signIn: 'busy' }, 1],
        [{ invokes: [offline()], signIn: 'throw' }, 1],
        [{ invokes: [ok()], lateHandOver: true }, 1],
        [{ invokes: [offline()], signIn: 'late' }, 1],
      ] as const) {
        const fake = staffClient({ ...options, invokes: [...options.invokes], flags: 'flags' in options ? [...options.flags] : undefined });
        const saved = problemOfOwn(changeOwnPassword(fake.clients, user, card, chosen));
        await vi.advanceTimersByTimeAsync(OWN_PASSWORD_TIMEOUT_MS * 2);
        await saved;
        fake.answerLate(); fake.landHandOver(); await flush();
        expect(fake.getProbe, JSON.stringify(options)).toHaveBeenCalledTimes(probes);
        expect(fake.probeDispose, JSON.stringify(options)).toHaveBeenCalledTimes(probes);
      }
    } finally { vi.useRealTimers(); }
  });
  it('a probe is disposed first, also when a call never answers: its sign-in, the handover, or the /logout that ends its session (Relief\'s 11:23 P3 #3)', async () => {
    vi.useFakeTimers();
    try {
      for (const [label, options, after] of [
        ['a sign-in that never answers', { invokes: [offline()], signIn: 'hang' }, 'nothing'],
        ['a handover whose token check never answers', { invokes: [ok()], lateHandOver: true }, 'nothing'],
        ['a late sign-in whose session is ended by a /logout that never answers', { invokes: [offline()], signIn: 'late', probeLogoutHangs: true }, 'answer'],
        ['a handover cancelled by a sign-out, ended by a /logout that never answers', { invokes: [ok()], lateHandOver: true, probeLogoutHangs: true }, 'signOut'],
        ['a session of another person, ended by a /logout that never answers', { invokes: [ok()], probeLogoutHangs: true }, 'nothing'],
      ] as const) {
        const fake = staffClient({ ...options, invokes: [...options.invokes] });
        if (label.startsWith('a session of another person')) fake.signIn.mockResolvedValueOnce({ data: { user: { id: 'synthetic-teacher-b' }, session: { access_token: 'probe-access-x', refresh_token: 'probe-refresh-x', user: { id: 'synthetic-teacher-b' } } }, error: null } as never);
        const saved = problemOfOwn(changeOwnPassword(fake.clients, user, card, chosen));
        await vi.advanceTimersByTimeAsync(OWN_PASSWORD_TIMEOUT_MS * 2);
        await saved;
        if (after === 'answer') fake.answerLate();
        if (after === 'signOut') await (await fake.getClient()).auth.signOut();
        await flush();
        expect(fake.getProbe, label).toHaveBeenCalledTimes(1);
        expect(fake.probeDispose, label).toHaveBeenCalledTimes(1);
        if (after !== 'nothing' || label.startsWith('a session of another person')) expect(fake.probeSignOut, `${label}: its session is still ended`).toHaveBeenCalledWith({ scope: 'local' });
        // Disposed before its session is ended: a /logout that never answers can never keep the client.
        if (fake.probeSignOut.mock.calls.length) expect(fake.probeDispose.mock.invocationCallOrder[0]!, label).toBeLessThan(fake.probeSignOut.mock.invocationCallOrder[0]!);
      }
    } finally { vi.useRealTimers(); }
  });
  it('a handover that landed in the instant after the move was seen is taken back at once, without waiting on /logout (Relief\'s 11:23 P3 #2)', async () => {
    // The token check answered, then another tab signed out (or signed out and another person signed in), then the
    // session was saved. The take-back used to await signOut, whose /logout goes first: one that never answered kept
    // the staff session stored and announced. Now this device is cleared at once: its /logout is refused locally
    // (auth-token-check), and the session is ended on the server by the probe, which holds the same session.
    vi.useFakeTimers();
    try {
      for (const other of [null, 'synthetic-teacher-b']) {
        const fake = staffClient({ invokes: [ok()], moveWhileLanding: other, logoutHangs: true });
        const saved = changeOwnPassword(fake.clients, user, card, chosen);
        await vi.advanceTimersByTimeAsync(OWN_PASSWORD_TIMEOUT_MS);
        await expect(saved, `${other}: the change itself is confirmed`).resolves.toEqual({ othersSignedOut: true, earlier: false });
        await flush();
        expect(fake.signedInAs(), `${other}: the staff session is not kept`).toBeNull();
        const moved = other ? ['SIGNED_OUT:-', `SIGNED_IN:${other}`] : ['SIGNED_OUT:-'];
        expect(fake.events, `${other}: the landing, then the take-back's SIGNED_OUT at once`).toEqual([...moved, `SIGNED_IN:${user.id}`, 'SIGNED_OUT:-']);
        expect(fake.appSignOut).toHaveBeenCalledWith({ scope: 'local' });
        expect(fake.appLogouts, 'the take-back never waited on the network').toEqual([]);
        expect(fake.probeSignOut, 'the session is ended on the server by the probe').toHaveBeenCalledWith({ scope: 'local' });
        expect(fake.probeDispose).toHaveBeenCalledTimes(1);
      }
      // Without a move, nothing is taken back, and a Sign out goes to the server as usual.
      const fake = staffClient({ invokes: [ok()] });
      await changeOwnPassword(fake.clients, user, card, chosen);
      await (await fake.getClient()).auth.signOut();
      expect(fake.appLogouts, 'a Sign out after a Save goes to the server').toEqual(['probe-access-1']);
    } finally { vi.useRealTimers(); }
  });

  it('the take-back clears this device only while the stored session is still the handed-over one: another person who signed in meanwhile keeps theirs (Relief 00:44 P3 #2)', async () => {
    // The move was seen before the saving (another tab signed out), the session landed, and before the take-back read
    // the stored session another person signed in on the shared storage. Their session must stay; the staff session is
    // still ended on the server by the probe.
    const fake = staffClient({ invokes: [ok()], moveWhileLanding: null, signInAfterLanding: 'synthetic-teacher-b' });
    await expect(changeOwnPassword(fake.clients, user, card, chosen)).resolves.toEqual({ othersSignedOut: true, earlier: false });
    await flush();
    expect(fake.signedInAs()?.user.id, 'the other person is still signed in').toBe('synthetic-teacher-b');
    expect(fake.appSignOut, 'nothing cleared on this device').not.toHaveBeenCalled();
    expect(fake.probeSignOut, 'the staff session is ended on the server by the probe').toHaveBeenCalledWith({ scope: 'local' });
  });
  it('the take-back compares tokens, not people: the same person signed in again with a new session keeps it (Relief 01:35 P3 #3)', async () => {
    // The move was seen before saving, the session landed, and then the same person's NEW session (another token) was
    // stored, e.g. signed in again in another tab. Only the handed-over token may be cleared.
    const fake = staffClient({ invokes: [ok()], moveWhileLanding: null, signInAfterLanding: user.id });
    await expect(changeOwnPassword(fake.clients, user, card, chosen)).resolves.toEqual({ othersSignedOut: true, earlier: false });
    await flush();
    expect(fake.signedInAs()?.access_token, 'the new session stays').toBe(`${user.id}-access`);
    expect(fake.appSignOut, 'nothing cleared on this device').not.toHaveBeenCalled();
  });
  it('the late watch compares tokens too: a late sign-out broadcast never clears the same person\'s new session (Relief 02:09 P3 #3)', async () => {
    // After the landing the shared storage holds the same person's NEW session (signed in again elsewhere), and a
    // sign-out broadcast from before arrives late. The probe still ends the handed-over session on the server.
    const fake = staffClient({ invokes: [ok()] });
    await changeOwnPassword(fake.clients, user, card, chosen);
    fake.store({ access_token: `${user.id}-new-access`, user: { id: user.id } });
    fake.announceOnly('SIGNED_OUT', null);
    await flush();
    expect(fake.signedInAs()?.access_token, 'the new session stays').toBe(`${user.id}-new-access`);
    expect(fake.appSignOut, 'nothing cleared on this device').not.toHaveBeenCalled();
    expect(fake.probeSignOut, 'the handed-over session is ended on the server').toHaveBeenCalledWith({ scope: 'local' });
  });
  it('a 409 operation_failed whose new password signs in carries the mark: the server kept the change open, and the resend records it (Relief 02:46 P3 #1)', async () => {
    const works = (password: string) => password === chosen ? 'ok' as const : 'wrong' as const;
    const failed = { data: null, error: edgeReply({ error: 'operation_failed' }, 409) };
    // A voluntary change: the flag is false all along, so only the resend can record it.
    let fake = staffClient({ invokes: [failed, ok(false)], flags: [flagIs(false), flagIs(false)], signIn: works });
    await expect(changeOwnPassword(fake.clients, user, card, chosen)).resolves.toEqual({ othersSignedOut: false, earlier: false });
    expect(fake.invoke, 'the first send and the recording resend').toHaveBeenCalledTimes(2);
    // No reply to the test sign-in: "not confirmed", with the mark.
    fake = staffClient({ invokes: [failed], signIn: 'throw' });
    const failure = await changeOwnPassword(fake.clients, user, card, chosen).then(() => null, (error: unknown) => error as OwnPasswordChangeError);
    expect([failure?.problem, failure?.unrecorded]).toEqual(['staffPending', true]);
  });
  it('a resend that itself answers changed_not_recorded keeps the change unrecorded, also for a Save that began without the mark (Relief 03:31 P3 #1)', async () => {
    // A forced change: no reply to the first send, the new password signs in, the flag is still raised, so the resend
    // goes out; it answers changed_not_recorded (in Auth, still open). The 'not confirmed' must carry the mark.
    const works = (password: string) => password === chosen ? 'ok' as const : 'wrong' as const;
    const fake = staffClient({ invokes: [offline(), { data: null, error: edgeReply({ error: 'changed_not_recorded' }, 409) }], flags: [flagIs(true), flagIs(true)], signIn: works });
    const failure = await changeOwnPassword(fake.clients, user, card, chosen).then(() => null, (error: unknown) => error as OwnPasswordChangeError);
    expect([failure?.problem, failure?.unrecorded]).toEqual(['staffPending', true]);
  });
  it('the voluntary case that line is for: the flag reads false after the resend, so only the mark sends the next resend (Relief 12:15 P3 #5)', async () => {
    // No reply to the first send; the new password signs in; the flag cannot be read, so the resend goes out (an
    // unreadable flag sends it, as a raised one does); it answers changed_not_recorded, and then the flag reads false. A
    // voluntary change's flag is false all along, so without the mark the next Save would show it saved on the flag alone.
    const works = (password: string) => password === chosen ? 'ok' as const : 'wrong' as const;
    const unreadable = { data: null, error: { message: 'synthetic' } };
    const fake = staffClient({ invokes: [offline(), { data: null, error: edgeReply({ error: 'changed_not_recorded' }, 409) }], flags: [unreadable, flagIs(false)], signIn: works });
    const failure = await changeOwnPassword(fake.clients, user, card, chosen).then(() => null, (error: unknown) => error as OwnPasswordChangeError);
    expect([failure?.problem, failure?.unrecorded]).toEqual(['staffPending', true]);
    expect(fake.invoke, 'the first send and the resend').toHaveBeenCalledTimes(2);
  });
  it('a 401 whose new password signs in: with the flag false it is done without a second send; with the flag raised and no reply to the resend it stays unmarked (Relief 12:15 P3 #5)', async () => {
    const works = (password: string) => password === chosen ? 'ok' as const : 'wrong' as const;
    const unauthorized = () => ({ data: null, error: edgeReply({ error: 'authentication_required' }, 401) });
    let fake = staffClient({ invokes: [unauthorized()], flags: [flagIs(false)], signIn: works });
    await expect(changeOwnPassword(fake.clients, user, card, chosen)).resolves.toEqual({ othersSignedOut: false, earlier: false });
    expect(fake.invoke, 'no second send').toHaveBeenCalledTimes(1);
    fake = staffClient({ invokes: [unauthorized(), offline()], flags: [flagIs(true), flagIs(true)], signIn: works });
    const failure = await changeOwnPassword(fake.clients, user, card, chosen).then(() => null, (error: unknown) => error as OwnPasswordChangeError);
    expect([failure?.problem, failure?.unrecorded]).toEqual(['staffPending', undefined]);
    expect(fake.invoke, 'the first send and the resend').toHaveBeenCalledTimes(2);
  });
  it('a 401 on the first send stays unmarked: nothing says the change reached Auth (Relief 03:31 P3 #3)', async () => {
    const fake = staffClient({ invokes: [{ data: null, error: edgeReply({ error: 'authentication_required' }, 401) }], signIn: 'throw' });
    const failure = await changeOwnPassword(fake.clients, user, card, chosen).then(() => null, (error: unknown) => error as OwnPasswordChangeError);
    expect([failure?.problem, failure?.unrecorded]).toEqual(['staffPending', undefined]);
  });
  it('an unreadable flag before the resend is no proof: only raised-then-clear is (Relief 02:46 P3 #3)', async () => {
    const works = (password: string) => password === chosen ? 'ok' as const : 'wrong' as const;
    const unreadable = { data: null, error: { message: 'synthetic' } };
    const plan = ownPasswordSavePlan({ userId: user.id, form: earlierForm, unrecorded: true }, null, user.id, true);
    const fake = staffClient({ invokes: [offline()], flags: [unreadable, flagIs(false)], signIn: works });
    const failure = await changeOwnPassword(fake.clients, user, card, chosen, plan).then(() => null, (error: unknown) => error as OwnPasswordChangeError);
    expect([failure?.problem, failure?.unrecorded]).toEqual(['staffPending', true]);
  });
  it('a resend refused as a wrong current password settles the mark, even when the change stays pending (Relief 02:46 P3 #3)', async () => {
    // A forced change answered changed_not_recorded; its resend is refused (the server holds no open change); the flag
    // stays raised. Nothing is left to record, so the "not confirmed" it ends in carries no mark (no false resend next).
    const works = (password: string) => password === chosen ? 'ok' as const : 'wrong' as const;
    const fake = staffClient({ invokes: [{ data: null, error: edgeReply({ error: 'changed_not_recorded' }, 409) }, { data: null, error: edgeReply({ error: 'current_password_incorrect' }, 403) }],
      flags: [flagIs(true), flagIs(true)], signIn: works });
    const failure = await changeOwnPassword(fake.clients, user, card, chosen).then(() => null, (error: unknown) => error as OwnPasswordChangeError);
    expect([failure?.problem, failure?.unrecorded]).toEqual(['staffPending', undefined]);
  });
  it('a forced change: a flag that went from raised to clear proves the record, even when the resend reply was lost (Relief 02:09 P3 #1)', async () => {
    // Only own_password_changed clears the flag, so raised-then-clear means the resend recorded the change: done, not
    // "not confirmed" (which would make the next Save write a false refusal).
    const works = (password: string) => password === chosen ? 'ok' as const : 'wrong' as const;
    const plan = ownPasswordSavePlan({ userId: user.id, form: earlierForm, unrecorded: true }, null, user.id, true);
    const fake = staffClient({ invokes: [offline()], flags: [flagIs(true), flagIs(false)], signIn: works });
    await expect(changeOwnPassword(fake.clients, user, card, chosen, plan)).resolves.toEqual({ othersSignedOut: false, earlier: false });
    expect(fake.invoke, 'the resend was sent').toHaveBeenCalledTimes(1);
    // A flag that was never raised proves nothing: the same lost reply on a voluntary change stays unrecorded.
    const voluntary = staffClient({ invokes: [offline()], flags: [flagIs(false), flagIs(false)], signIn: works });
    const failure = await changeOwnPassword(voluntary.clients, user, card, chosen, plan).then(() => null, (error: unknown) => error as OwnPasswordChangeError);
    expect([failure?.problem, failure?.unrecorded]).toEqual(['staffPending', true]);
  });
  it('a recording resend that fails again keeps the change unrecorded: a voluntary change is never shown saved on its always-false flag (Relief 01:35 P3 #1)', async () => {
    const works = (password: string) => password === chosen ? 'ok' as const : 'wrong' as const;
    const plan = ownPasswordSavePlan({ userId: user.id, form: earlierForm, unrecorded: true }, null, user.id, false);
    const unreadable = { data: null, error: { message: 'synthetic' } };
    for (const [label, resend, flags] of [
      ['no reply', offline(), [flagIs(false)]],
      ['a second 409', { data: null, error: edgeReply({ error: 'operation_failed' }, 409) }, [flagIs(false)]],
      ['a 500', { data: null, error: edgeReply({ error: 'server_error' }, 500) }, [flagIs(false)]],
      ['the flag cannot be read', offline(), [unreadable]],
    ] as const) {
      const fake = staffClient({ invokes: [resend], flags: [...flags], signIn: works });
      const failure = await changeOwnPassword(fake.clients, user, card, chosen, plan).then(() => null, (error: unknown) => error as OwnPasswordChangeError);
      expect([failure?.problem, failure?.form, failure?.unrecorded], label).toEqual(['staffPending', earlierForm, true]);
      expect(fake.invoke, `${label}: the resend was sent`).toHaveBeenCalledTimes(1);
    }
    // A refused current password counts as done: the server holds no open change for it, so nothing is left to record.
    const fake = staffClient({ invokes: [{ data: null, error: edgeReply({ error: 'current_password_incorrect' }, 403) }], flags: [flagIs(false)], signIn: works });
    await expect(changeOwnPassword(fake.clients, user, card, chosen, plan)).resolves.toEqual({ othersSignedOut: false, earlier: false });
  });
  it('"not confirmed" with no reply keeps the mark, from an earlier form or from the first send (Relief 01:35 P3 #3)', async () => {
    // No reply to the test sign-in ('unknown'): the earlier form keeps its mark.
    let fake = staffClient({ invokes: [ok()], signIn: 'throw' });
    let failure = await changeOwnPassword(fake.clients, user, card, later, ownPasswordSavePlan({ userId: user.id, form: earlierForm, unrecorded: true }, null, user.id, false))
      .then(() => null, (error: unknown) => error as OwnPasswordChangeError);
    expect([failure?.problem, failure?.form, failure?.unrecorded]).toEqual(['staffPending', earlierForm, true]);
    // The first send answered changed_not_recorded, and the test sign-in got no reply: the boxes carry the mark.
    fake = staffClient({ invokes: [{ data: null, error: edgeReply({ error: 'changed_not_recorded' }, 409) }], signIn: 'throw' });
    failure = await changeOwnPassword(fake.clients, user, card, chosen).then(() => null, (error: unknown) => error as OwnPasswordChangeError);
    expect([failure?.problem, failure?.form, failure?.unrecorded]).toEqual(['staffPending', { current: card, password: chosen }, true]);
    // A plain no-reply first send is not marked: nothing says it reached Auth.
    fake = staffClient({ invokes: [offline()], signIn: 'throw' });
    failure = await changeOwnPassword(fake.clients, user, card, chosen).then(() => null, (error: unknown) => error as OwnPasswordChangeError);
    expect([failure?.problem, failure?.unrecorded]).toEqual(['staffPending', undefined]);
  });
  it('a change left unrecorded behind "too many tries" is recorded by the next Save, even when the flag already reads false (Relief 00:44 P3 #5)', async () => {
    // A voluntary change: the flag is false all along. The first send reached Auth but was not recorded
    // (changed_not_recorded); the recording resend met the tries limit. The next Save used to see the new password work
    // and the flag false and say "saved" without the resend, so the change was never recorded (no audit row).
    const notRecorded = { data: null, error: edgeReply({ error: 'changed_not_recorded' }, 409) };
    const busy = { data: null, error: edgeReply({ error: 'too_many_attempts' }, 429) };
    const works = (password: string) => password === chosen ? 'ok' as const : 'wrong' as const;
    let fake = staffClient({ invokes: [notRecorded, busy], flags: [flagIs(false)], signIn: works });
    const failure = await changeOwnPassword(fake.clients, user, card, chosen).then(() => null, (error: unknown) => error as OwnPasswordChangeError);
    expect([failure?.problem, failure?.form, failure?.unrecorded]).toEqual(['tooManyTries', { current: card, password: chosen }, true]);
    const after = ownPasswordAfterFailure(failure!.problem, user.id, failure!.form, failure!.unrecorded);
    expect(after.pending).toEqual({ userId: user.id, form: { current: card, password: chosen }, knownWorks: true, unrecorded: true });
    const plan = ownPasswordSavePlan(after.pending, null, user.id, false);
    expect(plan.earlierUnrecorded).toBe(true);
    // After the wait: the same boxes. The recording resend is sent, and its answer decides.
    fake = staffClient({ invokes: [ok(false)], flags: [flagIs(false)], signIn: works });
    await expect(changeOwnPassword(fake.clients, user, card, chosen, plan)).resolves.toEqual({ othersSignedOut: false, earlier: false });
    expect(fake.invoke, 'the recording resend').toHaveBeenCalledWith('change-own-password', { body: { current_password: card, new_password: chosen }, timeout: OWN_PASSWORD_TIMEOUT_MS });
    // A form that was recorded (no mark) is not resent when the flag reads false.
    fake = staffClient({ invokes: [ok(false)], flags: [flagIs(false)], signIn: works });
    await changeOwnPassword(fake.clients, user, card, chosen, ownPasswordSavePlan({ userId: user.id, form: { current: card, password: chosen } }, null, user.id, false));
    expect(fake.invoke, 'no resend without the mark').not.toHaveBeenCalled();
  });

  // Relief's 09:18 P2: after the server's hour, an earlier unconfirmed change that went through can no longer be
  // completed; every Save used to test it again, resend it, get 403 and say "not confirmed" (the loop).
  it('the earlier new password signs in but the resend is refused as a wrong current password: the form is forgotten and the page says that password works now', async () => {
    const fake = staffClient({
      invokes: [{ data: null, error: edgeReply({ error: 'current_password_incorrect' }, 403) }, ok(true)],
      flags: [flagIs(true), flagIs(true), flagIs(false)], signIn: password => password === chosen ? 'ok' : 'wrong',
    });
    // Save 2 (Save 1 said "not confirmed" and kept earlierForm): the earlier change first.
    const failure = await changeOwnPassword(fake.clients, user, card, later, ownPasswordSavePlan({ userId: user.id, form: earlierForm }, user.id, user.id, true))
      .then(() => null, (error: unknown) => error as OwnPasswordChangeError);
    expect([failure?.problem, failure?.form]).toEqual(['earlierIsCurrent', undefined]);
    expect(fake.order).toEqual(['signIn', 'read', 'invoke', 'read']);
    const after = ownPasswordAfterFailure(failure!.problem, user.id, failure!.form);
    expect(after, 'nothing is left to test first').toEqual({ pending: null, refresh: false });
    // Save 3: the earlier new password typed as the current one, and a new one: a plain new change, which succeeds.
    await expect(changeOwnPassword(fake.clients, user, chosen, later, ownPasswordSavePlan(after.pending, null, user.id, true)))
      .resolves.toEqual({ othersSignedOut: true, earlier: false });
    expect(fake.invoke).toHaveBeenLastCalledWith('change-own-password', { body: { current_password: chosen, new_password: later }, timeout: OWN_PASSWORD_TIMEOUT_MS });
  });
  it('the same 403 while the flag reads false after all is a success; on the Save\'s own form it stays "not confirmed" (the next Save tests it as the earlier one)', async () => {
    let fake = staffClient({ invokes: [{ data: null, error: edgeReply({ error: 'current_password_incorrect' }, 403) }], flags: [flagIs(true), flagIs(false)] });
    await expect(changeOwnPassword(fake.clients, user, card, later, { earlier: earlierForm })).resolves.toEqual({ othersSignedOut: false, earlier: true });
    fake = staffClient({ invokes: [offline(), { data: null, error: edgeReply({ error: 'current_password_incorrect' }, 403) }], flags: [flagIs(true)] });
    expect(await formOf(changeOwnPassword(fake.clients, user, card, chosen))).toEqual({ current: card, password: chosen });
  });
  it('too many tries in the resend is "too many tries", as on the first send, and keeps the form whose new password works', async () => {
    const busy = { data: null, error: edgeReply({ error: 'too_many_attempts' }, 429) };
    let fake = staffClient({ invokes: [busy], flags: [flagIs(true)], signIn: password => password === chosen ? 'ok' : 'wrong' });
    let failure = await changeOwnPassword(fake.clients, user, card, later, { earlier: earlierForm }).then(() => null, (error: unknown) => error as OwnPasswordChangeError);
    expect([failure?.problem, failure?.form]).toEqual(['tooManyTries', earlierForm]);
    expect(ownPasswordAfterFailure('tooManyTries', user.id, failure?.form)).toEqual({ pending: { userId: user.id, form: earlierForm, knownWorks: true }, refresh: false });
    fake = staffClient({ invokes: [offline(), busy], flags: [flagIs(true)] });
    failure = await changeOwnPassword(fake.clients, user, card, chosen).then(() => null, (error: unknown) => error as OwnPasswordChangeError);
    expect([failure?.problem, failure?.form]).toEqual(['tooManyTries', { current: card, password: chosen }]);
    // The first send's 429 changed nothing: no form.
    fake = staffClient({ invokes: [busy] });
    expect(await formOf(changeOwnPassword(fake.clients, user, card, chosen))).toBeUndefined();
  });
  it('a current password typed equal to the earlier new password: that change is known to have gone through, so the boxes are a new change (P3 #3)', async () => {
    const fake = staffClient({ invokes: [ok()], signIn: password => password === later ? 'ok' : 'wrong' });
    await expect(changeOwnPassword(fake.clients, user, chosen, later, { earlier: earlierForm })).resolves.toEqual({ othersSignedOut: true, earlier: false });
    expect(fake.order).toEqual(['invoke', 'read', 'signIn']);
    expect(fake.invoke).toHaveBeenCalledWith('change-own-password', { body: { current_password: chosen, new_password: later }, timeout: OWN_PASSWORD_TIMEOUT_MS });
  });
});

describe('the staff page decisions (Relief\'s P3 #13)', () => {
  const card = 'SYNTHCARD234'; const chosen = 'garden-river-lamp';
  const form = { current: card, password: chosen };
  it('a Save tests the unconfirmed change of this person first; after a reload the forced change reads the flag back first', () => {
    expect(ownPasswordSavePlan({ userId: 'u1', form }, null, 'u1', true)).toEqual({ earlier: form, readBackFirst: false });
    expect(ownPasswordSavePlan({ userId: 'u1', form }, 'u1', 'u1', false)).toEqual({ earlier: form, readBackFirst: false });
    expect(ownPasswordSavePlan({ userId: 'u2', form }, null, 'u1', true), 'another person\'s form is never used').toEqual({ earlier: null, readBackFirst: false });
    expect(ownPasswordSavePlan(null, 'u1', 'u1', true)).toEqual({ earlier: null, readBackFirst: true });
    expect(ownPasswordSavePlan(null, 'u1', 'u1', false), 'the voluntary change: the flag is false anyway').toEqual({ earlier: null, readBackFirst: false });
    expect(ownPasswordSavePlan(null, 'u2', 'u1', true)).toEqual({ earlier: null, readBackFirst: false });
    expect(ownPasswordSavePlan(null, null, 'u1', true)).toEqual({ earlier: null, readBackFirst: false });
    expect(ownPasswordSavePlan(null, '', '', true)).toEqual({ earlier: null, readBackFirst: false });
  });
  it('after a failure: "not confirmed" keeps its form; "ask an admin" forgets it and reloads the account; anything else forgets it', () => {
    expect(ownPasswordAfterFailure('staffPending', 'u1', form)).toEqual({ pending: { userId: 'u1', form }, refresh: false });
    expect(ownPasswordAfterFailure('staffPending', 'u1', undefined)).toEqual({ pending: null, refresh: false });
    expect(ownPasswordAfterFailure('staffBlocked', 'u1', form)).toEqual({ pending: null, refresh: true });
    // Relief's 09:18 P2 (c): "too many tries" in a resend carries the form whose new password works: kept for after the
    // wait. The first send's "too many tries" carries none (nothing changed): forgotten.
    expect(ownPasswordAfterFailure('tooManyTries', 'u1', form), 'its new password works: kept until the next Save (Relief 18:36 P3 #3)').toEqual({ pending: { userId: 'u1', form, knownWorks: true }, refresh: false });
    expect(ownPasswordAfterFailure('tooManyTries', 'u1', undefined)).toEqual({ pending: null, refresh: false });
    for (const problem of ['currentWrong', 'sessionEnded', 'pwned', 'samePassword', 'earlierIsCurrent'] as const) {
      expect(ownPasswordAfterFailure(problem, 'u1', form), problem).toEqual({ pending: null, refresh: false });
    }
  });
});
