import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { classSetupEn } from '../../i18n/class-setup.en';
import { classSetupTh } from '../../i18n/class-setup.th';
import { newSetupPupil, type SetupPupil, type SetupRequest, type SetupResult, type SetupPupilIssue } from './classSetup';
import { allFamiliesConfirmed, clearFamilyEmail, pupilFamilies, retainFamilyConfirmations } from './admin-v2/guidedSetupPupilsModel';
import { FamilyMatchNotice } from './admin-v2/FamilyMatchNotice';
import { useFamilyMatches, type FamilyMatchSummary } from './admin-v2/useFamilyMatches';
import './setup-results.css';

export const useClassSetupCopy = () => useAuth().locale === 'en' ? classSetupEn : classSetupTh;
const target = { minHeight: 44 };
const cards = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: 16 };

export function SetupPupils({ rows, onChange, platform, disabled, onConsent, onFamilyMatches, issues = [] }: {
  rows: SetupPupil[]; onChange: (rows: SetupPupil[]) => void; platform: string; disabled: boolean;
  onConsent: (value: boolean) => void; onFamilyMatches?: (summary: FamilyMatchSummary) => void;
  issues?: SetupPupilIssue[];
}) {
  const copy = useClassSetupCopy(), id = useId();
  // One tick per family; a tick is dropped as soon as that family's email or children change.
  const [confirmed, setConfirmed] = useState<string[]>([]);
  const [cleared, setCleared] = useState(false);
  const emails = useRef(new Map<string, HTMLInputElement>()), focusEmail = useRef<string | null>(null);
  const families = useMemo(() => pupilFamilies(rows, platform), [rows, platform]);
  const match = useFamilyMatches(families, onFamilyMatches);
  const allConfirmed = allFamiliesConfirmed(families, confirmed);
  useEffect(() => { setConfirmed(previous => { const next = retainFamilyConfirmations(previous, families); return next.length === previous.length ? previous : next; }); }, [families]);
  useEffect(() => { onConsent(allConfirmed); }, [allConfirmed, onConsent]);
  useEffect(() => { if (focusEmail.current) { emails.current.get(focusEmail.current)?.focus(); focusEmail.current = null; } }, [rows]);
  const invalid=(rowId:string,field:SetupPupilIssue['field'])=>issues.some(issue=>issue.row_id===rowId&&(issue.field===field||(!issue.field&&(issue.code.startsWith('username')?field==='username':issue.code.startsWith('parent')?field==='parent_email':true))));
  const change = (next: SetupPupil[]) => { setCleared(false); onChange(next); };
  const update = (rowId: string, field: keyof SetupPupil, value: string) => change(rows.map(row => row.row_id === rowId ? { ...row, [field]: value } : row));
  const familyEmail = (row: SetupPupil) => row.parent_email.trim().toLowerCase();
  const matchedHere = (row: SetupPupil) => match.matches.has(familyEmail(row)) && rows.find(item => familyEmail(item) === familyEmail(row)) === row;
  const notThisFamily = (email: string) => {
    focusEmail.current = rows.find(row => familyEmail(row) === email)?.row_id ?? null;
    change(clearFamilyEmail(rows, email));
    setCleared(true);
  };
  return <section aria-labelledby={`${id}-heading`}><h3 id={`${id}-heading`}>{copy.pupils}</h3><p>{copy.optional}</p>
    {platform !== 'ours' && <p className="ops-muted">{copy.noLogin}</p>}
    <p className="ops-muted" id={`${id}-parent-help`}>{copy.parentHelp}</p>
    <div style={cards}>{rows.map((row,index) => <fieldset key={row.row_id} disabled={disabled} className="ops-panel" style={{ minWidth: 0 }}>
      <legend>{copy.pupil(index+1)}</legend>
      <p id={`${id}-${row.row_id}-errors`} role={issues.some(i=>i.row_id===row.row_id)?'alert':undefined}>{issues.filter(i=>i.row_id===row.row_id).map(i=>Object.hasOwn(copy.errors,i.code)?copy.errors[i.code as keyof typeof copy.errors]:copy.errors.conflict).join(' ')}</p>
      <label className="ops-field">{copy.name}<input style={target} autoComplete="off" value={row.display_name} aria-invalid={invalid(row.row_id,'display_name')} maxLength={100} required aria-describedby={`${id}-${row.row_id}-name-help ${id}-${row.row_id}-errors`} onChange={event => update(row.row_id,'display_name',event.target.value)}/><small id={`${id}-${row.row_id}-name-help`}>{copy.nameHelp}</small></label>
      {platform === 'ours' && <label className="ops-field">{copy.username}<input style={target} autoComplete="off" autoCapitalize="none" spellCheck={false} value={row.username} aria-invalid={invalid(row.row_id,'username')} pattern="[a-z0-9][a-z0-9._\-]{2,39}" minLength={3} maxLength={40} required aria-describedby={`${id}-${row.row_id}-username ${id}-${row.row_id}-errors`} onChange={event => update(row.row_id,'username',event.target.value)}/><small id={`${id}-${row.row_id}-username`}>{copy.usernameHelp}</small></label>}
      <label className="ops-field">{copy.parentEmail}<input ref={node => { if (node) emails.current.set(row.row_id, node); else emails.current.delete(row.row_id); }} style={target} type="email" autoComplete="off" autoCapitalize="none" spellCheck={false} value={row.parent_email} aria-invalid={invalid(row.row_id,'parent_email')} maxLength={254} aria-describedby={`${id}-parent-help ${id}-${row.row_id}-errors`} onChange={event => update(row.row_id,'parent_email',event.target.value)}/></label>
      {matchedHere(row) && <FamilyMatchNotice email={familyEmail(row)} count={match.matches.get(familyEmail(row)) ?? 0}
        joined={match.joined.includes(familyEmail(row))} onUse={() => match.accept(familyEmail(row))} onNew={() => notThisFamily(familyEmail(row))}/>}
      <button type="button" style={target} aria-label={`${copy.remove} · ${copy.pupil(index+1)}${row.display_name ? ` · ${row.display_name}` : ''}`} onClick={() => change(rows.filter(item => item.row_id !== row.row_id))}>{copy.remove}</button>
    </fieldset>)}</div>
    {cleared && <p role="status">{copy.newFamilyHelp}</p>}
    <button type="button" style={target} disabled={disabled || rows.length >= 25} onClick={() => change([...rows,newSetupPupil()])}>{copy.add}</button>
    {rows.length >= 25 && <p role="status">{copy.limit}</p>}
    {families.map(family => <label key={family.key} style={{ display: 'flex', gap: 12, alignItems: 'center', minHeight: 44, marginTop: 12 }}><input type="checkbox" disabled={disabled} checked={confirmed.includes(family.key)} onChange={event => setConfirmed(event.target.checked ? [...confirmed, family.key] : confirmed.filter(key => key !== family.key))}/>
      <span><strong>{family.email}</strong> · {family.children.map(child => child.display_name || copy.pupil(rows.indexOf(child) + 1)).join(', ')}<br/>{copy.consent}</span></label>)}
  </section>;
}

