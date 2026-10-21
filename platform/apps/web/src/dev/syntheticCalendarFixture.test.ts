import { describe, expect, it } from 'vitest';
import { buildPeriodBoard } from '../features/operations/admin-v2/periodBoardModel';
import { syntheticCalendarInput, syntheticCoverage, syntheticSelectedDay, syntheticWorkload, ROOM_SPECS } from './syntheticCalendarFixture';

const workload = (day: number, branch = '') => syntheticWorkload(syntheticSelectedDay(syntheticCalendarInput(`2027-03-${String(day).padStart(2, '0')}`), branch));
describe('invented calendar semantics', () => {
  it('declares exactly seven complete Bangkok days and no availability outside them', () => {
    const input = syntheticCalendarInput();
    const board = buildPeriodBoard(input, { view: 'month', coverage: syntheticCoverage, allSessions: input.sessions });
    expect(board.days.filter(day => day.available).map(day => day.date)).toEqual(Array.from({ length: 7 }, (_, i) => `2027-03-${String(i + 7).padStart(2, '0')}`));
    expect(workload(6)).toEqual({ level: 'unknown', scheduled: null, cancelled: null, overlap: null, missingTeacher: null });
    expect(workload(14).level).toBe('unknown');
    const partial = buildPeriodBoard(input, { view: 'week', coverage: { ...syntheticCoverage, from: '2027-03-07T00:00:01+07:00' } });
    expect(partial.days.find(day => day.date === '2027-03-07')?.available).toBe(false);
  });
  it.each([[7, 'free', 0], [8, 'quiet', 1], [9, 'busy', 4], [10, 'veryBusy', 8]] as const)('labels day %s by explicit demo volume', (day, level, scheduled) => {
    expect(workload(day)).toMatchObject({ level, scheduled, overlap: 0, missingTeacher: 0 });
  });
  it.each([[0, 'free'], [1, 'quiet'], [2, 'quiet'], [3, 'busy'], [5, 'busy'], [6, 'veryBusy']] as const)('honours the %s-meeting threshold', (count, level) => {
    const day = syntheticSelectedDay(syntheticCalendarInput('2027-03-10'));
    expect(syntheticWorkload({ ...day, agenda: day.agenda.slice(0, count) }).level).toBe(level);
  });
  it('keeps staffing review separate from volume and retains cross-branch context', () => {
    // Day 11 is the full 18-room 95-booking schedule (88 scheduled, 7 cancelled, 1 overlap, 1 cover gap)
    expect(workload(11)).toMatchObject({ level: 'veryBusy', scheduled: 88, cancelled: 7, overlap: 1, missingTeacher: 1 });
    // Ekkamai retains the teacher overlap (EK1/EK2) and cover gap (EK3)
    expect(workload(11, 'branch:ekkamai')).toMatchObject({ level: 'veryBusy', overlap: 1, missingTeacher: 1 });
    // Day 12 has 1 scheduled meeting in Samyan with missing teacher
    expect(workload(12)).toMatchObject({ level: 'quiet', scheduled: 1, overlap: 0, missingTeacher: 1 });
    expect(workload(12, 'branch:pinklao')).toMatchObject({ level: 'free', scheduled: 0, missingTeacher: 0 });
  });
  it('excludes cancelled meetings from workload and missing-teacher warnings', () => {
    expect(workload(13)).toEqual({ level: 'free', scheduled: 0, cancelled: 1, overlap: 0, missingTeacher: 0 });
  });
  it('implements all 18 rooms and full multi-branch distribution', () => {
    const input = syntheticCalendarInput();
    expect(input.rooms.length).toBe(18);
    expect(input.rooms.map(r => r.name)).toEqual(ROOM_SPECS.map(s => s.name));
    const branches = new Set(input.rooms.map(r => r.branch));
    expect(branches).toEqual(new Set(['Ekkamai', 'Online', 'Pinklao', 'Samyan']));
  });
  it('uses explicit session statuses and deterministic locale-independent data, never class status', () => {
    const en = syntheticCalendarInput(), th = syntheticCalendarInput(en.selectedDate, 'th');
    expect(en.sessions).toEqual(th.sessions);
    expect(new Set(en.sessions.map(row => row.status))).toEqual(new Set(['scheduled', 'cancelled']));
    expect(en.classes.every(row => !('status' in row))).toBe(true);
    expect(new Set(en.sessions.map(row => row.id)).size).toBe(en.sessions.length);
    expect(en.sessions.every(row => row.starts_at.endsWith('+07:00') && Date.parse(row.starts_at) >= Date.parse(syntheticCoverage.from) && Date.parse(row.ends_at) <= Date.parse(syntheticCoverage.to))).toBe(true);
    expect(th.classes[0].course_name).not.toBe(en.classes[0].course_name);
    expect(th.profiles[0].display_name).not.toBe(en.profiles[0].display_name);
  });
});
