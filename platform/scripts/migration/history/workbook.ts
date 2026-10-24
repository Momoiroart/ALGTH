import { parseCsv } from '../../import/csv.ts';
import { tabText, type Tab, type TabSpec } from '../workbook.ts';
import { codeTokens, isCodeShape } from '../parse.ts';
import { MigrationError } from '../errors.ts';
import { canonical, hasLink, requireHistory, sourceKey } from './canonical.ts';
import { allowedCells } from './project.ts';
import type { ClassDecision, DecisionMap, PersonDecision, ReportDecision, SourceFile } from './types.ts';

const spec=(name:string,columns:string[],decisions:string[]):TabSpec=>({name,columns:['row_id',...columns,...decisions],decisions});
/** Free-form decision text uses JSON cells so CSV formula guards never change it. */
export const HISTORY_TABS = {
  classes:spec('history-classes',[],['class_id','code','branch','course_id','anchor','ends_on']),
  people:spec('history-people',[],['primary','aliases','profile_id','ref','display_name']),
  reports:spec('history-reports',['source_teacher','source_time','source_code','source_course','source_duration','source_totals','source_lessons','source_note','source_slots'],['action','class_id','author_id','starts_at','duration_minutes','submitted_at','room_id','kind','lessons','reported_present','reported_total','class_note','slots','overlap_accepted']),
};
const json = (s:string) => { try { return JSON.parse(s) as unknown; } catch { requireHistory(false,'decision_invalid'); } };
const str = (s:string) => s.trim() || null;
const jsonText = (s:string) => { const value=s.trim()?json(s):null;requireHistory(value===null||typeof value==='string','decision_invalid');return value; };
const number = (s:string) => { if(!s.trim())return null;requireHistory(/^\d+$/.test(s),'decision_invalid');return Number(s); };
const encoded=(row:Record<string,unknown>) => Object.fromEntries(Object.entries(row).map(([k,v])=>[k,Array.isArray(v)||(typeof v==='object'&&v!==null)?canonical(v):typeof v==='boolean'?String(v):v])) as Record<string,string|number|null>;
/** Display only: never used as a decision or as the input to a wire hash. A cell with a link is replaced whole: masking
 * part by part left the tail of a link split by a space, a line break, NBSP, U+3000 or U+FEFF visible (Relief 8 Oct
 * 23:40 P1: a Drive file id is the secret itself, DATA_RULES 11). */
const maskLinks=(s:string)=>{const text=s.replace(/\r\n?/g,'\n').normalize('NFC');return hasLink(text)?'[link removed]':text;};
const linked=(value:unknown):boolean=>typeof value==='string'?hasLink(value.replace(/\r\n?/g,'\n').normalize('NFC'))
  :Array.isArray(value)?value.some(linked):value!==null&&typeof value==='object'&&Object.values(value).some(linked);
/**
 * A link in an accepted decision stops the export with the tab's own code and the decision's CSV row (the header is
 * row 1) and column, both 1-based; positions only, never text (Relief 8 Oct 23:40 P3, codes chosen 9 Oct 00:11).
 * A report decision whose source is not in the files has no row in the tab, so only its column is given.
 */