export function SetupResults({ request, result, onContinue, onClear }: { request: SetupRequest; result: SetupResult; onContinue: () => void; onClear?:()=>void }) {
  const copy = useClassSetupCopy(), id = useId();
  const heading = useRef<HTMLHeadingElement>(null), sheet = useRef<HTMLElement>(null);
  const [cleared,setCleared] = useState(false);
  useEffect(()=>{heading.current?.focus();},[result]);
  useEffect(()=>{const clean=()=>sheet.current?.removeAttribute('data-print');window.addEventListener('afterprint',clean);return()=>window.removeEventListener('afterprint',clean);},[]);
  const parentEmails = [...new Set(request.pupils.map(row => row.parent_email.trim().toLowerCase()).filter(Boolean))];
  return <section ref={sheet} className="setup-results" aria-labelledby={`${id}-heading`}><h3 ref={heading} tabIndex={-1} id={`${id}-heading`}>{copy.results}</h3><p role="status">{result.ok?copy.success:copy.partialHelp}</p><p className="ops-flag">{copy.secure}</p>
    <div className="setup-result-actions"><button type="button" style={target} disabled={cleared} onClick={()=>{sheet.current?.setAttribute('data-print','');window.print();}}>{copy.print}</button>{result.ok&&<button type="button" style={target} onClick={()=>{setCleared(true);onClear?.();}}>{copy.clear}</button>}<p>{copy.clearWarning}</p></div>
    {cleared ? <p role="status">{copy.cleared}</p> : <>
    <div style={cards}>{request.pupils.map((pupil,index) => {
      const row = result.rows.find(item => item.row_id === pupil.row_id);
      const complete = row?.status === 'complete';
      const failure = row?.code && Object.hasOwn(copy.errors,row.code) ? copy.errors[row.code as keyof typeof copy.errors] : copy.errors.unknown;
      return <article key={pupil.row_id} className="ops-panel" style={{ minWidth: 0, overflowWrap: 'anywhere' }}><h4>{copy.pupil(index+1)} · {pupil.display_name}</h4><p><strong>{complete ? copy.done : row?.status === 'failed' ? copy.failed : copy.pending}</strong></p>
        {!complete && <p>{failure}</p>}
        {row?.student_id && request.class.learning_platform === 'ours' && <><h5>{copy.studentAccounts}</h5><dl><dt>{copy.username}</dt><dd>{pupil.username}</dd><dt>{copy.password}</dt><dd><code>{pupil.temporary_password}</code></dd></dl><p>{copy.studentChange}</p></>}
        {request.class.learning_platform !== 'ours' && <p>{copy.rosterOnly}</p>}
        {row?.parent_status === 'failed' && <p>{copy.parentNotLinked}</p>}
      </article>;
    })}</div>
    {!!parentEmails.length && <><h4>{copy.parents}</h4><div style={cards}>{parentEmails.map(email => {
      const pupils = request.pupils.filter(pupil => pupil.parent_email.trim().toLowerCase() === email);
      const created = pupils.find(pupil => result.rows.some(row => row.row_id === pupil.row_id && row.parent_status === 'created'));
      const existing = pupils.some(pupil => result.rows.some(row => row.row_id === pupil.row_id && row.parent_status === 'existing'));
      return <article key={email} className="ops-panel" style={{ minWidth: 0, overflowWrap: 'anywhere' }}><h5>{email}</h5>
        {created ? <><dl><dt>{copy.email}</dt><dd>{email}</dd><dt>{copy.password}</dt><dd><code>{created.parent_password}</code></dd></dl><p>{copy.parentChange}</p></> : existing ? <p>{copy.existingParent}</p> : <p>{copy.parentNotLinked}</p>}
      </article>;
    })}</div></>}
    </>}
    {result.ok ? <button type="button" style={target} onClick={onContinue}>{copy.continue}</button> : <a style={{...target,display:'inline-flex',alignItems:'center',padding:'8px 12px'}} href={`/admin/classes?class=${encodeURIComponent(result.class_id)}`} target="_blank" rel="noopener noreferrer">{copy.continuePartial}</a>}
  </section>;
}
