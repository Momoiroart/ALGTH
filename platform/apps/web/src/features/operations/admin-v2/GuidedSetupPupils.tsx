import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useAuth } from '../../auth/AuthProvider';
import { useClassSetupCopy } from '../SetupPupils';
import { newSetupPupil, setupPupilIssues, type SetupPupil, type SetupPupilIssue } from '../classSetup';
import { guidedSetupPupilsEn, guidedSetupPupilsTh } from '../../../i18n/guided-setup-pupils';
import { allFamiliesConfirmed, clearFamilyEmail, MAX_SETUP_PUPILS, parsePupilPaste, pupilFamilies, retainFamilyConfirmations } from './guidedSetupPupilsModel';
import { FamilyMatchNotice } from './FamilyMatchNotice';
import { useFamilyMatches, type FamilyMatchSummary } from './useFamilyMatches';
import './guided-setup-pupils.css';

export function GuidedSetupPupils({ rows, onChange, platform, disabled, onConsent, onFamilyMatches, issues = [] }: {
  rows: SetupPupil[]; onChange: (rows: SetupPupil[]) => void; platform: string; disabled: boolean;
  onConsent: (confirmed: boolean) => void; onFamilyMatches?: (summary: FamilyMatchSummary) => void; issues?: SetupPupilIssue[];
}) {
  const copy = useClassSetupCopy(), locale = useAuth().locale;
  const text = locale === 'en' ? guidedSetupPupilsEn : guidedSetupPupilsTh;
  const id = useId(), inputs = useRef(new Map<string, HTMLInputElement>()), emails = useRef(new Map<string, HTMLInputElement>());
  const focusRow = useRef<string | null>(null), focusEmail = useRef<string | null>(null);
  const [cleared, setCleared] = useState(false);
  const [paste, setPaste] = useState('');
  const [pasteResult, setPasteResult] = useState<ReturnType<typeof parsePupilPaste> | null>(null);
  const [confirmed, setConfirmed] = useState<string[]>([]);
  const consentCallback = useRef(onConsent);
  consentCallback.current = onConsent;
  useEffect(() => () => consentCallback.current(false), []);
  const families = useMemo(() => pupilFamilies(rows, platform), [rows, platform]);
  const match = useFamilyMatches(families, onFamilyMatches);
  const rowIssues = [...setupPupilIssues(rows, platform), ...issues];
  const allConfirmed = allFamiliesConfirmed(families, confirmed);
  useEffect(() => {
    setConfirmed(previous => {
      const next = retainFamilyConfirmations(previous, families);
      return next.length === previous.length ? previous : next;
    });
    onConsent(allConfirmed);
  }, [families, allConfirmed, onConsent]);
  useEffect(() => {
    if (focusRow.current && inputs.current.has(focusRow.current)) {
      inputs.current.get(focusRow.current)?.focus();
      focusRow.current = null;
    }
    if (focusEmail.current) { emails.current.get(focusEmail.current)?.focus(); focusEmail.current = null; }
  }, [rows]);
  const changeRows = (next: SetupPupil[]) => {
    setCleared(false);
    const nextFamilies = pupilFamilies(next, platform);
    const retained = retainFamilyConfirmations(confirmed, nextFamilies);
    setConfirmed(retained);
    onConsent(allFamiliesConfirmed(nextFamilies, retained));
    onChange(next);
  };
  const add = () => {
    if (disabled || rows.length >= MAX_SETUP_PUPILS) return;
    const row = newSetupPupil();
    focusRow.current = row.row_id;
    changeRows([...rows, row]);
  };
  const update = (rowId: string, field: keyof SetupPupil, value: string) =>
    changeRows(rows.map(row => row.row_id === rowId ? { ...row, [field]: value } : row));
  const familyEmail = (row: SetupPupil) => row.parent_email.trim().toLowerCase();
  const matchedHere = (row: SetupPupil) => match.matches.has(familyEmail(row)) && rows.find(item => familyEmail(item) === familyEmail(row)) === row;
  const notThisFamily = (email: string) => {
    focusEmail.current = rows.find(row => familyEmail(row) === email)?.row_id ?? null;
    changeRows(clearFamilyEmail(rows, email));
    setCleared(true);
  };
  return <section className="guided-pupils" aria-labelledby={`${id}-heading`}>
    <h3 id={`${id}-heading`}>{copy.pupils}</h3><p>{copy.optional}</p>
    {platform !== 'ours' && <p>{copy.noLogin}</p>}
    <details className="guided-pupils-paste">
      <summary>{text.paste}</summary>
      <label htmlFor={`${id}-paste`}>{platform === 'ours' ? text.pasteOurs : text.pasteOther}</label>
      <textarea id={`${id}-paste`} value={paste} disabled={disabled} rows={3} onChange={event => { setPaste(event.target.value); setPasteResult(null); }}/>
      <button type="button" disabled={disabled || !paste.trim()} onClick={() => {
        const result = parsePupilPaste(paste, platform, rows.length);
        setPasteResult(result);
        if (result.rows.length) { changeRows([...rows, ...result.rows]); setPaste(''); }
      }}>{text.apply}</button>
      {pasteResult && <p role="status">{pasteResult.overflow ? text.overflow(pasteResult.overflow) :
        pasteResult.invalidLines.length ? text.invalidLines(pasteResult.invalidLines.join(', ')) : text.added(pasteResult.rows.length)}</p>}
    </details>
    <p id={`${id}-help`}>{copy.nameHelp} {text.enter}</p>
    <div className="guided-pupils-count" role="status">{text.count(rows.length)}{rowIssues.length > 0 && <span>{text.invalid(new Set(rowIssues.map(issue => issue.row_id)).size)}</span>}</div>
    <div className="guided-pupils-rows">{rows.map((row, index) => {
      const errors = rowIssues.filter(issue => issue.row_id === row.row_id);
      const fields = ['display_name', ...(platform === 'ours' ? ['username'] as const : []), 'parent_email'] as const;
      return <fieldset key={row.row_id} disabled={disabled} className="guided-pupils-row">
        <legend>{copy.pupil(index + 1)}</legend>
        {fields.map(field => <label key={field} className="ops-field">
          {field === 'display_name' ? copy.name : field === 'username' ? copy.username : copy.parentEmail}
          <input ref={field === 'display_name' ? node => { if (node) inputs.current.set(row.row_id, node); else inputs.current.delete(row.row_id); }
            : field === 'parent_email' ? node => { if (node) emails.current.set(row.row_id, node); else emails.current.delete(row.row_id); } : undefined}
            type={field === 'parent_email' ? 'email' : 'text'} value={row[field]} autoComplete="off"
            autoCapitalize={field === 'display_name' ? 'words' : 'none'} spellCheck={false}
            aria-invalid={errors.some(issue => !issue.field || issue.field === field)}
            aria-describedby={`${id}-help ${id}-${row.row_id}-errors${field === 'username' ? ` ${id}-username` : ''}`}
            onChange={event => update(row.row_id, field, event.target.value)}
            onKeyDown={event => { if (event.key === 'Enter' && !event.nativeEvent.isComposing) { event.preventDefault(); add(); } }}/>
        </label>)}
        <button type="button" className="guided-pupils-remove" aria-label={`${copy.remove}: ${copy.pupil(index + 1)}${row.display_name ? ` · ${row.display_name}` : ''}`}
          onClick={() => { focusRow.current = rows[index + 1]?.row_id ?? rows[index - 1]?.row_id ?? null; changeRows(rows.filter(item => item.row_id !== row.row_id)); }}>
          <Trash2 size={18} aria-hidden="true"/>
        </button>
        <p className="guided-pupils-errors" id={`${id}-${row.row_id}-errors`}>{[...new Set(errors.map(issue => Object.hasOwn(copy.errors, issue.code) ? copy.errors[issue.code as keyof typeof copy.errors] : copy.errors.conflict))].join(' ')}</p>
        {matchedHere(row) && <FamilyMatchNotice email={familyEmail(row)} count={match.matches.get(familyEmail(row)) ?? 0}
          joined={match.joined.includes(familyEmail(row))} onUse={() => match.accept(familyEmail(row))} onNew={() => notThisFamily(familyEmail(row))}/>}
      </fieldset>;
    })}</div>
    {cleared && <p role="status">{copy.newFamilyHelp}</p>}
    {platform === 'ours' && <p id={`${id}-username`}>{copy.usernameHelp}</p>}
    <button type="button" disabled={disabled || rows.length >= MAX_SETUP_PUPILS} onClick={add}>{copy.add}</button>
    {rows.length >= MAX_SETUP_PUPILS && <p role="status">{copy.limit}</p>}
    {!!families.length && <fieldset className="guided-pupils-families" disabled={disabled}>
      <legend>{text.families}</legend><p>{copy.parentHelp}</p>
      {families.map(family => <label key={family.key} className="guided-pupils-family">
        <input type="checkbox" checked={confirmed.includes(family.key)} onChange={event => {
          const next = event.target.checked ? [...confirmed, family.key] : confirmed.filter(key => key !== family.key);
          setConfirmed(next); onConsent(allFamiliesConfirmed(families, next));
        }}/>
        <span><strong>{family.email}</strong><span>{family.children.map(child => child.display_name || copy.pupil(rows.indexOf(child) + 1)).join(', ')}</span>{text.confirm}</span>
      </label>)}
      <p>{text.limit}</p>
    </fieldset>}
  </section>;
}
