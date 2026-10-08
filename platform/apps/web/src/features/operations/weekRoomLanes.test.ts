import { describe, expect, it } from 'vitest';
import { buildWeekCalendar, WEEK_CROWDED_COLUMNS } from './weekCalendarModel';
import { crowdedColumns } from './WeekCalendar';

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const day = '2026-10-10'; // a Saturday
const at = (clock: string) => `${day}T${clock}:00+07:00`;
const rooms = [
  { id: uuid(301), name: 'SY2', branch: 'Samyan', active: true }, { id: uuid(300), name: 'SY1', branch: 'Samyan', active: true },
  { id: uuid(310), name: 'PK1', branch: 'Pinklao', active: true }, { id: uuid(311), name: 'PK2', branch: 'Pinklao', active: true },
  { id: uuid(312), name: 'PK3', branch: 'Pinklao', active: false }, { id: uuid(320), name: 'Z1', branch: 'Online', active: true },
];
type Extra = { room_shared?: boolean; status?: string };
const meeting = (n: number, room: number | null, from = '10:00', to = '11:00', teacher = 200 + n, extra: Extra = {}) => ({
  id: uuid(n), class_id: uuid(100 + n), teacher_id: uuid(teacher), room_id: room === null ? null : uuid(room),
  starts_at: at(from), ends_at: at(to), status: 'scheduled', room_shared: false, ...extra,
});
const build = (sessions: ReturnType<typeof meeting>[], classBranch: Record<number, string> = {}) => buildWeekCalendar({
  selectedDate: day, sessions, rooms,
  classes: sessions.map(s => ({ id: s.class_id, code: `demo-${s.id.slice(-3)}`, branch: classBranch[Number(s.id.slice(-3))] ?? '' })),
  profiles: sessions.map(s => ({ id: s.teacher_id, display_name: `Demo Teacher ${s.teacher_id.slice(-3)}` })),
}).days[6];
const card = (d: ReturnType<typeof build>, n: number) => d.cards.find(c => c.entry.session.id === uuid(n))!;

