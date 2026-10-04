import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SessionCalendar } from './SessionCalendar';
import { batchArgs, isDefiniteBatchFailure, parseBatchPreview, validBatch, validMeeting, type BatchDraft } from './irregularBookingModel';
const draft: BatchDraft = { classId: 'class', round: '', kind: 'weekly', payKind: 'regular', levels: [], meetings: [
  { day: '2026-11-02', time: '09:30', minutes: 90, teacher: 'teacher', room: '' },
  { day: '2026-10-28', time: '10:00', minutes: 60, teacher: 'teacher', room: 'room' },
] };
describe('irregular booking payload', () => {
  it('announces both selected days as pressed without implying zero scheduled meetings', () => {
    const html = renderToStaticMarkup(createElement(SessionCalendar, { sessions: [], month: '2026-10', onMonthChange() {}, locale: 'en', titleForSession: () => '', summaryOnly: true, multipleDates: true, markedDays: new Set(['2026-10-01', '2026-10-03']) }));
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(2);
    expect(html).not.toMatch(/aria-label="[^"]*0 sessions/);
  });
  it('keeps dates across months, orders them and uses Bangkok offsets', () => {
    const args = batchArgs(draft);
    expect(args.p_round).toBeNull();
    expect(args.p_meetings).toEqual([
      { starts_at: '2026-10-28T03:00:00.000Z', minutes: 60, teacher_id: 'teacher', room_id: 'room' },
      { starts_at: '2026-11-02T02:30:00.000Z', minutes: 90, teacher_id: 'teacher', room_id: null },
    ]);
    expect(draft.meetings[0].day).toBe('2026-11-02');
  });
  it('requires real dates, time and a teacher; bounds duration, round and batch length', () => {
    expect(validBatch(draft)).toBe(true);
    for (const invalid of [{ teacher: '' }, { day: '2026-02-29' }, { time: '24:00' }, { minutes: 0 }, { minutes: 481 }, { minutes: 15.5 }]) expect(validMeeting({ ...draft.meetings[0], ...invalid })).toBe(false);
    expect(validBatch({ ...draft, meetings: [] })).toBe(false);
    expect(validBatch({ ...draft, meetings: Array.from({ length: 61 }, () => draft.meetings[0]) })).toBe(false);
    expect(validBatch({ ...draft, round: '10000' })).toBe(false);
  });
  it('refuses malformed preview receipts instead of enabling booking', () => {
    const p = { rows: [{}, {}], issues: [], settings: { details_revision: 0 }, round: null };
    expect(parseBatchPreview(p, 2)).toEqual(p);
    expect(() => parseBatchPreview(p, 1)).toThrow();
    expect(() => parseBatchPreview({ ...p, issues: [{ row: 3, reason: 'conflict' }] }, 2)).toThrow();
  });
  it('preserves retry identity on unknown connection failures', () => {
    expect(isDefiniteBatchFailure(new Error('offline'))).toBe(false);
    expect(isDefiniteBatchFailure({ code: '08006' })).toBe(false);
    expect(isDefiniteBatchFailure({ code: '40001' })).toBe(true);
    expect(isDefiniteBatchFailure({ code: '23P01' })).toBe(true);
  });
});
