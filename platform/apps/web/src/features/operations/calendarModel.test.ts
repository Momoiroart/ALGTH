import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { sessionTypeArgs, canMoveMySession, moveMineArgs, moveMineErrorText, moveMinePanel, moveMineRange, bangkokInput, cutoverInputMin, bangkokDay, bangkokMonth, bangkokMonthBounds, canChangeSession, canChangeSessionType, editLockedReason, filterCalendarSessions, filtersEscape, freshReport, groupSessionsByDay, isValidCalendarMonth, monthDays, moveErrorText, shiftMonth, typeErrorText } from './calendarModel';
import { calendarEn } from '../../i18n/calendar.en';
import { calendarTh } from '../../i18n/calendar.th';
import { SessionCalendar } from './SessionCalendar';

describe('Bangkok calendar', () => {
  it('accepts only complete Gregorian month keys before navigating or querying', () => {
    for (const valid of ['1970-01','2026-01','2028-02','2100-12']) expect(isValidCalendarMonth(valid)).toBe(true);
    for (const invalid of ['','0000-01','0001-01','0099-12','1969-12','2101-01','9999-12','10000-01','2026-0','2026-00','2026-13','2026-1','2026-01-02','abcd-09']) expect(isValidCalendarMonth(invalid)).toBe(false);
  });
  it('places UTC evening across the Bangkok month boundary', () => {
    expect(bangkokDay('2026-09-30T18:00:00Z')).toBe('2026-10-01');
    expect(bangkokMonth('2026-09-30T18:00:00Z')).toBe('2026-10');
    expect(bangkokDay('2026-09-30T16:59:59Z')).toBe('2026-09-30');
  });
  it('navigates both directions across year boundaries', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
  });
  it('never emits a month outside the supported years, including unsafe shifts', () => {
    expect(shiftMonth('1970-02', -1)).toBe('1970-01');
    expect(shiftMonth('2100-11', 1)).toBe('2100-12');
    expect(shiftMonth('1970-01', -1)).toBe('');
    expect(shiftMonth('2100-12', 1)).toBe('');
    for (const month of ['0001-01','0099-12','9999-12','10000-01','2026-0','']) expect(shiftMonth(month, 1)).toBe('');
    for (const amount of [Infinity,-Infinity,NaN,0.5,Number.MAX_VALUE,Number.MAX_SAFE_INTEGER,-Number.MAX_SAFE_INTEGER]) expect(shiftMonth('2026-09', amount)).toBe('');
  });
  it('returns the exact Bangkok month window, including leap month and year rollover', () => {
    expect(bangkokMonthBounds('2026-09')).toEqual({ start: '2026-08-31T17:00:00.000Z', end: '2026-09-30T17:00:00.000Z' });
    expect(bangkokMonthBounds('2028-02')).toEqual({ start: '2028-01-31T17:00:00.000Z', end: '2028-02-29T17:00:00.000Z' });
    expect(bangkokMonthBounds('2026-12').end).toBe('2026-12-31T17:00:00.000Z');
    expect(bangkokMonthBounds('1970-01')).toEqual({ start: '1969-12-31T17:00:00.000Z', end: '1970-01-31T17:00:00.000Z' });
    expect(bangkokMonthBounds('2100-12')).toEqual({ start: '2100-11-30T17:00:00.000Z', end: '2100-12-31T17:00:00.000Z' });
  });
  it('refuses unsupported query months and cannot map years 1 to 99 into the 1900s', () => {
    for (const month of ['0001-01','0099-12','1969-12','2101-01','9999-12','2026-0']) {
      expect(() => bangkokMonthBounds(month)).toThrow('Invalid calendar month');
      expect(monthDays(month)).toEqual([]);
      expect(groupSessionsByDay([], month).size).toBe(0);
    }
    const first = monthDays('1970-01');
    expect(first.slice(0, 4)).toEqual([null,null,null,null]);
    expect(first[4]).toBe('1970-01-01');
    expect(monthDays('2100-02').filter(Boolean)).toHaveLength(28);
  });
  it('disables only the outward navigation arrow at each year limit', () => {
    const render = (month: string) => renderToStaticMarkup(createElement(SessionCalendar, { sessions: [], month, onMonthChange: () => {}, locale: 'en', titleForSession: () => '' }));
    const first = render('1970-01'); const last = render('2100-12');
    expect(first).toMatch(/aria-label="Previous month"[^>]*disabled=""/);
    expect(first).not.toMatch(/aria-label="Next month"[^>]*disabled=""/);
    expect(last).toMatch(/aria-label="Next month"[^>]*disabled=""/);
    expect(last).not.toMatch(/aria-label="Previous month"[^>]*disabled=""/);
    expect(first).toContain('min="1970-01"');
    expect(last).toContain('max="2100-12"');
  });
  it('does not let Today emit an unsupported month when the device clock is wrong', () => {
    const clock = vi.spyOn(Date, 'now').mockReturnValue(Date.parse('9999-12-01T00:00:00Z'));
    try {
      const html = renderToStaticMarkup(createElement(SessionCalendar, { sessions: [], month: '2026-09', onMonthChange: () => {}, locale: 'en', titleForSession: () => '' }));
      expect(html).toMatch(/<button type="button" disabled="">This month<\/button>/);
    } finally { clock.mockRestore(); }
  });
  it('renders leap February and correct leading weekday gaps', () => {
    const days = monthDays('2028-02');
    expect(days.filter(Boolean)).toHaveLength(29);
    expect(days[0]).toBeNull();
    expect(days[1]).toBeNull();
    expect(days[2]).toBe('2028-02-01');
    expect(days.length % 7).toBe(0);
  });
  const rows = [
    { id: 'a', starts_at: '2026-09-01T09:00:00Z', ends_at: '2026-09-01T10:00:00Z', class_id: 'active', teacher_id: 'me', status: 'scheduled' },
    { id: 'b', starts_at: '2026-09-01T08:00:00Z', ends_at: '2026-09-01T09:00:00Z', class_id: 'archived', teacher_id: 'other', status: 'cancelled' },
    { id: 'c', starts_at: '2026-09-30T18:00:00Z', ends_at: '2026-09-30T19:00:00Z', class_id: 'active', teacher_id: 'me', status: 'scheduled' },
  ];
  it('keeps concurrent sessions and excludes a Bangkok next-month session', () => {
    const days = groupSessionsByDay(rows, '2026-09');
    expect(days.get('2026-09-01')?.map((r) => r.id)).toEqual(['b', 'a']);
    expect(days.has('2026-10-01')).toBe(false);
  });
  it('combines course, teacher, session and class filters independently', () => {
    const classes = [{ id: 'active', status: 'active' }, { id: 'archived', status: 'archived' }];
    const courses = [{ class_id: 'active', course_id: 'luau' }, { class_id: 'archived', course_id: 'robotics' }];
    const filter = { classId: '', courseId: 'luau', teacherId: 'me', sessionStatus: 'scheduled', classStatus: 'active' };
    expect(filterCalendarSessions(rows, classes, courses, filter).map((s) => s.id)).toEqual(['a', 'c']);
    expect(filterCalendarSessions(rows, classes, courses, { ...filter, teacherId: 'other' })).toEqual([]);
    expect(filterCalendarSessions(rows, classes, courses, { ...filter, classId: 'archived' })).toEqual([]);
  });
  it('keeps every concurrent event actionable without the old 40-session cap', () => {
    const concurrent = Array.from({ length: 70 }, (_, id) => ({ ...rows[0], id: `session-${id}` }));
    const html = renderToStaticMarkup(createElement(SessionCalendar, { sessions: concurrent, month: '2026-09', onMonthChange: () => {}, selectedDate: '2026-09-02', onSelectDate: () => {}, onSelectSession: () => {}, locale: 'en', titleForSession: (s) => `Class ${s.id}` }));
    expect((html.match(/class="calendar-session"/g) ?? []).length).toBe(70);
    expect(html).toContain('Class session-69');
    expect(html).toContain('Choose day:');
    expect(html).toContain('70 sessions');
  });
  it('shows a 70-meeting day count without duplicated cell or phone session controls in summary mode', () => {
    const concurrent = Array.from({ length: 70 }, (_, id) => ({ ...rows[0], id: `session-${id}` }));
    const html = renderToStaticMarkup(createElement(SessionCalendar, { summaryOnly: true, sessions: concurrent, month: '2026-09', onMonthChange: () => {}, selectedDate: '2026-09-01', onSelectDate: () => {}, locale: 'en', titleForSession: (session) => `Class ${session.id}` }));
    expect(html).toContain('data-summary-only="true"');
    expect(html).toContain('70 sessions');
    expect(html).toContain('calendar-date-count');
    expect(html).not.toContain('calendar-day-sessions');
    expect(html).not.toContain('calendar-mobile-agenda');
    expect(html).not.toContain('Class session-69');
  });
  it('hides stale numeric day badges while their accessible count is unavailable', () => {
    const html = renderToStaticMarkup(createElement(SessionCalendar, { summaryOnly: true, sessions: [rows[0]], month: '2026-09', onMonthChange: () => {}, locale: 'en', titleForSession: () => 'Known class', unavailableText: 'Operations are unavailable' }));
    expect(html).toContain('Operations are unavailable');
    expect(html).not.toContain('calendar-date-count');
    expect(html).not.toContain('1 sessions');
  });
  it('counts overnight sessions on both overlapping days while excluding exact-midnight adjacent dates', () => {
    const meetings = [
      { ...rows[0], id: 'from-august', starts_at: '2026-08-31T16:00:00Z', ends_at: '2026-08-31T18:00:00Z' },
      { ...rows[0], id: 'ends-before-month', starts_at: '2026-08-31T15:00:00Z', ends_at: '2026-08-31T17:00:00Z' },
      { ...rows[0], id: 'overnight', starts_at: '2026-09-01T16:00:00Z', ends_at: '2026-09-01T18:00:00Z' },
      { ...rows[0], id: 'ends-at-midnight', starts_at: '2026-09-01T15:00:00Z', ends_at: '2026-09-01T17:00:00Z' },
      { ...rows[0], id: 'to-october', starts_at: '2026-09-30T16:00:00Z', ends_at: '2026-09-30T18:00:00Z' },
      { ...rows[0], id: 'starts-after-month', starts_at: '2026-09-30T17:00:00Z', ends_at: '2026-09-30T18:00:00Z' },
    ];
    const september = groupSessionsByDay(meetings, '2026-09');
    expect(september.get('2026-09-01')?.map((session) => session.id)).toEqual(['from-august', 'ends-at-midnight', 'overnight']);
    expect(september.get('2026-09-02')?.map((session) => session.id)).toEqual(['overnight']);
    expect(september.get('2026-09-30')?.map((session) => session.id)).toEqual(['to-october']);
    expect([...september.keys()].every((key) => key.startsWith('2026-09-'))).toBe(true);
    expect(groupSessionsByDay(meetings, '2026-10').get('2026-10-01')?.map((session) => session.id)).toEqual(['to-october', 'starts-after-month']);
  });
  it('deduplicates IDs and orders actual instants across differing timezone offsets', () => {
    const first = { ...rows[0], id: 'first', starts_at: '2026-09-01T02:00:00Z', ends_at: '2026-09-01T03:00:00Z' };
    const second = { ...rows[0], id: 'second', starts_at: '2026-09-01T10:00:00+07:00', ends_at: '2026-09-01T11:00:00+07:00' };
    expect(groupSessionsByDay([second, first, first], '2026-09').get('2026-09-01')?.map((session) => session.id)).toEqual(['first', 'second']);
  });
});
describe('changing a session (move-then-report)', () => {
  const now = Date.parse('2026-10-08T05:00:00Z');
  const past = { id: 'past', status: 'scheduled', starts_at: '2026-10-07T10:00:00Z' };
  const future = { id: 'future', status: 'scheduled', starts_at: '2026-10-09T10:00:00Z' };
  it('keeps a future scheduled session changeable before the report check answers', () => {
    expect(canChangeSession(future, now, undefined)).toBe(true);
  });
  it('lets an admin move a past session to the real time while no report is submitted', () => {
    expect(canChangeSession(past, now, null)).toBe(true);
  });
  it('waits for the report check on a past session and refuses one with a report', () => {
    expect(canChangeSession(past, now, undefined)).toBe(false);
    expect(canChangeSession(past, now, 'submitted')).toBe(false);
    expect(canChangeSession(past, now, 'approved')).toBe(false);
  });
  it('never offers a cancelled session', () => {
    expect(canChangeSession({ ...future, status: 'cancelled' }, now, null)).toBe(false);
    expect(canChangeSession({ ...past, status: 'cancelled' }, now, null)).toBe(false);
  });
  it('closes the panel on a known report even for a future session (a device clock behind the server)', () => {
    expect(canChangeSession(future, now, 'submitted')).toBe(false);
    expect(canChangeSession(future, now, 'approved')).toBe(false);
  });
  it('counts the report check only when it is fresh (Claude 03:13 e92ae0a P3 #1, #4)', () => {
    expect(freshReport({ isSuccess: true, isFetching: false, data: null })).toBeNull();
    expect(freshReport({ isSuccess: true, isFetching: false, data: 'submitted' })).toBe('submitted');
    expect(freshReport({ isSuccess: true, isFetching: true, data: null })).toBeUndefined();
    expect(freshReport({ isSuccess: false, isFetching: false, data: undefined })).toBeUndefined();
    expect(canChangeSession(past, now, freshReport({ isSuccess: true, isFetching: true, data: null }))).toBe(false);
  });
  it('names why the edit tools are hidden; a cancelled meeting never waits for its (unread) report (r2.7 #3)', () => {
    expect(editLockedReason({ ...past, status: 'cancelled' }, now, undefined)).toBe('cancelled');
    expect(editLockedReason({ ...future, status: 'cancelled' }, now, undefined)).toBe('cancelled');
    expect(editLockedReason(past, now, undefined)).toBeUndefined();
    expect(editLockedReason(past, now, 'submitted')).toBe('report');
    expect(editLockedReason(future, now, 'approved')).toBe('report');
    expect(editLockedReason(past, now, null)).toBeNull();
    expect(editLockedReason(future, now, null)).toBeNull();
  });
  it('lets the type change until the report is approved, and waits for a fresh check (R-T)', () => {
    expect(canChangeSessionType(past, null)).toBe(true);
    expect(canChangeSessionType(past, 'submitted')).toBe(true);
    expect(canChangeSessionType(past, 'approved')).toBe(false);
    expect(canChangeSessionType(past, undefined)).toBe(false);
    expect(canChangeSessionType({ ...future, status: 'cancelled' }, null)).toBe(false);
    const fallback = () => 'fallback';
    for (const copy of [calendarEn, calendarTh]) {
      expect(typeErrorText({ code: '42501', message: 'Session has an approved log' }, copy, fallback)).toBe(copy.typeApproved);
      expect(typeErrorText({ message: 'Pay period is locked' }, copy, fallback)).toBe(copy.typeLocked);
      expect(typeErrorText({ code: '42501', message: 'Session unavailable' }, copy, fallback)).toBe(copy.sessionChanged);
      expect(typeErrorText({ code: '55000', message: 'Charged meeting cannot change to or from a make-up' }, copy, fallback)).toBe(copy.typeCharged);
      expect(copy.typeCharged).not.toBe('');
      expect(typeErrorText({ code: '55000', message: 'Charged round: meeting cannot change to or from a make-up or catch-up' }, copy, fallback))
        .toBe(copy.typeRoundCharged);
      expect(copy.typeRoundCharged).not.toBe(copy.typeCharged);
      expect(typeErrorText({ code: '22023', message: 'Invalid session type' }, copy, fallback)).toBe('fallback');
      // Cards 3a/4c: the neutral fee-record lock, worded without the decision; nothing was saved.
      expect(typeErrorText({ code: '55000', message: 'Locked by a fee record. Ask a finance admin.' }, copy, fallback)).toBe(copy.typeFeeLocked);
      expect(copy.typeFeeLocked).toMatch(copy === calendarEn ? /Ask a finance admin\. Nothing was saved\.$/ : /ระบบยังไม่ได้บันทึก$/);
    }
    // A copy without the key leaves the lock to the general message.
    const older = { ...calendarEn, typeFeeLocked: undefined };
    expect(typeErrorText({ message: 'Locked by a fee record. Ask a finance admin.' }, older, fallback)).toBe('fallback');
  });
  it('words the change refusals for a move, in both languages (P3 #2)', () => {
    const fallback = () => 'fallback';
    for (const copy of [calendarEn, calendarTh]) {
      expect(moveErrorText({ code: '42501', message: 'Session has a submitted log' }, copy, fallback)).toBe(copy.moveReportChanged);
      expect(moveErrorText({ code: '22023', message: 'Teacher unavailable' }, copy, fallback)).toBe(copy.moveTeacherUnavailable);
      expect(moveErrorText({ code: '22023', message: 'Room unavailable' }, copy, fallback)).toBe(copy.moveRoomUnavailable);
      expect(moveErrorText({ message: 'Pay period is locked' }, copy, fallback)).toBe(copy.moveLocked);
      expect(moveErrorText({ code: '22023', message: 'Meeting before cutover' }, copy, fallback)).toBe(copy.moveBeforeCutover);
      expect(moveErrorText({ code: '42501', message: 'Session unavailable' }, copy, fallback)).toBe(copy.sessionChanged);
      expect(moveErrorText({ code: '23P01', message: 'conflicting key value' }, copy, fallback)).toBe('fallback');
      expect(moveErrorText({ message: 'toString' }, copy, fallback)).toBe('fallback');
    }
  });
});