describe('Week room lanes on a crowded day', () => {
  it('keeps the plain layout below the crowded threshold', () => {
    const d = build([meeting(1, 300), meeting(2, 301), meeting(3, 310)]);
    expect(WEEK_CROWDED_COLUMNS).toBe(4);
    expect(d.crowded).toBe(false);
    expect(d.lanes).toEqual([]);
    expect(d.roomUse).toEqual([]);
    expect(d.cards.map(c => c.columns)).toEqual([3, 3, 3]);
    expect(d.cards.map(c => c.laneColumn)).toEqual([undefined, undefined, undefined]);
  });

  it('gives every booked room one lane, ordered by branch then room, with no-room meetings last', () => {
    const d = build([meeting(1, 310), meeting(2, 301), meeting(3, null), meeting(4, 300), meeting(5, 320), meeting(6, 300, '13:00', '14:00')]);
    expect(d.crowded).toBe(true);
    expect(d.lanes.map(l => l.label)).toEqual(['SY1', 'SY2', 'PK1', 'Z1', 'Room unassigned']);
    expect(d.lanes.map(l => [l.offset, l.units])).toEqual([[0, 1], [1, 1], [2, 1], [3, 1], [4, 1]]);
    expect(d.units).toBe(5);
    // The same room keeps the same lane at another time of the day.
    expect(card(d, 4).laneColumn).toBe(0);
    expect(card(d, 6).laneColumn).toBe(0);
    expect(new Set(d.cards.map(c => c.laneColumns))).toEqual(new Set([5]));
    // The squeezed layout is kept beside the lanes: five meetings share 10:00, so five plain columns.
    expect(card(d, 4).columns).toBe(5);
    expect(card(d, 6).columns).toBe(1);
    expect(d.cards).toHaveLength(6);
  });

  it('puts a room clash side by side inside that room\'s lane and flags both meetings', () => {
    const d = build([meeting(1, 300), meeting(2, 300, '10:30', '11:30'), meeting(3, 301), meeting(4, 310), meeting(5, 311)]);
    const lane = d.lanes.find(l => l.label === 'SY1')!;
    expect(lane.units).toBe(2);
    expect([card(d, 1).laneColumn, card(d, 2).laneColumn].sort()).toEqual([lane.offset, lane.offset + 1]);
    expect(card(d, 1).conflict.room && card(d, 2).conflict.room).toBe(true);
    expect(card(d, 3).conflict.room).toBe(false);
    expect(d.conflictCount).toBe(2);
  });

  it('flags a teacher booked in two rooms at once on both cards', () => {
    const d = build([meeting(1, 300, '10:00', '11:00', 900), meeting(2, 310, '10:30', '11:30', 900), meeting(3, 301), meeting(4, 311)]);
    expect(card(d, 1).conflict.teacher && card(d, 2).conflict.teacher).toBe(true);
    expect(card(d, 1).conflict.room || card(d, 2).conflict.room).toBe(false);
  });

  it('counts rooms needed against active rooms per hour: free, full and over', () => {
    const d = build([meeting(1, 300), meeting(2, 301), meeting(3, 310), meeting(4, 320), meeting(5, null),
      meeting(6, null, '10:00', '11:00', 206), meeting(7, 310, '12:00', '13:00', 207, { status: 'cancelled' })], { 6: 'Samyan' });
    const ten = d.roomUse.find(r => r.hour === 600)!;
    // Samyan has 2 active rooms: both booked plus one meeting with no room = 3 needed.
    expect(ten.branches).toEqual([{ key: 'branch:samyan', need: 3, total: 2, state: 'over' }, { key: 'branch:pinklao', need: 1, total: 2, state: 'free' }]);
    expect(ten.online).toBe(1);
    expect(ten.noRoom).toBe(1);
    // A cancelled meeting uses no room.
    expect(d.roomUse.find(r => r.hour === 720)!.branches).toEqual([]);
  });

  it('reads full when every active room of a branch is booked, and ignores the inactive room', () => {
    const d = build([meeting(1, 310), meeting(2, 311), meeting(3, 300), meeting(4, 320)]);
    const pinklao = d.roomUse.find(r => r.hour === 600)!.branches.find(b => b.key === 'branch:pinklao')!;
    expect(pinklao).toEqual({ key: 'branch:pinklao', need: 2, total: 2, state: 'full' });
  });

  it('counts two meetings sharing one room as one room used', () => {
    const shared = { room_shared: true };
    const d = build([meeting(1, 300, '10:00', '11:00', 201, shared), meeting(2, 300, '10:00', '11:00', 202, shared), meeting(3, 310), meeting(4, 311), meeting(5, 320)]);
    expect(d.roomUse.find(r => r.hour === 600)!.branches[0]).toEqual({ key: 'branch:samyan', need: 1, total: 2, state: 'free' });
    expect(card(d, 1).conflict.shared).toBe(true);
    expect(card(d, 1).conflict.room).toBe(false);
  });
});

// Relief 9 Oct 05:34 P2: the heading row and the body row are two grids with one template, so a flexible track resolved
// to different widths in them and the opened day's lane labels drifted off their lanes. Every track is fixed now.
describe('the Week grid columns with a crowded day open', () => {
  it('gives the opened day the width of its lanes and every other day a fixed 132 px, with no flexible track', () => {
    const template = crowdedColumns([{ units: 1 }, { units: 6 }, { units: 1 }], [false, true, false], false, 124, 116);
    expect(template).toBe('52px 132px 860px 132px');
    expect(template).not.toMatch(/fr|minmax|auto/);
  });
  it('keeps the single day of Day view filling its column', () => {
    expect(crowdedColumns([{ units: 4 }], [true], true, 150, 0)).toBe('52px 600px');
  });
});
