import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { AuthWeakPasswordError, FunctionsFetchError, FunctionsHttpError, type SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it, vi } from 'vitest';
import { thaiAddressWords } from '../../../../../packages/course-sdk/src/thai-address.ts';
import { authEn } from '../../i18n/auth.en';
import { authTh } from '../../i18n/auth.th';
import { AuthProvider } from './AuthProvider';
import { FirstPasswordPage } from './FirstPasswordPage';
import {
  LONG_PASSWORD_LENGTH, MAX_PASSWORD_BYTES, MIN_PASSWORD_LENGTH, PasswordChangeError, changeFirstPassword, firstPasswordProblem,
  passwordFailure, passwordLengthProblem, passwordProblemField, passwordStrength, weakPasswordReasons, type PasswordProblem,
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
  it('refuses 9 characters and accepts 10 (Latin and Thai)', () => {
    expect(nine).toHaveLength(9); expect(ten).toHaveLength(10);
    expect(passwordLengthProblem('')).toBe('short');
    expect(passwordLengthProblem(nine)).toBe('short');
    expect(passwordLengthProblem(ten)).toBeNull();
    expect(passwordLengthProblem('สวนดอกไม้ส')).toBeNull(); // 10 Thai code units
    expect(passwordLengthProblem('สวนดอกไม้')).toBe('short'); // 9
  });
  it('refuses more than 72 UTF-8 bytes, which GoTrue cannot hash (a Thai letter is 3 bytes)', () => {
    expect(passwordLengthProblem('a'.repeat(72))).toBeNull();
    expect(passwordLengthProblem('a'.repeat(73))).toBe('long');
    expect(passwordLengthProblem('ก'.repeat(24))).toBeNull();
    expect(passwordLengthProblem('ก'.repeat(25))).toBe('long');
  });
  it('checks the length before the second box', () => {
    expect(firstPasswordProblem(nine, nine)).toBe('short');
    expect(firstPasswordProblem(nine, 'different')).toBe('short');
    expect(firstPasswordProblem(ten, `${ten}x`)).toBe('mismatch');
    expect(firstPasswordProblem(ten, ten)).toBeNull();
  });
  it('rates by length only: 0 empty, 1 below 10, 2 for 10-15, 3 from 16', () => {
    expect([0, 1, 9, 10, 15, 16, 40].map(n => passwordStrength('x'.repeat(n)))).toEqual([0, 1, 1, 2, 2, 3, 3]);
  });
});

describe('the first-password change', () => {
  it('refuses 9 characters before any network call', async () => {
    const fake = fakeClient({ data: { ok: true }, error: null });
    expect(await problemOf(changeFirstPassword(fake.getClient, 'synthetic-user', nine))).toBe('short');
    expect(await problemOf(changeFirstPassword(fake.getClient, 'synthetic-user', 'ก'.repeat(25)))).toBe('long');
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
    expect(passwordProblemField).toEqual({ short: 'password', long: 'password', pwned: 'password', weak: 'password', mismatch: 'confirm', passwordPending: 'form' });
  });
});

describe('password texts in both languages', () => {
  const problems = Object.keys(passwordProblemField) as PasswordProblem[];
  for (const [name, t] of [['en', authEn], ['th', authTh]] as const) {
    it(`${name}: the hint and "too short" say ${MIN_PASSWORD_LENGTH}, never 6`, () => {
      for (const text of [t.passwordHint, t.short]) {
        expect(text).toContain(String(MIN_PASSWORD_LENGTH));
        expect(text).not.toMatch(/(^|\D)6(\D|$)/);
      }
    });
    it(`${name}: every problem has its own clear text`, () => {
      const texts = problems.map(problem => t[problem]);
      for (const text of texts) expect(text.length).toBeGreaterThan(15);
      expect(new Set(texts).size).toBe(problems.length);
    });
    it(`${name}: three distinct meter words and a meter label`, () => {
      expect(new Set(t.strength).size).toBe(3);
      expect(t.strengthLabel.length).toBeGreaterThan(3);
    });
  }
  it('says what each problem is in plain words', () => {
    expect(authEn.passwordHint).toBe('Use at least 10 characters. A few words together can help.');
    expect(authEn.short).toBe('This password is too short. Use at least 10 characters.');
    expect(authEn.pwned).toContain('appeared in a data leak');
    expect(authEn.weak).toContain('Choose a stronger one');
    expect(authTh.passwordHint).toBe('ใช้อย่างน้อย 10 ตัวอักษร ลองใช้คำหลายคำต่อกันเพื่อช่วยจำ');
    expect(authTh.short).toContain('ใช้อย่างน้อย 10 ตัวอักษร');
    expect(authTh.pwned).toContain('ข้อมูลรั่วไหล');
    expect(authTh.weak).toContain('เดายากขึ้น');
  });
  it('Thai password texts stay pronoun-free', () => {
    const thai = [authTh.passwordHint, authTh.strengthLabel, ...authTh.strength, ...problems.map(problem => authTh[problem])];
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
      expect(html).toContain('<small class="auth-strength" aria-live="polite"></small>');
      expect(html).not.toContain('role="alert"');
    });
  }
});
