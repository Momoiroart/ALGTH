import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DenseDayAgenda } from './DenseDayAgenda';
import { buildDenseDay, countDenseClasses, filterDenseDay, groupDenseDay, type DenseDayInput } from './denseDayModel';

const rooms = [
  { id: 'sy', name: 'SY.1', branch: 'Samyan', allow_shared: true },
  { id: 'pk', name: 'PK.1', branch: 'Pinklao' },
  { id: 'ek', name: 'EK.1', branch: 'Ekkamai' },
];
const busyDay: DenseDayInput = {
  selectedDate: '2026-09-28',
  rooms,
  profiles: Array.from({ length: 70 }, (_, index) => ({ id: `teacher-${index}`, display_name: `Demo Teacher ${index}` })),
  classes: Array.from({ length: 70 }, (_, index) => ({
    id: `70000000-0000-0000-0000-${String(index).padStart(12, '0')}`, name: `Demo Class ${String(index).padStart(2, '0')}`,
    ...(index === 69 ? { class_code: 'EK-C69', course_name: { en: 'Robotics', th: 'หุ่นยนต์' } } : {}),
  })),
  sessions: Array.from({ length: 70 }, (_, index) => ({
    id: `meeting-${index}`, class_id: `70000000-0000-0000-0000-${String(index).padStart(12, '0')}`,
    teacher_id: `teacher-${index}`, room_id: rooms[index % 3].id, status: index === 68 ? 'cancelled' : 'scheduled',
    starts_at: '2026-09-28T10:00:00+07:00', ends_at: '2026-09-28T11:30:00+07:00',
  })),
};

