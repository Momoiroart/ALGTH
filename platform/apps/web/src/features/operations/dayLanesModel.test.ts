import { describe,expect,it } from 'vitest';
import { buildDayLanes,buildSafeDay,dayConflicts,safeClassCode,safeRoom } from './dayLanesModel';
import { filterDenseDay } from './denseDayModel';
import { exportICS } from './domain';
const uuid=(n:number)=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const day='2026-10-05';
const at=(h:number,m=0)=>`${day}T${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:00+07:00`;
const meeting=(n:number,from=10,to=11)=>({ id:uuid(n),class_id:uuid(100+n),teacher_id:uuid(200+n),room_id:uuid(300),starts_at:at(from),ends_at:at(to),status:'scheduled',room_shared:undefined as boolean|undefined });
const fixture=(sessions=[meeting(1)])=>({ selectedDate:day,sessions,classes:sessions.map((s,i)=>({ id:s.class_id,code:`AA${10+i}`,name:'CANARY child',course_name:'Python' })),profiles:sessions.map(s=>({ id:s.teacher_id,display_name:'CANARY teacher' })),rooms:[{ id:uuid(300),name:'SY1',branch:'Samyan',allow_shared:true },{ id:uuid(301),name:'PK1',branch:'Pinklao',allow_shared:false }] });
describe('calendar labels and minimal payload',()=>{
  it('keeps permitted class codes, stored rooms and teachers; drops pupil/comment fields',()=>{
    const input=fixture(); input.rooms[0].name='Workshop 1'; input.classes[0].code='py-sat.1';
    input.profiles[0].display_name='Demo Teacher';
    Object.assign(input.sessions[0],{ note:'CHILD_CANARY',pupil_name:'CHILD_CANARY',comment:'CHILD_CANARY' });
    const rows=buildSafeDay(input);
    expect(rows[0].classCode).toBe('py-sat.1'); expect(rows[0].roomName).toBe('Workshop 1');
    expect(rows[0].teacherName).toBe('Demo Teacher');
    expect(JSON.stringify(rows)).not.toContain('CHILD_CANARY');
    expect(filterDenseDay(rows,{query:'Demo Teacher'})).toHaveLength(1);
    const ics=exportICS(input.sessions.map(s=>({...s,name:safeClassCode(input.classes[0]),room:safeRoom(input.rooms[0]).name})));
    expect(ics).toContain('py-sat.1');expect(ics).toContain('Workshop 1');expect(ics).not.toContain('CHILD_CANARY');
  });
  it('uses stored codes, then a short ID without exposing a raw class name',()=>{
    expect(safeClassCode({id:uuid(1),code:' AA10 ',class_code:'BB20',name:'NAME_CANARY'})).toBe('AA10');
    expect(safeClassCode({id:uuid(1),code:' ',class_code:' BB20 ',name:'NAME_CANARY'})).toBe('BB20');
    expect(safeClassCode({id:uuid(1),code:'',name:'NAME_CANARY'})).toBe('C-00000001');
    expect(safeClassCode({id:uuid(1)})).toBe('C-00000001');
    expect(safeClassCode({id:'invalid',name:'NAME_CANARY'})).toBe('');
    const input=fixture();
    Object.assign(input.classes[0],{code:'',name:'NAME_CANARY'});
    const rows=buildSafeDay(input);
    expect(rows[0].classCode).toBe('C-00000101');
    expect(JSON.stringify(rows)).not.toContain('NAME_CANARY');
    expect(filterDenseDay(rows,{query:'NAME_CANARY'})).toHaveLength(0);
  });
  it('keeps distinct room IDs without parsing multi-room or custom stored names',()=>{
    const input=fixture([meeting(1),{...meeting(2),room_id:uuid(301)},{...meeting(3),room_id:''}]);
    input.rooms[0].name='SY1 & SY2';input.rooms[1].name='SY1 & SY2';
    const layout=buildDayLanes(buildSafeDay(input),day,'rooms');
    expect(layout.lanes).toHaveLength(3);expect(layout.lanes.filter(l=>l.label==='SY1 & SY2')).toHaveLength(2);
  });
  it('uses demo room spelling and explicit branch; does not invent a missing branch',()=>{
    expect(safeRoom({id:uuid(1),name:'PK.1',branch:''})).toEqual({name:'PK.1',branch:''});
    expect(safeRoom({id:uuid(1),name:'EK.2',branch:'Ekkamai'})).toEqual({name:'EK.2',branch:'Ekkamai'});
    const rows=buildSafeDay(fixture([{...meeting(1),room_id:''}]));
    expect(rows[0].roomName).toBe('Room unassigned');
    expect(buildSafeDay(fixture([{...meeting(1),room_id:uuid(999)}]))[0].roomName).toBe('Room unavailable');
  });
  it('searches the final explicit branch fallback and room label without leaking raw fields',()=>{
    const input=fixture([{...meeting(1),room_id:''}]);
    Object.assign(input.classes[0],{branch:'Online',note:'PRIVATE_CANARY'});
    const rows=buildSafeDay(input);
    expect(rows[0].branchKey).toBe('branch:online');
    expect(filterDenseDay(rows,{query:'ONLINE Room unassigned'})).toHaveLength(1);
    expect(JSON.stringify(rows)).not.toContain('PRIVATE_CANARY');
  });
  it('finds roomless Online meetings using the displayed Thai branch name',()=>{
    const input=fixture([{...meeting(1),room_id:''}]);
    Object.assign(input.classes[0],{branch:'Online',note:'PRIVATE_CANARY'});
    const rows=buildSafeDay({...input,locale:'th'});
    expect(filterDenseDay(rows,{query:'ออนไลน์'})).toHaveLength(1);
    expect(filterDenseDay(rows,{query:'Online'})).toHaveLength(1);
    expect(JSON.stringify(rows)).not.toContain('PRIVATE_CANARY');
  });
});
describe('resource conflicts use actual unfiltered intervals',()=>{
  it('accepts one explicitly shared meeting without changing its neighbour',()=>{
    const rows=buildSafeDay(fixture([{ ...meeting(1),room_shared:false },{ ...meeting(2),room_shared:true }]));
    expect(dayConflicts(rows).get(uuid(1))).toEqual({teacher:false,room:false,shared:true});
  });
  it('accepts an approved mixed teacher group but still flags another unrelated overlap',()=>{
    const source=[{...meeting(1),mixed_group_id:uuid(90),mixed_pay_mode:'highest'},
      {...meeting(2),teacher_id:meeting(1).teacher_id,mixed_group_id:uuid(90),mixed_pay_mode:'highest'}];
    const rows=buildSafeDay(fixture(source));
    expect([...dayConflicts(rows).values()].every(c=>!c.teacher)).toBe(true);
    const all=buildSafeDay(fixture([...source,{...meeting(3),teacher_id:meeting(1).teacher_id}]));
    expect(dayConflicts(all).get(uuid(1))?.teacher).toBe(true);
  });
  it('flags a teacher at another branch even when that branch is filtered away',()=>{
    const input=fixture([meeting(1),{ ...meeting(2),teacher_id:meeting(1).teacher_id,room_id:uuid(301) }]);
    const rows=buildSafeDay(input),flags=dayConflicts(rows),visible=filterDenseDay(rows,{ branchKey:'branch:samyan' });
    expect(visible).toHaveLength(1); expect(flags.get(visible[0].session.id)).toEqual({ teacher:true,room:false,shared:false });
  });
  it('allows different teachers in shared rooms but still marks a prohibited teacher overlap',()=>{
    const rows=buildSafeDay(fixture([meeting(1),meeting(2),{ ...meeting(3),teacher_id:meeting(1).teacher_id }]));
    const flags=dayConflicts(rows);
    expect(flags.get(uuid(2))).toEqual({ teacher:false,room:false,shared:true });
    expect(flags.get(uuid(1))).toEqual({ teacher:true,room:false,shared:true });
  });
  it('does not treat adjacency, cancellations or unassigned teachers as conflicts',()=>{
    const rows=buildSafeDay(fixture([{ ...meeting(1),teacher_id:'' },{ ...meeting(2,11,12),teacher_id:'' },{ ...meeting(3),status:'cancelled' }]));
    expect([...dayConflicts(rows).values()].every(c=>!c.teacher&&!c.room&&!c.shared)).toBe(true);
  });
  it('honours explicit unshared snapshot flags rather than stale metadata',()=>{
    const rows=buildSafeDay(fixture([{ ...meeting(1),room_shared:false },{ ...meeting(2),room_shared:false }]));
    expect(rows[0].sharedRoom).toBe(false); expect(dayConflicts(rows).get(uuid(1))?.room).toBe(true);
  });
});
describe('readable timeline partitioning',()=>{
  it('does not zoom the whole day for a one-minute clipped overnight tail, while keeping its target clear of the next card',()=>{
    const rows=buildSafeDay(fixture([
      {...meeting(1),starts_at:'2026-10-04T23:00:00+07:00',ends_at:at(0,1)},
      {...meeting(2),starts_at:at(0,1),ends_at:at(1,31)},
    ]));
    const layout=buildDayLanes(rows,day,'rooms',2),cards=layout.lanes[0].cards;
    expect(layout.pixelsPerMinute).toBe(2); expect(layout.width).toBeLessThanOrEqual(2880);
    expect(cards[0].start).toBe(0); expect(cards[0].end).toBe(1); expect(cards[0].width).toBeGreaterThanOrEqual(44);
    expect(cards[0].track).not.toBe(cards[1].track);
    expect([...dayConflicts(rows).values()].every(c=>!c.room&&!c.teacher)).toBe(true);
  });
  it.each(['rooms','teachers'] as const)('keeps all 70 meetings and no visual rectangles overlap in %s mode',mode=>{
    const rows=buildSafeDay(fixture(Array.from({ length:70 },(_,n)=>({ ...meeting(n+1,8+n%12,9+n%12),teacher_id:uuid(200+n%4) }))));
    for(const scale of [2,4]) {
      const layout=buildDayLanes(rows,day,mode,scale); expect(layout.lanes.flatMap(l=>l.cards)).toHaveLength(70);
      for(const lane of layout.lanes) for(const a of lane.cards) for(const b of lane.cards) {
        expect(a.width).toBeGreaterThanOrEqual(44);
        if(a===b || a.track!==b.track) continue;
        expect(a.start*scale+a.width<=b.start*scale || b.start*scale+b.width<=a.start*scale).toBe(true);
      }
    }
  });
  it('keeps adjacent tiny cards in one actual-time row with usable compact targets',()=>{
    const input=fixture([{ ...meeting(1),starts_at:at(10),ends_at:at(10,5) },{ ...meeting(2),starts_at:at(10,5),ends_at:at(10,10) }]);
    const rows=buildSafeDay(input),layout=buildDayLanes(rows,day,'rooms');
    expect(layout.lanes[0].tracks).toBe(1); expect([...dayConflicts(rows).values()].every(c=>!c.room&&!c.teacher&&!c.shared)).toBe(true);
  });
  it.each([2,4])('keeps adjacent 90-minute meetings on one row at scale %s',scale=>{
    const rows=buildSafeDay(fixture([{...meeting(1),starts_at:at(10,30),ends_at:at(12)},{...meeting(2),starts_at:at(12),ends_at:at(13,30)}]));
    const layout=buildDayLanes(rows,day,'rooms',scale);
    expect(layout.lanes[0].tracks).toBe(1);
    expect(layout.lanes[0].cards.every(c=>c.width<=90*scale)).toBe(true);
  });
  it('clips overnight meetings to this day without dropping them or hiding long meetings',()=>{
    const input=fixture([{ ...meeting(1),starts_at:'2026-10-04T23:00:00+07:00',ends_at:at(3) },{ ...meeting(2),starts_at:at(23),ends_at:'2026-10-06T01:00:00+07:00' },meeting(3,8,21)]);
    const rows=buildSafeDay(input),layout=buildDayLanes(rows,day,'rooms');
    expect(rows).toHaveLength(3); expect(layout.from).toBe(0); expect(layout.to).toBe(1440);
    expect(layout.lanes[0].cards.map(c=>[c.start,c.end])).toEqual([[0,180],[480,1260],[1380,1440]]);
  });
});