function refuseDecisionLinks(code:'history_link_classes'|'history_link_people'|'history_link_reports',spec:TabSpec,rows:{row?:number;decision:object}[]):void {
  for(const {row,decision} of rows) for(const [key,value] of Object.entries(decision)) if(linked(value)) {
    const column=spec.columns.indexOf(key==='id'||key==='source'?'row_id':key);
    throw new MigrationError(code,{...(row===undefined?{}:{row}),...(column<0?{}:{column:column+1})});
  }
}
/** In-memory only. Caller must use the reviewed private writer; never print returned tabs or JSON. */
export function historyWorkbook(files:readonly SourceFile[],map:DecisionMap,key:Uint8Array):Record<keyof typeof HISTORY_TABS,string> {
  const sourceRows=new Map<string,readonly string[]>();
  for(const file of files) for(const row of file.records.slice(1)) if(row.length===51 && allowedCells(row).some(s=>s.trim())) sourceRows.set(sourceKey(allowedCells(row),key),row);
  // Accepted decisions are not display cells. Refuse rather than alter their text or silently accept a mask.
  const order=[...sourceRows.keys()];
  refuseDecisionLinks('history_link_classes',HISTORY_TABS.classes,map.classes.map((decision,k)=>({row:k+2,decision})));
  refuseDecisionLinks('history_link_people',HISTORY_TABS.people,map.people.map((decision,k)=>({row:k+2,decision})));
  refuseDecisionLinks('history_link_reports',HISTORY_TABS.reports,map.reports.map(decision=>{const at=order.indexOf(decision.source);return {...(at<0?{}:{row:at+2}),decision};}));
  const reports=new Map(map.reports.map(d=>[d.source,d]));
  const tabs:Record<keyof typeof HISTORY_TABS,Tab>={
    classes:{...HISTORY_TABS.classes,rows:map.classes.map(({id,...d})=>({row_id:'cls:'+id,...encoded(d),code:canonical(d.code)}))},
    people:{...HISTORY_TABS.people,rows:map.people.map(({id,...d})=>({row_id:'person:'+id,...encoded(d),display_name:canonical(d.display_name)}))},
    reports:{...HISTORY_TABS.reports,rows:[...sourceRows].map(([id,row])=>{
      const d=reports.get(id),{source:_,...rest}=d??{source:id};
      return {row_id:id,source_teacher:maskLinks(row[5]),source_time:maskLinks(row[8]),source_code:maskLinks(codeTokens(row[6]).filter(isCodeShape).join(' ')),source_course:maskLinks(row[9]),source_duration:maskLinks(row[38]),source_totals:maskLinks(row[10]),source_lessons:maskLinks(row[11]),source_note:maskLinks(row[12]),source_slots:canonical(Array.from({length:8},(_,slot)=>({slot,nickname:maskLinks(row[13+slot*3]),status:maskLinks(row[14+slot*3]),comment:maskLinks(row[15+slot*3])}))),...encoded(rest),...(d?{class_note:canonical(d.class_note)}:{})};
    })},
  };
  return {classes:tabText(tabs.classes),people:tabText(tabs.people),reports:tabText(tabs.reports)};
}
function read(text:string,s:TabSpec) {
  requireHistory(text.startsWith('\uFEFF'),'workbook_not_utf8'); const rows=parseCsv(text),header=rows.shift();
  requireHistory(canonical(header)===canonical(s.columns),'workbook_layout_changed');
  const ids=new Set<string>();
  return rows.filter(r=>r.some(c=>c.trim())).map(r=>{
    requireHistory(r.length===s.columns.length,'workbook_row_width');
    const id=r[0].trim();requireHistory(!ids.has(id),'workbook_row_id');ids.add(id);
    return {id,values:Object.fromEntries(s.decisions.map(k=>[k,r[s.columns.indexOf(k)]]))};
  });
}
/** Reads decision columns only. Unknown/changed source keys cannot be accepted through edited display columns. */
export function readHistoryWorkbook(texts:Record<keyof typeof HISTORY_TABS,string>,knownSources:ReadonlySet<string>):DecisionMap {
  const classes=read(texts.classes,HISTORY_TABS.classes).map(({id,values:v}):ClassDecision=>{
    requireHistory(/^cls:[a-z][a-z\d_-]{0,79}$/.test(id),'workbook_row_id');
    return {id:id.slice(4),class_id:str(v.class_id),code:jsonText(v.code),branch:str(v.branch),course_id:str(v.course_id),anchor:str(v.anchor),ends_on:str(v.ends_on)};
  });
  const people=read(texts.people,HISTORY_TABS.people).map(({id,values:v}):PersonDecision=>{
    requireHistory(/^person:[a-z][a-z\d_-]{0,79}$/.test(id),'workbook_row_id');
    const primary=v.primary.trim()?json(v.primary):null,aliases=v.aliases.trim()?json(v.aliases):[];
    requireHistory(primary===null || typeof primary==='object'&&!Array.isArray(primary),'decision_invalid');requireHistory(Array.isArray(aliases),'decision_invalid');
    return {id:id.slice(7),primary:primary as PersonDecision['primary'],aliases:aliases as PersonDecision['aliases'],profile_id:str(v.profile_id),ref:str(v.ref),display_name:jsonText(v.display_name)};
  });
  const reports:ReportDecision[]=[];
  for(const {id,values:v} of read(texts.reports,HISTORY_TABS.reports)) {
    requireHistory(knownSources.has(id),'plan_changed');
    if(!v.action.trim())continue;
    requireHistory(['accept','exclude'].includes(v.action),'decision_invalid');
    requireHistory(['','true','false'].includes(v.overlap_accepted),'decision_invalid');
    const lessons=v.lessons.trim()?json(v.lessons):null,slots=v.slots.trim()?json(v.slots):[];
    const classNote=v.class_note.trim()?json(v.class_note):null;
    requireHistory(classNote===null||typeof classNote==='string','decision_invalid');
    requireHistory(lessons===null||Array.isArray(lessons)&&lessons.every(s=>typeof s==='string'),'decision_invalid');requireHistory(Array.isArray(slots),'decision_invalid');
    reports.push({source:id,action:v.action as ReportDecision['action'],class_id:str(v.class_id),author_id:str(v.author_id),starts_at:str(v.starts_at),duration_minutes:number(v.duration_minutes),submitted_at:str(v.submitted_at),room_id:str(v.room_id),kind:str(v.kind) as ReportDecision['kind'],lessons:lessons as string[]|null,reported_present:number(v.reported_present),reported_total:number(v.reported_total),class_note:classNote,slots:slots as ReportDecision['slots'],overlap_accepted:v.overlap_accepted==='true'});
  }
  return {version:1,classes,people,reports};
}
