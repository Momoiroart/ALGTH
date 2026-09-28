import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { TEACHING_FEEDBACK_51_MAPPING } from '../../../../../../scripts/import/normalize';
import { importEn, type ImportCopy } from './copy.en';
import { importTh } from './copy.th';
import { IMPORT_CORE_FIELDS, IMPORT_FIELDS, IMPORT_STUDENT_FIELDS } from './types';
import type { ImportApi, ImportBatch, ImportColumnMapping, ImportFileInspection, ImportHistoryRange, ImportPage, ImportProgress, ImportRowDetail, ImportRowFilter, ImportRowSummary } from './types';
import './imports.css';

const DEFAULT_RANGE = { from: '2021-10-14', to: '2026-09-25' };
const emptyPage = <T,>(): ImportPage<T> => ({ items: [], nextCursor: null, totalCount: 0 });
function code(error: unknown): string { return error instanceof Error ? error.message : 'request_failed'; }
function errorText(error: string, c: ImportCopy): string { return c.errors[error as keyof typeof c.errors] ?? c.errors.request_failed; }
function issueText(problem: string, c: ImportCopy): string {
  const pupil = /^student_([1-8])_(orphan_details|comment_too_long)$/.exec(problem);
  if (pupil) return `${c.student} ${pupil[1]}: ${c.issueText[`student_${pupil[2]}` as 'student_orphan_details' | 'student_comment_too_long']}`;
  return c.issueText[problem as keyof typeof c.issueText] ?? c.issueFallback;
}

function ReadError({ error, retry, c }: { error: string; retry: () => void; c: ImportCopy }) {
  const retryRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { retryRef.current?.focus(); }, [error]);
  return <div className="import-error" role="alert"><p>{errorText(error, c)}</p><button ref={retryRef} type="button" onClick={retry}>{c.retry}</button></div>;
}
function Pages({ previous, next, disabled, c }: { previous?: () => void; next?: () => void; disabled: boolean; c: ImportCopy }) {
  return <div className="import-pages"><button type="button" onClick={previous} disabled={!previous || disabled}>{c.previous}</button><button type="button" onClick={next} disabled={!next || disabled}>{c.next}</button></div>;
}

export function ImportWorkspace({ api }: { api: ImportApi }) {
  const c = useAuth().locale === 'th' ? importTh : importEn;
  const [page, setPage] = useState<ImportPage<ImportBatch>>(emptyPage);
  const [cursors, setCursors] = useState<string[]>([]);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<ImportBatch | null>(null);
  const [fileOpen, setFileOpen] = useState(true);
  const [resume, setResume] = useState<ImportBatch | null>(null);
  const [uploading, setUploading] = useState(false);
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
  return <section className="import-workspace" aria-labelledby="import-title">
    <div className="import-heading"><div><h2 id="import-title">{c.title}</h2><p>{c.scope}</p></div><button type="button" disabled={uploading} onClick={() => { setResume(null); setFileOpen(v => !v); }}>{fileOpen ? c.hideFile : c.newFile}</button></div>
    <p className="import-stage-note"><strong>{c.stageOnly}</strong></p>
    <ol className="import-steps" aria-label={c.title}>{c.steps.map((step, i) => <li key={i}><span>{i + 1}</span>{step}</li>)}</ol>
    <div hidden={!fileOpen}><UploadForm api={api} c={c} resume={resume} unavailable={Boolean(error)} onUploading={setUploading} onReceipt={setSelected} onComplete={batch => { setSelected(batch); setRefresh(v => v + 1); }} /></div>
    <section className="import-batches" aria-labelledby="import-batches-title">
      <div className="import-section-heading"><h3 id="import-batches-title">{c.batches}</h3><span>{page.totalCount}</span></div>
      {error && <ReadError error={error} retry={() => setRefresh(v => v + 1)} c={c} />}
      <div className="import-batch-picker" aria-busy={loading}>
        <label className="ops-field">{c.chooseBatch}<select value={selected?.id ?? ''} disabled={loading || uploading || Boolean(error)} onChange={e => { const batch = page.items.find(item => item.id === e.target.value); if (batch) select(batch); }}>
          <option value="">{loading ? c.loading : c.chooseBatch}</option>
          {selected && !page.items.some(item => item.id === selected.id) && <option value={selected.id}>{selected.name} · {c.state[selected.state]}</option>}
          {page.items.map(batch => <option key={batch.id} value={batch.id}>{batch.name} · {c.state[batch.state]}</option>)}
        </select></label>
        <Pages c={c} disabled={loading || uploading || Boolean(error)} previous={cursors.length ? () => setCursors(v => v.slice(0, -1)) : undefined} next={page.nextCursor ? () => setCursors(v => [...v, page.nextCursor!]) : undefined} />
      </div>
      {!loading && !error && page.totalCount === 0 && <p className="ops-muted">{c.noBatches}</p>}
    </section>
    {selected && !uploading && <BatchReview key={selected.id} api={api} c={c} initial={selected} onResume={batch => { setResume(batch); setFileOpen(true); requestAnimationFrame(() => document.getElementById('import-file')?.focus()); }} onOriginal={id => { const known = page.items.find(item => item.id === id); setSelected(known ?? { ...selected, id, duplicateOf: null }); }} />}
  </section>;
}

