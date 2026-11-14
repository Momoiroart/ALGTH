import type { ReactNode } from 'react';
import { archiveGroups } from './classArchiveModel';
import type { Row } from './useOps';
import './class-archive.css';
/** `old` = card a3-classes: the register lists classes that ended long ago in one group of their own, after the rest. */
export function ClassArchiveGroups({rows,today,locale,listClass,renderRow,openId,searching=false,renderList,old}: {
 renderList?:(rows:Row[], groupName:string)=>ReactNode; rows:Row[]; today:string; locale:'en'|'th'; listClass:string; renderRow:(row:Row)=>ReactNode; openId?:string; searching?:boolean;
 old?:{test:(row:Row)=>boolean; title:string; note:string};
}) {
 const oldRows=old ? rows.filter(old.test) : [];
 const {current,years}=archiveGroups(old ? rows.filter(row=>!old.test(row)) : rows,today);
 const copy=locale==='en' ? {current:'Current and upcoming',past:'Past classes',unknown:'End date not recorded',help:'Past groups on this page are collapsed. Expand a year and month to view records; nothing is deleted.'} : {current:'\u0e04\u0e25\u0e32\u0e2a\u0e1b\u0e31\u0e08\u0e08\u0e38\u0e1a\u0e31\u0e19\u0e41\u0e25\u0e30\u0e17\u0e35\u0e48\u0e01\u0e33\u0e25\u0e31\u0e07\u0e08\u0e30\u0e21\u0e32',past:'\u0e04\u0e25\u0e32\u0e2a\u0e17\u0e35\u0e48\u0e1c\u0e48\u0e32\u0e19\u0e21\u0e32',unknown:'\u0e44\u0e21\u0e48\u0e21\u0e35\u0e27\u0e31\u0e19\u0e2a\u0e34\u0e49\u0e19\u0e2a\u0e38\u0e14',help:'\u0e02\u0e22\u0e32\u0e22\u0e1b\u0e35\u0e41\u0e25\u0e30\u0e40\u0e14\u0e37\u0e2d\u0e19\u0e40\u0e1e\u0e37\u0e48\u0e2d\u0e14\u0e39\u0e04\u0e25\u0e32\u0e2a\u0e17\u0e35\u0e48\u0e1c\u0e48\u0e32\u0e19\u0e21\u0e32\u0e43\u0e19\u0e2b\u0e19\u0e49\u0e32\u0e19\u0e35\u0e49 \u0e44\u0e21\u0e48\u0e21\u0e35\u0e01\u0e32\u0e23\u0e25\u0e1a\u0e02\u0e49\u0e2d\u0e21\u0e39\u0e25'};
 const list=(items:Row[], groupName:string) => renderList ? renderList(items,groupName) : <ul key={items[0]?.id} className={listClass}>{items.map(renderRow)}</ul>;
 return <div className="class-archive-groups">
  {current.length>0 && <section><h3>{copy.current} <small>({current.length})</small></h3>{list(current,copy.current)}</section>}
  {years.size>0 && <section><h3>{copy.past}</h3><p className="ops-muted">{copy.help}</p>{[...years].map(([year,months]) => <details key={year} open={searching || [...months.values()].some(items=>items.some(r=>r.id===openId)) || undefined}>
   <summary>{year==='unknown'?copy.unknown:new Intl.DateTimeFormat(locale,{year:'numeric',timeZone:'UTC'}).format(new Date(`${year}-06-01T00:00:00Z`))} <small>({[...months.values()].reduce((sum,items)=>sum+items.length,0)})</small></summary>
   {[...months].map(([month,items])=>month==='unknown'?list(items,`${copy.past}: ${copy.unknown}`):<details key={month} open={searching || items.some(r=>r.id===openId) || undefined}>
    <summary>{new Intl.DateTimeFormat(locale,{month:'long',timeZone:'UTC'}).format(new Date(`${month}-01T00:00:00Z`))} <small>({items.length})</small></summary>{list(items,`${copy.past}: ${new Intl.DateTimeFormat(locale,{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(`${month}-01T00:00:00Z`))}`)}
   </details>)}
  </details>)}</section>}
  {old && oldRows.length>0 && <section><h3>{old.title} <small>({oldRows.length})</small></h3><p className="ops-muted">{old.note}</p>{list(oldRows,old.title)}</section>}
 </div>;
}
