import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  CreditCard,
  Download,
  FileText,
  Printer,
  ShieldAlert,
  User,
} from 'lucide-react';
import { useAuth } from '../../auth/AuthProvider';
import {
  flagSessionDispute,
  generateRfc4180BankCsv,
  resolveSessionDispute,
  validateBankExportSafety,
  validateDisputeReason,
  type DigitalPayslip as DigitalPayslipData,
  type PayslipSessionItem,
} from './digitalPayslipModel';
import { digitalPayslipEn, digitalPayslipTh } from './digital-payslip.i18n';
import './digital-payslip.css';

export interface DigitalPayslipProps {
  payslip: DigitalPayslipData;
  onClose?: () => void;
  onExportBankCsv?: (csvContent: string) => Promise<void> | void;
  onFlagDispute?: (sessionId: string, reason: string) => Promise<void> | void;
  onResolveDispute?: (sessionId: string, resolution: string) => Promise<void> | void;
}

export function DigitalPayslip({
  payslip,
  onClose,
  onExportBankCsv,
  onFlagDispute,
  onResolveDispute,
}: DigitalPayslipProps) {
  const { locale, roles } = useAuth();
  const t = locale === 'th' ? digitalPayslipTh : digitalPayslipEn;
  const isAdmin = roles?.includes('admin') ?? false;

  const [sessions, setSessions] = useState<PayslipSessionItem[]>(() => payslip.sessions || []);
  const [disputeModalSession, setDisputeModalSession] = useState<PayslipSessionItem | null>(null);
  const [disputeReason, setDisputeReason] = useState('');
  const [disputeError, setDisputeError] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [exportFeedback, setExportFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Dynamic values based on active sessions
  const activePayslip = useMemo(() => {
    let grossPay = 0;
    let totalMinutes = 0;
    const modeSubtotals = {
      routine: { hours: 0, sessions: 0, amount: 0 },
      single: { hours: 0, sessions: 0, amount: 0 },
      intensive: { hours: 0, sessions: 0, amount: 0 },
      custom: { hours: 0, sessions: 0, amount: 0 },
    };

    for (const s of sessions) {
      grossPay += s.totalAmount;
      totalMinutes += s.durationMinutes;
      const m = s.scheduleMode || 'routine';
      if (modeSubtotals[m]) {
        modeSubtotals[m].sessions += 1;
        modeSubtotals[m].hours += Math.round((s.durationMinutes / 60) * 10) / 10;
        modeSubtotals[m].amount += s.totalAmount;
      }
    }

    const netPayable = Math.max(0, grossPay + (payslip.totalAdjustments || 0) - (payslip.totalDeductions || 0));
    const totalHours = Math.round((totalMinutes / 60) * 10) / 10;
    const routineAmount = modeSubtotals.routine.amount;
    const campWorkshopsAmount = modeSubtotals.intensive.amount + modeSubtotals.single.amount;

    return {
      ...payslip,
      sessions,
      grossPay,
      modeSubtotals,
      netPayable,
      totalHours,
      routineAmount,
      campWorkshopsAmount,
    };
  }, [payslip, sessions]);

  // Fail-closed safety validation
  const safety = useMemo(() => {
    return validateBankExportSafety([activePayslip]);
  }, [activePayslip]);

  const formatTHB = (amount: number) =>
    new Intl.NumberFormat(locale === 'th' ? 'th-TH' : 'en-US', {
      style: 'currency',
      currency: 'THB',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  // Export Bank CSV (RFC 4180 standard)
  const handleExportCsv = async () => {
    setExportFeedback(null);
    if (!safety.canExport) {
      const reasonMsg = locale === 'th' ? safety.reasonsTh.join(' ') : safety.reasonsEn.join(' ');
      setExportFeedback({ type: 'error', message: `${t.exportSafetyBlocked} ${reasonMsg}` });
      return;
    }

    setIsExporting(true);
    try {
      const csvString = generateRfc4180BankCsv([activePayslip], {
        cycleName: activePayslip.cycleName || 'Cycle 1',
      });

      if (onExportBankCsv) {
        await onExportBankCsv(csvString);
      } else if (typeof window !== 'undefined' && typeof document !== 'undefined') {
        // Trigger browser file download
        const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', `bank_payroll_${activePayslip.teacher.teacherId || 'export'}_${new Date().toISOString().slice(0, 10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }

      setExportFeedback({ type: 'success', message: t.exportSuccess });
    } catch (err: any) {
      setExportFeedback({
        type: 'error',
        message: err?.message || 'Failed to export bank CSV.',
      });
    } finally {
      setIsExporting(false);
    }
  };

  // Handle dispute submission
  const handleConfirmDispute = async () => {
    if (!disputeModalSession) return;
    const validation = validateDisputeReason(disputeReason);
    if (!validation.valid) {
      setDisputeError(validation.error || 'Invalid reason');
      return;
    }

    try {
      const updated = flagSessionDispute(disputeModalSession, disputeReason);
      setSessions((prev) => prev.map((s) => (s.sessionId === updated.sessionId ? updated : s)));

      if (onFlagDispute) {
        await onFlagDispute(disputeModalSession.sessionId, disputeReason);
      }

      setDisputeModalSession(null);
      setDisputeReason('');
      setDisputeError('');
      setExportFeedback({ type: 'success', message: t.dispute.disputeSuccess });
    } catch (err: any) {
      setDisputeError(err?.message || 'Failed to submit dispute.');
    }
  };

  // Handle resolving dispute
  const handleResolveDispute = async (sessionItem: PayslipSessionItem) => {
    try {
      const updated = resolveSessionDispute(sessionItem, 'Resolved by authorized administrator');
      setSessions((prev) => prev.map((s) => (s.sessionId === updated.sessionId ? updated : s)));

      if (onResolveDispute) {
        await onResolveDispute(sessionItem.sessionId, 'Resolved');
      }

      setExportFeedback({ type: 'success', message: t.dispute.resolveSuccess });
    } catch (err: any) {
      setExportFeedback({ type: 'error', message: err?.message || 'Failed to resolve dispute.' });
    }
  };

  return (
    <article className="digital-payslip-card" aria-labelledby="payslip-title">
      {/* Target 04 Section Intro */}
      <div className="payslip-section-intro">
        <span className="payslip-section-tag">{t.sectionTag}</span>
        <h2 className="payslip-section-heading">{t.sectionHeading}</h2>
        <p className="payslip-section-desc">{t.sectionDesc}</p>
      </div>

      {/* Target 04 Showcase Payslip Header matching Mockup lines 806-822 */}
      <header className="payslip-header">
        <div className="payslip-title-block">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <h3 id="payslip-title">{t.statementTitle(activePayslip.teacher.teacherName)}</h3>
            <span className="batch-ops-badge routine">{t.title}</span>
          </div>
          <p>
            {t.periodSubtitle(
              `${activePayslip.payPeriod.startDate} - ${activePayslip.payPeriod.endDate}`,
              activePayslip.cycleName || 'Cycle 1',
            )}
          </p>
        </div>
        <button
          type="button"
          className="export-btn"
          onClick={handleExportCsv}
          disabled={!safety.canExport || isExporting}
          aria-label={t.exportBankCsvBtn}
          aria-busy={isExporting}
        >
          <Download size={16} aria-hidden="true" />
          <span>{isExporting ? t.exportingBtn : t.exportBankCsvBtn}</span>
        </button>
      </header>

      {/* Target 04 4-Column KPI Summary Grid matching Mockup lines 824-853 */}
      <section className="payslip-summary-grid" aria-label="Payroll Summary KPIs">
        <div className="stat-tile">
          <span>{t.kpi.teachingHours}</span>
          <strong>{activePayslip.totalHours.toFixed(1)} hrs</strong>
        </div>
        <div className="stat-tile">
          <span>{t.kpi.routineSessions}</span>
          <strong>{formatTHB(activePayslip.routineAmount)}</strong>
        </div>
        <div className="stat-tile">
          <span>{t.kpi.campWorkshops}</span>
          <strong>{formatTHB(activePayslip.campWorkshopsAmount)}</strong>
        </div>
        <div className="stat-tile highlight-net">
          <span>{t.kpi.netPayable}</span>
          <strong>{formatTHB(activePayslip.netPayable)}</strong>
        </div>
      </section>

      {/* Fail-closed Safety Alert Banners */}
      {safety.disputeCount > 0 && (
        <div className="dispute-alert-banner warning" role="alert">
          <AlertTriangle size={20} color="#b45309" aria-hidden="true" />
          <div>
            <strong>{t.dispute.disputedBadge}: </strong>
            <span>{t.dispute.unresolvedWarning(safety.disputeCount)}</span>
          </div>
        </div>
      )}

      {safety.unpricedCount > 0 && (
        <div className="dispute-alert-banner danger" role="alert">
          <ShieldAlert size={20} color="#dc2626" aria-hidden="true" />
          <div>
            <strong>{t.unavailable}: </strong>
            <span>{t.dispute.unpricedWarning(safety.unpricedCount)}</span>
          </div>
        </div>
      )}

      {/* Export / Dispute Feedback */}
      {exportFeedback && (
        <div
          className={`dispute-alert-banner ${exportFeedback.type === 'success' ? 'warning' : 'danger'}`}
          style={exportFeedback.type === 'success' ? { background: '#f0fdf4', borderColor: '#bbf7d0', color: '#166534' } : undefined}
          role="status"
        >
          {exportFeedback.type === 'success' ? (
            <CheckCircle2 size={18} color="#15803d" aria-hidden="true" />
          ) : (
            <AlertTriangle size={18} color="#dc2626" aria-hidden="true" />
          )}
          <span>{exportFeedback.message}</span>
        </div>
      )}

      {/* Meta Grid */}
      <dl className="payslip-meta-grid" aria-label={t.metadata}>
        <div className="payslip-meta-item">
          <dt>
            <User size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
            {t.teacher}
          </dt>
          <dd>{activePayslip.teacher.teacherName}</dd>
        </div>
        <div className="payslip-meta-item">
          <dt>
            <Building2 size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
            {t.branch}
          </dt>
          <dd>{activePayslip.teacher.branch || t.unavailable}</dd>
        </div>
        <div className="payslip-meta-item">
          <dt>
            <Calendar size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
            {t.payPeriod}
          </dt>
          <dd>
            {activePayslip.payPeriod.startDate} - {activePayslip.payPeriod.endDate}
          </dd>
        </div>
        <div className="payslip-meta-item">
          <dt>
            <CreditCard size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
            {t.bankInfo}
          </dt>
          <dd>{t.unavailable}</dd>
        </div>
      </dl>

      {/* Mode Breakdown Cards */}
      <h4 className="payslip-section-title">{t.modeBreakdowns}</h4>
      <dl className="payslip-mode-grid" aria-label={t.modeBreakdowns}>
        {(['routine', 'single', 'intensive'] as const).map((mode) => {
          const modeData = activePayslip.modeSubtotals[mode];
          return (
            <div key={mode} className="payslip-mode-card">
              <dt>{t.modes[mode]}</dt>
              <dd>{formatTHB(modeData.amount)}</dd>
              <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                {t.sessionCount(modeData.sessions, modeData.hours)}
              </span>
            </div>
          );
        })}
      </dl>

      {/* Sessions Summary Table with Dispute Actions */}
      <h4 className="payslip-section-title">{t.sessionsSummary}</h4>
      <div className="payslip-table-wrapper">
        <table className="payslip-table">
          <thead>
            <tr>
              <th>{t.table.date}</th>
              <th>{t.table.class}</th>
              <th>{t.table.mode}</th>
              <th>{t.table.duration}</th>
              <th>{t.table.rate}</th>
              <th>{t.table.disputeStatus}</th>
              <th className="payslip-amount-cell">{t.table.total}</th>
              <th>{t.table.actions}</th>
            </tr>
          </thead>
          <tbody>
            {sessions.map((item) => (
              <tr key={item.sessionId}>
                <td>{item.date}</td>
                <td>
                  <strong>{item.className}</strong> ({item.courseLevel})
                </td>
                <td>
                  <span className={`batch-ops-badge ${item.scheduleMode}`}>
                    {t.modes[item.scheduleMode as keyof typeof t.modes] ?? item.scheduleMode}
                  </span>
                </td>
                <td>{t.minutes(item.durationMinutes)}</td>
                <td>
                  {item.isConfirmed
                    ? `${formatTHB(item.rateAmount)} / ${t.minutes(item.perMinutes)}`
                    : t.unavailable}
                </td>
                <td>
                  {item.isDisputed ? (
                    <span className="dispute-badge open" title={item.disputeReason}>
                      {t.dispute.disputedBadge}
                    </span>
                  ) : item.disputeStatus === 'resolved' ? (
                    <span className="dispute-badge resolved" title={item.disputeResolution}>
                      {t.dispute.resolvedBadge}
                    </span>
                  ) : (
                    <span style={{ fontSize: '0.8125rem', color: 'var(--color-muted, #64748b)' }}>—</span>
                  )}
                </td>
                <td className="payslip-amount-cell">{formatTHB(item.totalAmount)}</td>
                <td>
                  {item.isDisputed && isAdmin ? (
                    <button
                      type="button"
                      className="dispute-action-btn"
                      onClick={() => handleResolveDispute(item)}
                    >
                      {t.dispute.resolveBtn}
                    </button>
                  ) : !item.isDisputed ? (
                    <button
                      type="button"
                      className="dispute-action-btn"
                      onClick={() => {
                        setDisputeModalSession(item);
                        setDisputeReason('');
                        setDisputeError('');
                      }}
                    >
                      {t.dispute.flagBtn}
                    </button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Adjustments Section if any */}
      {activePayslip.adjustments.length > 0 && (
        <>
          <h4 className="payslip-section-title">{t.adjustmentsTitle}</h4>
          <div className="payslip-table-wrapper">
            <table className="payslip-table">
              <thead>
                <tr>
                  <th>{t.table.description}</th>
                  <th>{t.table.category}</th>
                  <th className="payslip-amount-cell">{t.table.total}</th>
                </tr>
              </thead>
              <tbody>
                {activePayslip.adjustments.map((adj) => (
                  <tr key={adj.id}>
                    <td>{locale === 'th' ? adj.descriptionTh : adj.descriptionEn}</td>
                    <td>{t.categories[adj.category]}</td>
                    <td
                      className="payslip-amount-cell"
                      style={{ color: adj.amount >= 0 ? '#15803d' : '#b91c1c' }}
                    >
                      {adj.amount >= 0 ? '+' : ''}
                      {formatTHB(adj.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Net Payable Highlight Box */}
      <div className="payslip-totals-box">
        <div>
          <span className="payslip-net-label">{t.financials.netPayable}</span>
          <div className="payslip-net-amount">{formatTHB(activePayslip.netPayable)}</div>
          <div className="payslip-baht-text">
            {locale === 'th' ? activePayslip.netPayableBahtTextTh : activePayslip.netPayableWordsEn}
          </div>
        </div>
        <div style={{ textAlign: 'right', fontSize: '0.875rem' }}>
          <div>
            <span>{t.financials.grossPay}: </span>
            <strong>{formatTHB(activePayslip.grossPay)}</strong>
          </div>
          {activePayslip.totalAdjustments > 0 && (
            <div style={{ color: '#15803d' }}>
              <span>{t.financials.adjustments}: </span>
              <strong>+{formatTHB(activePayslip.totalAdjustments)}</strong>
            </div>
          )}
          {activePayslip.totalDeductions > 0 && (
            <div style={{ color: '#b91c1c' }}>
              <span>{t.financials.deductions}: </span>
              <strong>-{formatTHB(activePayslip.totalDeductions)}</strong>
            </div>
          )}
        </div>
      </div>

      {/* Dispute Modal */}
      {disputeModalSession && (
        <div className="dispute-modal-overlay" role="dialog" aria-modal="true" aria-labelledby="dispute-modal-title">
          <div className="dispute-modal-card">
            <h3 id="dispute-modal-title" style={{ margin: 0, fontSize: '1.125rem' }}>
              {t.dispute.modalTitle}
            </h3>
            <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--color-muted, #64748b)' }}>
              {t.dispute.modalDesc}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label htmlFor="dispute-reason-input" style={{ fontSize: '0.8125rem', fontWeight: 600 }}>
                {t.dispute.reasonLabel} ({disputeModalSession.className} - {disputeModalSession.date})
              </label>
              <textarea
                id="dispute-reason-input"
                rows={3}
                style={{
                  width: '100%',
                  padding: '8px',
                  borderRadius: '6px',
                  border: '1px solid var(--color-border, #cbd5e1)',
                  fontFamily: 'inherit',
                  fontSize: '0.875rem',
                }}
                placeholder={t.dispute.reasonPlaceholder}
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
              />
              {disputeError && (
                <p style={{ margin: 0, fontSize: '0.75rem', color: '#dc2626' }}>{disputeError}</p>
              )}
            </div>
            <div className="dispute-modal-actions">
              <button
                type="button"
                className="payslip-btn"
                onClick={() => setDisputeModalSession(null)}
              >
                {t.dispute.cancelBtn}
              </button>
              <button
                type="button"
                className="payslip-btn primary"
                onClick={handleConfirmDispute}
              >
                {t.dispute.confirmBtn}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Subtitle / Reference Block */}
      <div style={{ margin: '16px 0', fontSize: '0.8125rem', color: 'var(--color-muted, #64748b)' }}>
        <p style={{ margin: '0 0 4px 0' }}>{t.subtitle}</p>
        <span style={{ fontSize: '0.75rem' }}>
          {activePayslip.payslipNumber} · {t.issueDate}: {activePayslip.issueDate}
        </span>
      </div>

      <footer className="payslip-footer-notice">
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <FileText size={16} aria-hidden="true" />
          <span>{t.draftNotice}</span>
        </div>
        <div>
          <span>{t.reference}: </span>
          <code style={{ fontSize: '0.8125rem', fontWeight: 600, overflowWrap: 'anywhere' }}>
            {activePayslip.draftReference}
          </code>
        </div>
        <p id="payslip-export-unavailable">{t.exportUnavailable}</p>
      </footer>

      {/* Action Buttons Bar */}
      <div className="payslip-actions-bar">
        <button type="button" className="payslip-btn primary" onClick={handlePrint}>
          <Printer size={16} aria-hidden="true" />
          <span>{t.actions.print}</span>
        </button>
        <button
          type="button"
          className="payslip-btn"
          disabled
          aria-describedby="payslip-export-unavailable"
        >
          <span>{t.actions.exportUnavailable}</span>
        </button>
        {onClose && (
          <button
            type="button"
            className="payslip-btn"
            style={{ marginLeft: 'auto' }}
            onClick={onClose}
          >
            {t.actions.close}
          </button>
        )}
      </div>
    </article>
  );
}
