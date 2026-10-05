import { describe,expect,it } from 'vitest';
import { buildDayLanes,buildSafeDay,dayConflicts,safeClassCode,safeRoom } from './dayLanesModel';
import { filterDenseDay } from './denseDayModel';
import { exportICS } from './domain';
const uuid=(n:number)=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const day='2026-10-05';
const at=(h:number,m=0)=>`${day}T${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:00+07:00`;
const meeting=(n:number,from=10,to=11)=>({ id:uuid(n),class_id:uuid(100+n),teacher_id:uuid(200+n),room_id:uuid(300),starts_at:at(from),ends_at:at(to),status:'scheduled',room_shared:undefined as boolean|undefined });
const fixture=(sessions=[meeting(1)])=>({ selectedDate:day,sessions,classes:sessions.map((s,i)=>({ id:s.class_id,code:`AA${10+i}`,name:'CANARY child',course_name:'Python' })),profiles:sessions.map(s=>({ id:s.teacher_id,display_name:'CANARY teacher' })),rooms:[{ id:uuid(300),name:'SY1',branch:'Samyan',allow_shared:true },{ id:uuid(301),name:'PK1',branch:'Pinklao',allow_shared:false }] });
describe('non-personal day projection',()=>{
  it('drops names, notes, arbitrary old labels and callback content before search/render/export',()=>{
    const input=fixture(); input.rooms[0].name='CANARY'; input.classes[0].code='CANARY name';
    Object.assign(input.sessions[0],{ note:'CANARY',pupil_name:'CANARY',comment:'CANARY',course_name:'CANARY' });
    const rows=buildSafeDay(input,()=> 'CANARY');
    expect(JSON.stringify(rows)).not.toContain('CANARY'); expect(filterDenseDay(rows,{ query:'CANARY' })).toHaveLength(0);
    const ics=exportICS(input.sessions.map(s=>({ ...s,name:safeClassCode(input.classes[0]),room:safeRoom(input.rooms[0]).name })));
    expect(ics).not.toContain('CANARY'); expect(rows[0].teacherName).toBe(`T-${input.sessions[0].teacher_id}`);
  });
  it('keeps unknown room IDs as separate lanes; never parses multi-room labels',()=>{
    const input=fixture([meeting(1),{ ...meeting(2),room_id:uuid(301) },{ ...meeting(3),room_id:'' }]);
    input.rooms[0].name='SY1 & SY2'; input.rooms[1].name='SY1 & SY2';
    const layout=buildDayLanes(buildSafeDay(input),day,'rooms');
    expect(layout.lanes).toHaveLength(3); expect(layout.lanes.flatMap(l=>l.cards)).toHaveLength(3);
    expect(layout.lanes.map(l=>l.label)).not.toContain('SY1 & SY2');
  });
  it('accepts the two known Ekkamai spellings and Online while retaining missing room meetings',()=>{
    expect(safeRoom({ id:uuid(1),name:'EK.2',branch:'Ekkamai' })).toEqual({ name:'EK2',branch:'Eakamai' });
    expect(safeRoom({ id:uuid(1),name:'Z3',branch:'Online' })).toEqual({ name:'Z3',branch:'Online' });
    expect(buildSafeDay(fixture([{ ...meeting(1),room_id:'' }]))[0].branchKey).toBe('unassigned');
  });
});
describe('resource conflicts use actual unfiltered intervals',()=>{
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
  it.each(['rooms','teachers'] as const)('keeps all 70 meetings and no visual rectangles overlap in %s mode',mode=>{
    const rows=buildSafeDay(fixture(Array.from({ length:70 },(_,n)=>({ ...meeting(n+1,8+n%12,9+n%12),teacher_id:uuid(200+n%4) }))));
    for(const scale of [2,4]) {
      const layout=buildDayLanes(rows,day,mode,scale); expect(layout.lanes.flatMap(l=>l.cards)).toHaveLength(70);
      for(const lane of layout.lanes) for(const a of lane.cards) for(const b of lane.cards) {
        expect(a.width).toBeGreaterThanOrEqual(240);
        if(a===b || a.track!==b.track) continue;
        expect(a.start*scale+a.width<=b.start*scale || b.start*scale+b.width<=a.start*scale).toBe(true);
      }
    }
  });
  it('uses subrows for adjacent tiny cards without falsely labelling actual overlap',()=>{
    const input=fixture([{ ...meeting(1),starts_at:at(10),ends_at:at(10,5) },{ ...meeting(2),starts_at:at(10,5),ends_at:at(10,10) }]);
    const rows=buildSafeDay(input),layout=buildDayLanes(rows,day,'rooms');
    expect(layout.lanes[0].tracks).toBe(2); expect([...dayConflicts(rows).values()].every(c=>!c.room&&!c.teacher&&!c.shared)).toBe(true);
  });
  it('clips overnight meetings to this day without dropping them or hiding long meetings',()=>{
    const input=fixture([{ ...meeting(1),starts_at:'2026-10-04T23:00:00+07:00',ends_at:at(3) },{ ...meeting(2),starts_at:at(23),ends_at:'2026-10-06T01:00:00+07:00' },meeting(3,8,21)]);
    const rows=buildSafeDay(input),layout=buildDayLanes(rows,day,'rooms');
    expect(rows).toHaveLength(3); expect(layout.from).toBe(0); expect(layout.to).toBe(1440);
    expect(layout.lanes[0].cards.map(c=>[c.start,c.end])).toEqual([[0,180],[480,1260],[1380,1440]]);
  });
});
