import { parseAttendance, parseDuration, parseSessionTime, parseTimestamp } from '../../import/history.ts';
import { checkLayout } from '../layout.ts';
import { Counts } from '../output.ts';
import type { Code } from '../codes.ts';
import { ascii, bangkok, canonical, digest, hasLink, isoDate, minute, note, requireHistory, SHA, sourceKey, UUID } from './canonical.ts';
import { keyRegistry, packHistory, personKey, pinDecisions, problemOf, resolveClass, resolvePerson, uniqueMap } from './model.ts';
import type { DecisionMap, Person, PlanRow, Report, ReportDecision, SourceFile, SourceRecord, Window, WireClass } from './types.ts';

/** Nothing outside rule 11: notably no language, attachment, email, phone, IDs or raw whole-row retention. */
export const HISTORY_COLUMNS = [4,5,6,7,8,9,10,11,12,...Array.from({length:24},(_,i)=>13+i),38] as const;
export function allowedCells(row: readonly string[]) {
  return HISTORY_COLUMNS.map(i => row[i].replace(/\r\n?/g, '\n').normalize('NFC'));
}
type Candidate = { record: SourceRecord; value: PlanRow; overlap: boolean };
const KINDS = ['private','group','weekly','intensive','intro','makeup','catchup'];
/** H0 F9: one begin-run entry for any number of feedback exports. Duplicates
 * remain in the sorted list; the hash describes the exact input multiset. */
