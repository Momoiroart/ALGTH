import { expect, it } from 'vitest';
import { buildToday, type TodayInput } from './todayModel';

const date = '2026-10-22';
const at = (time: string) => `${date}T${time}:00+07:00`;
const meeting = (id: string, start: string, end: string, extra: Record<string, unknown> = {}) =>
  ({ id, class_id: 'c1', room_id: 'r1', teacher_id: 't1', status: 'scheduled', starts_at: at(start), ends_at: at(end), ...extra });
const base: Omit<TodayInput, 'sessions' | 'now'> = {
  date, locale: 'en',
  classes: [{ id: 'c1', class_code: 'ALG-1', status: 'active' }, { id: 'c2', class_code: 'ALG-2', status: 'active' }],
  rooms: [{ id: 'r1', name: 'SY1', branch: 'Samyan', active: true }, { id: 'r2', name: 'PK1', branch: 'Pinklao', active: true }],
  profiles: [{ id: 't1', display_name: 'Demo Teacher', status: 'active' }, { id: 't2', display_name: 'Spare Teacher', status: 'active' }],
  user_roles: [{ user_id: 't1', role: 'teacher' }, { user_id: 't2', role: 'teacher' }],
};
const build = (sessions: Record<string, unknown>[], now = Date.parse(at('09:00'))) => buildToday({ ...base, sessions, now });

it('is all clear when the day has no clashes or missing teachers', () => {
  const today = build([meeting('a', '10:00', '11:00'), meeting('b', '11:00', '12:00', { room_id: 'r2', class_id: 'c2' })]);
  expect(today.issues).toEqual([]);
  expect(today.classes).toBe(2);
  expect(today.teachers).toBe(1);
  expect(today.next.map(e => e.session.id)).toEqual(['a', 'b']);
});

it('reports a teacher clash and a room clash once each, earliest first', () => {
  const today = build([
    meeting('a', '10:00', '11:00'),
    meeting('b', '10:30', '11:30', { room_id: 'r2', class_id: 'c2' }),
    meeting('c', '09:30', '10:15', { teacher_id: 't2', class_id: 'c2' }),
  ]);
  expect(today.issues.map(i => i.kind)).toEqual(['room', 'clash']);
  expect(today.issues[1].entries.map(e => e.session.id)).toEqual(['a', 'b']);
  expect(today.workload.switch.count).toBe(1);
  expect([...today.flagged].sort()).toEqual(['a', 'b', 'c']);
});

it('counts a class without a teacher and the free teachers who fit it', () => {
  const today = build([meeting('a', '10:00', '11:00'), meeting('b', '10:00', '11:00', { teacher_id: null, room_id: 'r2', class_id: 'c2' })]);
  expect(today.issues).toHaveLength(1);
  expect(today.issues[0]).toMatchObject({ kind: 'cover', free: 1 });
});

it('ignores cancelled meetings and other days', () => {
  const today = build([meeting('a', '10:00', '11:00', { status: 'cancelled' }), meeting('b', '10:00', '11:00', {
    starts_at: '2026-10-23T10:00:00+07:00', ends_at: '2026-10-23T11:00:00+07:00' })]);
  expect(today.classes).toBe(0);
  expect(today.issues).toEqual([]);
});

it('tracks what is running, branch density and hourly load', () => {
  const sessions = [meeting('a', '10:00', '11:00'), meeting('b', '10:30', '12:00', { teacher_id: 't2', room_id: 'r2', class_id: 'c2' })];
  const today = build(sessions, Date.parse(at('10:45')));
  expect(today.running).toBe(2);
  expect(today.roomsInUse).toBe(2);
  expect(today.rooms).toBe(2);
  expect(today.workload.free.count).toBe(0);
  expect(today.branches.find(b => b.key === 'branch:samyan')).toMatchObject({ count: 1, rooms: 1, issues: 0 });
  expect(today.hours.find(h => h.hour === 10)).toMatchObject({ count: 2, issue: false });
  expect(today.hours.find(h => h.hour === 11)).toMatchObject({ count: 1 });
  expect(today.hours[0].hour).toBe(8);
});
