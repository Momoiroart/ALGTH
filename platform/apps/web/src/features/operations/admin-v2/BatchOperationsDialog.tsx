import { useMemo, useRef, useState } from 'react';
import { CheckCircle2, Lock, X, Layers } from 'lucide-react';
import { useAuth } from '../../auth/AuthProvider';
import type { OpsData } from '../useOps';
import { buildBatchAttendancePayload, findUnsubmittedSessions, type AttendanceStatus, type BatchAttendancePayloadResult } from './batchAttendanceModel';
import { BatchAttendanceSaveError, confirmPersistedBatch } from './persistBatchAttendance';
import { batchOperationsEn, batchOperationsTh } from './batch-operations.i18n';
import './batch-operations.css';

export interface BatchOperationsDialogProps {
  data: OpsData;
  isOpen: boolean;
  onClose: () => void;
  onConfirmBatch?: (payload: BatchAttendancePayloadResult) => Promise<void>;
}

export function BatchOperationsDialog({ data, isOpen, onClose, onConfirmBatch }: BatchOperationsDialogProps) {
  const { locale, roles, session } = useAuth();
  const t = locale === 'th' ? batchOperationsTh : batchOperationsEn;
  const actorId = session?.user?.id;
  const canPersist = Boolean(onConfirmBatch && actorId && roles.includes('teacher'));
  const sessions = useMemo(() => actorId && roles.includes('teacher')
    ? findUnsubmittedSessions(data, { teacherId: actorId, requirePeriodMetadata: true }) : [], [data, actorId, roles]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [defaultStatus, setDefaultStatus] = useState<AttendanceStatus>('present');
  const [batchResult, setBatchResult] = useState<BatchAttendancePayloadResult | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const [needsRefresh, setNeedsRefresh] = useState(false);
  if (!isOpen) return null;

  async function confirm() {
    if (!canPersist || inFlight.current || needsRefresh) return;
    inFlight.current = true;
    setBusy(true); setError(''); setBatchResult(null);
    const payload = buildBatchAttendancePayload(sessions, selectedIds, defaultStatus);
    try {
      await confirmPersistedBatch(payload, onConfirmBatch);
      setBatchResult(payload); setSelectedIds([]);
      // A fresh server read is required before another batch, including after partial failures.
      setNeedsRefresh(true);
    } catch (failure) {
      const saved = failure instanceof BatchAttendanceSaveError ? failure.savedSessionIds.length : 0;
      setError(t.saveFailed(saved));
      setNeedsRefresh(true);
    } finally { inFlight.current = false; setBusy(false); }
  }

  return (
    <div className="batch-ops-overlay" style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.6)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
      <div className="batch-ops-dialog" role="dialog" aria-modal="true" aria-labelledby="batch-ops-title" aria-busy={busy}>
        <header className="batch-ops-header">
          <div className="batch-ops-title-group">
            <h3 id="batch-ops-title"><Layers size={22} aria-hidden="true" /> <span>{t.title}</span></h3>
            <p className="batch-ops-subtitle">{t.subtitle}</p>
          </div>
          <button type="button" className="batch-ops-close-btn" onClick={onClose} disabled={busy} aria-label={t.actions.close}><X size={20} aria-hidden="true" /></button>
        </header>
        <p>{t.scopeLimit}</p>
        {!canPersist && <p role="status">{t.persistenceUnavailable}</p>}
        <fieldset disabled={busy || !canPersist || needsRefresh} style={{ border: 0, padding: 0, margin: 0 }}>
          <div className="batch-ops-toolbar">
            <div className="batch-ops-selection-tools">
              <button type="button" className="batch-ops-btn" onClick={() => setSelectedIds(sessions.filter(s => !s.isLocked && s.enrolledStudents.length > 0).map(s => s.sessionId))}>{t.selectAll}</button>
              <button type="button" className="batch-ops-btn" onClick={() => setSelectedIds([])} disabled={selectedIds.length === 0}>{t.deselectAll}</button>
              <span>{t.selectedCount(selectedIds.length, sessions.length)}</span>
            </div>
            <label htmlFor="batch-default-status">{t.defaultStatus}</label>
            <select id="batch-default-status" className="batch-ops-btn" value={defaultStatus} onChange={e => setDefaultStatus(e.target.value as AttendanceStatus)}>
              <option value="present">{t.actions.markPresent}</option><option value="absent">{t.actions.markAbsent}</option><option value="excused">{t.actions.markExcused}</option>
            </select>
            <button type="button" className="batch-ops-btn primary" onClick={() => void confirm()} disabled={selectedIds.length === 0}>
              <CheckCircle2 size={16} aria-hidden="true" /><span>{busy ? t.saving : t.actions.confirmBatch}</span>
            </button>
          </div>
          {sessions.length === 0 ? <p>{t.noUnsubmitted}</p> : (
            <div className="batch-ops-table-wrapper"><table className="batch-ops-table">
              <thead><tr>{Object.values(t.columns).map(label => <th key={label}>{label}</th>)}</tr></thead>
              <tbody>{sessions.map(item => <tr key={item.sessionId}>
                <td><input type="checkbox" className="batch-ops-checkbox" checked={selectedIds.includes(item.sessionId)} disabled={item.isLocked || item.enrolledStudents.length === 0}
                  onChange={() => setSelectedIds(ids => ids.includes(item.sessionId) ? ids.filter(id => id !== item.sessionId) : [...ids, item.sessionId])} aria-label={t.selectSession(item.className)} /></td>
                <td>{new Intl.DateTimeFormat(locale === 'th' ? 'th-TH' : 'en-GB', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Bangkok' }).format(new Date(item.startsAt))}</td>
                <td>{item.className}</td><td>{item.branch || '—'}</td><td>{item.teacherName}</td><td>{item.enrolledStudents.length}</td>
                <td>{item.isLocked ? <span className="batch-ops-badge locked"><Lock size={12} aria-hidden="true" />{t.status.locked}</span> : t.status.open}</td>
                <td>{t.modes[item.scheduleMode]}</td>
              </tr>)}</tbody>
            </table></div>
          )}
        </fieldset>
        {error && <p role="alert">{error}</p>}
        {batchResult && <p role="status">{t.summary.confirmedSessions(batchResult.summary.totalSessions)} {t.summary.studentsMarked(batchResult.summary.totalStudentsMarked)}</p>}
        {needsRefresh && <p>{t.refreshRequired}</p>}
        <p>{t.unlockUnavailable}</p>
        <button type="button" className="batch-ops-btn" onClick={onClose} disabled={busy}>{t.actions.close}</button>
      </div>
    </div>
  );
}
