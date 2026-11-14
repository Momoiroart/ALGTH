import { describe, expect, it } from 'vitest';
import { buildRoomBoard, overlapLinks } from './roomBoardModel';
import { branchParam, buildBranchCompare, parseBranchParam } from './branchCompareModel';
const input = { selectedDate: '2026-10-24', classes: [], profiles: [{ id: 't1', display_name: 'Tutor One' }, { id: 't2', display_name: 'Tutor Two' }], rooms: [
  { id: 'pk', name: 'PK1', branch: 'Pinklao' }, { id: 'sy', name: 'SY1', branch: 'Samyan' }, { id: 'on', name: 'ON1', branch: 'Online' },
] };
const session = (id: string, room: string, start: string, end: string, teacher = 't1', extra = {}) => ({ id, room_id: room, teacher_id: teacher, status: 'scheduled',
  starts_at: `2026-10-24T${start}:00+07:00`, ends_at: `2026-10-24T${end}:00+07:00`, ...extra });
const compare = (sessions: Record<string, any>[]) => buildBranchCompare(buildRoomBoard({ ...input, sessions }).rows.flatMap(row => row.meetings.map(m => m.entry)), input.selectedDate);

describe('branch compare', () => {
  it('links a teacher booked in two branches at once with the overlap minutes', () => {
    const result = compare([session('a', 'pk', '10:00', '11:00'), session('b', 'sy', '10:30', '11:30')]);
    expect(result.overlaps).toBe(1);
    expect(result.links.map(link => [link.kind, link.minutes, link.at])).toEqual([['overlap', 30, 645]]);
    expect(result.teachers[0]).toMatchObject({ teacherName: 'Tutor One', overlapMinutes: 30 });
  });
  it('keeps a permitted overlap visible but out of the clash count', () => {
    const result = compare([session('a', 'pk', '10:00', '11:00', 't1', { teacher_overlap_ok: true }), session('b', 'sy', '10:00', '11:00')]);
    expect(result.links[0]).toMatchObject({ kind: 'overlap', approved: true });
    expect(result.overlaps).toBe(0);
  });
  it('calls back-to-back with Online fine and a tight physical change travel', () => {
    const online = compare([session('a', 'pk', '10:00', '11:00'), session('b', 'on', '11:00', '12:00')]);
    expect(online.links.map(link => [link.kind, link.minutes])).toEqual([['backToBack', 0]]);
    const travel = compare([session('a', 'pk', '10:00', '11:00'), session('b', 'sy', '11:20', '12:00')]);
    expect(travel.links.map(link => [link.kind, link.minutes])).toEqual([['travel', 20]]);
    expect(compare([session('a', 'pk', '10:00', '11:00'), session('b', 'sy', '11:31', '12:00')]).links).toEqual([]);
  });
  it('ignores one-branch teachers, cancelled classes and a change hidden behind a nearer class', () => {
    expect(compare([session('a', 'pk', '10:00', '11:00'), session('b', 'pk', '10:30', '11:30')]).teachers).toEqual([]);
    expect(compare([session('a', 'pk', '10:00', '11:00'), session('b', 'sy', '10:00', '11:00', 't1', { status: 'cancelled' })]).teachers).toEqual([]);
    const nearer = compare([session('a', 'pk', '10:00', '11:00'), session('b', 'pk', '11:00', '11:10'), session('c', 'sy', '11:15', '12:00')]);
    expect(nearer.links.map(link => link.entries.map(entry => entry.session.id))).toEqual([['b', 'c']]);
  });
  it('ranks teachers with clashes first', () => {
    const result = compare([session('a', 'pk', '08:00', '09:00', 't2'), session('b', 'on', '09:00', '10:00', 't2'), session('c', 'pk', '15:00', '16:00'), session('d', 'sy', '15:00', '16:00')]);
    expect(result.teachers.map(teacher => teacher.teacherId)).toEqual(['t1', 't2']);
  });
  it('gives every overlap line one reason: same room, same teacher or branch travel', () => {
    const links = (sessions: Record<string, any>[]) => {
      const board = buildRoomBoard({ ...input, sessions });
      return overlapLinks(board.issues, buildBranchCompare(board.rows.flatMap(row => row.meetings.map(m => m.entry)), input.selectedDate))
        .map(link => [link.reason, link.approved, link.backToBack, link.minutes]);
    };
    expect(links([session('a', 'pk', '10:00', '11:00'), session('b', 'pk', '10:30', '11:30', 't2')])).toEqual([['room', true, false, 30]]);
    // A cross-branch clash is both a board issue and a compare link; it is drawn once.
    expect(links([session('a', 'pk', '10:00', '11:00'), session('b', 'sy', '10:30', '11:30')])).toEqual([['teacher', false, false, 30]]);
    expect(links([session('a', 'pk', '10:00', '11:00', 't1', { teacher_overlap_ok: true }), session('b', 'sy', '10:00', '11:00')])).toEqual([['teacher', true, false, 60]]);
    expect(links([session('a', 'pk', '10:00', '11:00'), session('b', 'sy', '11:20', '12:00')])).toEqual([['travel', false, false, 20]]);
    expect(links([session('a', 'pk', '10:00', '11:00'), session('b', 'on', '11:00', '12:00')])).toEqual([['teacher', true, true, 0]]);
    expect(overlapLinks(buildRoomBoard({ ...input, sessions: [session('a', 'pk', '10:00', '11:00', '')] }).issues, null)).toEqual([]);
  });
  it('round-trips the branches link parameter', () => {
    expect(parseBranchParam(' Pinklao,online,,pinklao ')).toEqual(['branch:pinklao', 'branch:online']);
    expect(parseBranchParam('unassigned')).toEqual(['unassigned']);
    expect(parseBranchParam(null)).toEqual([]);
    expect(branchParam(['branch:pinklao', 'branch:online'])).toBe('pinklao,online');
  });
});