describe('Dense school day agenda', () => {
  it('keeps all 70 overlapping meetings, with branch totals matching the day count', () => {
    const entries = buildDenseDay(busyDay);
    const groups = groupDenseDay(entries);
    expect(entries).toHaveLength(70);
    expect(countDenseClasses(entries)).toBe(70);
    expect(groups.map((group) => [group.name, group.sessionCount])).toEqual([
      ['Samyan', 24], ['Pinklao', 23], ['Ekkamai', 23],
    ]);
    expect(groups.reduce((total, group) => total + group.sessionCount, 0)).toBe(70);
    expect(new Set(groups.flatMap((group) => group.entries.map((entry) => entry.session.id))).size).toBe(70);
    expect(entries.find((entry) => entry.session.id === 'meeting-68')?.session.status).toBe('cancelled');
  });

  it('finds the last meeting by full class ID, class code, teacher and room without caps', () => {
    const entries = buildDenseDay(busyDay);
    expect(filterDenseDay(entries, { query: busyDay.classes[69].id }).map((entry) => entry.session.id)).toEqual(['meeting-69']);
    expect(filterDenseDay(entries, { query: 'ek-c69' }).map((entry) => entry.session.id)).toEqual(['meeting-69']);
    expect(filterDenseDay(entries, { query: 'Demo Teacher 69 SY.1' }).map((entry) => entry.session.id)).toEqual(['meeting-69']);
    expect(filterDenseDay(entries, { query: '10:00', branchKey: 'branch:pinklao' })).toHaveLength(23);
    expect(filterDenseDay(entries, { branchKey: 'branch:ekkamai', teacherId: 'teacher-68', status: 'cancelled' }).map((entry) => entry.session.id)).toEqual(['meeting-68']);
    expect(filterDenseDay(entries, { branchKey: 'branch:ekkamai', teacherId: 'teacher-69' })).toEqual([]);
  });

  it('counts repeat meetings as two sessions but one class', () => {
    const entry = busyDay.sessions[0];
    const entries = buildDenseDay({ ...busyDay, sessions: [entry, { ...entry, id: 'later-meeting', starts_at: '2026-09-28T13:00:00+07:00', ends_at: '2026-09-28T14:00:00+07:00' }] });
    expect(entries).toHaveLength(2);
    expect(countDenseClasses(entries)).toBe(1);
    expect(groupDenseDay(entries)[0]).toMatchObject({ sessionCount: 2, classCount: 1 });
  });

  it('uses only actual booked-room branches, preserves legacy names and leaves missing data unassigned', () => {
    const entries = buildDenseDay({ ...busyDay,
      rooms: [...rooms, { id: 'alias', name: 'SY.2', branch: ' samyan ' }, { id: 'legacy', name: 'Old.1', branch: 'Legacy campus' }, { id: 'blank', name: 'Blank', branch: '  ' }],
      classes: [{ ...busyDay.classes[0], branch: 'Ekkamai' }],
      sessions: ['alias', 'legacy', 'blank', 'missing', null].map((roomId, index) => ({ ...busyDay.sessions[0], id: `branch-${index}`, room_id: roomId })),
    });
    expect(groupDenseDay(entries).map((group) => [group.name, group.sessionCount])).toEqual([
      ['Samyan', 1], ['Legacy campus', 1], ['', 3],
    ]);
    expect(entries.find((entry) => entry.session.id === 'branch-3')?.branchKey).toBe('unassigned');
  });

  it('retains server-approved room sharing even after the room returns to exclusive mode', () => {
    const entries = buildDenseDay({ ...busyDay, sessions: [
      { ...busyDay.sessions[0], id: 'historic-shared', room_id: 'pk', room_shared: true },
      { ...busyDay.sessions[0], id: 'current-shared', room_id: 'sy' },
      { ...busyDay.sessions[0], id: 'exclusive', room_id: 'ek', room_shared: false },
    ] });
    expect(Object.fromEntries(entries.map((entry) => [entry.session.id, entry.sharedRoom]))).toEqual({
      'historic-shared': true, 'current-shared': true, exclusive: false,
    });
  });

  it('includes overnight overlaps and treats midnight boundaries as half-open Bangkok intervals', () => {
    const session = busyDay.sessions[0];
    const entries = buildDenseDay({ ...busyDay, sessions: [
      { ...session, id: 'overnight-from-before', starts_at: '2026-09-27T16:00:00Z', ends_at: '2026-09-27T18:00:00Z' },
      { ...session, id: 'ends-at-midnight', starts_at: '2026-09-27T15:00:00Z', ends_at: '2026-09-27T17:00:00Z' },
      { ...session, id: 'starts-at-midnight', starts_at: '2026-09-27T17:00:00Z', ends_at: '2026-09-27T18:00:00Z' },
      { ...session, id: 'overnight-to-next', starts_at: '2026-09-28T16:00:00Z', ends_at: '2026-09-28T18:00:00Z' },
      { ...session, id: 'tomorrow-only', starts_at: '2026-09-28T17:00:00Z', ends_at: '2026-09-28T18:00:00Z' },
    ] });
    expect(entries.map((entry) => entry.session.id)).toEqual(['overnight-from-before', 'starts-at-midnight', 'overnight-to-next']);
    expect(entries[0]).toMatchObject({ startTime: '23:00', endTime: '01:00', startsBeforeDay: true, endsOnLaterDay: false });
    expect(entries[2]).toMatchObject({ startTime: '23:00', endTime: '01:00', startsBeforeDay: false, endsOnLaterDay: true });
  });

  it('orders by actual instants even when timestamp offsets differ and does not duplicate a repeated ID', () => {
    const first = { ...busyDay.sessions[0], id: 'first', starts_at: '2026-09-28T02:00:00Z', ends_at: '2026-09-28T03:00:00Z' };
    const second = { ...busyDay.sessions[0], id: 'second', starts_at: '2026-09-28T10:00:00+07:00', ends_at: '2026-09-28T11:00:00+07:00' };
    const entries = buildDenseDay({ ...busyDay, sessions: [second, first, first] });
    expect(entries.map((entry) => entry.session.id)).toEqual(['first', 'second']);
    expect(busyDay.sessions[0].id).toBe('meeting-0');
  });

  it('does not invent class or teacher names for metadata that is not readable', () => {
    const entries = buildDenseDay({ ...busyDay, classes: [], profiles: [] });
    expect(countDenseClasses(entries)).toBe(70);
    expect(entries[69].className).toBe('');
    expect(entries[69].teacherName).toBe('');
    expect(filterDenseDay(entries, { query: busyDay.classes[69].id })).toHaveLength(1);
  });

  it('rejects invalid intervals instead of formatting invalid dates', () => {
    expect(buildDenseDay({ ...busyDay, selectedDate: 'invalid' })).toEqual([]);
    expect(buildDenseDay({ ...busyDay, sessions: [
      { ...busyDay.sessions[0], starts_at: 'invalid' },
      { ...busyDay.sessions[1], ends_at: busyDay.sessions[1].starts_at },
    ] })).toEqual([]);
  });

  it('renders every dense-day session as an accessible detail action with bilingual controls', () => {
    const en = renderToStaticMarkup(createElement(DenseDayAgenda, { ...busyDay, locale: 'en', onSelectSession: () => {} }));
    expect((en.match(/class="dense-day-session"/g) ?? [])).toHaveLength(70);
    expect(en).not.toContain('Demo Class 69'); // W9 deliberately uses non-personal codes.
    expect(en).toContain(busyDay.classes[69].id);
    expect(en).toContain('Shared room');
    expect(en).toContain('Cancelled');
    expect(en).toContain('Find a class');
    const th = renderToStaticMarkup(createElement(DenseDayAgenda, { ...busyDay, locale: 'th', onSelectSession: () => {} }));
    expect(th).toContain('สามย่าน');
    expect(th).toContain('ค้นหาชั้นเรียน');
    expect(th).toContain('Robotics'); // Canonical course family, not the old free-text label.
    expect(th).toContain('ดูรายละเอียดคาบเรียน');
  });
});
