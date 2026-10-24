import { createHash,createHmac } from 'node:crypto';
import { describe,expect,it } from 'vitest';
import { parseCsv } from '../../import/csv.ts';
import { toCSV } from '../../../apps/web/src/features/operations/csv.ts';
import { failureLine,isSafeLine } from '../output.ts';
import { mapError, MigrationError } from '../errors.ts';
import { keyedRef } from '../refs.ts';
import { canonical,digest,historyKey,historyName,note,sourceKey } from './canonical.ts';
import { keyRegistry,packHistory,personKey,pinDecisions,resolveClass,resolvePerson } from './model.ts';
import { allowedCells,historyFiles,projectHistory } from './project.ts';
import { syntheticHistory,SYNTHETIC_KEY } from './synthetic.ts';
import { historyWorkbook,readHistoryWorkbook } from './workbook.ts';
import type { DecisionMap,PlanRow,SourceFile } from './types.ts';

const fixture=()=>{
  const s=syntheticHistory(1,1);s.file.records=s.file.records.slice(0,2);s.decisions.reports=s.decisions.reports.slice(0,1);return s;
};
const run=(s:ReturnType<typeof fixture>)=>projectHistory([s.file],s.decisions,s.key,s.window);
function change(s:ReturnType<typeof fixture>,col:number,text:string){
  const row=[...s.file.records[1]];row[col]=text;s.file.records=[s.file.records[0],row];s.decisions.reports[0].source=sourceKey(allowedCells(row),s.key);s.file.sha256=digest(s.file.records);
}
describe('H0 revision 5 canonical keys and immutable decisions',()=>{
  it('pins the exact HMAC preimage without changing reg/app bytes',()=>{
    const tuple='["algth-history-key",1,"hst","teacher","Demo",null]';
    expect(historyKey('hst',['teacher','Demo',null],SYNTHETIC_KEY)).toBe('hst:'+createHmac('sha256',SYNTHETIC_KEY).update(tuple).digest('hex').slice(0,16));
    expect(keyedRef('reg',' Ab1 ',SYNTHETIC_KEY)).toBe('reg:'+createHmac('sha256',SYNTHETIC_KEY).update('reg\0AB1').digest('hex').slice(0,16));
  });
  it('canonicalizes object keys but keeps content array order',()=>{expect(canonical({z:[2,1],a:-0})).toBe('{"a":0,"z":[2,1]}');expect(digest({a:1,z:2})).toBe(digest({z:2,a:1}));});
  it.each([undefined,NaN,Infinity,new Date(),{a:undefined},'\ud800',Array(2)])('rejects non-JSON values without including them in errors',v=>{expect(()=>canonical(v)).toThrow('history_invalid');});
  it('normalizes zero-width names before NFC and keeps homonyms distinct',()=>{
    expect(historyName(' e\u200B\u0301  Demo ')).toBe('é Demo');
    expect(historyKey('hst',['teacher','Demo',null],SYNTHETIC_KEY)).not.toBe(historyKey('hst',['teacher','Demo',2],SYNTHETIC_KEY));
    expect(()=>historyKey('hst',['teacher','Demo',1],SYNTHETIC_KEY)).toThrow('ref_id_invalid');
  });
  it('uses ended anchors, not export dates, and pins class fields/homonym numbers',()=>{
    const s=fixture(),before=structuredClone(s.decisions);s.decisions.classes[0].anchor='2026-03-01';
    expect(()=>pinDecisions(s.decisions,before)).toThrow('history_decision_changed');
    const map=structuredClone(before);map.people[0].primary!.discriminator=2;expect(()=>pinDecisions(map,before)).toThrow('history_decision_changed');
  });
  it('supports the four person forms and retains hst identity after linking',()=>{
    const s=fixture(),derive=keyRegistry(s.key),cls=s.decisions.classes[0],classes=new Map([[cls.id,resolveClass(cls,derive)]]),d=s.decisions.people[0];
    const former=resolvePerson(d,classes,derive),id='00000000-0000-0000-0000-000000000123';
    const linked=resolvePerson({...d,profile_id:id,display_name:null},classes,derive);expect(personKey(linked)).toBe(personKey(former));
    expect(personKey(resolvePerson({...d,primary:null,profile_id:id,display_name:null,ref:'app:0123456789abcdef'},classes,derive))).toBe('pid:'+id);
    expect(personKey(resolvePerson({...d,primary:null,profile_id:id,display_name:null,ref:null},classes,derive))).toBe('pid:'+id);
  });
  it('sends both owners of a duplicate primary to review without throwing or choosing the first',()=>{
    const s=fixture();s.decisions.people[3].primary=structuredClone(s.decisions.people[0].primary);
    const r=run(s);expect(r.plan).toEqual([]);expect(r.records[0].problems).toEqual(['key_collision']);
    expect(r.decisionReviews).toEqual([{rowId:'person:teacher_0_0',problems:['key_collision']},{rowId:'person:teacher_1_0',problems:['key_collision']}]);
  });
  it('rejects untrusted nested decision fields, and aliases over the all-run limit',()=>{
    const s=fixture();(s.decisions.people[0].primary as unknown as Record<string,unknown>).email='CANARY.invalid';expect(()=>run(s)).toThrow('history_invalid');
    delete (s.decisions.people[0].primary as unknown as Record<string,unknown>).email;
    s.decisions.people[0].aliases=Array.from({length:21},(_,i)=>({...s.decisions.people[0].primary!,name:'Alias '+i}));
    expect(run(s).records[0].problems).toEqual(['alias_limit']);
  });
  it('holds every owner of a shared profile but retains unrelated reports',()=>{
    const s=syntheticHistory(1,1);
    for(const index of [0,3])Object.assign(s.decisions.people[index],{primary:null,profile_id:'00000000-0000-0000-0000-000000000123',display_name:null});
    const r=run(s);expect(r.plan).toHaveLength(2);
    expect(r.records.map(r=>r.disposition)).toEqual(['needs_review','needs_review','accepted','accepted']);
    expect(r.decisionReviews.map(r=>r.rowId)).toEqual(['person:teacher_0_0','person:teacher_1_0']);
  });
  it('holds both conflicting definitions of one current class',()=>{
    const s=fixture(),id='00000000-0000-0000-0000-000000000123';
    Object.assign(s.decisions.classes[0],{class_id:id,code:null,branch:null,anchor:null,ends_on:null});
    s.decisions.classes.push({...s.decisions.classes[0],id:'conflict',course_id:'00000000-0000-0000-0000-000000000456'});
    const r=run(s);expect(r.plan).toEqual([]);expect(r.decisionReviews).toEqual([
      {rowId:'cls:class_0_0',problems:['key_collision']},{rowId:'cls:conflict',problems:['key_collision']},
      {rowId:'person:pupil_0_0_0',problems:['history_person']},{rowId:'person:pupil_0_0_1',problems:['history_person']},
    ]);
    expect(r.records[0].problems).toEqual(['key_collision']);
  });
});
describe('minimal history projection',()=>{
  it('keeps source counts separate from matched and unknown attendance; deterministic hashes',()=>{
    const r=run(fixture());expect(r.plan).toHaveLength(1);expect(r.plan[0].reports[0]).toMatchObject({reported_present:1,reported_total:2});
    expect(r.plan[0].reports[0].attendance.map(a=>a.status).sort()).toEqual(['present','unknown']);
    expect(r.counts.lines().every(isSafeLine)).toBe(true);expect(r.counts.lines()).toContain('history.meetings.2026-04-05 <5');
    expect(r.planSha256).toBe(digest(r.plan));expect(r.batches[0].sha256).toBe(digest(r.batches[0].rows));
  });
  it('does not read excluded columns or copy source labels',()=>{
    const s=fixture(),row=[...s.file.records[1]];
    for(const i of [0,1,2,3,37,39,40,41,42,43,44,45,46,47,48,49,50]) Object.defineProperty(row,i,{get(){throw new Error('FORBIDDEN');}});
    s.file.records=[s.file.records[0],row];expect(run(s).plan).toHaveLength(1);
    expect(JSON.stringify(run(s).plan)).not.toContain('Synthetic course');
  });
  it('keeps full normalized notes, and refuses links or oversized text',()=>{
    expect(note('  A\r\nB\rC  ')).toBe('  A\nB\nC  ');expect(note(' \n ')).toBeNull();
    const s=fixture();change(s,12,'x'.repeat(50000));expect(run(s).plan[0].reports[0].class_note).toHaveLength(50000);
    change(s,12,'x'.repeat(50001));expect(run(s).records[0].problems).toEqual(['history_text_limit']);
    change(s,12,'Synthetic drive.google.com/test');expect(run(s).records[0].problems).toEqual(['history_link']);
    // Relief 9 Oct 00:24 P3: an oversized note with a link is reported as a link.
    change(s,12,'x'.repeat(50001)+' bit.ly/x');expect(run(s).records[0].problems).toEqual(['history_link']);
  });
  it('reports a long link in a lesson token as a link, not as text that is too long (Relief 23:40 P3)',()=>{
    const s=fixture();change(s,11,'https://drive.google.com/file/d/'+'a'.repeat(90)+'/view');
    expect(run(s).records[0].problems).toEqual(['history_link']);
  });
  it.each(['04/04/2026, 23:59','05/10/2026, 00:00'])('excludes by meeting date even with late submissions: %s',time=>{
    const s=fixture();change(s,8,time);expect(run(s).records[0].disposition).toBe('out_of_window');
  });
  it.each(['05/04/2026, 00:00','04/10/2026, 23:59'])('accepts both inclusive Bangkok edges: %s',time=>{
    const s=fixture();change(s,8,time);expect(run(s).plan).toHaveLength(1);
  });
  it('refuses seconds, ambiguous yearless dates and invalid or >8h durations',()=>{
    const s=fixture();change(s,8,'05/04/2026, 10:00:01');expect(run(s).records[0].problems).toEqual(['meeting_time_seconds']);
    change(s,4,'01/01/2026, 10:00');change(s,8,'31/12, 10:00');expect(run(s).records[0].problems).toEqual(['history_date']);
    change(s,8,'05/04/2026, 10:00');change(s,38,'9:00');expect(run(s).records[0].problems).toEqual(['history_duration']);
  });
  it('truncates submission fractions only, preserving meeting minutes and late submissions',()=>{
    const s=fixture();change(s,4,'31/12/2026, 23:59:59.999');expect(run(s).plan[0].reports[0].submitted_at).toBe('2026-12-31T23:59:59+07:00');
  });
  it('rejects invalid leap dates and changing cutover rather than clipping the window',()=>{
    const s=fixture();change(s,8,'29/02/2026, 10:00');expect(run(s).plan).toHaveLength(0);
    s.window={...s.window,cutover:'2026-10-04T12:00:00+07:00'};expect(()=>run(s)).toThrow('history_date');
  });
  it('refuses repeated pupils in a report',()=>{
    const s=fixture();s.decisions.reports[0].slots[1].person_id=s.decisions.reports[0].slots[0].person_id;
    expect(run(s).records[0].problems).toEqual(['history_attendance']);
  });
  it('holds unresolved authors, anchors and nicknames instead of guessing',()=>{
    const s=fixture();s.decisions.classes[0].anchor=null;expect(run(s).records[0].problems).toEqual(['class_anchor_missing']);
    s.decisions.classes[0].anchor='2026-04-01';s.decisions.reports[0].author_id=null;expect(run(s).records[0].problems).toEqual(['history_author']);
    s.decisions.reports[0].author_id='teacher_0_0';s.decisions.reports[0].slots=[];expect(run(s).records[0].problems).toEqual(['history_person']);
    expect(run(s).counts.lines()).toContain('history.unmatched 2');
  });
  it('deduplicates reordered and overlapping exports by logical reports',()=>{
    const s=syntheticHistory(2,2),a=projectHistory([s.file],s.decisions,s.key,s.window);
    const reversed:SourceFile={sha256:'a'.repeat(64),records:[s.file.records[0],...s.file.records.slice(1).reverse()]};
    const b=projectHistory([reversed,s.file],s.decisions,s.key,s.window);expect(b.planSha256).toBe(a.planSha256);expect(b.records.filter(r=>r.disposition==='exact_duplicate')).toHaveLength(16);
  });
  it('holds every variant of a changed report or meeting, never latest-wins',()=>{
    const s=fixture(),row=[...s.file.records[1]];row[12]='Changed synthetic note';const id=sourceKey(allowedCells(row),s.key);
    s.decisions.reports.push({...structuredClone(s.decisions.reports[0]),source:id});s.file.records=[...s.file.records,row];
    expect(run(s).records.every(r=>r.problems.includes('history_decision_changed'))).toBe(true);expect(run(s).plan).toHaveLength(0);
    row[38]='2:00';s.decisions.reports[1].source=sourceKey(allowedCells(row),s.key);expect(run(s).records.every(r=>r.problems.includes('meeting_conflict'))).toBe(true);
  });
  it('overlap requires explicit acknowledgement on both meetings',()=>{
    const s=syntheticHistory(1,1);s.decisions.reports[1].author_id=s.decisions.reports[0].author_id;
    let r=run(s);expect(r.records.filter(v=>v.problems.includes('history_overlap'))).toHaveLength(2);
    s.decisions.reports[0].overlap_accepted=s.decisions.reports[1].overlap_accepted=true;r=run(s);expect(r.plan).toHaveLength(4);
  });
  it('keeps every record in one terminal disposition with structural and blank records',()=>{
    const s=fixture();s.file.records=[...s.file.records,[],Array(51).fill('')];const r=run(s);
    expect(r.records.map(q=>q.disposition)).toEqual(['accepted','structurally_invalid','blank_skipped']);expect(r.counts.lines()).toContain('history.source_records 3');
  });
  it('never prints canary values in counts or mapped errors',()=>{
    const s=fixture();change(s,5,'CANARY_NAME');change(s,13,'CANARY_NICKNAME');change(s,12,'https://CANARY.invalid/secret');const r=run(s);
    expect(r.counts.lines().join('\n')+JSON.stringify([r.records,r.decisionReviews])).not.toContain('CANARY');
    expect(()=>canonical({bad:undefined})).toThrow('history_invalid');
    expect(failureLine(mapError(new MigrationError('history_invalid')))).toBe('error history_invalid');
  });
  it('counts an unreferenced held decision without exposing its name',()=>{
    const s=fixture();s.decisions.people[3].primary!.name='CANARY_PRIVATE\0';
    const r=run(s);expect(r.plan).toHaveLength(1);
    expect(r.decisionReviews).toEqual([{rowId:'person:teacher_1_0',problems:['history_person']}]);
    expect(r.counts.lines()).toContain('history.decision_reviews.history_person 1');
    expect(r.counts.lines().every(isSafeLine)).toBe(true);
    expect(r.counts.lines().join('\n')+JSON.stringify([r.records,r.decisionReviews])).not.toContain('CANARY');
  });
});
describe('H1 review-return controls',()=>{
  it.each([' ', '\t', '\u200B', '\u200C\u200D\u2060', ' \u200B \uFEFF '])('holds a supplied blank lesson token: %j', value=>{
    const s=fixture();change(s,11,value);
    expect(run(s).records[0]).toMatchObject({disposition:'needs_review',problems:['history_invalid']});
    s.decisions.reports[0].lessons=[value];
    expect(run(s).plan).toEqual([]);
    expect(run(s).records[0].problems).toEqual(['history_invalid']);
  });
  it('keeps a genuinely absent lesson distinct from a supplied empty token',()=>{
    const s=fixture();change(s,11,'');expect(run(s).plan[0].reports[0].lessons).toEqual([]);
    s.decisions.reports[0].lessons=[''];expect(run(s).records[0].problems).toEqual(['history_invalid']);
    s.decisions.reports[0].lessons=[];expect(run(s).plan).toHaveLength(1);
  });
  it.each(['M1\r\nL1','M1\nL1','M1\u0085L1'])('holds a lesson token containing a control character: %j',value=>{
    const s=fixture();change(s,11,value);expect(run(s).plan).toEqual([]);expect(run(s).records[0].problems).toEqual(['history_invalid']);
  });
  it('normalizes decomposed source lesson text before hashing',()=>{
    const s=fixture();change(s,11,'e\u0301');const a=run(s);change(s,11,'é');expect(run(s).planSha256).toBe(a.planSha256);
  });
  it('treats whitespace and zero-width-only notes as absent',()=>{expect(note(' \u200B\n\u2060\uFEFF ')).toBeNull();});
  it('accepts an admin-confirmed canonical ended code beyond legacy short-code syntax',()=>{
    const s=fixture();s.decisions.classes[0].code='spring-python-01';expect(run(s).plan[0].class.code).toBe('spring-python-01');
  });
  it('honours explicit exclude before attempting to parse an invalid source date',()=>{
    const s=fixture();change(s,8,'not a date');s.decisions.reports[0].action='exclude';
    expect(run(s).records[0]).toMatchObject({disposition:'explicitly_excluded',problems:[]});
  });
  it.each(['-Demo','+Demo','=Demo','@Demo'])('round trips formula-like display name %s without changing the plan',display_name=>{
    const s=fixture();s.decisions.people[0].display_name=display_name;
    const texts=historyWorkbook([s.file],s.decisions,s.key),map=readHistoryWorkbook(texts,new Set(s.decisions.reports.map(r=>r.source)));
    expect(map.people[0].display_name).toBe(display_name);
    expect(projectHistory([s.file],map,s.key,s.window).planSha256).toBe(run(s).planSha256);
  });
  it.each(['-demo','+demo','=demo','@demo',"'-demo"])('round trips canonical class code %s without changing its key',code=>{
    const s=fixture();s.decisions.classes[0].code=code;
    const texts=historyWorkbook([s.file],s.decisions,s.key),map=readHistoryWorkbook(texts,new Set(s.decisions.reports.map(r=>r.source)));
    expect(map.classes[0].code).toBe(code);
    expect(projectHistory([s.file],map,s.key,s.window).planSha256).toBe(run(s).planSha256);
  });
});
describe('whole meetings and workbook',()=>{
  it('splits before 1,000 distinct current refs plus profiles, not at 1,000 occurrences',()=>{
    const base=run(fixture()).plan[0];
    const plan:PlanRow[]=Array.from({length:6},(_,m)=>({...structuredClone(base),
      meeting:{...base.meeting,source_key:'hm:'+m.toString(16).padStart(16,'0')},
      people:Array.from({length:100},(_,i)=>({ref:(i%2?'app:':'reg:')+(m*100+i).toString(16).padStart(16,'0'),profile_id:'00000000-0000-0000-0000-'+(m*100+i).toString(16).padStart(12,'0'),display_name:null,aliases:[]})),
    }));
    const batches=packHistory(plan);
    expect(batches.map(b=>b.rows.length)).toEqual([5,1]);
    expect(batches[1].rows[0].row).toBe(1);
    for(const b of batches){expect(b.sha256).toBe(digest(b.rows));expect(b.bytes).toBe(Buffer.byteLength(canonical(b.rows),'utf8'));}
    // Same profiles/refs recur across meetings: they are only locked once.
    for(const row of plan)row.people=plan[0].people;
    expect(packHistory(plan).map(b=>b.rows.length)).toEqual([6]);
    // History refs do not count, but linked profiles still do.
    for(const [m,row]of plan.entries())row.people=Array.from({length:100},(_,i)=>({ref:'hst:'+(m*100+i).toString(16).padStart(16,'0'),profile_id:null,display_name:'Synthetic',aliases:[]}));
    expect(packHistory(plan).map(b=>b.rows.length)).toEqual([6]);
    const linked=Array.from({length:12},(_,m)=>({...structuredClone(base),
      meeting:{...base.meeting,source_key:'hm:'+m.toString(16).padStart(16,'0')},
      people:Array.from({length:100},(_,i)=>({ref:'hst:'+(m*100+i).toString(16).padStart(16,'0'),profile_id:'00000000-0000-0000-0000-'+(m*100+i).toString(16).padStart(12,'0'),display_name:null,aliases:[]})),
    }));
    expect(packHistory(linked).map(b=>b.rows.length)).toEqual([10,2]);
  });
  it('aggregates more than eight export hashes into one stable files entry',()=>{
    const files=Array.from({length:12},(_,i)=>({sha256:i.toString(16).padStart(64,'0')}));
    const expected=createHash('sha256').update(JSON.stringify(files.map(f=>f.sha256).sort()),'utf8').digest('hex');
    expect(historyFiles(files)).toEqual([{role:'feedback',sha256:expected}]);
    expect(historyFiles([...files].reverse())).toEqual(historyFiles(files));
    expect(historyFiles([...files,files[0]])).not.toEqual(historyFiles(files));
    expect(()=>historyFiles([])).toThrow('history_invalid');
    expect(()=>historyFiles([{sha256:'CANARY_INVALID'}])).toThrow('history_invalid');
    const s=fixture();expect(run(s).files).toEqual(historyFiles([s.file]));
  });
  it('packs max 50 rows, resets local row numbers and refuses oversize meetings',()=>{
    const s=syntheticHistory(3,6),r=run(s);expect(r.plan).toHaveLength(72);expect(r.batches.map(b=>b.rows.length)).toEqual([50,22]);expect(r.batches[1].rows[0].row).toBe(1);
    const huge=structuredClone(r.plan[0]);huge.reports[0].class_note='ก'.repeat(400000);expect(()=>packHistory([huge])).toThrow('meeting_too_large');
  });
  it('counts UTF-8 bytes, packs greedily before the cap and never splits a meeting',()=>{
    const s=syntheticHistory(1,1),r=run(s),plan=structuredClone(r.plan);
    for(const row of plan){row.reports[0].class_note='ก'.repeat(50000);for(const a of row.reports[0].attendance)a.comment='ก'.repeat(50000);}
    const batches=packHistory(plan);expect(batches.map(b=>b.rows.length)).toEqual([2,2]);
    expect(batches.every(b=>b.bytes===Buffer.byteLength(canonical(b.rows),'utf8')&&b.bytes<=1048576)).toBe(true);
    expect(()=>packHistory([...plan].reverse())).toThrow('history_invalid');
  });
  it('round trips decision columns and ignores edited display columns',()=>{
    const s=fixture(),texts=historyWorkbook([s.file],s.decisions,s.key),rows=parseCsv(texts.reports);rows[1][1]='NOT A DECISION';texts.reports=toCSV(rows);
    const m=readHistoryWorkbook(texts,new Set(s.decisions.reports.map(r=>r.source)));expect(projectHistory([s.file],m,s.key,s.window).planSha256).toBe(run(s).planSha256);
    rows[1][0]='src:'+'e'.repeat(64);texts.reports=toCSV(rows);expect(()=>readHistoryWorkbook(texts,new Set(s.decisions.reports.map(r=>r.source)))).toThrow('plan_changed');
  });
  it('leaves fresh workbook reports unapproved and protects formulas',()=>{
    const s=fixture();change(s,12,'=SYNTHETIC()');const empty:DecisionMap={version:1,classes:[],people:[],reports:[]},texts=historyWorkbook([s.file],empty,s.key);
    expect(texts.reports).toContain("'=SYNTHETIC()");expect(readHistoryWorkbook(texts,new Set(s.decisions.reports.map(r=>r.source))).reports).toEqual([]);
  });
  it('survives BOM and multiline quoted source cells',()=>{
    const s=fixture();change(s,12,'Line 1\n"Line 2"');s.file.records=parseCsv(toCSV(s.file.records.map(r=>[...r])));expect(run(s).plan[0].reports[0].class_note).toBe('Line 1\n"Line 2"');
  });
  it('provides >100 classes per branch and >1000 six-month reports without changing Phase 1 R17',()=>{
    const s=syntheticHistory(),r=run(s);expect(s.decisions.classes).toHaveLength(404);expect(r.plan).toHaveLength(10908);expect(r.records.every(v=>v.disposition==='accepted')).toBe(true);expect(r.plan.at(-1)!.meeting.starts_at.startsWith('2026-10-04')).toBe(true);
  // 10,908 meetings take about 35 s on a busy shared host (24 Oct, alone or in the suite), so allow 120 s.
  },120000);
});
