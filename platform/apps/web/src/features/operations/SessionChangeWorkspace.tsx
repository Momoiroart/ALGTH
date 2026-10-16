import { TeacherSwapPanel } from './TeacherSwapPanel';
import { teacherSwapEn, teacherSwapTh } from '../../i18n/teacher-swap';
import { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { rangeEn, rangeTh } from '../../i18n/session-range';
import { SessionEdit } from './SessionEdit';
import { SessionRangeEdit } from './SessionRangeEdit';
import type { OpsData, Row } from './useOps';
export function SessionChangeWorkspace(props:{session:Row;data:OpsData;disabled:boolean;cutover?:string;onSaved:()=>void;onLocked:(value:boolean)=>void}) {
  const {locale}=useAuth(),copy=locale==='en'?rangeEn:rangeTh;
  const swapCopy=locale==='en'?teacherSwapEn:teacherSwapTh;
  const [scope,setScope]=useState<'single'|'range'|'teacher'>('single'),[visited,setVisited]=useState(false),[teacherVisited,setTeacherVisited]=useState(false);
  const [teacherLocked,setTeacherLocked]=useState(false);
  const [singleLocked,setSingleLocked]=useState(false),[rangeLocked,setRangeLocked]=useState(false);
  useEffect(()=>{props.onLocked(singleLocked||rangeLocked||teacherLocked);},[singleLocked,rangeLocked,teacherLocked,props.onLocked]);
  useEffect(()=>()=>props.onLocked(false),[props.onLocked]);
  return <section><fieldset disabled={props.disabled||singleLocked||rangeLocked||teacherLocked} className="ops-toolbar session-change-scope"><legend>{copy.scope}</legend>
    <label className="ops-check"><input type="radio" name="editScope" checked={scope==='single'} onChange={()=>setScope('single')}/>{copy.single}</label>
    <label className="ops-check"><input type="radio" name="editScope" checked={scope==='range'} onChange={()=>{setVisited(true);setScope('range');}}/>{copy.range}</label>
    <label className="ops-check"><input type="radio" name="editScope" checked={scope==='teacher'} onChange={()=>{setTeacherVisited(true);setScope('teacher');}}/>{swapCopy.scope}</label>
  </fieldset>
    <div hidden={scope!=='single'}><SessionEdit {...props} disabled={props.disabled||rangeLocked||teacherLocked} onLocked={setSingleLocked}/></div>
    {visited&&<div hidden={scope!=='range'}><SessionRangeEdit {...props} disabled={props.disabled||singleLocked||teacherLocked} onLocked={setRangeLocked}/></div>}
    {teacherVisited&&<div hidden={scope!=='teacher'}><TeacherSwapPanel {...props} disabled={props.disabled||singleLocked||rangeLocked} onLocked={setTeacherLocked}/></div>}
  </section>;
}