function UploadForm({ api, c, resume, unavailable, onUploading, onReceipt, onComplete }: { api: ImportApi; c: ImportCopy; resume: ImportBatch | null; unavailable: boolean; onUploading: (busy: boolean) => void; onReceipt: (batch: ImportBatch) => void; onComplete: (batch: ImportBatch) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [inspection, setInspection] = useState<ImportFileInspection | null>(null);
  const [mapping, setMapping] = useState<ImportColumnMapping>({});
  const [range, setRange] = useState<ImportHistoryRange>(DEFAULT_RANGE);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState<'inspect' | 'upload' | null>(null);
  const [progress, setProgress] = useState<ImportProgress | null>(null);
  const [receipt, setReceipt] = useState<ImportBatch | null>(null);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const submitLock = useRef(false);
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    if (!resume) return;
    setReceipt(resume); setDone(false); setConfirmed(false);
    if (Object.keys(resume.columnMap).length) setMapping(resume.columnMap);
    setRange(resume.historyRange);
  }, [resume]);
  useEffect(() => { if (error) errorRef.current?.focus(); }, [error]);
  async function inspect(next: File | null) {
    controller.current?.abort(); const task = new AbortController(); controller.current = task;
    setFile(next); setInspection(null); setError(''); setDone(false); setConfirmed(false); setProgress(null);
    if (!resume) { setMapping({}); setReceipt(null); }
    if (!next) { setBusy(null); return; }
    setBusy('inspect');
    try { const result = await api.inspectFile(next, { signal: task.signal }); if (!task.signal.aborted) setInspection(result); }
    catch (e) { if (!task.signal.aborted) setError(code(e)); }
    finally { if (!task.signal.aborted) setBusy(null); }
  }
  const matched = IMPORT_FIELDS.filter(field => mapping[field] != null).length;
  const settingsLocked = Boolean((resume ?? receipt)?.canResume && Object.keys((resume ?? receipt)!.columnMap).length);
  const validMap = matched === IMPORT_FIELDS.length && new Set(IMPORT_FIELDS.map(field => mapping[field])).size === IMPORT_FIELDS.length
    && IMPORT_FIELDS.every(field => Number.isInteger(mapping[field]) && mapping[field]! >= 0 && mapping[field]! < (inspection?.headers.length ?? 0));
  useEffect(() => {
    if (error === 'validation' && validMap && range.from && range.to && range.from <= range.to && confirmed) setError('');
  }, [error, validMap, range, confirmed]);
  async function submit(event: FormEvent) {
    event.preventDefault(); if (submitLock.current || busy || unavailable || done) return;
    if (!file || !inspection || !validMap || !range.from || !range.to || range.from > range.to || !confirmed) { setError('validation'); return; }
    submitLock.current = true; const task = new AbortController(); controller.current = task;
    setBusy('upload'); onUploading(true); setError(''); setDone(false);
    try {
      const result = await api.upload({ file, mapping, historyRange: range, resumeBatchId: (resume ?? receipt)?.canResume ? (resume ?? receipt)!.id : undefined, signal: task.signal }, update => {
        if (task.signal.aborted) return;
        setProgress(update); if (update.batch) { setReceipt(update.batch); onReceipt(update.batch); }
      });
      if (!task.signal.aborted) { setReceipt(result); setDone(true); onComplete(result); }
    } catch (e) { if (controller.current === task) setError(task.signal.aborted ? 'cancelled' : code(e)); }
    finally { submitLock.current = false; if (controller.current === task) { setBusy(null); onUploading(false); } }
  }
  function mappingField(field: string) {
    const match = /^student(\d)(Name|Status|Comment)$/.exec(field);
    const label = match ? `${c.student} ${match[1]} · ${c[match[2].toLowerCase() as 'name' | 'status' | 'comment']}` : c.fields[field as keyof typeof c.fields];
    return <label className="ops-field" key={field}>{label}<select disabled={settingsLocked} value={mapping[field] ?? ''} onChange={e => { setMapping(v => ({ ...v, [field]: e.target.value === '' ? null : Number(e.target.value) })); setConfirmed(false); }}>
      <option value="">{c.unmapped}</option>{inspection?.headers.map((header, index) => <option key={index} value={index}>{index + 1}. {header || `${c.column} ${index + 1}`}</option>)}
    </select></label>;
  }
  const progressText = progress?.phase === 'uploading' ? c.uploading : progress?.phase === 'staging' ? c.staging : c.reading;
  return <form className="import-upload" onSubmit={submit} noValidate aria-busy={Boolean(busy)}>
    <fieldset disabled={Boolean(busy)}>
      <label className="ops-field" htmlFor="import-file">{c.file}<input id="import-file" type="file" accept=".csv,text/csv" onChange={e => void inspect(e.target.files?.[0] ?? null)} aria-describedby="import-file-help" /></label>
      <p id="import-file-help" className="ops-muted">{c.fileHelp}</p>
      {(resume ?? receipt)?.canResume && <p className="import-resume-note">{c.resumeHelp}</p>}
      {!inspection && <p>{busy === 'inspect' ? c.reading : c.chooseFile}</p>}
      {inspection && <>
        <div className="import-section-heading"><h3>{c.mapping}</h3><span>{matched}/36 {c.matched}</span></div>
        <p>{inspection.headers.length} {c.columns} · {inspection.rowCount} {c.records}</p><p className="ops-muted">{c.mappingHelp}</p>
        {settingsLocked && <p className="import-resume-note">{c.fixedSettings}</p>}
        {inspection.headers.length === 51 && <button type="button" disabled={settingsLocked} onClick={() => { setMapping(Object.fromEntries(Object.entries(TEACHING_FEEDBACK_51_MAPPING).map(([key, value]) => [key, Number(value)]))); setConfirmed(false); }}>{c.template}</button>}
        <div className="import-mapping">{IMPORT_CORE_FIELDS.map(mappingField)}</div>
        <details className="import-student-mapping"><summary>{c.studentFields} <span>{IMPORT_STUDENT_FIELDS.filter(field => mapping[field] != null).length}/24</span></summary><div className="import-mapping">{IMPORT_STUDENT_FIELDS.map(mappingField)}</div></details>
        <h3>{c.range}</h3><div className="import-dates"><label className="ops-field">{c.from}<input type="date" value={range.from} disabled={settingsLocked} required onChange={e => { setRange(v => ({ ...v, from: e.target.value })); setConfirmed(false); }} /></label><label className="ops-field">{c.to}<input type="date" value={range.to} disabled={settingsLocked} min={range.from || undefined} required onChange={e => { setRange(v => ({ ...v, to: e.target.value })); setConfirmed(false); }} /></label></div><p className="ops-muted">{c.rangeHelp}</p>
        <label className="ops-check import-confirm"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />{c.confirmMapping}</label>
        <button type="submit" className="primary" disabled={unavailable || done}>{(resume ?? receipt)?.canResume ? c.resume : c.stage}</button>
      </>}
    </fieldset>
    {busy === 'upload' && <div className="import-progress" role="status"><span>{progressText}</span><progress max={Math.max(1, progress?.total ?? 1)} value={progress?.completed ?? 0} aria-label={progressText} /><button type="button" onClick={() => controller.current?.abort()}>{c.pause}</button></div>}
    {receipt && <p className="ops-muted">{c.receipt}: {c.state[receipt.state]} · {receipt.receivedBytes.toLocaleString()} / {receipt.expectedBytes.toLocaleString()} B</p>}
    {done && <p className="import-success" role="status">{c.complete}</p>}
    {error && <p className="import-error" role="alert" ref={errorRef} tabIndex={-1}>{error === 'validation' ? c.validation : errorText(error, c)}</p>}
  </form>;
}

