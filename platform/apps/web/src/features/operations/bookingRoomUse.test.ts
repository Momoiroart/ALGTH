import { describe, expect, it } from 'vitest';
import { busyRooms, meetingSpan, roomDay, roomUseRange, type RoomUse } from './bookingRoomUse';

// P2 (class-setup plan, the Owner 14 Oct): free/busy marks and the day's rooms while booking. Synthetic rows only.
const use = (id: string, room: string | null, from: string, to: string, status = 'scheduled'): RoomUse =>
  ({ id, room_id: room, starts_at: `2030-03-04T${from}:00+07:00`, ends_at: `2030-03-04T${to}:00+07:00`, status });
const uses = [use('a', 'sy1', '10:00', '11:30'), use('b', 'pk2', '13:00', '14:00'), use('c', 'sy1', '15:00', '16:00', 'cancelled'), use('d', null, '10:00', '11:00'), use('e', 'sy1', '08:00', '09:00')];

describe('room use while booking', () => {
  it('reads one Bangkok-day window that covers every chosen date', () => {
    expect(roomUseRange([])).toBeNull();
    expect(roomUseRange(['2030-03-06', '2030-03-04', 'bad'])).toEqual({ from: '2030-03-03T17:00:00.000Z', to: '2030-03-06T17:00:00.000Z' });
  });
  it("a meeting's span needs a valid time and length", () => {
    expect(meetingSpan({ day: '2030-03-04', time: '10:00', minutes: 90 })).toEqual({ start: Date.parse('2030-03-04T03:00:00Z'), end: Date.parse('2030-03-04T04:30:00Z') });
    expect(meetingSpan({ day: '2030-03-04', time: '25:00', minutes: 90 })).toBeNull();
    expect(meetingSpan({ day: '2030-03-04', time: '10:00', minutes: 0 })).toBeNull();
  });
  it('a room is busy only when a live meeting overlaps; touching ends, cancelled meetings and no-room meetings do not count', () => {
    expect([...busyRooms(uses, meetingSpan({ day: '2030-03-04', time: '11:00', minutes: 60 }))]).toEqual(['sy1']);
    expect(busyRooms(uses, meetingSpan({ day: '2030-03-04', time: '11:30', minutes: 60 })).size).toBe(0);
    expect(busyRooms(uses, meetingSpan({ day: '2030-03-04', time: '15:00', minutes: 60 })).size).toBe(0);
    expect(busyRooms(uses, null).size).toBe(0);
  });
  it("the day's rooms list each room's busy times in order, and free rooms with none", () => {
    expect(roomDay(uses, [{ id: 'sy1' }, { id: 'pk2' }, { id: 'z1' }], '2030-03-04')).toEqual([
      { roomId: 'sy1', times: ['08:00–09:00', '10:00–11:30'] }, { roomId: 'pk2', times: ['13:00–14:00'] }, { roomId: 'z1', times: [] }]);
    expect(roomDay(uses, [{ id: 'sy1' }], '2030-03-05')).toEqual([{ roomId: 'sy1', times: [] }]);
  });
});
