import { classTeacherAt } from '../classTeacherAccess';
import { safeClassCode } from '../dayLanesModel';
import { classCoverEn, classCoverTh } from './class-cover.i18n';
import './cover-detail.css';
type Row=Record<string,any>;
export function classesWithoutTeacher(classes:Row[],date:string) {
  return classes.filter(row=>row.status==='active' && (!row.starts_on || row.starts_on <= date) && (!row.ends_on || row.ends_on >= date) && !classTeacherAt(row,date));
}
/** Class setup queue: never invents a meeting, time or available cover teacher. */
export function ClassCoverQueue({classes,selectedDate,locale,onOpen}:{classes:Row[];selectedDate:string;locale:'en'|'th';onOpen:(id:string)=>void}) {
  const text=locale==='th'?classCoverTh:classCoverEn;
  const rows=classesWithoutTeacher(classes,selectedDate);
  if(!rows.length)return null;
  return <section className="school-cover-detail" aria-label={text.title}><h3>{text.title} ({rows.length})</h3><p>{text.hint}</p><ul>{rows.map(row=><li key={row.id}><div className="school-cover-teacher"><strong>{safeClassCode({id:row.id,code:row.code,class_code:row.class_code})||text.unknown}</strong><button type="button" onClick={()=>onOpen(row.id)}>{text.open}</button></div></li>)}</ul></section>;
}
