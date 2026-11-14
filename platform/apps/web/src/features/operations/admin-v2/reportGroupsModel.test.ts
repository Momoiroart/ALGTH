import { describe, expect, it } from 'vitest';
import type { OpsData } from '../useOps';
import { adminReportGroups, daysSince, fixDaysLeft, inReportFilter, missingByTeacher, shiftPeriod, teacherRowCounts } from './reportGroupsModel';
import { logPageEn, logPageTh } from './log-audit.i18n';

const now = Date.parse('2026-10-26T12:00:00Z');
const meeting = (id: string, teacher: string, day: string, status = 'scheduled') => ({ id, class_id: `class-${id}`, teacher_id: teacher, status, starts_at: `${day}T09:00:00+07:00` });
const report = (session: string, author: string, status: string, review_reason: string | null = null) => ({ id: `log-${session}`, session_id: session, author_id: author, status, review_reason });
const data = {
  sessions: [
    meeting('none', 't1', '2026-10-21'), meeting('draft', 't1', '2026-10-20'), meeting('sent', 't1', '2026-10-19'), meeting('later', 't1', '2026-10-30'),
    meeting('gone', 't1', '2026-10-18', 'cancelled'), meeting('back', 't2', '2026-10-17'), meeting('back-draft', 't2', '2026-10-16'), meeting('other', 't2', '2026-10-22'),
  ],
  teaching_logs: [
    report('draft', 't1', 'draft'), report('sent', 't1', 'submitted'), report('gone', 't1', 'rejected', 'Synthetic old reason'),
    report('back', 't2', 'rejected', 'Synthetic fix'), report('back-draft', 't2', 'draft', 'Synthetic fix'), report('other', 'someone-else', 'submitted'),
  ],
} as unknown as OpsData;

describe('admin Reports groups (step 1)', () => {
  it('counts a started meeting with no report beyond a plain draft as not written, and a returned report as sent back', () => {
    const { back, missing } = adminReportGroups(data, now);
    expect(missing.map(s => s.id).sort()).toEqual(['draft', 'none', 'other']);
    expect(back.map(l => l.session_id)).toEqual(['back', 'back-draft']);
  });

  it('keeps one row per teacher, oldest meeting first, oldest gap first', () => {
    const rows = missingByTeacher(adminReportGroups(data, now).missing);
    expect(rows.map(r => [r.teacherId, r.sessions.map(s => s.id)])).toEqual([['t1', ['draft', 'none']], ['t2', ['other']]]);
  });

  it('gives each teacher the number of rows the list shows: waiting reports listed, one not-written row, sent back (G9 minor 3)', () => {
    const { back, missing } = adminReportGroups(data, now);
    const waiting = [report('sent', 't1', 'submitted'), report('extra', 't3', 'submitted')] as never[];
    // t1: 1 waiting + 1 row for 2 unwritten meetings (the old number was 3, one per meeting). t2: 1 row + 2 sent back.
    expect(Object.fromEntries(teacherRowCounts(waiting, () => true, missing, back))).toEqual({ t1: 2, t2: 3, t3: 1 });
    // A group that lists none of t3's reports leaves t3's button at 0; not written and sent back do not follow the group.
    expect(Object.fromEntries(teacherRowCounts(waiting, l => l.author_id === 't1', missing, back))).toEqual({ t1: 2, t2: 3, t3: 0 });
    expect(Object.fromEntries(teacherRowCounts(waiting, () => false, missing, back))).toEqual({ t1: 1, t2: 3, t3: 0 });
    expect([...teacherRowCounts([], () => true, [], [])]).toEqual([]);
  });

  it('moves between pay periods across month ends', () => {
    expect(shiftPeriod({ start: '2026-10-16', end: '2026-10-31' }, -1)).toEqual({ start: '2026-10-01', end: '2026-10-15' });
    expect(shiftPeriod({ start: '2026-10-01', end: '2026-10-15' }, -1)).toEqual({ start: '2026-09-16', end: '2026-09-30' });
    expect(shiftPeriod({ start: '2026-10-16', end: '2026-10-31' }, 1)).toEqual({ start: '2026-11-01', end: '2026-11-15' });
  });

  it('filters by the Bangkok day and the teacher', () => {
    const first = { period: { start: '2026-10-01', end: '2026-10-15' } };
    expect(inReportFilter(first, 't1', '2026-10-15T16:00:00Z')).toBe(true);
    expect(inReportFilter(first, 't1', '2026-10-15T17:00:00Z')).toBe(false);
    expect(inReportFilter({ teacherId: 't2' }, 't1', '2026-10-10T03:00:00Z')).toBe(false);
    expect(inReportFilter({}, 't1', undefined)).toBe(true);
  });

  it('says how long ago a report was sent back', () => {
    expect(daysSince('2026-10-26T01:00:00Z', now)).toBe(0);
    expect(daysSince('2026-10-23T11:00:00Z', now)).toBe(3);
    expect(daysSince(null, now)).toBeNull();
  });

  it('counts a leaver\'s 3 days to fix from the last day, in Bangkok days (Q-STEP1-1)', () => {
    expect(fixDaysLeft('2026-10-26', now)).toBe(3);
    expect(fixDaysLeft('2026-10-23', now)).toBe(0);
    expect(fixDaysLeft('2026-10-22', now)).toBe(-1);
    expect(fixDaysLeft('2026-10-27', now)).toBeNull();
    // 26 Oct 18:00 UTC is already 27 Oct in Bangkok.
    expect(fixDaysLeft('2026-10-24', Date.parse('2026-10-26T18:00:00Z'))).toBe(0);
    expect(fixDaysLeft(null, now)).toBeNull();
    expect([fixDaysLeft('2026-10-25', now), fixDaysLeft('2026-10-24', now)]).toEqual([2, 1]);
  });

  it('words each countdown day in EN and TH, and the admin\'s own line once the time is over (Relief 10:21 minor 5)', () => {
    expect([3, 1, 0, -1].map(logPageEn.fixLeft)).toEqual(['3 days left to fix', '1 day left to fix', 'Last day to fix: today', 'Time to fix is over. The school owner settles this report.']);
    expect([3, 1, 0, -1].map(logPageTh.fixLeft)).toEqual(['เหลือเวลาแก้อีก 3 วัน', 'เหลือเวลาแก้อีก 1 วัน', 'วันนี้เป็นวันสุดท้ายที่แก้ได้', 'หมดเวลาแก้แล้ว เจ้าของโรงเรียนจะจัดการรายงานนี้เอง']);
    expect([logPageEn.fixOverAdmin, logPageTh.fixOverAdmin]).toEqual(['Time to fix is over. Pause the account and tell the Owner.', 'หมดเวลาแก้แล้ว ให้พักบัญชีนี้และแจ้งเจ้าของโรงเรียน']);
  });
});
