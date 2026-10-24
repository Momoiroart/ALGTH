import { LAYOUT } from '../layout.ts';
import { addDays } from '../parse.ts';
import { digest, sourceKey } from './canonical.ts';
import { allowedCells } from './project.ts';
import type { DecisionMap, ReportDecision, SourceFile } from './types.ts';

/** Entirely invented; no reads, files, DB, clock or RNG. Separate from Phase 1 R17. */
export const SYNTHETIC_KEY = Uint8Array.from({length:32},(_,i)=>i);
export const HISTORY_WINDOW = {from:'2026-04-05',to:'2026-10-04',cutover:'2026-10-05T00:00:00+07:00'};
export function emptyDecision(source:string):ReportDecision {
  return {source,action:'accept',class_id:null,author_id:null,starts_at:null,duration_minutes:null,submitted_at:null,room_id:null,kind:null,lessons:null,reported_present:null,reported_total:null,class_note:null,slots:[],overlap_accepted:false};
}
export function syntheticHistory(classesPerBranch=101,weeks=27) {
  const decisions:DecisionMap={version:1,classes:[],people:[],reports:[]};
  const header=Array<string>(51).fill('');for(const [i,name]of Object.entries(LAYOUT.feedback.headers))header[Number(i)]=name;
  const records:string[][]=[header],branches=['Samyan','Pinklao','Ekkamai','Online'];
  const written=(date:string)=>`${date.slice(8)}/${date.slice(5,7)}/${date.slice(0,4)}, 10:00`;
  for(let b=0;b<branches.length;b++)for(let c=0;c<classesPerBranch;c++) {
    const id=`class_${b}_${c}`,code=String.fromCharCode(97+b)+String(c).padStart(3,'0');
    decisions.classes.push({id,class_id:null,code,branch:branches[b],course_id:null,anchor:'2026-04-01',ends_on:'2026-10-04'});
    const teacher=`teacher_${b}_${c}`;
    decisions.people.push({id:teacher,primary:{role:'teacher',name:`Demo instructor ${b} ${c}`,class_id:null,discriminator:null},aliases:[],profile_id:null,ref:null,display_name:`Demo instructor ${b} ${c}`});
    for(let p=0;p<2;p++) decisions.people.push({id:`pupil_${b}_${c}_${p}`,primary:{role:'pupil',name:`Demo pupil ${p}`,class_id:id,discriminator:null},aliases:[],profile_id:null,ref:null,display_name:`Demo pupil ${p}`});
    for(let w=0;w<weeks;w++) {
      const date=addDays('2026-04-05',w*7),row=Array<string>(51).fill('');
      row[4]=written(addDays(date,2));row[5]=`Demo instructor ${b} ${c}`;row[6]=code;row[7]='Weekly';row[8]=written(date);row[9]='Synthetic course';row[10]='1/2';row[11]='M1L1';row[12]='Synthetic class note\nSecond line';row[38]='1:30';
      for(let p=0;p<2;p++){row[13+p*3]=`Demo pupil ${p}`;row[14+p*3]=p===0?'present':'';row[15+p*3]='Synthetic pupil comment';}
      records.push(row); const source=sourceKey(allowedCells(row),SYNTHETIC_KEY);
      decisions.reports.push({...emptyDecision(source),class_id:id,author_id:teacher,kind:'weekly',slots:[0,1].map(p=>({slot:p,action:'match',person_id:`pupil_${b}_${c}_${p}`,status:p===0?'present':'unknown',comment:null}))});
    }
  }
  const file:SourceFile={sha256:digest(records),records};return {file,decisions,key:SYNTHETIC_KEY,window:HISTORY_WINDOW};
}
