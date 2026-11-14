import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Download,
  FileSpreadsheet,
  FileText,
  Sliders,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../../auth/AuthProvider';
import type { OpsData } from '../useOps';
import {
  buildItemizedSessionLedger,
  buildMultiModePayrollPreview,
  exportItemizedSessionLedgerCSV,
  exportMultiModePayrollCSV,
  simulateSalaryRevisionPay,
  type ItemizedSessionLedger,
  type MultiModePayrollPreview,
  type PaySimulationResult,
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

  const [activeTab, setActiveTab] = useState<'teachers' | 'ledger' | 'simulator' | 'branches'>('teachers');
  const [selectedPayslipTeacherId, setSelectedPayslipTeacherId] = useState<string | null>(null);
  const [startDate, setStartDate] = useState(defaultStartDate);
  const [endDate, setEndDate] = useState(defaultEndDate);
  const [teacherFilter, setTeacherFilter] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [modeFilter, setModeFilter] = useState('');

  // Simulator states
  const [simCourseLevel, setSimCourseLevel] = useState('posn-1');
  const [simDuration, setSimDuration] = useState(90);
  const [simSessions, setSimSessions] = useState(1);
  const [simPayKind, setSimPayKind] = useState('regular');
  const [simAsOfDate, setSimAsOfDate] = useState(() => new Date().toISOString().slice(0, 10));

  // Generate multi-mode preview
  const preview: MultiModePayrollPreview = useMemo(
    () => buildMultiModePayrollPreview(data, startDate, endDate, teacherFilter, branchFilter),
    [data, startDate, endDate, teacherFilter, branchFilter],
  );

  // Generate itemized session ledger
  const ledger: ItemizedSessionLedger = useMemo(
    () => buildItemizedSessionLedger(data, startDate, endDate, teacherFilter, branchFilter, modeFilter),
    [data, startDate, endDate, teacherFilter, branchFilter, modeFilter],
  );

  // Simulate wage on the fly
  const simResult: PaySimulationResult = useMemo(
    () => simulateSalaryRevisionPay(data.pay_rates, simCourseLevel, simDuration, simSessions, simAsOfDate, simPayKind),
    [data.pay_rates, simCourseLevel, simDuration, simSessions, simAsOfDate, simPayKind],
  );

  const handleExportSummary = () => {
    const csvContent = exportMultiModePayrollCSV(preview, locale);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `payroll_preview_${startDate}_to_${endDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportLedger = () => {
    const csvContent = exportItemizedSessionLedgerCSV(ledger, locale);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `payroll_ledger_${startDate}_to_${endDate}.csv`);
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

  // Available course levels for simulator
  const availableCourseLevels = useMemo(() => {
    const set = new Set<string>(['posn-1', 'posn-2', 'hkico-python-1', 'hkico-python-2', 'sand-seal-robotics', 'game-luau-1']);
    data.pay_rates?.forEach((r) => {
      if (r.course_level) set.add(r.course_level);
    });
    data.sessions?.forEach((s) => {
      if (Array.isArray(s.course_levels)) {
        s.course_levels.forEach((lvl: string) => set.add(lvl));
      }
    });
    return Array.from(set).sort();
  }, [data.pay_rates, data.sessions]);

  const formatTHB = (amount: number) =>
    new Intl.NumberFormat(locale === 'th' ? 'th-TH' : 'en-US', {
      style: 'currency',
      currency: 'THB',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);

  return (
    <section className="payroll-preview" aria-labelledby="p8-title">
      <div className="section-meta">
        <span className="section-badge">{t.sectionBadge}</span>
        <h2 className="section-title" id="p8-title">
          {t.title}
        </h2>
        <p className="section-desc" id="p8-desc">
          {t.subtitle}
        </p>
      </div>

      {/* Unpriced Alert Banner */}
      {ledger.unpricedSessionsCount > 0 && (
        <div className="alert-banner severe" role="alert" id="alert-banner">
          <AlertTriangle size={20} aria-hidden="true" />
          <span id="alert-text">{t.alertBannerText(ledger.unpricedSessionsCount)}</span>
        </div>
      )}

      {/* Primary Tools & Tabs */}
      <header className="payroll-preview-head">
        <nav className="payroll-tab-nav" role="tablist" aria-label="Payroll Views">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'teachers'}
            className={`payroll-tab-btn ${activeTab === 'teachers' ? 'active' : ''}`}
            onClick={() => setActiveTab('teachers')}
          >
            <UserCheck size={16} aria-hidden="true" />
            <span>{t.tabs.teachers}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'ledger'}
            className={`payroll-tab-btn ${activeTab === 'ledger' ? 'active' : ''}`}
            onClick={() => setActiveTab('ledger')}
          >
            <FileSpreadsheet size={16} aria-hidden="true" />
            <span>{t.tabs.ledger}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'simulator'}
            className={`payroll-tab-btn ${activeTab === 'simulator' ? 'active' : ''}`}
            onClick={() => setActiveTab('simulator')}
          >
            <Sliders size={16} aria-hidden="true" />
            <span>{t.tabs.simulator}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'branches'}
            className={`payroll-tab-btn ${activeTab === 'branches' ? 'active' : ''}`}
            onClick={() => setActiveTab('branches')}
          >
            <Building2 size={16} aria-hidden="true" />
            <span>{t.tabs.branches}</span>
          </button>
        </nav>

        <div className="payroll-preview-tools">
          {activeTab === 'teachers' && (
            <button
              type="button"
              className="payroll-preview-btn primary"
              onClick={handleExportSummary}
              disabled={preview.teachers.length === 0}
            >
              <Download size={16} aria-hidden="true" />
              <span>{t.exportCsv}</span>
            </button>
          )}
          {activeTab === 'ledger' && (
            <button
              type="button"
              className="payroll-preview-btn primary csv-export-btn"
              onClick={handleExportLedger}
              disabled={ledger.sessions.length === 0}
            >
              <Download size={16} aria-hidden="true" />
              <span>{t.exportLedgerCsv}</span>
            </button>
          )}
        </div>
      </header>

      {/* Filters (Shown on teachers, ledger, and branches) */}
      {activeTab !== 'simulator' && activeTab !== 'branches' && (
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
          {activeTab === 'ledger' && (
            <div className="payroll-preview-filter-group">
              <label htmlFor="filter-mode">{t.modeFilter}</label>
              <select
                id="filter-mode"
                className="payroll-preview-input"
                value={modeFilter}
                onChange={(e) => setModeFilter(e.target.value)}
              >
                <option value="">{t.allModes}</option>
                <option value="routine">{t.modes.routine}</option>
                <option value="single">{t.modes.single}</option>
                <option value="intensive">{t.modes.intensive}</option>
                <option value="custom">{t.modes.custom}</option>
              </select>
            </div>
          )}
        </div>
      )}

      {/* TAB 1: BRANCH ANALYTICS */}
      {activeTab === 'branches' && (
        <BranchAnalyticsView
          data={data}
          defaultStartDate={startDate}
          defaultEndDate={endDate}
        />
      )}

      {/* TAB 2: INTERACTIVE SALARYREVISION RATE CALCULATOR */}
      {activeTab === 'simulator' && (
        <div className="simulator-panel">
          <div className="simulator-header">
            <h4>{t.simulator.title}</h4>
            <p>{t.simulator.subtitle}</p>
          </div>

          <div className="simulator-grid">
            <div className="simulator-field">
              <label htmlFor="sim-course-level">{t.simulator.courseLevelLabel}</label>
              <input
                id="sim-course-level"
                type="text"
                list="sim-course-list"
                className="payroll-preview-input"
                value={simCourseLevel}
                onChange={(e) => setSimCourseLevel(e.target.value)}
                placeholder={t.simulator.courseLevelPlaceholder}
              />
              <datalist id="sim-course-list">
                {availableCourseLevels.map((lvl) => (
                  <option key={lvl} value={lvl} />
                ))}
              </datalist>
            </div>

            <div className="simulator-field">
              <label htmlFor="sim-duration">{t.simulator.durationLabel}</label>
              <input
                id="sim-duration"
                type="number"
                min="15"
                max="480"
                step="15"
                className="payroll-preview-input"
                value={simDuration}
                onChange={(e) => setSimDuration(Number(e.target.value) || 0)}
              />
              <div className="simulator-duration-presets">
                {[60, 90, 120, 180].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    className={`simulator-preset-btn ${simDuration === mins ? 'active' : ''}`}
                    onClick={() => setSimDuration(mins)}
                  >
                    {mins}m
                  </button>
                ))}
              </div>
            </div>

            <div className="simulator-field">
              <label htmlFor="sim-sessions">{t.simulator.sessionCountLabel}</label>
              <input
                id="sim-sessions"
                type="number"
                min="1"
                max="100"
                className="payroll-preview-input"
                value={simSessions}
                onChange={(e) => setSimSessions(Number(e.target.value) || 1)}
              />
            </div>

            <div className="simulator-field">
              <label htmlFor="sim-pay-kind">{t.simulator.payKindLabel}</label>
              <select
                id="sim-pay-kind"
                className="payroll-preview-input"
                value={simPayKind}
                onChange={(e) => setSimPayKind(e.target.value)}
              >
                <option value="regular">{t.simulator.payKinds.regular}</option>
                <option value="cover">{t.simulator.payKinds.cover}</option>
                <option value="trial">{t.simulator.payKinds.trial}</option>
              </select>
            </div>

            <div className="simulator-field">
              <label htmlFor="sim-as-of-date">{t.simulator.asOfDateLabel}</label>
              <input
                id="sim-as-of-date"
                type="date"
                className="payroll-preview-input"
                value={simAsOfDate}
                onChange={(e) => setSimAsOfDate(e.target.value)}
              />
            </div>
          </div>

          <div className="simulator-result-box">
            <div className="simulator-calc-card">
              <h5>{t.simulator.resultHeading}</h5>
              <div className="simulator-calc-total">{formatTHB(simResult.totalPay)}</div>
              <div className="simulator-calc-per-session">
                {t.simulator.perSessionLabel}: {formatTHB(simResult.perSessionPay)}
              </div>
              <div className="simulator-formula-box" title={t.simulator.formulaLabel}>
                <code>{simResult.formula}</code>
              </div>
            </div>

            <div className="simulator-audit-card">
              <h5>{t.simulator.auditHeading}</h5>
              <dl className="simulator-audit-list">
                <div>
                  <dt>{t.simulator.ruleStatusLabel}</dt>
                  <dd>
                    {simResult.isConfirmed ? (
                      <span className="badge-confirmed">{t.simulator.confirmedRule}</span>
                    ) : (
                      <span className="badge-unpriced">{t.simulator.unconfirmedRule}</span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt>{t.simulator.ruleIdLabel}</dt>
                  <dd>{simResult.matchedRate?.id || '—'}</dd>
                </div>
                <div>
                  <dt>{t.simulator.rateAmountLabel}</dt>
                  <dd>{simResult.matchedRate ? formatTHB(simResult.matchedRate.amount) : '—'}</dd>
                </div>
                <div>
                  <dt>{t.simulator.perMinutesLabel}</dt>
                  <dd>{simResult.matchedRate ? `${simResult.matchedRate.perMinutes} min` : '—'}</dd>
                </div>
                <div>
                  <dt>{t.simulator.validFromLabel}</dt>
                  <dd>{simResult.matchedRate?.validFrom || '—'}</dd>
                </div>
              </dl>
              {!simResult.isConfirmed && (
                <p style={{ margin: '0.25rem 0 0', fontSize: '0.75rem', color: '#b91c1c' }}>
                  {t.simulator.unconfirmedNotice}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ITEMIZED SESSION LEDGER (Mockup Match) */}
      {activeTab === 'ledger' && (
        <>
          {/* Mockup Stats Grid */}
          <div className="payroll-stats-row">
            <div className="payroll-stat-card">
              <div className="stat-label">{t.kpis.totalPay}</div>
              <div className="stat-value" style={{ color: 'var(--amethyst)' }}>
                {formatTHB(ledger.totalEstimatedPay)}
              </div>
            </div>
            <div className="payroll-stat-card">
              <div className="stat-label">{t.kpis.taughtAndVerified}</div>
              <div className="stat-value" style={{ color: 'var(--success)' }}>
                {formatTHB(ledger.taughtAndVerifiedPay)}
              </div>
            </div>
            <div className="payroll-stat-card">
              <div className="stat-label">{t.kpis.pendingSessions}</div>
              <div className="stat-value" style={{ color: 'var(--amber)' }}>
                {formatTHB(ledger.pendingSessionsPay)}
              </div>
            </div>
            <div className="payroll-stat-card">
              <div className="stat-label">{t.kpis.activeTeachers}</div>
              <div className="stat-value">
                {ledger.activeTeachersCount} {t.kpis.teachersCountSuffix}
              </div>
            </div>
          </div>

          {ledger.sessions.length === 0 ? (
            <p className="payroll-preview-empty">{t.ledger.empty}</p>
          ) : (
            <div className="payroll-table-wrapper">
              <table className="payroll-table">
                <thead>
                  <tr>
                    <th>{t.ledger.headers.date}</th>
                    <th>{t.ledger.headers.teacher}</th>
                    <th>{t.ledger.headers.scheduleMode}</th>
                    <th>{t.ledger.headers.courseLevel}</th>
                    <th>{t.ledger.headers.duration}</th>
                    <th>{t.ledger.headers.rate}</th>
                    <th>{t.ledger.headers.status}</th>
                    <th>{t.ledger.headers.total}</th>
                  </tr>
                </thead>
                <tbody>
                  {ledger.sessions.map((row) => (
                    <tr key={row.sessionId} className={row.isUnpriced ? 'row-unpriced' : undefined}>
                      <td>{row.date}</td>
                      <td>
                        <strong>{row.teacherName}</strong>
                      </td>
                      <td>
                        <strong className={`payroll-badge ${row.mode}`}>{t.modes[row.mode]}</strong>
                      </td>
                      <td>{row.className} · {row.courseLevel}</td>
                      <td>{row.durationMinutes} min</td>
                      <td>{row.rateText}</td>
                      <td>
                        {row.status === 'verified' && (
                          <span className="badge-verified">{t.ledger.status.verified}</span>
                        )}
                        {row.status === 'confirmed' && (
                          <span className="badge-confirmed">{t.ledger.status.confirmed}</span>
                        )}
                        {row.status === 'pending' && (
                          <span className="badge-pending">{t.ledger.status.pending}</span>
                        )}
                        {row.status === 'unpriced' && (
                          <span className="badge-unpriced">{t.ledger.status.unpriced}</span>
                        )}
                      </td>
                      <td>
                        <strong style={{ color: row.isUnpriced ? 'var(--danger)' : undefined }}>
                          {formatTHB(row.payAmount)}
                        </strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {/* TAB 4: TEACHER SUMMARY & MODE BREAKDOWN */}
      {activeTab === 'teachers' && (
        <>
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
                      <th>{t.table.payslipBtn}</th>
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
                            <span className="payroll-badge" style={{ background: '#dcfce3', color: '#15803d' }}>
                              OK
                            </span>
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
                            <span>{t.table.payslipBtn}</span>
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
