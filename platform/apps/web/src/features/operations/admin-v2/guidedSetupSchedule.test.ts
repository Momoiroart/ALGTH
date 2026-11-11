import { describe, expect, it } from 'vitest';
import {
  calculateEstimatedPay,
  defaultGuidedSetupSchedule,
  generateSetupDates,
  generateSetupMeetings,
  setupAvailability,
  setupDateGroups,
  type SetupRoomUse,
} from './guidedSetupScheduleModel';
const value = { time: '10:00', minutes: 90, roomId: 'r1' };
const use: SetupRoomUse = { id: 's1', room_id: 'r1', teacher_id: 't1', starts_at: '2026-10-20T03:00:00Z', ends_at: '2026-10-20T04:30:00Z', status: 'scheduled' };
describe('guided setup dates', () => {
  it('uses Bangkok today at UTC midnight boundary', () => expect(defaultGuidedSetupSchedule(new Date('2026-10-19T18:00:00Z')).startDate).toBe('2026-10-20'));
  it('counts rolling weeks and duplicate weekdays only once across a year', () => expect(generateSetupDates({ startDate: '2026-12-31', weekdays: [4, 0, 4], weeks: 2 })).toEqual(['2026-12-31', '2027-01-03', '2027-01-07', '2027-01-10']));
  it('supports single specific date class / workshop', () => {
    expect(generateSetupDates({ mode: 'single', startDate: '2026-11-15', weekdays: [0], weeks: 1 })).toEqual(['2026-11-15']);
  });
  it('supports intensive multi-session camp for consecutive days', () => {
    const dates = generateSetupDates({ mode: 'intensive', startDate: '2026-12-01', intensiveDays: 5, weekdays: [], weeks: 1 });
    expect(dates).toEqual(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05']);
  });
  it('generates 2 sessions per day for 5 days as intensive camp', () => {
    const meetings = generateSetupMeetings({
      mode: 'intensive',
      startDate: '2026-12-01',
      intensiveDays: 5,
      sessionsPerDay: 2,
      time: '10:00',
      secondTime: '13:30',
      minutes: 90,
      roomId: 'room-a',
      weekdays: [],
      weeks: 1,
    }, 'teacher-01');
    expect(meetings).toHaveLength(10);
    expect(meetings[0]).toEqual({ day: '2026-12-01', time: '10:00', minutes: 90, teacher: 'teacher-01', room: 'room-a' });
    expect(meetings[1]).toEqual({ day: '2026-12-01', time: '13:30', minutes: 90, teacher: 'teacher-01', room: 'room-a' });
    expect(meetings[8]).toEqual({ day: '2026-12-05', time: '10:00', minutes: 90, teacher: 'teacher-01', room: 'room-a' });
    expect(meetings[9]).toEqual({ day: '2026-12-05', time: '13:30', minutes: 90, teacher: 'teacher-01', room: 'room-a' });
  });
  it('calculates estimated pay strictly from confirmed SalaryRevision rules', () => {
    const rates = [
      { id: 'r1', confirmed_at: '2026-09-01T00:00:00Z', valid_from: '2026-09-01', amount: 450, per_minutes: 60 },
      { id: 'r2', confirmed_at: null, valid_from: '2026-09-01', amount: 999, per_minutes: 60 }, // unconfirmed
    ];
    const estimate = calculateEstimatedPay(rates, 10, 90, '2026-12-01');
    expect(estimate).toEqual({ amount: 450, perMinutes: 60, total: 6750, confirmed: true });
  });
  it('rejects invalid dates and out of bounds weeks', () => {
    for (const startDate of ['2026-02-30', '', 'no-date']) expect(generateSetupDates({ startDate, weekdays: [1], weeks: 4 })).toEqual([]);
    for (const weeks of [0, -1, 53, 1.5]) expect(generateSetupDates({ startDate: '2026-10-20', weekdays: [1], weeks })).toEqual([]);
  });
  it('groups a full year into RPC-safe windows without dropping dates', () => {
    const dates = generateSetupDates({ startDate: '2026-10-20', weekdays: [0, 1, 2, 3, 4, 5, 6], weeks: 52 });
    const groups = setupDateGroups(dates);
    expect(groups.flat()).toEqual(dates); expect(groups.every(group => group.length <= 28)).toBe(true); expect(dates).toHaveLength(364);
  });
});
describe('guided setup availability', () => {
  it('never marks missing/loading/failed reads free', () => {
    expect(setupAvailability(undefined, '2026-10-20', value, 't1', true).state).toBe('checking');
    expect(setupAvailability([], '2026-10-20', value, 't1', false).state).toBe('checking');
    expect(setupAvailability([], '2026-10-20', value, 't1', false, true).state).toBe('unavailable');
  });
  it('detects a teacher clash independently of a free room', () => {
    const result = setupAvailability([use], '2026-10-20', { ...value, roomId: 'r2' }, 't1', true);
    expect(result.teacher).toBe('clash'); expect(result.state).toBe('clash'); expect(result.busyRoomIds.has('r2')).toBe(false);
  });
  it('does not invent teacher coverage for missing teacher fields', () => {
    const { teacher_id: _, ...oldUse } = use;
    expect(setupAvailability([oldUse], '2026-10-20', value, 't1', true).teacher).toBe('checking');
  });
  it('cancelled meetings and adjacent endpoints do not block', () => {
    expect(setupAvailability([{ ...use, status: 'cancelled' }], '2026-10-20', value, 't1', true).state).toBe('clear');
    expect(setupAvailability([use], '2026-10-20', { ...value, time: '11:30' }, 't1', true).state).toBe('clear');
    expect(setupAvailability([use], '2026-10-20', { ...value, time: '08:30' }, 't1', true).state).toBe('clear');
  });
  it('requires a teacher choice and valid time', () => {
    expect(setupAvailability([], '2026-10-20', value, '', true).state).toBe('checking');
    expect(setupAvailability([], '2026-10-20', { ...value, time: '' }, 't1', true).state).toBe('checking');
  });
});