function BatchReview({ api, c, initial, onResume, onOriginal }: { api: ImportApi; c: ImportCopy; initial: ImportBatch; onResume: (batch: ImportBatch) => void; onOriginal: (id: string) => void }) {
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
  const saveLock = useRef(false);
  const alive = useRef(true);
  const detailHeading = useRef<HTMLHeadingElement>(null);
  const saveErrorRef = useRef<HTMLParagraphElement>(null);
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
  useEffect(() => { if (saveError) saveErrorRef.current?.focus(); }, [saveError]);
  async function review(action: 'skip' | 'reset') {
    if (!detail || saveLock.current || error || detailError || loading || detailLoading || saveError === 'conflict') return;
    const reason = drafts[detail.record] ?? detail.skipReason ?? '';
    if (action === 'skip' && (!reason.trim() || Array.from(reason.trim()).length > 500)) { setSaveError('reason'); return; }
    saveLock.current = true; setSaving(true); setSaveError(''); setSaved(false);
    try {
      const result = await api.review({ batchId: batch.id, record: detail.record, action, reason: reason.trim(), revision: detail.revision });
      if (alive.current) { setDetail(result); setSaved(true); setRefresh(v => v + 1); }
    } catch (e) { if (alive.current) setSaveError(code(e)); }
    finally { saveLock.current = false; if (alive.current) setSaving(false); }
  }
  const blocked = saving || loading || detailLoading || Boolean(error || detailError) || saveError === 'conflict';
  const current = detail?.record === selected ? detail : null;
  return <section className="import-review" aria-label={c.steps[2]}>
    <div className="import-section-heading"><h3>{batch.name}</h3><span className="ops-badge">{c.state[batch.state]}</span>{batch.canResume && <button type="button" onClick={() => onResume(batch)} disabled={loading || Boolean(error)}>{c.resume}</button>}</div>
    {batch.state === 'duplicate' && <p>{c.duplicate} {batch.duplicateOf && <button type="button" onClick={() => onOriginal(batch.duplicateOf!)}>{c.openOriginal}</button>}</p>}
    {error && <ReadError error={error} retry={() => { focusDetail.current = true; setRefresh(v => v + 1); }} c={c} />}
    <dl className="import-counts" aria-busy={loading}>{[[c.total, batch.totalRecords], [c.prepared, batch.stagedRecords], [c.problems, batch.problemRecords], [c.skipped, batch.skippedRecords]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{error ? c.noValue : value}</dd></div>)}</dl><p className="ops-muted import-count-note">{c.countsHelp}</p>
    <div className="import-review-grid"><div className="import-row-list">
      <div className="import-section-heading"><label className="ops-field">{c.filter}<select value={filter} disabled={saving} onChange={e => { setFilter(e.target.value as ImportRowFilter); setCursors([]); }}>{(Object.keys(c.filters) as ImportRowFilter[]).map(item => <option key={item} value={item}>{c.filters[item]}</option>)}</select></label><span>{error ? c.noValue : rows.totalCount} {c.records}</span></div>
      <div className="import-table-wrap" aria-busy={loading}><table className="import-table"><thead><tr><th>{c.row}</th><th>{c.issues}</th><th><span className="import-sr-only">{c.view}</span></th></tr></thead><tbody>{rows.items.map(row => <tr key={row.record} data-selected={selected === row.record}><th scope="row">#{row.record}</th><td><span className="import-row-state" data-issue={row.disposition !== 'skip' && row.problems.length > 0}>{row.disposition === 'skip' ? c.skipped : row.problems.length ? `${c.needsReview} · ${row.problems.length}` : c.pending}</span></td><td><button type="button" disabled={saving || loading || Boolean(error)} aria-label={`${c.view} ${c.row} ${row.record}`} aria-pressed={selected === row.record} onClick={() => { setSelected(row.record); focusDetail.current = true; setSaved(false); setSaveError(''); if (selected === row.record) detailHeading.current?.focus(); }}>{selected === row.record ? c.selected : c.view}</button></td></tr>)}</tbody></table></div>
      {!loading && !error && rows.items.length === 0 && <p className="ops-muted">{c.noRows}</p>}
      <Pages c={c} disabled={loading || saving || Boolean(error)} previous={cursors.length ? () => setCursors(v => v.slice(0, -1)) : undefined} next={rows.nextCursor ? () => setCursors(v => [...v, rows.nextCursor!]) : undefined} />
    </div><aside className="import-detail" aria-busy={detailLoading}>
      {selected === null && <p className="ops-muted">{c.selectRow}</p>}
      {detailError && <ReadError error={detailError} retry={() => { focusDetail.current = true; setDetailRefresh(v => v + 1); }} c={c} />}
      {detailLoading && <p role="status">{c.loading}</p>}
      {current && <><h3 ref={detailHeading} tabIndex={-1}>{c.row} #{current.record}</h3>
        {current.problems.length > 0 && <ul className="import-problems">{current.problems.map((problem, i) => <li key={`${problem}-${i}`}>{issueText(problem, c)}</li>)}</ul>}
        <h4>{c.preview}</h4><p className="ops-muted">{c.previewHelp}</p><Preview proposal={current.proposal} c={c} />
        <details className="import-raw"><summary>{c.source}</summary><p>{c.sourceHelp}</p><dl>{current.rawCells.map((value, i) => <div key={i}><dt>{i + 1}. {current.headers[i] || c.column}</dt><dd>{value || c.noValue}</dd></div>)}</dl></details>
        <form onSubmit={e => { e.preventDefault(); void review(current.disposition === 'skip' ? 'reset' : 'skip'); }}>
          {current.disposition === 'skip' ? <p><strong>{c.reason}:</strong> {current.skipReason}</p> : <label className="ops-field" htmlFor="import-skip-reason">{c.reason}<textarea id="import-skip-reason" rows={3} value={drafts[current.record] ?? ''} disabled={saving} onChange={e => { setDrafts(v => ({ ...v, [current.record]: e.target.value })); if (saveError === 'reason') setSaveError(''); }} aria-describedby="import-reason-help" aria-invalid={saveError === 'reason' || undefined} /><small id="import-reason-help">{c.reasonHelp}</small></label>}
          <button type="submit" disabled={blocked}>{saving ? c.saveBusy : current.disposition === 'skip' ? c.reset : c.skip}</button>
        </form>
        {saved && <p className="import-success" role="status">{c.saved}</p>}
        {saveError && <p className="import-error" ref={saveErrorRef} role="alert" tabIndex={-1}>{saveError === 'reason' ? c.reasonInvalid : errorText(saveError, c)} {saveError === 'conflict' && <button type="button" onClick={() => { setDetailRefresh(v => v + 1); setRefresh(v => v + 1); setSaveError(''); }}>{c.retry}</button>}</p>}
      </>}
    </aside></div>
  </section>;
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
