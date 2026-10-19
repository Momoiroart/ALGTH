import { describe, expect, it } from 'vitest';
import { buildRoomBoard } from './roomBoardModel';
const input = { selectedDate: '2026-10-24', classes: [], profiles: [], rooms: [
  { id: 'r1', name: 'SY1', branch: 'Samyan', active: true },
  { id: 'r2', name: 'SY2', branch: 'Samyan', active: true },
], sessions: [] as Record<string, any>[] };
const session = (id: string, start: string, end: string, room = 'r1') => ({ id, room_id: room,
  starts_at: `2026-10-24T${start}:00+07:00`, ends_at: `2026-10-24T${end}:00+07:00` });
describe('room board geometry', () => {
  it('shows empty active rooms across the full school day', () => {
    const board = buildRoomBoard(input);
    expect([board.start, board.end]).toEqual([540, 1020]);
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
