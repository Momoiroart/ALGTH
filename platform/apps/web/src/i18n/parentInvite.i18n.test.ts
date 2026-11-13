import { describe, expect, it } from 'vitest';
import type { NewPasswordProblem, PasswordSaveProblem } from '../features/parent-invite/parentInvite';
import { parentInviteEn } from './parent-invite.en';
import { parentInviteTh } from './parent-invite.th';

// P3 words (GPT). PLAN_NOW P3: three welcome lines, a "Set your password" button, LINE "Coming soon", and no inside words.
const flat = (value: unknown, path = ''): [string, string][] =>
  typeof value === 'string' ? [[path, value]]
    : Object.entries(value as Record<string, unknown>).flatMap(([key, child]) => flat(child, path ? `${path}.${key}` : key));
const en = flat(parentInviteEn);
const th = flat(parentInviteTh);

describe('parent invite words', () => {
  it('has the same keys in Thai and English, and no empty line', () => {
    expect(th.map(([key]) => key)).toEqual(en.map(([key]) => key));
    for (const [key, text] of [...en, ...th]) expect(text.trim(), key).not.toBe('');
  });

  it('shows the three welcome lines from the plan, word for word', () => {
    expect(parentInviteEn.steps).toEqual(['Get the invite email from the school.', 'Set your password.', 'Sign in and see your child’s progress.']);
    expect(parentInviteTh.steps).toHaveLength(3);
  });

  it('has the "Set your password" button and says LINE is coming soon', () => {
    expect(parentInviteEn.setPassword).toBe('Set your password');
    expect(parentInviteEn.comingSoon).toBe('Coming soon');
    expect(parentInviteTh.lineLabel).toContain('LINE');
  });

  it('never uses inside words a parent would not know', () => {
    const inside = /\bcard\b|no[- ]password|token|hash|otp|supabase|session|\bauth\b|guardian|\berror\b|บัตร|ไม่ใช้รหัสผ่าน|โทเค็น/i;
    for (const [key, text] of [...en, ...th]) expect(text, key).not.toMatch(inside);
  });

  it('writes Thai in Thai, not the English copied over', () => {
    const thai = /[฀-๿]/;
    for (const [key, text] of th) expect(text, key).toMatch(thai);
    const enByKey = new Map(en);
    for (const [key, text] of th) expect(text, key).not.toBe(enByKey.get(key));
  });

  it('keeps Thai neutral: no gendered polite endings', () => {
    for (const [key, text] of th) expect(text, key).not.toMatch(/ค่ะ|คะ|ครับ/);
  });

  it('has a plain message for every reason a password is refused', () => {
    const reasons: (NewPasswordProblem | Exclude<PasswordSaveProblem, 'session'>)[] = ['length', 'tooLong', 'characters', 'mismatch', 'weak', 'failed'];
    for (const reason of reasons) {
      expect(parentInviteEn.problems[reason]).toBeTruthy();
      expect(parentInviteTh.problems[reason]).toBeTruthy();
    }
  });
});
