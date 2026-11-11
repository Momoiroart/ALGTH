import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  Unlock,
  X,
  Layers,
} from 'lucide-react';
import { useAuth } from '../../auth/AuthProvider';
import type { OpsData } from '../useOps';
import {
  buildBatchAttendancePayload,
  findUnsubmittedSessions,
  type AttendanceStatus,
  type BatchAttendancePayloadResult,
  type UnsubmittedSessionInfo,
} from './batchAttendanceModel';
import { requestSessionUnlock, type ActorInfo } from './sessionLockModel';
import { batchOperationsEn, batchOperationsTh } from './batch-operations.i18n';
import './batch-operations.css';

export interface BatchOperationsDialogProps {
  data: OpsData;
  isOpen: boolean;
  onClose: () => void;
  onConfirmBatch?: (payload: BatchAttendancePayloadResult) => Promise<void> | void;
}

export function BatchOperationsDialog({
  data,
  isOpen,
  onClose,
  onConfirmBatch,
}: BatchOperationsDialogProps) {
  const { locale, roles, session } = useAuth();
  const t = locale === 'th' ? batchOperationsTh : batchOperationsEn;

  const isAdmin = Array.isArray(roles) && roles.includes('admin');
  const currentActor: ActorInfo = {
    id: session?.user?.id || 'admin',
    name: session?.user?.email || 'Administrator',
    role: isAdmin ? 'admin' : 'teacher',
  };

  const unsubmittedSessions = useMemo(() => findUnsubmittedSessions(data), [data]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [defaultStatus, setDefaultStatus] = useState<AttendanceStatus>('present');

  // Unlock modal state
  const [unlockTargetSession, setUnlockTargetSession] = useState<UnsubmittedSessionInfo | null>(null);
  const [unlockReason, setUnlockReason] = useState('');
  const [unlockError, setUnlockError] = useState('');

  // Confirmation result
  const [batchResult, setBatchResult] = useState<BatchAttendancePayloadResult | null>(null);

  if (!isOpen) return null;

  const handleSelectAll = () => {
    setSelectedIds(unsubmittedSessions.map((s) => s.sessionId));
  };

  const handleDeselectAll = () => {
    setSelectedIds([]);
  };

  const toggleSession = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleBatchConfirm = async () => {
    const payload = buildBatchAttendancePayload(unsubmittedSessions, selectedIds, defaultStatus);
    setBatchResult(payload);
    if (onConfirmBatch) {
      await onConfirmBatch(payload);
    }
  };

  const handleConfirmUnlock = () => {
    if (!unlockTargetSession) return;
    const sessionRow = data.sessions?.find((s) => s.id === unlockTargetSession.sessionId);
    if (!sessionRow) return;

    const result = requestSessionUnlock(sessionRow, currentActor, unlockReason);
    if (!result.success) {
      setUnlockError(result.error);
      return;
    }

    // Successfully unlocked in local memory
    unlockTargetSession.isLocked = false;
    setUnlockTargetSession(null);
    setUnlockReason('');
    setUnlockError('');
  };

  return (
    <div
      className="batch-ops-overlay"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.6)',
        backdropFilter: 'blur(4px)',
        zIndex: 50,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        className="batch-ops-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="batch-ops-title"
      >
        <header className="batch-ops-header">
          <div className="batch-ops-title-group">
            <h3 id="batch-ops-title">
              <Layers size={22} aria-hidden="true" />
              <span>{t.title}</span>
            </h3>
            <p className="batch-ops-subtitle">{t.subtitle}</p>
          </div>
          <button
            type="button"
            className="batch-ops-close-btn"
            onClick={onClose}
            aria-label={t.actions.close}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        {/* Toolbar */}
        <div className="batch-ops-toolbar">
          <div className="batch-ops-selection-tools">
            <button
              type="button"
              className="batch-ops-btn"
              onClick={handleSelectAll}
              disabled={unsubmittedSessions.length === 0}
            >
              {t.selectAll}
            </button>
            <button
              type="button"
              className="batch-ops-btn"
              onClick={handleDeselectAll}
              disabled={selectedIds.length === 0}
            >
              {t.deselectAll}
            </button>
            <span style={{ fontSize: '0.875rem', fontWeight: 500 }}>
              {t.selectedCount(selectedIds.length, unsubmittedSessions.length)}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <label htmlFor="batch-default-status" style={{ fontSize: '0.875rem' }}>
              Status:
            </label>
            <select
              id="batch-default-status"
              className="batch-ops-btn"
              value={defaultStatus}
              onChange={(e) => setDefaultStatus(e.target.value as AttendanceStatus)}
              style={{ minHeight: '44px', padding: '0 12px' }}
            >
              <option value="present">{t.actions.markPresent}</option>
              <option value="absent">{t.actions.markAbsent}</option>
              <option value="excused">{t.actions.markExcused}</option>
            </select>
            <button
              type="button"
              className="batch-ops-btn primary"
              onClick={handleBatchConfirm}
              disabled={selectedIds.length === 0}
            >
              <CheckCircle2 size={16} aria-hidden="true" />
              <span>{t.actions.confirmBatch}</span>
            </button>
          </div>
        </div>

        {/* Confirmation Result Banner */}
        {batchResult && (
          <div
            style={{
              padding: '12px 16px',
              backgroundColor: '#dcfce7',
              border: '1px solid #bbf7d0',
              borderRadius: '10px',
              color: '#166534',
              marginBottom: '16px',
              fontSize: '0.875rem',
            }}
          >
            <strong>{t.summary.title}: </strong>
            <span>
              {t.summary.confirmedSessions(batchResult.summary.totalSessions)}{' '}
              {t.summary.studentsMarked(batchResult.summary.totalStudentsMarked)}{' '}
              {batchResult.summary.skippedSessionIds.length > 0 &&
                t.summary.skippedLocked(batchResult.summary.skippedSessionIds.length)}
            </span>
          </div>
        )}

        {/* Unsubmitted Sessions Table */}
        {unsubmittedSessions.length === 0 ? (
          <p style={{ padding: '24px 0', textAlign: 'center', color: '#64748b' }}>
            {t.noUnsubmitted}
          </p>
        ) : (
          <div className="batch-ops-table-wrapper">
            <table className="batch-ops-table">
              <thead>
                <tr>
                  <th style={{ width: '44px' }}>{t.columns.select}</th>
                  <th>{t.columns.date}</th>
                  <th>{t.columns.class}</th>
                  <th>{t.columns.branch}</th>
                  <th>{t.columns.teacher}</th>
                  <th>{t.columns.students}</th>
                  <th>{t.columns.mode}</th>
                  <th>{t.columns.lockStatus}</th>
                </tr>
              </thead>
              <tbody>
                {unsubmittedSessions.map((session) => (
                  <tr key={session.sessionId}>
                    <td>
                      <input
                        type="checkbox"
                        className="batch-ops-checkbox"
                        checked={selectedIds.includes(session.sessionId)}
                        onChange={() => toggleSession(session.sessionId)}
                        aria-label={`Select ${session.className}`}
                      />
                    </td>
                    <td>
                      <strong>{session.startsAt?.slice(0, 10)}</strong>{' '}
                      <span style={{ color: '#64748b' }}>
                        {session.startsAt?.slice(11, 16)} - {session.endsAt?.slice(11, 16)}
                      </span>
                    </td>
                    <td>
                      <strong>{session.className}</strong>
                    </td>
                    <td>{session.branch || '-'}</td>
                    <td>{session.teacherName}</td>
                    <td>{session.enrolledStudents.length}</td>
                    <td>
                      <span className={`batch-ops-badge ${session.scheduleMode}`}>
                        {t.modes[session.scheduleMode as keyof typeof t.modes] ?? session.scheduleMode}
                      </span>
                    </td>
                    <td>
                      {session.isLocked ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span className="batch-ops-badge locked">
                            <Lock size={12} style={{ marginRight: '4px' }} aria-hidden="true" />
                            {t.status.locked}
                          </span>
                          {isAdmin && (
                            <button
                              type="button"
                              className="batch-ops-btn"
                              style={{ minHeight: '32px', padding: '0 8px', fontSize: '0.75rem' }}
                              onClick={() => setUnlockTargetSession(session)}
                            >
                              <Unlock size={12} aria-hidden="true" />
                              <span>{t.actions.unlockSession}</span>
                            </button>
                          )}
                        </div>
                      ) : (
                        <span className="batch-ops-badge open">{t.status.open}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Unlock Reason Modal */}
        {unlockTargetSession && (
          <div className="batch-ops-unlock-modal" role="region" aria-labelledby="unlock-title">
            <h4 id="unlock-title">
              <Unlock size={16} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
              <span>
                {t.unlockDialog.title}: {unlockTargetSession.className} (
                {unlockTargetSession.startsAt?.slice(0, 10)})
              </span>
            </h4>
            <label
              htmlFor="unlock-reason-input"
              style={{ display: 'block', marginBottom: '4px', fontSize: '0.875rem', fontWeight: 600 }}
            >
              {t.unlockDialog.reasonLabel}
            </label>
            <textarea
              id="unlock-reason-input"
              className="batch-ops-textarea"
              placeholder={t.unlockDialog.reasonPlaceholder}
              value={unlockReason}
              onChange={(e) => setUnlockReason(e.target.value)}
            />
            {unlockError && (
              <p
                style={{
                  color: '#b91c1c',
                  fontSize: '0.875rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  margin: '0 0 8px',
                }}
              >
                <AlertTriangle size={14} />
                <span>{unlockError}</span>
              </p>
            )}
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="batch-ops-btn primary"
                onClick={handleConfirmUnlock}
              >
                {t.unlockDialog.submit}
              </button>
              <button
                type="button"
                className="batch-ops-btn"
                onClick={() => {
                  setUnlockTargetSession(null);
                  setUnlockError('');
                }}
              >
                {t.unlockDialog.cancel}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
