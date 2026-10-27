import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { AlertTriangle, CircleCheck } from 'lucide-react';
import { useAuth } from '../../auth/AuthProvider';
import { TEACHING_FEEDBACK_51_MAPPING } from '../../../../../../scripts/import/normalize';
import { importEn, type ImportCopy } from './copy.en';
import { importTh } from './copy.th';
import { code, errorText, groupText, issueText, loadProblemGroups, rowsText } from './reviewModel';
import type { ProblemGroup, ProblemSummary } from './reviewModel';
import { IMPORT_CORE_FIELDS, IMPORT_FIELDS, IMPORT_STUDENT_FIELDS } from './types';
import { ImportSourceError } from './types';
import type { ImportApi, ImportBatch, ImportColumnMapping, ImportFileInspection, ImportHistoryRange, ImportPage, ImportProgress, ImportRowDetail, ImportRowFilter, ImportRowSummary } from './types';
import './imports.css';
import '../admin-v2/school-today.css';
import '../admin-v2/catalog-pages.css';
import '../admin-v2/pay-imports.css';

const DEFAULT_RANGE = { from: '2021-10-14', to: '2026-09-25' };
const MIN_HISTORY_DAY = '1970-01-01';
const MAX_HISTORY_DAY = '2100-12-31';
function validHistoryDay(day: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day < MIN_HISTORY_DAY || day > MAX_HISTORY_DAY) return false;
  const parsed = new Date(`${day}T12:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === day;
}
const emptyPage = <T,>(): ImportPage<T> => ({ items: [], nextCursor: null, totalCount: 0 });
function batchName(batch: ImportBatch, c: ImportCopy, locale: 'th' | 'en'): string {
  if (batch.state !== 'purged') return batch.name;
  const created = new Date(batch.createdAt ?? '');
  return c.purgedName.replace('{date}', Number.isNaN(created.getTime()) ? c.noValue : new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'th-TH', { dateStyle: 'medium', timeZone: 'Asia/Bangkok' }).format(created));
}
const FILE_ERRORS = new Set(['file_limits', 'invalid_file', 'invalid_csv', 'empty_file', 'row_too_large', 'wrong_file']);

function ReadError({ error, retry, c }: { error: string; retry: () => void; c: ImportCopy }) {
  const retryRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { retryRef.current?.focus(); }, [error]);
  return <div className="import-error" role="alert"><p>{errorText(error, c)}</p><button ref={retryRef} type="button" onClick={retry}>{c.retry}</button></div>;
}
function Pages({ previous, next, disabled, c }: { previous?: () => void; next?: () => void; disabled: boolean; c: ImportCopy }) {
  return <div className="import-pages"><button type="button" onClick={previous} disabled={!previous || disabled}>{c.previous}</button><button type="button" onClick={next} disabled={!next || disabled}>{c.next}</button></div>;
}

export function ImportWorkspace({ api, preview = false }: { api: ImportApi; preview?: boolean }) {
  const { locale } = useAuth();
  const c = locale === 'th' ? importTh : importEn;
  const [page, setPage] = useState<ImportPage<ImportBatch>>(emptyPage);
  const [cursors, setCursors] = useState<string[]>([]);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<ImportBatch | null>(null);
  const [fileOpen, setFileOpen] = useState(true);
  const [resume, setResume] = useState<ImportBatch | null>(null);
  const [uploading, setUploading] = useState(false);
  const [inspected, setInspected] = useState(false);
  const cursor = cursors.at(-1);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError('');
    api.listBatches({ cursor, signal: controller.signal }).then(result => {
      if (!controller.signal.aborted) setPage(result);
    }).catch(e => { if (!controller.signal.aborted) setError(code(e)); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [api, cursor, refresh]);
  const select = (batch: ImportBatch) => { setSelected(batch); setFileOpen(false); setResume(null); };
  // New admin view (M4) only: where you are in upload, match columns, stage, review.
  const currentStep = !preview ? -1 : uploading ? 2 : fileOpen && inspected ? 1 : selected ? 3 : 0;
  const pickerDisabled = loading || uploading || Boolean(error);
  const listed = selected && !page.items.some(item => item.id === selected.id) ? [selected, ...page.items] : page.items;
  return <section className="import-workspace" aria-labelledby="import-title">
    <div className="import-heading"><div><h2 id="import-title">{c.title}</h2>{!preview && <p>{c.scope}</p>}</div><button type="button" disabled={uploading} onClick={() => { setResume(null); setFileOpen(v => !v); }}>{fileOpen ? c.hideFile : c.newFile}</button></div>
    <ol className="import-steps" aria-label={c.title}>{c.steps.map((step, i) => <li key={i} aria-current={i === currentStep ? 'step' : undefined} data-done={preview && i < currentStep || undefined}><span>{i + 1}</span>{step}</li>)}</ol>
    <p className="import-stage-note"><strong>{c.stageOnly}</strong>{preview && <span>{c.stageDetail}</span>}</p>
    <div hidden={!fileOpen}><UploadForm api={api} c={c} resume={resume} unavailable={Boolean(error)} onInspected={setInspected} onUploading={setUploading} onReceipt={setSelected} onComplete={batch => { setSelected(batch); setRefresh(v => v + 1); }} /></div>
    <section className="import-batches" aria-labelledby="import-batches-title">
      <div className="import-section-heading"><h3 id="import-batches-title">{c.batches}</h3><span>{page.totalCount}</span></div>
      {error && <ReadError error={error} retry={() => setRefresh(v => v + 1)} c={c} />}
      {preview ? <div className="import-batch-picker" aria-busy={loading}>
        {loading && <p role="status">{c.loading}</p>}
        {listed.length > 0 && <ul className="import-batch-list" aria-label={c.chooseBatch}>{listed.map(batch => <li key={batch.id}>
          <button type="button" aria-pressed={selected?.id === batch.id} disabled={pickerDisabled} onClick={() => select(batch)}><span>{batchName(batch, c, locale)}</span><span className="ops-badge">{c.state[batch.state]}</span></button>
        </li>)}</ul>}
        <Pages c={c} disabled={pickerDisabled} previous={cursors.length ? () => setCursors(v => v.slice(0, -1)) : undefined} next={page.nextCursor ? () => setCursors(v => [...v, page.nextCursor!]) : undefined} />
      </div> : <div className="import-batch-picker" aria-busy={loading}>
        <label className="ops-field">{c.chooseBatch}<select value={selected?.id ?? ''} disabled={loading || uploading || Boolean(error)} onChange={e => { const batch = page.items.find(item => item.id === e.target.value); if (batch) select(batch); }}>
          <option value="">{loading ? c.loading : c.chooseBatch}</option>
          {selected && !page.items.some(item => item.id === selected.id) && <option value={selected.id}>{batchName(selected, c, locale)} · {c.state[selected.state]}</option>}
          {page.items.map(batch => <option key={batch.id} value={batch.id}>{batchName(batch, c, locale)} · {c.state[batch.state]}</option>)}
        </select></label>
        <Pages c={c} disabled={loading || uploading || Boolean(error)} previous={cursors.length ? () => setCursors(v => v.slice(0, -1)) : undefined} next={page.nextCursor ? () => setCursors(v => [...v, page.nextCursor!]) : undefined} />
      </div>}
      {!loading && !error && page.totalCount === 0 && <p className="ops-muted">{c.noBatches}</p>}
    </section>
    {selected && !uploading && <BatchReview key={selected.id} api={api} c={c} locale={locale} preview={preview} initial={selected} onResume={batch => { setResume(batch); setFileOpen(true); requestAnimationFrame(() => document.getElementById('import-file')?.focus()); }} onOriginal={id => { const known = page.items.find(item => item.id === id); setSelected(known ?? { ...selected, id, duplicateOf: null }); }} />}
  </section>;
}

function UploadForm({ api, c, resume, unavailable, onInspected, onUploading, onReceipt, onComplete }: { api: ImportApi; c: ImportCopy; resume: ImportBatch | null; unavailable: boolean; onInspected: (ready: boolean) => void; onUploading: (busy: boolean) => void; onReceipt: (batch: ImportBatch) => void; onComplete: (batch: ImportBatch) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [inspection, setInspection] = useState<ImportFileInspection | null>(null);
  const [mapping, setMapping] = useState<ImportColumnMapping>({});
  const [range, setRange] = useState<ImportHistoryRange>(DEFAULT_RANGE);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState<'inspect' | 'upload' | null>(null);
  const [progress, setProgress] = useState<ImportProgress | null>(null);
  const [receipt, setReceipt] = useState<ImportBatch | null>(null);
  const [error, setError] = useState('');
  const [invalidFields, setInvalidFields] = useState<Record<string, string>>({});
  const [summaryKey, setSummaryKey] = useState(0);
  const [resumeRetired, setResumeRetired] = useState(false);
  const [focusInvalid, setFocusInvalid] = useState('');
  const [sourcePosition, setSourcePosition] = useState<{ record?: number; column?: number } | null>(null);
  const [paused, setPaused] = useState(false);
  const [done, setDone] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const pausedRef = useRef<HTMLParagraphElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const studentDetails = useRef<HTMLDetailsElement>(null);
  const controls = useRef<Record<string, HTMLElement | null>>({});
  const latestBatch = useRef<ImportBatch | null>(null);
  const heldFile = useRef(''); // Name, size and modified time of `file`, read when it was chosen.
  const submitLock = useRef(false);
  useEffect(() => () => controller.current?.abort(), []);
  // A read file with its columns still to match is step 2; once staged it is done.
  useEffect(() => { onInspected(Boolean(inspection) && !done); }, [inspection, done, onInspected]);
  useEffect(() => {
    // Leaving a list Resume forgets the held file, so picking it again starts over.
    setResumeRetired(false); if (!resume) { heldFile.current = ''; return; }
    setReceipt(resume); latestBatch.current = resume; setDone(false); setConfirmed(false);
    if (Object.keys(resume.columnMap).length) setMapping(resume.columnMap);
    setRange(resume.historyRange);
  }, [resume]);
  useEffect(() => {
    if (Object.keys(invalidFields).some(field => field.startsWith('student')) && studentDetails.current) studentDetails.current.open = true;
    if (focusInvalid) {
      requestAnimationFrame(() => { controls.current[focusInvalid]?.focus(); setFocusInvalid(''); });
    }
  }, [focusInvalid, invalidFields]);
  useEffect(() => {
    if (!error || busy) return;
    if (FILE_ERRORS.has(error)) fileInput.current?.focus();
    else if (error !== 'validation') errorRef.current?.focus();
  }, [error, busy]);
  useEffect(() => { if (paused && !busy) pausedRef.current?.focus(); }, [paused, busy]);
  const clearInvalid = (field: string) => setInvalidFields(previous => {
    if (!previous[field]) return previous;
    const next = { ...previous }; delete next[field]; return next;
  });
  // After 'retired' the page's Resume snapshot is stale until a new Resume is chosen.
  const activeResume = resumeRetired ? null : resume;
  async function inspect(next: File | null) {
    controller.current?.abort(); const task = new AbortController(); controller.current = task;
    // The held file chosen again, as the Pause, resume and pinned-settings notes ask, keeps this form's batch and
    // mapping. It is compared as it was when chosen (a browser may read a picked file's metadata from disk again),
    // so a corrected copy saved under the same name has a new size or modified time and starts over. A copy that
    // only looks the same is refused as 'wrong_file', which forgets the held file, so the next pick starts over
    // (a Resume chosen from the list keeps its batch).
    const identity = next ? JSON.stringify([next.name, next.size, next.lastModified]) : '';
    const sameFile = Boolean(file && next) && identity === heldFile.current; heldFile.current = identity;
    setFile(next); setInspection(null); setError(''); setSourcePosition(null); setPaused(false); setInvalidFields({}); setDone(false); setConfirmed(false); setProgress(null);
    if (!activeResume && !sameFile) { setMapping({}); setReceipt(null); latestBatch.current = null; }
    if (!next) { setBusy(null); return; }
    setBusy('inspect');
    try { const result = await api.inspectFile(next, { signal: task.signal }); if (!task.signal.aborted) setInspection(result); }
    catch (e) { if (!task.signal.aborted) { setError(code(e)); if (e instanceof ImportSourceError) setSourcePosition({ record: e.record, column: e.column }); } }
    finally { if (!task.signal.aborted) setBusy(null); }
  }
  const matched = IMPORT_FIELDS.filter(field => mapping[field] != null).length;
  const currentBatch = receipt ?? activeResume;
  const settingsLocked = Boolean(currentBatch?.canResume && Object.keys(currentBatch.columnMap).length);
  const fileError = FILE_ERRORS.has(error);
  const filePositionText = sourcePosition?.record ? c.csvPosition.replace('{record}', String(sourcePosition.record)).replace('{column}', sourcePosition.column ? String(sourcePosition.column) : c.noValue) : '';
  async function submit(event: FormEvent) {
    event.preventDefault(); if (submitLock.current || busy || unavailable || done) return;
    const invalid: Record<string, string> = {};
    if (!file || !inspection) invalid.file = c.fileRequired;
    else {
      if (settingsLocked && IMPORT_FIELDS.some(field => {
        const index = mapping[field];
        return index != null && (!Number.isInteger(index) || index < 0 || index >= inspection.headers.length);
      })) {
        setInvalidFields({}); heldFile.current = ''; setError('wrong_file'); return;
      }
      if (!settingsLocked) {
        const used = new Set<number>();
        for (const field of IMPORT_FIELDS) {
          const index = mapping[field];
          if (index == null) invalid[field] = c.mappingRequired;
          else if (!Number.isInteger(index) || index < 0 || index >= inspection.headers.length) invalid[field] = c.mappingInvalid;
          else if (used.has(index)) invalid[field] = c.mappingDuplicate;
          else used.add(index);
        }
      }
    }
    if (!settingsLocked) {
      if (!range.from) invalid.from = c.dateRequired;
      else if (!validHistoryDay(range.from)) invalid.from = c.dateRange;
      if (!range.to) invalid.to = c.dateRequired;
      else if (!validHistoryDay(range.to)) invalid.to = c.dateRange;
      else if (range.from && range.from > range.to) invalid.to = c.dateOrder;
    }
    if (!confirmed) invalid.confirm = c.confirmRequired;
    if (Object.keys(invalid).length) { setInvalidFields(invalid); setFocusInvalid(Object.keys(invalid)[0]); setSummaryKey(v => v + 1); return; }
    if (!file || !inspection) return; // The field errors above own the user-visible path.
    submitLock.current = true; const task = new AbortController(); controller.current = task;
    setBusy('upload'); onUploading(true); setError(''); setSourcePosition(null); setPaused(false); setDone(false);
    try {
      const result = await api.upload({ file, mapping, historyRange: range, resumeBatchId: currentBatch?.canResume ? currentBatch.id : undefined, signal: task.signal }, update => {
        if (task.signal.aborted) return;
        setProgress(update); if (update.batch) { latestBatch.current = update.batch; setReceipt(update.batch); onReceipt(update.batch); }
      });
      if (!task.signal.aborted) { setReceipt(result); setDone(true); onComplete(result); }
    } catch (e) { if (controller.current === task) {
      if (task.signal.aborted) setPaused(true);
      else {
        const failure = code(e);
        if (failure === 'wrong_file') heldFile.current = '';
        if (failure === 'retired') {
          let terminal = latestBatch.current;
          if (terminal && terminal.state !== 'discarded' && terminal.state !== 'purged') {
            try { terminal = await api.loadBatch(terminal.id); } catch { /* Keep safe generic retired guidance. */ }
          }
          if (terminal?.state === 'discarded' || terminal?.state === 'purged') {
            latestBatch.current = terminal; setReceipt(terminal); onReceipt(terminal);
          } else { latestBatch.current = null; setReceipt(null); }
          setFile(null); heldFile.current = ''; if (fileInput.current) fileInput.current.value = ''; setInspection(null); setMapping({}); setRange(DEFAULT_RANGE); setConfirmed(false); setProgress(null); setInvalidFields({}); setResumeRetired(true);
        }
        if (failure === 'settings_pinned' && latestBatch.current) {
          setReceipt(latestBatch.current); setMapping(latestBatch.current.columnMap);
          setRange(latestBatch.current.historyRange); setConfirmed(false);
        }
        if (failure === 'history_range_invalid') { setInvalidFields({ to: c.dateRange }); setFocusInvalid('to'); setSummaryKey(v => v + 1); }
        if (e instanceof ImportSourceError) setSourcePosition({ record: e.record, column: e.column });
        setError(failure === 'history_range_invalid' ? '' : failure);
      }
    } }
    finally { submitLock.current = false; if (controller.current === task) { setBusy(null); onUploading(false); } }
  }
  function mappingField(field: string) {
    const match = /^student(\d)(Name|Status|Comment)$/.exec(field);
    const label = match ? `${c.student} ${match[1]} · ${c[match[2].toLowerCase() as 'name' | 'status' | 'comment']}` : c.fields[field as keyof typeof c.fields];
    return <div className="ops-field" key={field}><label htmlFor={`import-map-${field}`}>{label}</label><select id={`import-map-${field}`} ref={element => { controls.current[field] = element; }} disabled={settingsLocked} value={mapping[field] ?? ''}
      aria-invalid={Boolean(invalidFields[field]) || undefined} aria-describedby={invalidFields[field] ? `import-error-${field}` : undefined}
      onChange={e => { setMapping(v => ({ ...v, [field]: e.target.value === '' ? null : Number(e.target.value) })); setConfirmed(false); clearInvalid(field); }}>
      <option value="">{c.unmapped}</option>{inspection?.headers.map((header, index) => <option key={index} value={index}>{index + 1}. {header || `${c.column} ${index + 1}`}</option>)}
    </select>{invalidFields[field] && <small id={`import-error-${field}`} className="import-field-error">{invalidFields[field]}</small>}</div>;
  }
  const progressText = progress?.phase === 'uploading' ? c.uploading : progress?.phase === 'staging' ? c.staging : c.reading;
  const disabledReason = unavailable ? c.stageUnavailable : done ? c.stageComplete : '';
  return <form className="import-upload" onSubmit={submit} noValidate>
    {/* Always mounted; each failed submit inserts a new node so a repeated failure is announced again. */}
    <div id="import-validation-summary" role="status">{Object.keys(invalidFields).length > 0 && <p key={summaryKey} className="import-resume-note">{c.validationSummary}</p>}</div>
    <fieldset disabled={Boolean(busy)} aria-busy={Boolean(busy)}>
      <label className="ops-field import-file-picker" htmlFor="import-file">{c.file}<span className="import-file-action"><span>{c.chooseFileButton}</span><span className="import-file-name">{file?.name ?? c.noFileChosen}</span></span>
        {/* Emptied as the picker opens (a click, which Enter and Space also send) or as files are dragged in, not after a
            pick: the input keeps the chosen file for its hover text and accessible value, and choosing or dropping the
            same file again still fires change. A cancelled dialog or drag leaves it empty until the next pick. */}
        <input ref={element => { fileInput.current = element; controls.current.file = element; }} id="import-file" type="file" accept=".csv,text/csv"
          aria-invalid={fileError || Boolean(invalidFields.file) || undefined} aria-describedby={fileError || invalidFields.file ? 'import-file-help import-file-error' : 'import-file-help'}
          onClick={e => { e.currentTarget.value = ''; }} onDragEnter={e => { if (e.dataTransfer.types.includes('Files')) e.currentTarget.value = ''; }}
          onChange={e => { const next = e.currentTarget.files?.[0] ?? null; clearInvalid('file'); void inspect(next); }} /></label>
      <p id="import-file-help" className="ops-muted">{c.fileHelp}</p>
      {(fileError || invalidFields.file) && <p id="import-file-error" className="import-field-error">{fileError ? errorText(error, c) : invalidFields.file}{filePositionText && ` ${filePositionText}`}</p>}
      {currentBatch?.canResume && <p className="import-resume-note">{c.resumeHelp}</p>}
      {!inspection && <p>{busy === 'inspect' ? c.reading : c.chooseFile}</p>}
      {inspection && <>
        <div className="import-section-heading"><h3>{c.mapping}</h3><span>{matched}/36 {c.matched}</span></div>
        <p>{inspection.headers.length} {c.columns} · {inspection.rowCount} {c.records}</p><p className="ops-muted">{c.mappingHelp}</p>
        {settingsLocked && <p className="import-resume-note">{c.fixedSettings}</p>}
        {error === 'settings_pinned' && <p className="import-resume-note" role="alert" ref={errorRef} tabIndex={-1}>{c.errors.settings_pinned}</p>}
        {inspection.headers.length === 51 && <button type="button" disabled={settingsLocked} onClick={() => { setMapping(Object.fromEntries(Object.entries(TEACHING_FEEDBACK_51_MAPPING).map(([key, value]) => [key, Number(value)]))); setInvalidFields(previous => Object.fromEntries(Object.entries(previous).filter(([field]) => !IMPORT_FIELDS.includes(field)))); setConfirmed(false); }}>{c.template}</button>}
        <div className="import-mapping">{IMPORT_CORE_FIELDS.map(mappingField)}</div>
        <details ref={studentDetails} className="import-student-mapping"><summary>{c.studentFields} <span>{IMPORT_STUDENT_FIELDS.filter(field => mapping[field] != null).length}/24</span></summary><div className="import-mapping">{IMPORT_STUDENT_FIELDS.map(mappingField)}</div></details>
        <h3>{c.range}</h3><div className="import-dates"><div className="ops-field"><label htmlFor="import-from">{c.from}</label><input id="import-from" ref={element => { controls.current.from = element; }} type="date" value={range.from} min={MIN_HISTORY_DAY} max={MAX_HISTORY_DAY} disabled={settingsLocked} required
          aria-invalid={Boolean(invalidFields.from) || undefined} aria-describedby={invalidFields.from ? 'import-error-from' : undefined}
          onChange={e => { setRange(v => ({ ...v, from: e.target.value })); setConfirmed(false); clearInvalid('from'); }} />{invalidFields.from && <small id="import-error-from" className="import-field-error">{invalidFields.from}</small>}</div>
          <div className="ops-field"><label htmlFor="import-to">{c.to}</label><input id="import-to" ref={element => { controls.current.to = element; }} type="date" value={range.to} disabled={settingsLocked} min={range.from > MIN_HISTORY_DAY ? range.from : MIN_HISTORY_DAY} max={MAX_HISTORY_DAY} required
            aria-invalid={Boolean(invalidFields.to) || undefined} aria-describedby={invalidFields.to ? 'import-error-to' : undefined}
            onChange={e => { setRange(v => ({ ...v, to: e.target.value })); setConfirmed(false); clearInvalid('to'); }} />{invalidFields.to && <small id="import-error-to" className="import-field-error">{invalidFields.to}</small>}</div></div><p className="ops-muted">{c.rangeHelp}</p>
        <label className="ops-check import-confirm"><input ref={element => { controls.current.confirm = element; }} type="checkbox" checked={confirmed}
          aria-invalid={Boolean(invalidFields.confirm) || undefined} aria-describedby={invalidFields.confirm ? 'import-error-confirm' : undefined}
          onChange={e => { setConfirmed(e.target.checked); clearInvalid('confirm'); }} />{c.confirmMapping}</label>
        {invalidFields.confirm && <p id="import-error-confirm" className="import-field-error">{invalidFields.confirm}</p>}
        <button type="submit" className="primary" disabled={unavailable || done} aria-describedby={disabledReason ? 'import-stage-disabled' : undefined}>{currentBatch?.canResume ? c.resume : c.stage}</button>
        {disabledReason && <p id="import-stage-disabled" className="ops-muted">{disabledReason}</p>}
      </>}
    </fieldset>
    {busy === 'upload' && <div className="import-progress" role="status"><span>{progressText}</span><progress max={Math.max(1, progress?.total ?? 1)} value={progress?.completed ?? 0} aria-label={progressText} /><button type="button" onClick={() => controller.current?.abort()}>{c.pause}</button></div>}
    {receipt && <p className="ops-muted">{c.receipt}: {c.state[receipt.state]} · {receipt.receivedBytes.toLocaleString()} / {receipt.expectedBytes.toLocaleString()} {c.bytes}</p>}
    {done && <p className="import-success" role="status">{c.complete}</p>}
    {paused && <p className="import-resume-note" role="status" tabIndex={-1} ref={pausedRef}>{c.paused}</p>}
    {error && !fileError && error !== 'settings_pinned' && <p className="import-error" role="alert" ref={errorRef} tabIndex={-1}>{error === 'retired' && currentBatch?.state === 'purged' ? c.purgedHelp : error === 'retired' && currentBatch?.state === 'discarded' ? c.discardedHelp : errorText(error, c)}</p>}
  </form>;
}

function BatchReview({ api, c, locale, preview, initial, onResume, onOriginal }: { api: ImportApi; c: ImportCopy; locale: 'th' | 'en'; preview: boolean; initial: ImportBatch; onResume: (batch: ImportBatch) => void; onOriginal: (id: string) => void }) {
  const [batch, setBatch] = useState(initial);
  const [rows, setRows] = useState<ImportPage<ImportRowSummary>>(emptyPage);
  const [filter, setFilter] = useState<ImportRowFilter>('all');
  const [cursors, setCursors] = useState<string[]>([]);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<number | null>(null);
  const [detail, setDetail] = useState<ImportRowDetail | null>(null);
  const [detailError, setDetailError] = useState('');
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailRefresh, setDetailRefresh] = useState(0);
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saved, setSaved] = useState(false);
  const [skipBusy, setSkipBusy] = useState(false);
  const saveLock = useRef(false);
  const alive = useRef(true);
  const detailHeading = useRef<HTMLHeadingElement>(null);
  const saveErrorRef = useRef<HTMLParagraphElement>(null);
  const terminalNoteRef = useRef<HTMLParagraphElement>(null);
  const focusDetail = useRef(false);
  const cursor = cursors.at(-1);
  const staged = initial.state === 'staged';
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { setBatch(initial); }, [initial]);
  useEffect(() => {
    const controller = new AbortController(); setLoading(true); setError('');
    Promise.all([api.loadBatch(initial.id, { signal: controller.signal }), api.listRows(initial.id, { filter, cursor, signal: controller.signal })]).then(([metadata, page]) => {
      if (!controller.signal.aborted) { setBatch(metadata); setRows(page); }
    }).catch(e => { if (!controller.signal.aborted) setError(code(e)); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [api, initial.id, staged, filter, cursor, refresh]);
  useEffect(() => {
    if (selected === null) return;
    const controller = new AbortController(); setDetailLoading(true); setDetailError('');
    api.readRow(initial.id, selected, { signal: controller.signal }).then(row => {
      if (!controller.signal.aborted) setDetail(row);
    }).catch(e => { if (!controller.signal.aborted) setDetailError(code(e)); })
      .finally(() => { if (!controller.signal.aborted) setDetailLoading(false); });
    return () => controller.abort();
  }, [api, initial.id, selected, detailRefresh]);
  useEffect(() => { if (focusDetail.current && !loading && !error && !detailLoading && !detailError && detail?.record === selected) { detailHeading.current?.focus(); focusDetail.current = false; } }, [detail, detailLoading, detailError, selected, loading, error]);
  useEffect(() => {
    if (!saveError) return;
    if (saveError === 'retired' && (batch.state === 'discarded' || batch.state === 'purged')) terminalNoteRef.current?.focus();
    else saveErrorRef.current?.focus();
  }, [saveError, batch.state]);
  async function review(action: 'skip' | 'reset') {
    if (!detail || ['discarded', 'purged'].includes(batch.state) || saveLock.current || skipBusy || error || detailError || loading || detailLoading || saveError === 'conflict' || saveError === 'retired') return;
    const reason = drafts[detail.record] ?? detail.skipReason ?? '';
    if (action === 'skip' && (!reason.trim() || Array.from(reason.trim()).length > 500)) { setSaveError('reason'); return; }
    saveLock.current = true; setSaving(true); setSaveError(''); setSaved(false);
    try {
      const result = await api.review({ batchId: batch.id, record: detail.record, action, reason: reason.trim(), revision: detail.revision });
      if (alive.current) { setDetail(result); setSaved(true); setRefresh(v => v + 1); }
    } catch (e) { if (alive.current) {
      const failure = code(e);
      if (failure === 'retired') {
        try { const current = await api.loadBatch(batch.id); if (alive.current) setBatch(current); } catch { /* Keep localized retired guidance. */ }
      }
      if (alive.current) setSaveError(failure);
    } }
    finally { saveLock.current = false; if (alive.current) setSaving(false); }
  }
  const terminal = batch.state === 'discarded' || batch.state === 'purged';
  // A running "Skip all like this" holds every other review control until it stops.
  const busy = saving || skipBusy;
  const blocked = terminal || busy || loading || detailLoading || Boolean(error || detailError) || saveError === 'conflict' || saveError === 'retired';
  const current = detail?.record === selected ? detail : null;
  const open = (record: number) => { setSelected(record); focusDetail.current = true; setSaved(false); setSaveError(''); if (selected === record) detailHeading.current?.focus(); };
  return <section className="import-review" aria-label={c.steps[3]}>
    <div className="import-section-heading"><h3>{preview ? c.reviewOf.replace('{name}', batchName(batch, c, locale)) : batchName(batch, c, locale)}</h3>{preview && batch.state === 'staged' && <span>{c.stagedNothing.replace('{rows}', rowsText(batch.stagedRecords, c))}</span>}<span className="ops-badge">{c.state[batch.state]}</span>{batch.canResume && !terminal && <button type="button" onClick={() => onResume(batch)} disabled={loading || Boolean(error)}>{c.resume}</button>}</div>
    {terminal && <p className="import-resume-note" ref={terminalNoteRef} tabIndex={-1} role="status">{batch.state === 'discarded' ? c.discardedHelp : c.purgedHelp}</p>}
    {batch.state === 'duplicate' && <p>{c.duplicate} {batch.duplicateOf && <button type="button" onClick={() => onOriginal(batch.duplicateOf!)}>{c.openOriginal}</button>}</p>}
    {error && <ReadError error={error} retry={() => { focusDetail.current = true; setRefresh(v => v + 1); }} c={c} />}
    {preview && batch.state === 'staged' && <ProblemGroups api={api} c={c} batch={batch} refresh={refresh} disabled={saving || loading || Boolean(error)} onFix={open} onBusy={setSkipBusy} onSkipped={() => { setDetailRefresh(v => v + 1); setRefresh(v => v + 1); }} />}
    <dl className={preview ? 'import-counts school-today' : 'import-counts'} aria-busy={loading}>{[[c.total, batch.totalRecords], [c.prepared, batch.stagedRecords], [c.problems, batch.problemRecords], [c.skipped, batch.skippedRecords]].map(([label, value]) => <div key={label} data-issue={preview && label === c.problems && !error && Number(value) > 0 || undefined}><dt>{label}</dt><dd>{error ? c.noValue : value}</dd></div>)}</dl><p className="ops-muted import-count-note">{c.countsHelp}</p>
    {!terminal && <div className="import-review-grid"><div className="import-row-list">
      <div className="import-section-heading">{preview
        ? <div className="admin-segments" role="group" aria-label={c.filter}>{(Object.keys(c.filters) as ImportRowFilter[]).map(item => <button type="button" key={item} aria-pressed={filter === item} disabled={busy} onClick={() => { setFilter(item); setCursors([]); }}>{c.filters[item]}</button>)}</div>
        : <label className="ops-field">{c.filter}<select value={filter} disabled={saving} onChange={e => { setFilter(e.target.value as ImportRowFilter); setCursors([]); }}>{(Object.keys(c.filters) as ImportRowFilter[]).map(item => <option key={item} value={item}>{c.filters[item]}</option>)}</select></label>}<span>{error ? c.noValue : rows.totalCount} {c.records}</span></div>
      <div className="import-table-wrap" aria-busy={loading}><table className="import-table"><thead><tr><th>{c.row}</th><th>{c.issues}</th><th><span className="import-sr-only">{c.view}</span></th></tr></thead><tbody>{rows.items.map(row => <tr key={row.record} data-selected={selected === row.record}><th scope="row">#{row.record}</th><td><span className="import-row-state" data-issue={row.disposition !== 'skip' && row.problems.length > 0}>{row.disposition === 'skip' ? c.skipped : row.problems.length ? `${c.needsReview} · ${row.problems.length}` : c.pending}</span></td><td><button type="button" disabled={busy || loading || Boolean(error)} aria-label={`${selected === row.record ? c.selected : c.view} ${c.row} ${row.record}`} aria-pressed={selected === row.record} onClick={() => open(row.record)}>{selected === row.record ? c.selected : c.view}</button></td></tr>)}</tbody></table></div>
      {!loading && !error && rows.items.length === 0 && <p className="ops-muted">{c.noRows}</p>}
      <Pages c={c} disabled={loading || busy || Boolean(error)} previous={cursors.length ? () => setCursors(v => v.slice(0, -1)) : undefined} next={rows.nextCursor ? () => setCursors(v => [...v, rows.nextCursor!]) : undefined} />
    </div><aside className="import-detail" aria-busy={detailLoading}>
      {selected === null && <p className="ops-muted">{c.selectRow}</p>}
      {detailError && <ReadError error={detailError} retry={() => { focusDetail.current = true; setDetailRefresh(v => v + 1); }} c={c} />}
      {detailLoading && <p role="status">{c.loading}</p>}
      {current && <><h3 ref={detailHeading} tabIndex={-1}>{c.row} #{current.record}</h3>
        {current.problems.length > 0 && <ul className="import-problems">{current.problems.map((problem, i) => <li key={`${problem}-${i}`}>{issueText(problem, c)}</li>)}</ul>}
        <h4>{c.preview}</h4><p className="ops-muted">{c.previewHelp}</p><Preview proposal={current.proposal} c={c} />
        <details className="import-raw"><summary>{c.source}</summary><p>{c.sourceHelp}</p><dl>{current.rawCells.map((value, i) => <div key={i}><dt>{i + 1}. {current.headers[i] || c.column}</dt><dd>{value || c.noValue}</dd></div>)}</dl></details>
        <form onSubmit={e => { e.preventDefault(); void review(current.disposition === 'skip' ? 'reset' : 'skip'); }}>
          {current.disposition === 'skip' ? <p><strong>{c.reason}:</strong> {current.skipReason}</p> : <label className="ops-field" htmlFor="import-skip-reason">{c.reason}<textarea id="import-skip-reason" rows={3} value={drafts[current.record] ?? ''} disabled={busy} onChange={e => { setDrafts(v => ({ ...v, [current.record]: e.target.value })); if (saveError === 'reason') setSaveError(''); }} aria-describedby="import-reason-help" aria-invalid={saveError === 'reason' || undefined} /><small id="import-reason-help">{c.reasonHelp}</small></label>}
          <button type="submit" disabled={blocked}>{saving ? c.saveBusy : current.disposition === 'skip' ? c.reset : c.skip}</button>
        </form>
        {saved && <p className="import-success" role="status">{c.saved}</p>}
        {saveError && <p className="import-error" ref={saveErrorRef} role="alert" tabIndex={-1}>{saveError === 'reason' ? c.reasonInvalid : errorText(saveError, c)} {saveError === 'conflict' && <button type="button" onClick={() => { setDetailRefresh(v => v + 1); setRefresh(v => v + 1); setSaveError(''); }}>{c.retry}</button>}</p>}
      </>}
    </aside></div>}
  </section>;
}

type SkipRun = { code: string; done: number; total: number; state: 'busy' | 'done' | 'stopped'; error?: string };
/** Ready rows, then the rows that need review grouped by problem, each with one example row. */
function ProblemGroups({ api, c, batch, refresh, disabled, onFix, onBusy, onSkipped }: { api: ImportApi; c: ImportCopy; batch: ImportBatch; refresh: number; disabled: boolean; onFix: (record: number) => void; onBusy: (busy: boolean) => void; onSkipped: () => void }) {
  const [summary, setSummary] = useState<ProblemSummary | null>(null);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const [asking, setAsking] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState(false);
  const [run, setRun] = useState<SkipRun | null>(null);
  const latest = useRef(batch); latest.current = batch;
  const alive = useRef(true);
  const askButtons = useRef<Record<string, HTMLButtonElement | null>>({});
  const reasonRef = useRef<HTMLTextAreaElement>(null);
  const runRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => {
    const controller = new AbortController(); setError('');
    loadProblemGroups(api, latest.current, controller.signal).then(result => { if (!controller.signal.aborted) setSummary(result); })
      .catch(e => { if (!controller.signal.aborted) setError(code(e)); });
    return () => controller.abort();
  }, [api, batch.id, refresh, reload]);
  useEffect(() => { if (asking) reasonRef.current?.focus(); }, [asking]);
  useEffect(() => { if (run && run.state !== 'busy') runRef.current?.focus(); }, [run?.state]);
  const running = run?.state === 'busy';
  async function skipAll(group: ProblemGroup) {
    const text = reason.trim();
    if (!text || Array.from(text).length > 500) { setReasonError(true); return; }
    setAsking(null); onBusy(true);
    let done = 0, total = group.count, cursor: string | undefined;
    setRun({ code: group.code, done, total, state: 'busy' });
    try {
      // The cursor is a record number, so rows skipped on this page do not shift the next one.
      for (let first = true; ; first = false) {
        const page = await api.listRows(batch.id, { filter: 'needs_review', problemCode: group.code, cursor, limit: 100 });
        if (first) total = page.totalCount;
        for (const row of page.items) {
          if (!alive.current) return;
          await api.review({ batchId: batch.id, record: row.record, action: 'skip', reason: text, revision: row.revision });
          done++; if (alive.current) setRun({ code: group.code, done, total: Math.max(total, done), state: 'busy' });
        }
        if (!page.nextCursor) break;
        cursor = page.nextCursor;
      }
      if (alive.current) setRun({ code: group.code, done, total: Math.max(total, done), state: 'done' });
    } catch (e) {
      if (alive.current) setRun({ code: group.code, done, total: Math.max(total, done), state: 'stopped', error: code(e) });
    } finally {
      if (alive.current) { onBusy(false); onSkipped(); }
    }
  }
  if (error) return <ReadError error={error} retry={() => setReload(v => v + 1)} c={c} />;
  if (!summary) return <p className="ops-muted import-groups-loading" role="status">{c.loading}</p>;
  const ready = rowsText(summary.ready, c);
  const runText = !run ? '' : run.state === 'busy' ? c.skipAllBusy.replace('{done}', String(run.done)).replace('{total}', String(run.total))
    : run.state === 'done' ? c.skipAllDone.replace('{rows}', rowsText(run.done, c))
    : `${c.skipAllStopped.replace('{done}', String(run.done)).replace('{total}', String(run.total))} ${errorText(run.error ?? 'request_failed', c)}`;
  return <div className="import-groups">
    <p className="import-ready"><CircleCheck aria-hidden="true" size={18} />{summary.problems ? (summary.problems === 1 ? c.readySummaryOne : c.readySummary).replace('{ready}', ready).replace('{problems}', rowsText(summary.problems, c)) : c.noProblems.replace('{ready}', ready)}</p>
    {summary.groups.length > 0 && <ul className="import-group-list">{summary.groups.map(group => {
      const id = `import-skip-all-${group.code}`;
      const rows = rowsText(group.count, c);
      return <li key={group.code}>
        <div className="import-group-text"><strong><AlertTriangle aria-hidden="true" size={18} />{rows}: {groupText(group.code, c)}</strong>
          <span>{group.example ? c.example.replace('{record}', String(group.first)).replace('{value}', group.example) : c.exampleRow.replace('{record}', String(group.first))}</span></div>
        <div className="import-group-actions">
          <button type="button" aria-label={c.fixLabel.replace('{record}', String(group.first))} disabled={disabled || running} onClick={() => onFix(group.first)}>{c.fix}</button>
          <button type="button" ref={element => { askButtons.current[group.code] = element; }} aria-expanded={asking === group.code} aria-controls={asking === group.code ? id : undefined} disabled={disabled || running}
            aria-label={c.skipAllLabel.replace('{rows}', rows).replace('{problem}', groupText(group.code, c))}
            onClick={() => { setAsking(asking === group.code ? null : group.code); setReason(issueText(group.code, c)); setReasonError(false); }}>{c.skipAll}</button>
        </div>
        {asking === group.code && <form id={id} className="import-group-ask" onSubmit={e => { e.preventDefault(); void skipAll(group); }}>
          <p>{c.skipAllAsk.replace('{rows}', rows)}</p>
          <label className="ops-field" htmlFor={`${id}-reason`}>{c.reason}<textarea ref={reasonRef} id={`${id}-reason`} rows={2} value={reason} aria-describedby={`${id}-help`} aria-invalid={reasonError || undefined}
            onChange={e => { setReason(e.target.value); setReasonError(false); }} /><small id={`${id}-help`} className={reasonError ? 'import-field-error' : undefined}>{reasonError ? c.reasonInvalid : c.reasonHelp}</small></label>
          <div className="import-group-actions"><button type="submit" className="primary">{c.skipAllConfirm.replace('{rows}', rows)}</button>
            <button type="button" onClick={() => { setAsking(null); askButtons.current[group.code]?.focus(); }}>{c.cancel}</button></div>
        </form>}
      </li>;
    })}</ul>}
    {summary.groups.length > 0 && <p className="ops-muted">{c.fixHelp}</p>}
    {/* Remounted per state so the finished or stopped line is announced as its own message. */}
    {run && <p key={run.state} ref={runRef} tabIndex={-1} className={run.state === 'stopped' ? 'import-error' : run.state === 'done' ? 'import-success' : 'ops-muted'} role={run.state === 'stopped' ? 'alert' : 'status'}>{runText}</p>}
  </div>;
}

function Preview({ proposal, c }: { proposal: Record<string, unknown> | null; c: ImportCopy }) {
  if (!proposal) return <p>{c.parseMissing}</p>;
  const source = proposal.source && typeof proposal.source === 'object' ? proposal.source as Record<string, unknown> : {};
  const text = (value: unknown) => typeof value === 'string' || typeof value === 'number' ? String(value) : Array.isArray(value) ? value.filter(v => typeof v === 'string').join(', ') : c.noValue;
  const attendance = proposal.attendance && typeof proposal.attendance === 'object' ? proposal.attendance as Record<string, unknown> : null;
  const present = attendance && typeof attendance.present === 'number' && typeof attendance.total === 'number' ? `${attendance.present} / ${attendance.total}` : c.noValue;
  const values = [[c.fields.teacher, source.teacher], [c.fields.className, source.className], [c.fields.course, source.course], [c.date, source.sessionTime], [c.minutes, proposal.durationMinutes], [c.attendance, present], [c.lessons, proposal.lessons]];
  return <dl className="import-preview">{values.map(([label, value]) => <div key={String(label)}><dt>{text(label)}</dt><dd>{text(value) || c.noValue}</dd></div>)}</dl>;
}