describe('cutoverInputMin (Claude 30 Sep 05:07 P3)', () => {
  it('gives the cutover line as the minimum only once Starts is changed, and nothing without a readable line', () => {
    const line = '2026-10-05T17:00:00Z';   // Tue 6 Oct 00:00 in Bangkok
    expect(bangkokInput(line)).toBe('2026-10-06T00:00');
    expect(cutoverInputMin(line, '2026-10-01T10:00', null)).toBeUndefined();
    expect(cutoverInputMin(line, '2026-10-01T10:00', '2026-10-01T10:00')).toBeUndefined();
    expect(cutoverInputMin(line, '2026-10-01T10:00', '2026-10-02T10:00')).toBe('2026-10-06T00:00');
    for (const unread of [undefined, null, '', 'not a date', 42]) expect(cutoverInputMin(unread, '2026-10-01T10:00', '2026-10-02T10:00')).toBeUndefined();
  });
});

describe('R-M: a teacher moves their own meeting (MIGRATION_PLAN 7.4)', () => {
  const mine = { id: 's1', status: 'scheduled', teacher_id: 't1', starts_at: '2026-10-08T03:00:00Z', ends_at: '2026-10-08T04:30:00Z' };
  it('offers the move only on the teacher\'s own scheduled meeting with no submitted or approved report', () => {
    expect(canMoveMySession(mine, 't1', null)).toBe(true);
    for (const report of ['submitted', 'approved', undefined] as const) expect(canMoveMySession(mine, 't1', report), String(report)).toBe(false);
    expect(canMoveMySession(mine, 't2', null)).toBe(false);
    expect(canMoveMySession(mine, undefined, null)).toBe(false);
    expect(canMoveMySession({ ...mine, status: 'cancelled' }, 't1', null)).toBe(false);
    expect(canMoveMySession({ ...mine, unscheduled: true }, 't1', null)).toBe(false);
  });
  it('keeps Starts within 7 days of the start, and not before the cutover line when it is known', () => {
    expect(moveMineRange(mine.starts_at, undefined)).toEqual({ min: '2026-10-01T10:00', max: '2026-10-15T10:00' });
    expect(moveMineRange(mine.starts_at, '2026-10-05T17:00:00Z')).toEqual({ min: '2026-10-06T00:00', max: '2026-10-15T10:00' });
    expect(moveMineRange(mine.starts_at, 'not a date')).toEqual({ min: '2026-10-01T10:00', max: '2026-10-15T10:00' });
  });
  it('sends the meeting and the new start only, never a length (Claude 07:10 P2 #1)', () => {
    const form = new Map<string, unknown>([['start', '2026-10-09T17:00'], ['minutes', '480']]);
    expect(moveMineArgs('s1', form)).toEqual({ p_session: 's1', p_starts_at: '2026-10-09T10:00:00.000Z' });
  });
  it("shows the own teacher the panel, the report check, or its Retry, never nothing (Claude 07:10 web P3)", () => {
    const done = (data: 'submitted' | 'approved' | null) => ({ isSuccess: true, isFetching: false, isError: false, data });
    const loading = { isSuccess: false, isFetching: true, isError: false, data: undefined };
    const failed = { isSuccess: false, isFetching: false, isError: true, data: undefined };
    const who = (userId: string | undefined, over: Partial<{ admin: boolean; unavailable: boolean; classStatus: unknown }> = {}) =>
      ({ userId, admin: false, unavailable: false, classStatus: 'active', ...over });
    expect(moveMinePanel(mine, who('t1'), done(null))).toBe('move');
    expect(moveMinePanel(mine, who('t1', { classStatus: 'paused' }), done(null))).toBe('move');
    expect(moveMinePanel(mine, who('t1'), loading)).toBe('checking');
    expect(moveMinePanel(mine, who('t1'), { ...done(null), isFetching: true })).toBe('checking');
    expect(moveMinePanel(mine, who('t1'), failed)).toBe('retry');
    expect(moveMinePanel(mine, who('t1'), { ...failed, isFetching: true })).toBe('checking');
    for (const report of ['submitted', 'approved'] as const) expect(moveMinePanel(mine, who('t1'), done(report)), report).toBeNull();
    for (const [session, user] of [[mine, 't2'], [mine, undefined], [{ ...mine, status: 'cancelled' }, 't1'], [{ ...mine, unscheduled: true }, 't1']] as const)
      for (const check of [done(null), loading, failed]) expect(moveMinePanel(session, who(user), check)).toBeNull();
    // The dialog's choice (Claude 08:22 P3): no panel for an admin, while the meeting cannot be read, or for a class that
    // is neither active nor paused (move_my_session refuses it).
    for (const over of [{ admin: true }, { unavailable: true }, { classStatus: 'archived' }, { classStatus: undefined }])
      for (const check of [done(null), loading, failed]) expect(moveMinePanel(mine, who('t1', over), check), JSON.stringify(over)).toBeNull();
  });
  it("words a sent report in the teacher's terms, and the rest as the admin's move wording (Claude 08:22 P3)", () => {
    const copy = { moveReportChanged: 'a', moveTeacherUnavailable: 'b', moveRoomUnavailable: 'c', moveLocked: 'd', moveBeforeCutover: 'e', sessionChanged: 'f',
      moveTooFar: 'g', moveInvalid: 'h', moveMineReportSent: 'sent' };
    expect(moveMineErrorText({ code: '42501', message: 'Session has a submitted log' }, copy, () => 'x')).toBe('sent');
    expect(moveMineErrorText({ code: '22023', message: 'Move too far' }, copy, () => 'x')).toBe('g');
    expect(moveMineErrorText({ code: '23P01' }, copy, () => 'x')).toBe('x');
  });
  it("pins the dialog's copy choices in both languages: no panel for an admin, the teacher's own check error and sent-report words (Claude 09:59 P3 #7)", () => {
    const done = { isSuccess: true, isFetching: false, isError: false, data: null };
    const failed = { isSuccess: false, isFetching: false, isError: true, data: undefined };
    const who = (admin: boolean) => ({ userId: 't1', admin, unavailable: false, classStatus: 'active' });
    // An admin has 'Change this session' instead, even on a meeting they teach themselves.
    for (const check of [done, failed]) expect(moveMinePanel(mine, who(true), check)).toBeNull();
    expect(moveMinePanel(mine, who(false), failed)).toBe('retry');
    const sent = { code: '42501', message: 'Session has a submitted log' };
    for (const [copy, checkError, reportSent] of [
      [calendarEn, 'Could not check its reports. Try again before moving it.',
        'The report for this meeting has been sent, so it cannot be moved. Ask an admin to return it first. Nothing was saved.'],
      [calendarTh, 'ตรวจสอบรายงานไม่ได้ โปรดลองอีกครั้งก่อนย้ายคาบเรียน',
        'รายงานของคาบนี้ส่งไปแล้ว จึงย้ายไม่ได้ ขอให้ผู้ดูแลส่งรายงานกลับมาก่อน ระบบยังไม่ได้บันทึก'],
    ] as const) {
      // The teacher's Retry speaks of moving, never of the cancel panel's 'before cancelling'.
      expect(copy.moveMineCheckError).toBe(checkError);
      expect(copy.moveMineCheckError).not.toBe(copy.reportCheckError);
      // A sent report is the admin's to return: the teacher's words, while the admin's move keeps 'submitted meanwhile'.
      expect(moveMineErrorText(sent, copy, () => 'x')).toBe(reportSent);
      expect(moveErrorText(sent, copy, () => 'x')).toBe(copy.moveReportChanged);
      expect(copy.moveReportChanged).not.toBe(reportSent);
    }
  });
  it("words move_my_session's own refusals", () => {
    const copy = { moveReportChanged: 'a', moveTeacherUnavailable: 'b', moveRoomUnavailable: 'c', moveLocked: 'd', moveBeforeCutover: 'e', sessionChanged: 'f',
      moveTooFar: 'g', moveInvalid: 'h' };
    expect(moveErrorText({ code: '22023', message: 'Move too far' }, copy, () => 'x')).toBe('g');
    expect(moveErrorText({ code: '22023', message: 'Invalid move' }, copy, () => 'x')).toBe('h');
    expect(moveErrorText({ code: '23P01' }, copy, () => 'x')).toBe('x');
  });
});

