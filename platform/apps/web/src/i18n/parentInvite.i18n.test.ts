import { describe, expect, it } from 'vitest';
import type { NewPasswordProblem, PasswordSaveProblem } from '../features/parent-invite/parentInvite';
import { parentInviteEn } from './parent-invite.en';
import { parentInviteTh } from './parent-invite.th';

// P3 words (GPT). PLAN_NOW P3: three welcome lines, a "Set your password" button, LINE "Coming soon", and no inside words.
// Words with a number or email in them are checked with sample values (the kind is in the key, e.g. "child.lessonsDone()/1").
const flat = (value: unknown, path = ''): [string, string][] =>
  typeof value === 'string' ? [[path, value]]
    : typeof value === 'function' ? [[`${path}()/${value.length}`, String(value(2))]]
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

  it('tells staff whether the email went out, and gives the code to share when it did not (invite-parent: emailed, not_emailed, no_origin)', () => {
    expect(parentInviteEn.staffSide.sent('parent@example.test')).toBe('Invite email sent to parent@example.test. The parent opens it and sets a password.');
    expect(parentInviteTh.staffSide.sent('parent@example.test')).toContain('parent@example.test');
    for (const copy of [parentInviteEn, parentInviteTh]) {
      expect(copy.staffSide.notEmailed).toBeTruthy();
      expect(copy.staffSide.rules).toContain('3');
    }
    // No email this time is not a fault: it stays neutral and points at the code below.
    expect(parentInviteEn.staffSide.notEmailed).not.toMatch(/could not|failed|error/i);
    expect(parentInviteTh.staffSide.notEmailed).not.toContain('ไม่สำเร็จ');
    expect(parentInviteEn.staffSide.notEmailed).toContain('below');
    expect(parentInviteTh.staffSide.notEmailed).toContain('ด้านล่าง');
    // A failed invite names the button to press again.
    expect(parentInviteEn.staffSide.failed).toContain(parentInviteEn.staffSide.button);
    expect(parentInviteTh.staffSide.failed).toContain(parentInviteTh.staffSide.button);
  });

  it('has the child side words, including when no child is linked yet', () => {
    expect(parentInviteEn.child.lessonsDone(1)).toBe('1 lesson done');
    expect(parentInviteEn.child.lessonsDone(4)).toBe('4 lessons done');
    expect(parentInviteTh.child.lessonsDone(4)).toContain('4');
    expect(parentInviteEn.child.lessonsDone(0)).toBe('No lessons done yet');
    expect(parentInviteTh.child.lessonsDone(0)).not.toMatch(/\d/);
    expect(parentInviteTh.child.none).toBeTruthy();
  });

  it('has a plain message for every reason a password is refused', () => {
    const reasons: (NewPasswordProblem | Exclude<PasswordSaveProblem, 'session'>)[] = ['length', 'tooLong', 'characters', 'mismatch', 'weak', 'failed'];
    for (const reason of reasons) {
      expect(parentInviteEn.problems[reason]).toBeTruthy();
      expect(parentInviteTh.problems[reason]).toBeTruthy();
    }
  });
});