export function historyFiles(files: readonly Pick<SourceFile, 'sha256'>[]) {
  requireHistory(files.length > 0 && files.every(f => SHA.test(f.sha256)));
  return [{ role: 'feedback' as const, sha256: digest(files.map(f => f.sha256).sort(ascii)) }];
}
export function projectHistory(files: readonly SourceFile[], decisions: DecisionMap, key: Uint8Array, window: Window, previous?: DecisionMap) {
  const provenance = historyFiles(files);
  isoDate(window.from); isoDate(window.to); requireHistory(window.from <= window.to, 'history_date');
  const cutover = minute(window.cutover);
  requireHistory(Date.parse(window.to + 'T00:00:00+07:00') + 86400000 <= cutover, 'history_date');
  const decisionSha256 = pinDecisions(decisions, previous), derive = keyRegistry(key);
  const classDecisions = uniqueMap(decisions.classes), personDecisions = uniqueMap(decisions.people);
  const classes = new Map<string, WireClass>(), people = new Map<string, Person>(), bad = new Map<string, Code>();
  const owners = new Map<string, Set<string>>();
  const claim = (ref: string, id: string, equivalent?: (other: string) => boolean) => {
    const ids = owners.get(ref) ?? new Set<string>();
    for (const old of ids) if (old !== id && !equivalent?.(old)) {
      bad.set(old, 'key_collision'); bad.set(id, 'key_collision');
    }
    ids.add(id); owners.set(ref, ids);
  };
  const invalidateCollisions = () => {
    for (const ref of derive.collisions) for (const owner of owners.get(ref) ?? []) bad.set(owner, 'key_collision');
    for (const id of classes.keys()) if (bad.has('class:'+id)) classes.delete(id);
    for (const id of people.keys()) if (bad.has('person:'+id)) people.delete(id);
  };
  for (const d of classDecisions.values()) {
    try { const c = resolveClass(d, derive); claim(c.source_key,'class:'+d.id,old=>canonical(classes.get(old.slice(6)))===canonical(c)); classes.set(d.id,c); }
    catch(e) { bad.set('class:'+d.id,problemOf(e)); }
  }
  invalidateCollisions();
  for (const d of personDecisions.values()) {
    try {
      const p = resolvePerson(d, classes, derive), refs = [personKey(p), ...p.aliases, ...(p.profile_id ? ['pid:'+p.profile_id] : [])];
      for (const ref of new Set(refs)) claim(ref,'person:'+d.id);
      people.set(d.id,p);
    } catch(e) { bad.set('person:'+d.id,problemOf(e)); }
  }
  // Both owners stay in the private review result; neither can feed a plan.
  invalidateCollisions();
  const decisionReviews = [...bad].sort(([a],[b])=>ascii(a,b)).map(([id,code])=>({
    rowId:id.replace(/^class:/,'cls:'), problems:[code],
  }));
  const bySource = new Map<string, ReportDecision>();
  for (const d of decisions.reports) { requireHistory(/^src:[0-9a-f]{64}$/.test(d.source) && !bySource.has(d.source)); bySource.set(d.source,d); }
  const records: SourceRecord[] = [], candidates: Candidate[] = [];
  const counts = new Counts(); let sourceSlots = 0, matched = 0, excluded = 0, unmatched = 0;
  for(const review of decisionReviews) for(const problem of review.problems) counts.add('history.decision_reviews.'+problem);
  for (const file of files) {
    requireHistory(SHA.test(file.sha256)); checkLayout('feedback',[file.records[0]]);
    for (let n=1; n<file.records.length; n++) {
      const row = file.records[n];
      const record: SourceRecord = { file:file.sha256, record:n+1, source:null, disposition:'needs_review', problems:[] }; records.push(record);
      if (row.length!==51) { record.disposition='structurally_invalid'; record.problems=['layout_mismatch']; continue; }
      const cells = allowedCells(row);
      if (cells.every(v=>!v.trim())) { record.disposition='blank_skipped'; continue; }
      record.source=sourceKey(cells,key); const d=bySource.get(record.source);
      for(let slot=0;slot<8;slot++) {
        if(row.slice(13+slot*3,16+slot*3).every(v=>!v.trim())) continue;
        sourceSlots++; const sd=d?.slots.find(s=>s.slot===slot);
        if(sd?.action==='exclude') excluded++;
        else if(sd?.action==='match' && sd.person_id!==null && people.has(sd.person_id)) matched++;
        else unmatched++;
      }
      try {
        if (d?.action==='exclude') { record.disposition='explicitly_excluded'; continue; }
        // Submission fractions are provenance only; truncate, never round into a different second.
        const submissionText=row[4].replace(/(\d{1,2}:\d{2}:\d{2})\.\d+(\s*)$/,'$1$2');
        const submitted = submissionText.trim() ? parseTimestamp(submissionText).value : null;
        const sourceStart = parseSessionTime(row[8], submitted ?? '').value;
        const start = d?.starts_at ?? (sourceStart ? bangkok(Date.parse(sourceStart)) : null);
        requireHistory(start,'history_date'); const startMs=minute(start), date=start.slice(0,10);
        if(date<window.from || date>window.to) { record.disposition='out_of_window'; continue; }
        requireHistory(startMs<cutover,'history_date');
        requireHistory(d && d.action==='accept','decision_missing');
        const cls=d.class_id === null ? null : classes.get(d.class_id);
        requireHistory(cls,bad.get('class:'+d.class_id) ?? 'class_anchor_missing');
        requireHistory((cls.starts_on===null || date>=cls.starts_on) && (cls.ends_on===null || date<=cls.ends_on),'history_date');
        const author=d.author_id===null ? null : people.get(d.author_id);
        requireHistory(author,bad.get('person:'+d.author_id) ?? 'history_author');
        requireHistory(personDecisions.get(d.author_id!)?.primary?.role !== 'pupil','history_author');
        const length=d.duration_minutes ?? parseDuration(row[38]).value;
        requireHistory(length!==null && Number.isInteger(length) && length>0 && length<=480,'history_duration');
        requireHistory(d.room_id===null || UUID.test(d.room_id)); requireHistory(d.kind===null || KINDS.includes(d.kind));
        const meeting={source_key:derive('hm',[cls.source_key,start.slice(0,16)]), starts_at:start, ends_at:bangkok(startMs+length*60000),room_id:d.room_id,kind:d.kind};
        const authored=personKey(author), reportKey=derive('hr',[meeting.source_key,authored]);
        const submittedValue=d.submitted_at ?? (submitted ? bangkok(Date.parse(submitted)) : null);
        if(row[4].trim()) requireHistory(submittedValue!==null,'history_date');
        if(submittedValue!==null) { requireHistory(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+07:00$/.test(submittedValue),'history_date'); isoDate(submittedValue.slice(0,10)); requireHistory(Number.isFinite(Date.parse(submittedValue)) && bangkok(Date.parse(submittedValue))===submittedValue,'history_date'); }
        const lessons=(d.lessons ?? (row[11] === '' ? [] : [row[11]])).map(s=>s.replace(/\r\n?/g,'\n').normalize('NFC').trim());
        // A link is named first: a long link is one to remove, not text to shorten (Relief 8 Oct 23:40 P3).
        requireHistory(!lessons.some(hasLink),'history_link');
        // Do not silently erase a supplied token. A genuinely missing lesson is
        // [], while whitespace / zero-width-only tokens need an admin decision.
        requireHistory(lessons.every(s=>s.replace(/[\u200B-\u200D\u2060\uFEFF]/gu,'').trim().length>0),'history_invalid');
        requireHistory(lessons.length<=20 && lessons.every(s=>s.length>0 && [...s].length<=80),'history_text_limit');
        requireHistory(lessons.every(s=>!/\p{Cc}/u.test(s)),'history_invalid');
        const totals=row[10].trim() ? parseAttendance(row[10]).value : null;
        requireHistory(!row[10].trim() || totals!==null || d.reported_present!==null && d.reported_total!==null,'history_attendance');
        const present=d.reported_present ?? totals?.present ?? null, total=d.reported_total ?? totals?.total ?? null;
        requireHistory([present,total].every(v=>v===null || Number.isInteger(v) && v>=0 && v<=200) && (present===null || total===null || present<=total),'history_attendance');
        const selected=new Map([[authored,author]]), attendance:Report['attendance']=[];
        requireHistory(new Set(d.slots.map(s=>s.slot)).size===d.slots.length && d.slots.every(s=>Number.isInteger(s.slot)&&s.slot>=0&&s.slot<8),'history_attendance');
        for(let slot=0;slot<8;slot++) {
          const values=row.slice(13+slot*3,16+slot*3); if(values.every(v=>!v.trim())) continue;
          const sd=d.slots.find(s=>s.slot===slot);
          if(sd?.action==='exclude') continue;
          requireHistory(sd && sd.action==='match' && sd.person_id!==null && people.has(sd.person_id),bad.get('person:'+sd?.person_id) ?? 'history_person');
          requireHistory(personDecisions.get(sd.person_id)?.primary?.role !== 'teacher','history_person');
          const p=people.get(sd.person_id)!; const pk=personKey(p);
          requireHistory(!attendance.some(a=>a.person===pk),'history_attendance');
          requireHistory(['present','absent','unknown'].includes(sd.status),'history_attendance');
          attendance.push({ person:pk,status:sd.status,comment:note(sd.comment ?? values[2]) }); selected.set(pk,p);
        }
        const body={source_key:reportKey,author:authored,submitted_at:submittedValue,lessons,reported_present:present,reported_total:total,class_note:note(d.class_note ?? row[12]),attendance:attendance.sort((a,b)=>ascii(a.person,b.person))};
        const report={...body,decision_sha256:digest(body)};
        candidates.push({ record,value:{class:cls,meeting,people:[...selected.values()].sort((a,b)=>ascii(personKey(a),personKey(b))),reports:[report]},overlap:d.overlap_accepted });
      } catch(e) { record.problems=[problemOf(e)]; }
    }
  }
  const groups=new Map<string,Candidate[]>();
  for(const c of candidates) {
    if ([c.value.meeting.source_key,...c.value.reports.map(r=>r.source_key)].some(ref=>derive.collisions.has(ref))) {
      c.record.problems=['key_collision']; continue;
    }
    const group=groups.get(c.value.meeting.source_key)??[];group.push(c);groups.set(c.value.meeting.source_key,group);
  }
  const approved:{value:PlanRow; sources:Candidate[]}[]=[];
  const flag=(cs:Candidate[],code:Code) => cs.forEach(c=>{c.record.disposition='needs_review';c.record.problems=[code];});
  for(const sources of groups.values()) {
    const first=sources[0].value;
    if(sources.some(c=>canonical(c.value.meeting)!==canonical(first.meeting) || canonical(c.value.class)!==canonical(first.class))) {flag(sources,'meeting_conflict');continue;}
    const reportGroups=new Map<string,Candidate[]>();
    for(const c of sources) { const id=c.value.reports[0].source_key;const g=reportGroups.get(id)??[];g.push(c);reportGroups.set(id,g); }
    if([...reportGroups.values()].some(g=>g.some(c=>c.value.reports[0].decision_sha256!==g[0].value.reports[0].decision_sha256))) {flag(sources,'history_decision_changed');continue;}
    const allPeople=new Map<string,Person>(); sources.forEach(c=>c.value.people.forEach(p=>allPeople.set(personKey(p),p)));
    const value={...first,people:[...allPeople.values()].sort((a,b)=>ascii(personKey(a),personKey(b))),reports:[...reportGroups.values()].map(g=>g[0].value.reports[0]).sort((a,b)=>ascii(a.source_key,b.source_key))};
    try {packHistory([value]);}catch {flag(sources,'meeting_too_large');continue;}
    for(const g of reportGroups.values()) g.forEach((c,i)=>{c.record.disposition=i===0?'accepted':'exact_duplicate';});
    approved.push({value,sources});
  }
  approved.sort((a,b)=>ascii(a.value.meeting.starts_at,b.value.meeting.starts_at)||ascii(a.value.meeting.source_key,b.value.meeting.source_key));
  // Review overlapping author reports or known rooms unless every involved source was explicitly accepted.
  const conflicting=new Set<string>();
  for(let i=0;i<approved.length;i++) for(let j=i+1;j<approved.length;j++) {
    const a=approved[i],b=approved[j];if(b.value.meeting.starts_at>=a.value.meeting.ends_at) break;
    const room=a.value.meeting.room_id!==null && a.value.meeting.room_id===b.value.meeting.room_id;
    const teacher=a.value.reports.some(r=>b.value.reports.some(s=>r.author===s.author));
    if((room||teacher) && ![...a.sources,...b.sources].every(c=>c.overlap)) {conflicting.add(a.value.meeting.source_key);conflicting.add(b.value.meeting.source_key);}
  }
  approved.filter(a=>conflicting.has(a.value.meeting.source_key)).forEach(a=>flag(a.sources,'history_overlap'));
  const plan=approved.filter(a=>!conflicting.has(a.value.meeting.source_key)).map(a=>a.value);
  counts.add('history.source_records',records.length);
  for(const disposition of ['structurally_invalid','blank_skipped','out_of_window','exact_duplicate','needs_review','explicitly_excluded','accepted'] as const) counts.add('history.'+disposition,records.filter(r=>r.disposition===disposition).length);
  counts.add('history.parsed',records.filter(r=>!['structurally_invalid','blank_skipped'].includes(r.disposition)).length);
  for(const r of records) for(const p of r.problems) counts.add('history.problems.'+p);
  counts.add('history.meetings',plan.length);counts.add('history.reports',plan.reduce((n,p)=>n+p.reports.length,0));
  counts.add('history.people',plan.reduce((n,p)=>n+p.people.length,0));
  counts.add('history.aliases',plan.reduce((n,p)=>n+p.people.reduce((m,q)=>m+q.aliases.length,0),0));
  for(const status of ['present','absent','unknown'] as const) counts.add('history.attendance.'+status,plan.reduce((n,p)=>n+p.reports.reduce((m,r)=>m+r.attendance.filter(a=>a.status===status).length,0),0));
  counts.add('history.notes',plan.reduce((n,p)=>n+p.reports.reduce((m,r)=>m+Number(r.class_note!==null)+r.attendance.filter(a=>a.comment!==null).length,0),0));
  counts.add('history.slots',sourceSlots);counts.add('history.matched',matched);counts.add('history.unmatched',unmatched);counts.add('history.excluded',excluded);
  for(const row of plan) counts.addByDate('history.meetings',row.meeting.starts_at.slice(0,10));
  return {version:1 as const,window,files:provenance,decisionSha256,planSha256:digest(plan),plan,batches:packHistory(plan),records,decisionReviews,counts};
}
