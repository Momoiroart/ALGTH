import { describe, expect, it } from 'vitest';
import { askedOnToday, askFacts, openAsked, reminderFacts, reminderShown, reminderText } from './reportReminderModel';

const lines = Array.from({ length: 20 }, (_, i) => ({ code: i ? 'rmd201' : null, starts_at: `2026-10-${String(i + 1).padStart(2, '0')}T03:00:00Z` }));

describe('card 13 copy reminder', () => {
  it('stays off without the school switch, and on a failed read', () => {
    expect(reminderShown([])).toBe(false);
    expect(reminderShown(null)).toBe(false);
    expect(reminderShown([{ report_reminder_enabled: false }])).toBe(false);
    expect(reminderShown([{ report_reminder_enabled: true }])).toBe(true);
  });

  it('refuses any extra field, more than 20 lines or a bad date', () => {
    expect(reminderFacts({ total: 21, lines })).toEqual({ total: 21, lines });
    expect(() => reminderFacts({ total: 1, lines: [{ code: 'rmd201', starts_at: '2026-10-01T03:00:00Z', name: 'Planted Pupil' }] })).toThrow();
    expect(() => reminderFacts({ total: 21, lines, teacher: 'Planted Teacher' })).toThrow();
    expect(() => reminderFacts({ total: 21, lines: [...lines, lines[0]] })).toThrow();
    expect(() => reminderFacts({ total: 1, lines: [{ code: 'rmd201', starts_at: 'soon' }] })).toThrow();
    expect(() => reminderFacts({ total: 0, lines: [lines[0]] })).toThrow();
    expect(() => reminderFacts(null)).toThrow();
  });

  it('writes the count, codes, Bangkok times, the rest and the address, in English and Thai', () => {
    const en = reminderText('en', { total: 21, lines }, 'https://school.example/teach/logs');
    expect(en.split('\n')[0]).toBe('Reminder from the school office: 21 class reports still to write.');
    expect(en).toContain('• (no class code) · Thu 1 Oct, 10:00');
    expect(en).toContain('• rmd201 · Fri 2 Oct, 10:00');
    expect(en).toContain('…and 1 more.');
    expect(en).toContain('Please write them here: https://school.example/teach/logs');
    const th = reminderText('th', { total: 1, lines: [lines[1]] }, 'https://school.example/teach/logs');
    expect(th).toContain('มีรายงานการสอน 1 รายการที่ยังไม่ได้เขียน');
    expect(th).toContain('• rmd201 · ');
    expect(th).not.toContain('และอีก');
    expect(th).toContain('รบกวนเขียนรายงานได้ที่: https://school.example/teach/logs');
  });
});

describe('card 13 remind in app', () => {
  const ask = { asked_at: '2026-10-27T03:00:00Z', sessions: ['s3', 's1', 's9'] };
  it('takes only when and which meetings, and null for no ask', () => {
    expect(askFacts(null)).toBeNull();
    expect(askFacts(ask)).toEqual(ask);
    expect(() => askFacts({ ...ask, asked_by: 'admin' })).toThrow();
    expect(() => askFacts({ asked_at: 'soon', sessions: [] })).toThrow();
    expect(() => askFacts({ asked_at: ask.asked_at, sessions: [1] })).toThrow();
  });
  it('keeps the asked order and drops meetings no longer to write', () => {
    const toWrite = [{ id: 's1' }, { id: 's2' }, { id: 's3' }];
    expect(openAsked(ask, toWrite).map(s => s.id)).toEqual(['s3', 's1']);
    expect(openAsked(null, toWrite)).toEqual([]);
  });
  it('keeps an asked meeting on Today while it has only a plain draft, like Write reports (Relief 10:00)', () => {
    const at = (id: string) => ({ id, teacher_id: 't1', status: 'scheduled', starts_at: '2026-10-26T03:00:00Z', ends_at: '2026-10-26T04:00:00Z' });
    const logs = [{ session_id: 's1', author_id: 't1', status: 'draft' }, { session_id: 's3', author_id: 't1', status: 'submitted' },
      { session_id: 's9', author_id: 't1', status: 'rejected', review_reason: 'Synthetic fix' }];
    const now = Date.parse('2026-10-27T05:00:00Z');
    expect(askedOnToday({ ...ask, sessions: ['s3', 's1', 's9', 's2'] }, [at('s1'), at('s2'), at('s3'), at('s9')], logs, 't1', now).map(s => s.id))
      .toEqual(['s1', 's2']);
    expect(askedOnToday(ask, [{ ...at('s1'), starts_at: '2026-10-28T03:00:00Z' }], [], 't1', now)).toEqual([]);
  });
});
