import { describe,expect,it } from 'vitest';
import { auditActionLabel, auditEntityLabel, auditMeetingTitle, dedupeAuditEvents, loadAuditPage, readableAuditEvent, validAuditFilters, type AuditFilters } from './auditHistory';
const filters: AuditFilters = { action:'',actor:'',from:'',to:'',session:'' };
const data = { profiles:[{id:'t1',display_name:'Teacher One'},{id:'t2',display_name:'Teacher Two'}],rooms:[{id:'r1',name:'SY1'},{id:'r2',name:'SY2'}] };
describe('readable audit events',() => {
  it('localizes generic actions and entity context, and shows generic meeting snapshot facts',() => {
    expect(auditActionLabel('update','en')).toBe('Updated');
    expect(auditActionLabel('update','th')).not.toBe('update');
    expect(auditEntityLabel('pay_rates','th')).toBe('อัตราค่าสอน');
    const event = readableAuditEvent({action:'update',entity:'sessions',detail:{after:{status:'cancelled',starts_at:'2026-10-16T06:00:00Z'}}},data,'en');
    expect(event.changes.find(change => change.label==='Status')?.after).toBe('Cancelled');
    expect(event.changes.find(change => change.label==='Start')?.after).toContain('13:00');
  });
  it('describes teacher self-moves with both Bangkok dates',() => {
    const event = readableAuditEvent({action:'session.moved',detail:{from:'2026-10-16T06:00:00Z',to:'2026-10-17T07:00:00Z'}},data,'en');
    expect(event.changes[0].before).toContain('16 Oct 2026');
    expect(event.changes[0].after).toContain('17 Oct 2026');
  });
  it('names a linked meeting using class, date, teacher and room; unavailable meetings do not expose UUIDs',() => {
    const context={...data,classes:[{id:'c',name:'Demo class'}],sessions:[{id:'s',class_id:'c',teacher_id:'t1',room_id:'r1',starts_at:'2026-10-16T06:00:00Z'}]};
    expect(auditMeetingTitle('s',context,'en')).toContain('Demo class');
    expect(auditMeetingTitle('s',context,'en')).toContain('Teacher One · SY1');
    expect(auditMeetingTitle('missing',context,'en')).toBe('Meeting details are no longer available.');
  });
  it('shows a named teacher/room change and recorded reason without exposing a JSON-only summary',() => {
    const event = {action:'session.edited',detail:{from:{teacher_id:'t1',room_id:'r1'},to:{teacher_id:'t2',room_id:'r2'},reason:'Cover arranged'}};
    expect(readableAuditEvent(event,data,'en')).toEqual({title:'Meeting changed',reason:'Cover arranged',changes:[{label:'Teacher',before:'Teacher One',after:'Teacher Two'},{label:'Room',before:'SY1',after:'SY2'}]});
    expect(readableAuditEvent(event,data,'th').changes[0].label).toBe('ครู');
  });
  it('includes the year and Bangkok time in a moved meeting; absent legacy reason stays explicit',() => {
    const result = readableAuditEvent({action:'session.rescheduled',detail:{from:'2025-10-16T06:00:00Z',to:'2026-10-16T07:00:00Z'}},data,'en');
    expect(result.changes[0].before).toContain('2025');expect(result.changes[0].before).toContain('13:00');expect(result.changes[0].after).toContain('14:00');expect(result.reason).toBeNull();
  });
  it('does not invent a change when an older event has no snapshot',() => {
    expect(readableAuditEvent({action:'session.cancelled',detail:{reason:'Holiday'}},data,'en')).toEqual({title:'Meeting cancelled',reason:'Holiday',changes:[]});
  });
  it('folds only a matching move/edit pair and retains nearby or different moves',() => {
    const common = {org_id:'o',entity:'sessions',entity_id:'s',actor_id:'a',created_at:'2026-10-16T00:00:00Z'};
    const moved = {...common,id:1,action:'session.rescheduled',detail:{from:'A',to:'B'}};
    const edited = {...common,id:2,action:'session.edited',detail:{from:{starts_at:'A'},to:{starts_at:'B'}}};
    const different = {...moved,id:3,detail:{from:'B',to:'C'}};
    const nearby = {...moved,id:4,created_at:'2026-10-16T00:00:01Z'};
    expect(dedupeAuditEvents([moved,edited,different,nearby]).map(e=>e.id)).toEqual([2,3,4]);
  });
  it('folds generic session update snapshots only when every recorded field survives in the named event',() => {
    const common={org_id:'org',entity:'sessions',entity_id:'s',actor_id:'a',created_at:'T'};
    const generic={...common,id:1,action:'update',detail:{after:{status:'cancelled',starts_at:'A',room_id:'r'}}};
    const cancelled={...common,id:2,action:'session.cancelled',detail:{to:{status:'cancelled',starts_at:'A',room_id:'r'},reason:'Holiday'}};
    const intermediate={...generic,id:3,detail:{after:{status:'scheduled',starts_at:'A',room_id:'r'}}};
    const extra={...generic,id:4,detail:{after:{status:'cancelled',starts_at:'A',room_id:'r',teacher_id:'teacher'}}};
    expect(dedupeAuditEvents([generic,cancelled,intermediate,extra]).map(e=>e.id)).toEqual([2,3,4]);
  });
});
describe('server-paged audit history',() => {
  it('finds a cross-page generic cancellation companion using its complete trigger snapshot',async () => {
    const calls:unknown[][]=[];
    const event={id:1,org_id:'org',entity:'sessions',entity_id:'s',actor_id:'a',created_at:'T',action:'update',detail:{after:{status:'cancelled',starts_at:'A'}}};
    const client:any={from:()=>{
      const q:any={};
      for(const method of ['select','eq','is','in','order']) q[method]=(...args:unknown[])=>{calls.push([method,...args]);return q;};
      q.range=()=>Promise.resolve({data:[event],error:null});
      q.limit=()=>Promise.resolve({data:[{id:2}],error:null});
      return q;
    }};
    expect((await loadAuditPage(client,'org',filters,1)).rows).toEqual([]);
    expect(calls).toContainEqual(['in','action',['session.edited','session.cancelled']]);
    expect(calls).toContainEqual(['eq','detail->to->>status','cancelled']);
    expect(calls).toContainEqual(['eq','detail->to->>starts_at','A']);
    expect(calls).toContainEqual(['is','detail->to->>room_id',null]);
    expect((await loadAuditPage(client,'org',{...filters,action:'update'},1)).rows).toEqual([event]);
  });
  it('folds a move whose richer edit is on the previous page, but keeps explicit move filters',async () => {
    const common={org_id:'org',entity:'sessions',entity_id:'s',actor_id:null,created_at:'2026-10-16T00:00:00Z'};
    const move={...common,id:25,action:'session.rescheduled',detail:{from:'A',to:'B'}};
    const edit={...common,id:26,action:'session.edited',detail:{from:{starts_at:'A'},to:{starts_at:'B'}}};
    const records:any[]=[...Array.from({length:24},(_,i)=>({...common,id:100+i,action:'session.created'})),edit,move];
    const calls:unknown[][]=[];
    const client:any={from:()=>{
      const predicates:((row:any)=>boolean)[]=[];
      const query:any={select:()=>query,order:()=>query};
      query.eq=(key:string,value:unknown)=>{calls.push(['eq',key,value]);predicates.push(row=>key.includes('->') ? (key.includes('from') ? row.detail?.from?.starts_at : row.detail?.to?.starts_at)===value : row[key]===value);return query;};
      query.is=(key:string,value:unknown)=>{calls.push(['is',key,value]);predicates.push(row=>row[key]===value);return query;};
      query.range=(from:number,to:number)=>Promise.resolve({data:records.filter(row=>predicates.every(p=>p(row))).slice(from,to+1),error:null});
      query.limit=(count:number)=>Promise.resolve({data:records.filter(row=>predicates.every(p=>p(row))).slice(0,count),error:null});
      return query;
    }};
    expect((await loadAuditPage(client,'org',filters,0)).rows.map(row=>row.id)).toContain(26);
    expect((await loadAuditPage(client,'org',filters,1)).rows).toEqual([]);
    expect(calls).toContainEqual(['is','actor_id',null]);
    expect(calls).toContainEqual(['eq','detail->from->>starts_at','A']);
    expect((await loadAuditPage(client,'org',{...filters,action:'session.rescheduled'},0)).rows.map(row=>row.id)).toEqual([25]);
    records[24]={...edit,actor_id:'different'};
    expect((await loadAuditPage(client,'org',filters,1)).rows.map(row=>row.id)).toEqual([25]);
  });
  it('rejects malformed meeting ids, impossible dates and reversed ranges',() => {
    expect(validAuditFilters({...filters,session:'bad'})).toBe(false);
    expect(validAuditFilters({...filters,from:'2026-02-30'})).toBe(false);
    expect(validAuditFilters({...filters,from:'2026-10-17',to:'2026-10-16'})).toBe(false);
  });
  it('scopes every page to the org and filters on the server with a next-page sentinel',async () => {
    const calls: unknown[][]=[];
    const query: any = {};
    for(const method of ['select','eq','gte','lt','order']) query[method]=(...args:unknown[]) => {calls.push([method,...args]);return query;};
    query.range=(...args:unknown[])=>{calls.push(['range',...args]);return Promise.resolve({data:Array.from({length:26},(_,id)=>({id})),error:null});};
    const client:any={from:(table:string)=>{calls.push(['from',table]);return query;}};
    const session='11111111-1111-4111-8111-111111111111';
    const result=await loadAuditPage(client,'org',{...filters,session,action:'session.cancelled',from:'2026-10-16',to:'2026-10-16'},9);
    expect(calls).toContainEqual(['eq','org_id','org']);expect(calls).toContainEqual(['eq','entity_id',session]);
    expect(calls).toContainEqual(['gte','created_at','2026-10-16T00:00:00+07:00']);expect(calls).toContainEqual(['lt','created_at','2026-10-16T17:00:00.000Z']);
    expect(calls).toContainEqual(['range',225,250]);expect(result.rows).toHaveLength(25);expect(result.hasNext).toBe(true);
    expect(calls).toContainEqual(['from','audit_log']);expect(calls).not.toContainEqual(['from','audit_events']);expect(result.hiddenToday).toBe(0);
  });
  it('step 6: the new view reads audit_events by subject, hides list views on the server and counts today\'s hidden ones',async () => {
    const calls: unknown[][]=[];
    const query: any = {};
    for(const method of ['eq','gte','lt','order']) query[method]=(...args:unknown[]) => {calls.push([method,...args]);return query;};
    query.select=(...args:unknown[])=>{calls.push(['select',...args]);return args[1] ? {...query,eq:(...a:unknown[])=>{calls.push(['count-eq',...a]);return {eq:(...b:unknown[])=>{calls.push(['count-eq',...b]);return {gte:(...c:unknown[])=>{calls.push(['count-gte',...c]);return Promise.resolve({count:3,error:null});}};}};}} : query;};
    query.range=()=>Promise.resolve({data:[{id:1,action:'teaching_log.approved',subject:'reports'}],error:null});
    const client:any={from:(table:string)=>{calls.push(['from',table]);return query;}};
    const result=await loadAuditPage(client,'org',{...filters,subject:'reports'},0,true);
    expect(calls).toContainEqual(['from','audit_events']);expect(calls).not.toContainEqual(['from','audit_log']);
    expect(calls).toContainEqual(['select','id,org_id,created_at,actor_id,action,entity,entity_id,detail,subject']);
    expect(calls).toContainEqual(['eq','subject','reports']);expect(calls).toContainEqual(['eq','list_view',false]);
    expect(calls).toContainEqual(['count-eq','list_view',true]);
    expect(calls.find(call=>call[0]==='count-gte')?.[2]).toMatch(/^\d{4}-\d{2}-\d{2}T00:00:00\+07:00$/);
    expect(result).toMatchObject({rows:[{id:1}],hiddenToday:3});
    calls.length=0;
    expect((await loadAuditPage(client,'org',{...filters,lists:'1'},0,true)).hiddenToday).toBe(0);
    expect(calls.some(call=>call[1]==='list_view')).toBe(false);expect(calls.some(call=>call[1]==='subject')).toBe(false);
  });
  it('step 6: rejects an unknown subject or list switch value',() => {
    expect(validAuditFilters({...filters,subject:'other'})).toBe(false);
    expect(validAuditFilters({...filters,subject:'pay',lists:'yes'})).toBe(false);
    expect(validAuditFilters({...filters,subject:'families',lists:'1'})).toBe(true);
  });
});
