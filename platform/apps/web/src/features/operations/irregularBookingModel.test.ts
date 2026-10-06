import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SessionCalendar } from './SessionCalendar';
import { applyMeetingDefaults, emptyBulkSelection, batchArgs, isDefiniteBatchFailure, parseBatchPreview, validBatch, validMeeting, type BatchDraft } from './irregularBookingModel';
const draft: BatchDraft = { classId: 'class', round: '', kind: 'weekly', payKind: 'regular', levels: [], meetings: [
  { day: '2026-11-02', time: '09:30', minutes: 90, teacher: 'teacher', room: '' },
  { day: '2026-10-28', time: '10:00', minutes: 60, teacher: 'teacher', room: 'room' },
] };
describe('irregular booking payload', () => {
  const defaults = { time: '13:00', minutes: 120, teacher: 'other', room: 'other-room' };
  it('copies time only across months without losing individual duration, teacher or room', () => {
    const result = applyMeetingDefaults(draft.meetings, defaults, { ...emptyBulkSelection, time: true }, ['other'], ['other-room']);
    expect(result.meetings).toEqual(draft.meetings.map(m => ({ ...m, time: '13:00' })));
    expect(draft.meetings[0].time).toBe('09:30');
  });
  it('copies all four fields without changing selected dates and can explicitly clear rooms', () => {
    const result = applyMeetingDefaults(draft.meetings, { ...defaults, room: '' }, { ...emptyBulkSelection, time: true, minutes: true, teacher: true, room: true }, ['other'], []);
    expect(result.meetings).toEqual(draft.meetings.map(m => ({ day: m.day, ...defaults, room: '' })));
  });
  it.each([
    ['time', { time: '25:30' }], ['minutes', { minutes: 14 }], ['minutes', { minutes: 480.5 }],
    ['teacher', { teacher: 'inactive' }], ['room', { room: 'inactive' }],
  ] as const)('rejects invalid selected %s atomically', (invalid, patch) => {
    const result = applyMeetingDefaults(draft.meetings, { ...defaults, ...patch }, { ...emptyBulkSelection, time: true, minutes: true, teacher: true, room: true }, ['other'], ['other-room']);
    expect(result.invalid).toBe(invalid); expect(result.meetings).toBe(draft.meetings);
  });
  it('does not validate unused defaults when copying a room alone', () => {
    const result = applyMeetingDefaults(draft.meetings, { time: '', minutes: 0, teacher: '', room: 'other-room' }, { ...emptyBulkSelection, room: true }, [], ['other-room']);
    expect(result.invalid).toBeUndefined();
    expect(result.meetings).toEqual(draft.meetings.map(m => ({ ...m, room: 'other-room' })));
  });
  it('announces both selected days as pressed without implying zero scheduled meetings', () => {
    const html = renderToStaticMarkup(createElement(SessionCalendar, { sessions: [], month: '2026-10', onMonthChange() {}, locale: 'en', titleForSession: () => '', summaryOnly: true, multipleDates: true, markedDays: new Set(['2026-10-01', '2026-10-03']) }));
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(2);
    expect(html).not.toMatch(/aria-label="[^"]*0 sessions/);
  });
  it('keeps sharing and mixed-pay choices per meeting in the request', () => {
    const meetings = draft.meetings.map((m, index) => ({ ...m, room: 'room', shareRoom: index === 0, mixedPay: index === 0 ? 'highest' as const : 'separate' as const }));
    expect(batchArgs({ ...draft, meetings }).p_meetings.map(m => [m.share_room, m.mixed_pay])).toEqual([[undefined, 'separate'], [true, 'highest']]);
    expect(validMeeting({ ...meetings[0], room: '' })).toBe(false);
    expect(validMeeting({ ...meetings[1], room: '' })).toBe(false);
  });
  it('refuses bulk sharing without a room and refuses clearing a mixed meeting room', () => {
    expect(applyMeetingDefaults(draft.meetings, { ...defaults, shareRoom: true }, { ...emptyBulkSelection, shareRoom: true }, [], []).invalid).toBe('shareRoom');
    const meetings = [{ ...draft.meetings[1], mixedPay: 'highest' as const }];
    const result = applyMeetingDefaults(meetings, { ...defaults, room: '' }, { ...emptyBulkSelection, room: true }, [], []);
    expect(result.invalid).toBe('mixedPay'); expect(result.meetings).toBe(meetings);
  });
  it('validates travel evidence and the mixed group displayed before confirmation', () => {
    const warning = { row: 1, reason: 'travel', branch: 'samyan', other_branch: 'pinklao', starts_at: '2026-10-28T00:00Z', ends_at: '2026-10-28T01:00Z', gap_minutes: 120 };
    const mixed = { group_id: 'group', pay_mode: 'highest', members: [{ id: 'meeting', class_id: 'class', starts_at: '2026-10-28T03:30Z', ends_at: '2026-10-28T05:00Z' }] };
    const p = { rows: [{ mixed }], issues: [], warnings: [warning], settings: {}, round: null, scheduling_version: 2 };
    expect(parseBatchPreview(p, 1)).toEqual(p);
    for (const patch of [{ gap_minutes: 121 }, { starts_at: 'bad' }, { row: 2 }, { other_row: 0 }, { reason: 'other' }])
      expect(() => parseBatchPreview({ ...p, warnings: [{ ...warning, ...patch }] }, 1)).toThrow();
    for (const patch of [{ members: [] }, { pay_mode: 'unknown' }, { members: [{ id: 'meeting' }] }])
      expect(() => parseBatchPreview({ ...p, rows: [{ mixed: { ...mixed, ...patch } }] }, 1)).toThrow();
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
