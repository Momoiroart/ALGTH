import { describe, expect, it } from 'vitest';
import vectors from './fixtures/history-v1.json';
import { canonical, historyKey } from './canonical.ts';
import { projectHistory } from './project.ts';
import { syntheticHistory, SYNTHETIC_KEY } from './synthetic.ts';
import { keyRegistry, resolveClass, resolvePerson } from './model.ts';

describe('frozen H0 v1 cross-language vectors (independent Python standard library)', () => {
  it.each(vectors.keys)('pins $label preimage and literal 64-bit key', vector => {
    expect(Buffer.from(SYNTHETIC_KEY).toString('hex')).toBe(vectors.key_hex);
    expect(canonical(['algth-history-key', 1, vector.kind, ...vector.parts])).toBe(vector.preimage);
    expect(historyKey(vector.kind as 'hc'|'hm'|'hr'|'hst', vector.parts, SYNTHETIC_KEY)).toBe(vector.result);
  });
  it('pins Thai, quotes, newline and control-character JSON bytes', () => {
    expect(canonical(vectors.canonical.value)).toBe(vectors.canonical.expected);
  });
  it('pins current-class tuple selection and all four complete person wire forms', () => {
    const s=syntheticHistory(1,1), derive=keyRegistry(SYNTHETIC_KEY);
    const profile='00000000-0000-0000-0000-000000000123';
    expect(resolveClass({id:'current',class_id:profile,code:null,branch:null,course_id:null,anchor:null,ends_on:null},derive)).toEqual({
      source_key:vectors.keys.find(k=>k.label==='current class')!.result,
      class_id:profile,code:null,branch:null,course_id:null,starts_on:null,ends_on:null,
    });
    const d=s.decisions.people[0], former=vectors.wire.people.find(p=>p.display_name==='Demo instructor 0 0')!;
    expect(resolvePerson(d,new Map(),derive)).toEqual(former);
    expect(resolvePerson({...d,profile_id:profile,display_name:null},new Map(),derive)).toEqual({...former,profile_id:profile,display_name:null});
    for(const ref of ['app:0123456789abcdef',null]) expect(resolvePerson({...d,primary:null,profile_id:profile,display_name:null,ref},new Map(),derive))
      .toEqual({ref,profile_id:profile,display_name:null,aliases:[]});
  });
  it('pins the projection caller using pid rather than app ref for a linked report author', () => {
    const s=syntheticHistory(1,1);
    s.file.records=s.file.records.slice(0,2);s.decisions.reports=s.decisions.reports.slice(0,1);
    Object.assign(s.decisions.people[0],{primary:null,profile_id:'00000000-0000-0000-0000-000000000123',ref:'app:0123456789abcdef',display_name:null});
    const report=projectHistory([s.file],s.decisions,s.key,s.window).plan[0].reports[0];
    expect(report.author).toBe('pid:00000000-0000-0000-0000-000000000123');
    expect(report.source_key).toBe(vectors.keys.find(k=>k.label==='linked report author')!.result);
  });
  it('pins the actual projection, every wire key, report decision, plan and numbered batch hashes', () => {
    const s = syntheticHistory(1, 1);
    s.file.records = s.file.records.slice(0, 2); s.decisions.reports = s.decisions.reports.slice(0, 1);
    const result = projectHistory([s.file], s.decisions, s.key, s.window);
    expect(result.plan).toEqual([vectors.wire]);
    const row = result.plan[0];
    for (const [kind, value] of Object.entries({row, class:row.class, meeting:row.meeting,
      person:row.people[0], report:row.reports[0], attendance:row.reports[0].attendance[0]})) {
      expect(Object.keys(value).sort()).toEqual(vectors.wire_keys[kind as keyof typeof vectors.wire_keys]);
    }
    expect(row.reports[0].decision_sha256).toBe(vectors.decision_sha256);
    expect(result.planSha256).toBe(vectors.plan_sha256);
    expect(result.batches[0].sha256).toBe(vectors.batch_sha256);
    expect(result.batches[0].rows).toEqual([{...vectors.wire, row:1}]);
  });
  it('pins the whole wire, plan and batch with an integer-discriminator alias',()=>{
    const s=syntheticHistory(1,1);
    s.file.records=s.file.records.slice(0,2);s.decisions.reports=s.decisions.reports.slice(0,1);
    s.decisions.people[0].aliases=[{role:'teacher',name:'Demo previous instructor',discriminator:2,class_id:null}];
    const result=projectHistory([s.file],s.decisions,s.key,s.window);
    expect(result.plan).toEqual([vectors.aliased_wire]);
    expect(result.planSha256).toBe(vectors.aliased_plan_sha256);
    expect(result.batches[0].sha256).toBe(vectors.aliased_batch_sha256);
  });
});
