import { describe, expect, it } from 'vitest';
import { buildRoomBoard } from './roomBoardModel';
const input = { selectedDate: '2026-10-24', classes: [], profiles: [], rooms: [
  { id: 'r1', name: 'SY1', branch: 'Samyan', active: true },
  { id: 'r2', name: 'SY2', branch: 'Samyan', active: true },
], sessions: [] as Record<string, any>[] };
const session = (id: string, start: string, end: string, room = 'r1') => ({ id, room_id: room, status: 'scheduled',
  starts_at: `2026-10-24T${start}:00+07:00`, ends_at: `2026-10-24T${end}:00+07:00` });
it('uses safe administrative projection instead of session course labels or pupil metadata', () => {
  const board = buildRoomBoard({ ...input, classes:[{id:'c',code:'C101',course_name:'Python'}], sessions:[{
    ...session('private','10:00','11:00'), class_id:'c', course_name:'Synthetic child private lesson',
    student_name:'Synthetic child', notes:'Private note',
  }] });
  const entry = board.rows[0].meetings[0].entry;
  expect(entry.courseName).not.toContain('Synthetic child');
  expect(entry.classCode).toBe('C101');
  expect(entry.session).not.toHaveProperty('student_name');
  expect(entry.session).not.toHaveProperty('notes');
});
describe('room board geometry', () => {
  it('honours saved sharing overrides and approved teacher overlaps', () => {
    const board = buildRoomBoard({ ...input, rooms:[{...input.rooms[0],allow_shared:true}], sessions:[{...session('a','10:00','11:00'),room_shared:false,teacher_id:'t',teacher_overlap_ok:true},{...session('b','10:00','11:00'),room_shared:false,teacher_id:'t'}] });
    expect(board.issues.map(issue => issue.kind)).toEqual(['permitted','room']);
  });
  it('marks every actual overlap, including a third booking beyond the first pair', () => {
    const board = buildRoomBoard({ ...input, sessions: [session('a','08:00','10:00'), session('b','08:30','10:30'), session('c','10:00','11:30')] });
    expect(board.issues.filter(issue => issue.kind === 'room').map(issue => issue.entries.map(entry => entry.session.id))).toEqual([['a','b'],['b','c']]);
  });
  it('finds teacher conflicts across rooms and branches without treating cancelled time as busy', () => {
    const board = buildRoomBoard({ ...input, sessions: [{ ...session('a','10:00','11:00'), teacher_id:'t' }, { ...session('b','10:30','11:30','r2'), teacher_id:'t' }, { ...session('c','10:00','12:00'), teacher_id:'t', status:'cancelled' }] }, 'teachers');
    expect(board.rows).toHaveLength(1);
    expect(board.rows[0].meetings).toHaveLength(3);
    expect(board.issues.map(issue => issue.kind)).toEqual(['teacher']);
  });
  it('does not invent conflicts between unassigned rooms or mutually shared bookings', () => {
    const board = buildRoomBoard({ ...input, sessions: [{ ...session('a','10:00','11:00'), room_shared:true, teacher_id:'a' }, { ...session('b','10:00','11:00'), room_shared:true, teacher_id:'b' }, { ...session('c','10:00','11:00'), room_id:null, teacher_id:'c' }, { ...session('d','10:00','11:00'), room_id:null, teacher_id:'d' }] });
    expect(board.issues.map(issue => issue.kind)).toEqual(['shared']);
  });
  it('retains permitted teacher overlaps as review items rather than unresolved conflicts', () => {
    const board = buildRoomBoard({ ...input, sessions:[{...session('a','10:00','11:00'),teacher_id:'t',teacher_overlap_ok:true},{...session('b','10:30','11:30','r2'),teacher_id:'t'}] });
    expect(board.issues.map(issue => issue.kind)).toEqual(['permitted']);
  });
  it('retains a cross-branch teacher counterpart when selecting one branch', () => {
    const board = buildRoomBoard({ ...input, rooms:[...input.rooms, {id:'r3',name:'EK1',branch:'Ekkamai'}], sessions:[{ ...session('a','10:00','11:00'), teacher_id:'t' },{ ...session('b','10:30','11:30','r3'), teacher_id:'t' }] }, 'rooms', 'branch:samyan');
    expect(board.rows.flatMap(row => row.meetings)).toHaveLength(1);
    expect(board.issues[0].entries.map(entry => entry.session.id)).toEqual(['a','b']);
  });
  it('shows empty active rooms across the full school day', () => {
    const board = buildRoomBoard(input);
    expect([board.start, board.end]).toEqual([480, 1080]);
    expect(board.rows).toHaveLength(2);
  });
  it('separates overlaps while reusing lanes for adjoining meetings', () => {
    const board = buildRoomBoard({ ...input, sessions: [session('a','10:00','11:00'), session('b','10:30','11:30'), session('c','11:00','12:00')] });
    expect(board.rows[0].meetings.map(m => m.lane)).toEqual([0,1,0]);
    expect(board.rows[0].lanes).toBe(2);
  });
  it('retains cancelled and unassigned meetings and expands the time range', () => {
    const board = buildRoomBoard({ ...input, sessions: [session('a','07:30','08:30'), { ...session('b','18:00','19:00','missing'), status: 'cancelled' }] });
    expect([board.start, board.end]).toEqual([420,1140]);
    expect(board.rows.flatMap(r => r.meetings)).toHaveLength(2);
    expect(board.rows.find(r => r.id === '__unassigned')?.meetings[0].entry.session.status).toBe('cancelled');
  });
  it('reserves separate hit targets for very short adjoining meetings', () => {
    const board = buildRoomBoard({ ...input, sessions: [session('a','10:00','10:05'), session('b','10:05','10:10')] });
    expect(board.rows[0].meetings.map(m => m.lane)).toEqual([0,1]);
  });
  it('clips overnight meetings to the selected day and ignores invalid dates', () => {
    const board = buildRoomBoard({ ...input, sessions: [{ id:'overnight', room_id:'r1', starts_at:'2026-10-23T23:00:00+07:00', ends_at:'2026-10-24T01:00:00+07:00' }, { id:'bad', starts_at:'invalid', ends_at:'invalid' }] });
    expect(board.start).toBe(0);
    expect(board.rows[0].meetings[0].start).toBe(0);
    expect(board.rows[0].meetings).toHaveLength(1);
  });
});