describe("R-T wiring (Claude 06:21 web #5, #6)", () => {
  it('sends the meeting, its kind and its pay kind in their own places', () => {
    const form = new Map<string, string>([['kind', 'intro'], ['payKind', 'IL']]);
    expect(sessionTypeArgs('s1', form)).toEqual({ p_session: 's1', p_kind: 'intro', p_pay_kind: 'IL' });
  });
  it('words the IL refusal, and keeps the other refusals', () => {
    const copy = { typeApproved: 'a', typeLocked: 'b', sessionChanged: 'c', typeIlMinutes: 'd', typeCharged: 'e', typeRoundCharged: 'f' };
    expect(typeErrorText({ code: '22023', message: 'IL needs 60 minutes' }, copy, () => 'x')).toBe('d');
    expect(typeErrorText({ code: '55000', message: 'Charged meeting cannot change to or from a make-up' }, copy, () => 'x')).toBe('e');
    expect(typeErrorText({ code: '55000', message: 'Charged round: meeting cannot change to or from a make-up or catch-up' }, copy, () => 'x')).toBe('f');
    expect(typeErrorText({ code: '42501', message: 'Session has an approved log' }, copy, () => 'x')).toBe('a');
    expect(typeErrorText({ code: '23P01' }, copy, () => 'x')).toBe('x');
  });
});

describe('Y2: Filters close on Escape from anywhere', () => {
  const body = {} as Element, other = {} as Element;
  const doc = (activeElement: Element | null, modal = false) => ({ activeElement, body, querySelector: () => (modal ? other : null) }) as never;
  const key = (k: string, defaultPrevented = false) => ({ key: k, defaultPrevented });
  it('closes and returns focus to Filters when focus is nowhere', () => {
    expect(filtersEscape(key('Escape'), doc(body))).toBe('close-focus');
    expect(filtersEscape(key('Escape'), doc(null))).toBe('close-focus');
  });
  it('closes but keeps focus where the user is', () => expect(filtersEscape(key('Escape'), doc(other))).toBe('close'));
  it('leaves Escape to an open dialog, a control that used it, and other keys', () => {
    expect(filtersEscape(key('Escape'), doc(other, true))).toBe('keep');
    expect(filtersEscape(key('Escape', true), doc(body))).toBe('keep');
    expect(filtersEscape(key('Enter'), doc(body))).toBe('keep');
  });
});
