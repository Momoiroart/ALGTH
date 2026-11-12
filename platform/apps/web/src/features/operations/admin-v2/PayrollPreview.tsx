import { useMemo, useState } from 'react';
import { AlertTriangle, Building2, Calculator, Download, FileText, UserCheck } from 'lucide-react';
import { useAuth } from '../../auth/AuthProvider';
import type { OpsData } from '../useOps';
import {
  buildMultiModePayrollPreview,
  exportMultiModePayrollCSV,
  type MultiModePayrollPreview,
} from './payrollPreviewModel';
import { payrollPreviewEn, payrollPreviewTh } from './payroll-preview.i18n';
import { BranchAnalyticsView } from './BranchAnalyticsView';
import { DigitalPayslip } from './DigitalPayslip';
import { generateDigitalPayslip } from './digitalPayslipModel';
import './payroll-preview.css';

export interface PayrollPreviewProps {
  data: OpsData;
  defaultStartDate: string;
  defaultEndDate: string;
}

export function PayrollPreview({ data, defaultStartDate, defaultEndDate }: PayrollPreviewProps) {
  const { locale } = useAuth();
  const t = locale === 'th' ? payrollPreviewTh : payrollPreviewEn;

  const [activeTab, setActiveTab] = useState<'teachers' | 'branches'>('teachers');
  const [selectedPayslipTeacherId, setSelectedPayslipTeacherId] = useState<string | null>(null);
  const [startDate, setStartDate] = useState(defaultStartDate);
  const [endDate, setEndDate] = useState(defaultEndDate);
  const [teacherFilter, setTeacherFilter] = useState('');
  const [branchFilter, setBranchFilter] = useState('');

  // Generate preview based on current state
  const preview: MultiModePayrollPreview = useMemo(
    () => buildMultiModePayrollPreview(data, startDate, endDate, teacherFilter, branchFilter),
    [data, startDate, endDate, teacherFilter, branchFilter],
  );

  const handleExport = () => {
    const csvContent = exportMultiModePayrollCSV(preview, locale);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `payroll_preview_${startDate}_to_${endDate}.csv`,
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Unique teachers and branches for filters
  const uniqueTeachers = useMemo(() => {
    const teachers = data.profiles?.filter((p) => p.role === 'teacher' || p.is_teacher) || [];
    return teachers.map((p) => ({ id: p.id, name: p.display_name || p.id }));
  }, [data.profiles]);

  const uniqueBranches = useMemo(() => {
    const branches = new Set<string>();
    data.classes?.forEach((c) => {
      if (c.branch) branches.add(c.branch.trim());
    });
    return Array.from(branches).sort();
  }, [data.classes]);

  const formatTHB = (amount: number) =>
    new Intl.NumberFormat(locale === 'th' ? 'th-TH' : 'en-US', {
      style: 'currency',
      currency: 'THB',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);

  return (
    <section className="payroll-preview" aria-labelledby="payroll-preview-heading">
      <header className="payroll-preview-head">
        <div>
          <h3 id="payroll-preview-heading" className="payroll-preview-title">
            <Calculator size={20} aria-hidden="true" />
            <span>{t.title}</span>
          </h3>
          <p className="payroll-preview-subtitle">{t.subtitle}</p>
        </div>
        <div className="payroll-preview-tools">
          <div className="payroll-view-toggle" role="tablist" aria-label="Payroll Views">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'teachers'}
              className={`payroll-preview-btn ${activeTab === 'teachers' ? 'primary' : ''}`}
              onClick={() => setActiveTab('teachers')}
            >
              <UserCheck size={16} aria-hidden="true" />
              <span>{locale === 'th' ? 'รายชื่อครู' : 'Teachers'}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'branches'}
              className={`payroll-preview-btn ${activeTab === 'branches' ? 'primary' : ''}`}
              onClick={() => setActiveTab('branches')}
            >
              <Building2 size={16} aria-hidden="true" />
              <span>{locale === 'th' ? 'วิเคราะห์ตามสาขา' : 'Branch Analytics'}</span>
            </button>
          </div>
          {activeTab === 'teachers' && (
            <button
              type="button"
              className="payroll-preview-btn"
              onClick={handleExport}
              disabled={preview.teachers.length === 0}
            >
              <Download size={16} aria-hidden="true" />
              <span>{t.exportCsv}</span>
            </button>
          )}
        </div>
      </header>

      {activeTab === 'branches' ? (
        <BranchAnalyticsView
          data={data}
          defaultStartDate={startDate}
          defaultEndDate={endDate}
        />
      ) : (
        <>
          {/* Filters */}
          <div className="payroll-preview-filters">
        <div className="payroll-preview-filter-group">
          <label htmlFor="filter-start-date">{t.startDate}</label>
          <input
            id="filter-start-date"
            type="date"
            className="payroll-preview-input"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>
        <div className="payroll-preview-filter-group">
          <label htmlFor="filter-end-date">{t.endDate}</label>
          <input
            id="filter-end-date"
            type="date"
            className="payroll-preview-input"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
        <div className="payroll-preview-filter-group">
          <label htmlFor="filter-teacher">{t.teacherFilter}</label>
          <select
            id="filter-teacher"
            className="payroll-preview-input"
            value={teacherFilter}
            onChange={(e) => setTeacherFilter(e.target.value)}
          >
            <option value="">{t.allTeachers}</option>
            {uniqueTeachers.map((teacher) => (
              <option key={teacher.id} value={teacher.id}>
                {teacher.name}
              </option>
            ))}
          </select>
        </div>
        <div className="payroll-preview-filter-group">
          <label htmlFor="filter-branch">{t.branchFilter}</label>
          <select
            id="filter-branch"
            className="payroll-preview-input"
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
          >
            <option value="">{t.allBranches}</option>
            {uniqueBranches.map((branch) => (
              <option key={branch} value={branch}>
                {branch}
              </option>
            ))}
          </select>
        </div>
      </div>

      {preview.teachers.length === 0 ? (
        <p className="payroll-preview-empty">{t.noData}</p>
      ) : (
        <>
          {/* KPI Metrics */}
          <dl className="payroll-kpi-grid" aria-label="Payroll Metrics">
            <div className="payroll-kpi-card">
              <dt>{t.kpis.totalPay}</dt>
              <dd>{formatTHB(preview.schoolTotals.totalPay)}</dd>
            </div>
            <div className="payroll-kpi-card">
              <dt>{t.kpis.totalHours}</dt>
              <dd>{preview.schoolTotals.totalHours}</dd>
            </div>
            <div className="payroll-kpi-card">
              <dt>{t.kpis.totalSessions}</dt>
              <dd>{preview.schoolTotals.totalSessions}</dd>
            </div>
            <div className="payroll-kpi-card">
              <dt>{t.kpis.activeTeachers}</dt>
              <dd>{preview.schoolTotals.totalTeachers}</dd>
            </div>
            <div className="payroll-kpi-card" data-alert={preview.schoolTotals.unpricedSessions > 0}>
              <dt>{t.kpis.unpricedAlerts}</dt>
              <dd>{preview.schoolTotals.unpricedSessions}</dd>
            </div>
          </dl>

          {/* Mode Breakdown Bars */}
          <div className="payroll-mode-breakdown">
            <h4>{t.modeBreakdownTitle}</h4>
            {(['routine', 'single', 'intensive', 'custom'] as const).map((mode) => {
              const modeData = preview.schoolTotals.byMode[mode];
              return (
                <div key={mode} className="payroll-mode-row">
                  <div className="payroll-mode-labels">
                    <span>{t.modes[mode]}</span>
                    <span>
                      {formatTHB(modeData.pay)} ({modeData.percentage}%)
                    </span>
                  </div>
                  <div className="payroll-mode-bar-track">
                    <div
                      className="payroll-mode-bar-fill"
                      data-mode={mode}
                      style={{ width: `${modeData.percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Breakdown Table */}
          <div className="payroll-table-wrapper">
            <table className="payroll-table">
              <thead>
                <tr>
                  <th>{t.table.teacher}</th>
                  <th>{t.table.routineSessions}</th>
                  <th>{t.table.singleSessions}</th>
                  <th>{t.table.intensiveSessions}</th>
                  <th>{t.table.customSessions}</th>
                  <th>{t.table.totalHours}</th>
                  <th>{t.table.totalPay}</th>
                  <th>{t.table.status}</th>
                  <th>{locale === 'th' ? 'สลิปเงินเดือน' : 'Payslip'}</th>
                </tr>
              </thead>
              <tbody>
                {preview.teachers.map((teacher) => (
                  <tr key={teacher.teacherId}>
                    <td>
                      <strong>{teacher.teacherName}</strong>
                    </td>
                    <td>
                      <span className="payroll-badge routine">
                        {teacher.routine.sessionCount} {t.table.sessionsSuffix}
                      </span>
                    </td>
                    <td>
                      <span className="payroll-badge single">
                        {teacher.single.sessionCount} {t.table.sessionsSuffix}
                      </span>
                    </td>
                    <td>
                      <span className="payroll-badge intensive">
                        {teacher.intensive.sessionCount} {t.table.sessionsSuffix}
                      </span>
                    </td>
                    <td>
                      <span className="payroll-badge custom">
                        {teacher.custom.sessionCount} {t.table.sessionsSuffix}
                      </span>
                    </td>
                    <td>{teacher.totalHours}h</td>
                    <td>
                      <strong>{formatTHB(teacher.totalPay)}</strong>
                    </td>
                    <td>
                      {teacher.unpricedCount > 0 ? (
                        <span className="payroll-badge alert">
                          {teacher.unpricedCount} {t.table.unpriced}
                        </span>
                      ) : (
                        <span className="payroll-badge" style={{ background: '#dcfce3', color: '#15803d' }}>OK</span>
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="payroll-preview-btn"
                        style={{ minHeight: '36px', padding: '0 10px', fontSize: '0.8125rem' }}
                        onClick={() => setSelectedPayslipTeacherId(teacher.teacherId)}
                        aria-label={`View payslip for ${teacher.teacherName}`}
                      >
                        <FileText size={14} aria-hidden="true" />
                        <span>{locale === 'th' ? 'สลิป' : 'Payslip'}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Unpriced Alerts Section */}
          {preview.unpricedSessionsList.length > 0 && (
            <div className="payroll-unpriced-section">
              <h4 className="payroll-unpriced-title">
                <AlertTriangle size={18} aria-hidden="true" />
                <span>{t.unpricedSectionTitle}</span>
              </h4>
              <ul className="payroll-unpriced-list">
                {preview.unpricedSessionsList.map((session) => (
                  <li key={session.sessionId} className="payroll-unpriced-item">
                    <span>
                      <strong>{session.date}</strong> — {session.className}
                    </span>
                    <span>
                      ({session.teacherName}, {session.duration} {t.durationSuffix})
                    </span>
                    <span className="payroll-unpriced-reason">{session.reason}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
        </>
      )}

      {/* Digital Payslip Modal */}
      {selectedPayslipTeacherId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Digital Payslip Preview"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            zIndex: 1000,
            overflowY: 'auto',
            padding: '24px 16px',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'flex-start',
          }}
        >
          <div style={{ width: '100%', maxWidth: '860px' }}>
            <DigitalPayslip
              payslip={generateDigitalPayslip(selectedPayslipTeacherId, startDate, endDate, data)}
              onClose={() => setSelectedPayslipTeacherId(null)}
            />
          </div>
        </div>
      )}
    </section>
  );
}
