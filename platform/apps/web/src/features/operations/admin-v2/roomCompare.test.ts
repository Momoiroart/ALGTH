import { describe, expect, it } from 'vitest';
import { compareRooms } from './roomCompare';
const room = (id: string, extra = {}) => ({ id, name:id, branch:'Samyan', active:true, ...extra });
const session = (id:string, room_id:string, start='10:00', end='11:00', extra={}) => ({ id, room_id, teacher_id:id, status:'scheduled', starts_at:`2026-10-24T${start}:00+07:00`, ends_at:`2026-10-24T${end}:00+07:00`, ...extra });
const original = session('a','r1');
const input = { selectedDate:'2026-10-24', rooms:[room('r1'),room('r2'),room('r3')], sessions:[original], classes:[], profiles:[] };
describe('provisional room comparisons', () => {
  it('only lists active same-branch rooms, excluding original', () => {
    const result = compareRooms({...input,rooms:[...input.rooms,room('inactive',{active:false}),room('other',{branch:'Pinklao'})]},original);
    expect(result.map(value => value.room.id)).toEqual(['r2','r3']);
  });
  it('rejects any overlapping booking but permits adjoining or cancelled bookings', () => {
    const result = compareRooms({...input,sessions:[original,session('b','r2','10:30','12:00'),session('c','r3','11:00','12:00'),session('d','r3','10:00','11:00',{status:'cancelled'})]},original);
    expect(result.map(value => value.room.id)).toEqual(['r3']);
  });
  it('reports remaining teacher conflicts without claiming a solved schedule', () => {
    const result = compareRooms({...input,sessions:[original,session('b','r1','10:30','11:30',{teacher_id:'a'})]},original);
    expect(result[0].remainingIssues).toBe(1);
  });
  it('applies the destination shared-room rule', () => {
    const result = compareRooms({...input,rooms:[room('r1'),room('r2',{allow_shared:true})],sessions:[original,session('b','r2')]},original);
    expect(result[0]).toMatchObject({shared:true,remainingIssues:0});
  });
  it('checks the full interval across midnight', () => {
    const overnight = {...original,starts_at:'2026-10-24T23:00:00+07:00',ends_at:'2026-10-25T02:00:00+07:00'};
    const nextDay = {...session('b','r2'),starts_at:'2026-10-25T01:00:00+07:00',ends_at:'2026-10-25T03:00:00+07:00'};
    expect(compareRooms({...input,sessions:[overnight,nextDay]},overnight).map(value => value.room.id)).toEqual(['r3']);
  });
  it('does not guess a branch or modify input', () => {
    expect(compareRooms(input,{...original,room_id:null})).toEqual([]);
    compareRooms(input,original);
    expect(input.sessions).toEqual([original]);
    expect(original.room_id).toBe('r1');
  });
});
