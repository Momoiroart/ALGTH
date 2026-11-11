import {
  Building2,
  Calendar,
  CreditCard,
  Download,
  FileCheck,
  Printer,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useAuth } from '../../auth/AuthProvider';
import {
  exportBankTransferFile,
  type BankExportFormat,
  type DigitalPayslip as DigitalPayslipData,
} from './digitalPayslipModel';
import { digitalPayslipEn, digitalPayslipTh } from './digital-payslip.i18n';
import './digital-payslip.css';

export interface DigitalPayslipProps {
  payslip: DigitalPayslipData;
  onClose?: () => void;
}

export function DigitalPayslip({ payslip, onClose }: DigitalPayslipProps) {
  const { locale } = useAuth();
  const t = locale === 'th' ? digitalPayslipTh : digitalPayslipEn;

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

  const handleExportBank = (format: BankExportFormat) => {
    const fileContent = exportBankTransferFile([payslip], format, payslip.payPeriod.endDate);
    const mimeType = format === 'krungthai' ? 'text/plain;charset=utf-8;' : 'text/csv;charset=utf-8;';
    const blob = new Blob([fileContent], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const extension = format === 'krungthai' ? 'txt' : 'csv';
    link.setAttribute(
      'download',
      `${payslip.payslipNumber}_${format}_export.${extension}`,
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <article className="digital-payslip-card" aria-labelledby="payslip-title">
      <header className="payslip-header">
        <div className="payslip-title-block">
          <h3 id="payslip-title">{t.title}</h3>
          <p>{t.subtitle}</p>
        </div>
        <div style={{ textAlign: 'right' }}>
          <strong style={{ display: 'block', fontSize: '1rem', color: 'var(--color-primary, #6366f1)' }}>
            {payslip.payslipNumber}
          </strong>
          <span style={{ fontSize: '0.8125rem', color: '#64748b' }}>
            {t.issueDate}: {payslip.issueDate}
          </span>
        </div>
      </header>

      {/* Meta Grid */}
      <dl className="payslip-meta-grid" aria-label="Payslip Metadata">
        <div className="payslip-meta-item">
          <dt>
            <User size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
            {t.teacher}
          </dt>
          <dd>{payslip.teacher.teacherName}</dd>
        </div>
        <div className="payslip-meta-item">
          <dt>
            <Building2 size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
            {t.branch}
          </dt>
          <dd>{payslip.teacher.branch}</dd>
        </div>
        <div className="payslip-meta-item">
          <dt>
            <Calendar size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
            {t.payPeriod}
          </dt>
          <dd>
            {payslip.payPeriod.startDate} - {payslip.payPeriod.endDate}
          </dd>
        </div>
        <div className="payslip-meta-item">
          <dt>
            <CreditCard size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
            {t.bankInfo}
          </dt>
          <dd>
            {payslip.teacher.bankName} ({payslip.teacher.accountNumber})
          </dd>
        </div>
      </dl>

      {/* Mode Breakdown Cards */}
      <h4 className="payslip-section-title">{t.modeBreakdowns}</h4>
      <dl className="payslip-mode-grid" aria-label="Mode Breakdown">
        {(['routine', 'single', 'intensive'] as const).map((mode) => {
          const modeData = payslip.modeSubtotals[mode];
          return (
            <div key={mode} className="payslip-mode-card">
              <dt>{t.modes[mode]}</dt>
              <dd>{formatTHB(modeData.amount)}</dd>
              <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                {modeData.sessions} sessions ({modeData.hours}h)
              </span>
            </div>
          );
        })}
      </dl>

      {/* Sessions Table */}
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
              <th className="payslip-amount-cell">{t.table.total}</th>
            </tr>
          </thead>
          <tbody>
            {payslip.sessions.map((item) => (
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
                <td>{item.durationMinutes} min</td>
                <td>{formatTHB(item.rateAmount)} / {item.perMinutes}m</td>
                <td className="payslip-amount-cell">{formatTHB(item.totalAmount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Adjustments Section if any */}
      {payslip.adjustments.length > 0 && (
        <>
          <h4 className="payslip-section-title">{t.adjustmentsTitle}</h4>
          <div className="payslip-table-wrapper">
            <table className="payslip-table">
              <thead>
                <tr>
                  <th>Description</th>
                  <th>Category</th>
                  <th className="payslip-amount-cell">Amount (THB)</th>
                </tr>
              </thead>
              <tbody>
                {payslip.adjustments.map((adj) => (
                  <tr key={adj.id}>
                    <td>{locale === 'th' ? adj.descriptionTh : adj.descriptionEn}</td>
                    <td>{adj.category}</td>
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
          <div className="payslip-net-amount">{formatTHB(payslip.netPayable)}</div>
          <div className="payslip-baht-text">
            {locale === 'th' ? payslip.netPayableBahtTextTh : payslip.netPayableWordsEn}
          </div>
        </div>
        <div style={{ textAlign: 'right', fontSize: '0.875rem' }}>
          <div>
            <span>{t.financials.grossPay}: </span>
            <strong>{formatTHB(payslip.grossPay)}</strong>
          </div>
          {payslip.totalAdjustments > 0 && (
            <div style={{ color: '#15803d' }}>
              <span>{t.financials.adjustments}: </span>
              <strong>+{formatTHB(payslip.totalAdjustments)}</strong>
            </div>
          )}
          {payslip.totalDeductions > 0 && (
            <div style={{ color: '#b91c1c' }}>
              <span>{t.financials.deductions}: </span>
              <strong>-{formatTHB(payslip.totalDeductions)}</strong>
            </div>
          )}
        </div>
      </div>

      {/* Verification Notice */}
      <footer className="payslip-footer-notice">
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <ShieldCheck size={16} color="#4f46e5" aria-hidden="true" />
          <span>{t.tamperNotice}</span>
        </div>
        <div>
          <span>{t.verification}: </span>
          <code style={{ fontSize: '0.75rem', fontWeight: 600 }}>{payslip.verificationHash}</code>
        </div>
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
          onClick={() => handleExportBank('csv_universal')}
        >
          <Download size={16} aria-hidden="true" />
          <span>{t.actions.exportBankUniversal}</span>
        </button>
        <button
          type="button"
          className="payslip-btn"
          onClick={() => handleExportBank('krungthai')}
        >
          <FileCheck size={16} aria-hidden="true" />
          <span>{t.actions.exportKrungthai}</span>
        </button>
        <button
          type="button"
          className="payslip-btn"
          onClick={() => handleExportBank('kasikorn')}
        >
          <FileCheck size={16} aria-hidden="true" />
          <span>{t.actions.exportKasikorn}</span>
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
