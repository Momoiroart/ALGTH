import { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { rangeEn, rangeTh } from '../../i18n/session-range';
import { SessionEdit } from './SessionEdit';
import { SessionRangeEdit } from './SessionRangeEdit';
import type { OpsData, Row } from './useOps';
export function SessionChangeWorkspace(props:{session:Row;data:OpsData;disabled:boolean;cutover?:string;onSaved:()=>void;onLocked:(value:boolean)=>void}) {
  const {locale}=useAuth(),copy=locale==='en'?rangeEn:rangeTh;
  const [scope,setScope]=useState<'single'|'range'>('single'),[visited,setVisited]=useState(false);
  const [singleLocked,setSingleLocked]=useState(false),[rangeLocked,setRangeLocked]=useState(false);
  useEffect(()=>{props.onLocked(singleLocked||rangeLocked);},[singleLocked,rangeLocked,props.onLocked]);
  useEffect(()=>()=>props.onLocked(false),[props.onLocked]);
  return <section><fieldset disabled={props.disabled||singleLocked||rangeLocked} className="ops-toolbar session-change-scope"><legend>{copy.scope}</legend>
    <label className="ops-check"><input type="radio" name="editScope" checked={scope==='single'} onChange={()=>setScope('single')}/>{copy.single}</label>
    <label className="ops-check"><input type="radio" name="editScope" checked={scope==='range'} onChange={()=>{setVisited(true);setScope('range');}}/>{copy.range}</label>
  </fieldset>
    <div hidden={scope!=='single'}><SessionEdit {...props} disabled={props.disabled||rangeLocked} onLocked={setSingleLocked}/></div>
    {visited&&<div hidden={scope!=='range'}><SessionRangeEdit {...props} disabled={props.disabled||singleLocked} onLocked={setRangeLocked}/></div>}
  </section>;
}
