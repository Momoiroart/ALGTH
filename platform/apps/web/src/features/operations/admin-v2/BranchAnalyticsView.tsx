import { useMemo, useState } from 'react';
import { Building2, Download, TrendingUp } from 'lucide-react';
import { useAuth } from '../../auth/AuthProvider';
import type { OpsData } from '../useOps';
import {
  aggregateBranchAnalytics,
  exportBranchAnalyticsCSV,
  type CrossBranchAnalytics,
} from './branchAnalyticsModel';
import { branchAnalyticsEn, branchAnalyticsTh } from './branch-analytics.i18n';
import './branch-analytics.css';

export interface BranchAnalyticsViewProps {
  data: OpsData;
  defaultStartDate?: string;
  defaultEndDate?: string;
}

export function BranchAnalyticsView({
  data,
  defaultStartDate,
  defaultEndDate,
}: BranchAnalyticsViewProps) {
  const { locale } = useAuth();
  const t = locale === 'th' ? branchAnalyticsTh : branchAnalyticsEn;

  const today = new Date().toISOString().slice(0, 10);
  const firstDayOfMonth = today.slice(0, 7) + '-01';

  const [startDate, setStartDate] = useState(defaultStartDate || firstDayOfMonth);
  const [endDate, setEndDate] = useState(defaultEndDate || today);

  const analytics: CrossBranchAnalytics = useMemo(
    () => aggregateBranchAnalytics(data, startDate, endDate),
    [data, startDate, endDate],
  );

  const formatTHB = (amount: number) =>
    new Intl.NumberFormat(locale === 'th' ? 'th-TH' : 'en-US', {
      style: 'currency',
      currency: 'THB',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);

  const handleExportCSV = () => {
    const csvContent = exportBranchAnalyticsCSV(analytics, locale);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `branch_analytics_${startDate}_to_${endDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section className="branch-analytics-view" aria-labelledby="branch-analytics-heading">
      <header className="branch-analytics-head">
        <div>
          <h3 id="branch-analytics-heading" className="branch-analytics-title">
            <Building2 size={22} aria-hidden="true" />
            <span>{t.title}</span>
          </h3>
          <p className="branch-analytics-subtitle">{t.subtitle}</p>
        </div>
        <div>
          <button
            type="button"
            className="payslip-btn primary"
            onClick={handleExportCSV}
            disabled={analytics.branches.length === 0}
          >
            <Download size={16} aria-hidden="true" />
            <span>{t.exportCsv}</span>
          </button>
        </div>
      </header>

      {/* Date Filters */}
      <div className="branch-analytics-filters">
        <div className="branch-analytics-filter-item">
          <label htmlFor="branch-start-date">{t.startDate}</label>
          <input
            id="branch-start-date"
            type="date"
            className="branch-analytics-input"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>
        <div className="branch-analytics-filter-item">
          <label htmlFor="branch-end-date">{t.endDate}</label>
          <input
            id="branch-end-date"
            type="date"
            className="branch-analytics-input"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
      </div>

      {analytics.branches.length === 0 ? (
        <p style={{ textAlign: 'center', padding: '32px 0', color: '#64748b' }}>
          {t.noData}
        </p>
      ) : (
        <>
          {/* KPI Summary Cards */}
          <dl className="branch-kpi-grid" aria-label="Branch KPIs">
            <div className="branch-kpi-card">
              <dt>{t.kpis.totalPayroll}</dt>
              <dd>{formatTHB(analytics.schoolTotals.totalPayrollThb)}</dd>
            </div>
            <div className="branch-kpi-card">
              <dt>{t.kpis.totalHours}</dt>
              <dd>{analytics.schoolTotals.totalHours}h</dd>
            </div>
            <div className="branch-kpi-card">
              <dt>{t.kpis.totalSessions}</dt>
              <dd>{analytics.schoolTotals.totalSessions}</dd>
            </div>
            <div className="branch-kpi-card">
              <dt>{t.kpis.activeTeachers}</dt>
              <dd>{analytics.schoolTotals.activeTeacherCount}</dd>
            </div>
            <div className="branch-kpi-card">
              <dt>{t.kpis.totalStudents}</dt>
              <dd>{analytics.schoolTotals.totalStudents}</dd>
            </div>
            <div className="branch-kpi-card">
              <dt>{t.kpis.topBranchPayroll}</dt>
              <dd style={{ fontSize: '1.25rem' }}>{analytics.schoolTotals.topBranchByPayroll}</dd>
            </div>
          </dl>

          {/* Distribution Bars */}
          <div className="branch-share-bars">
            <h4 style={{ margin: '0 0 4px', fontSize: '1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <TrendingUp size={16} aria-hidden="true" />
              <span>Payroll Share by Branch</span>
            </h4>
            {analytics.branches.map((b) => {
              const share =
                analytics.schoolTotals.totalPayrollThb > 0
                  ? Math.round((b.totalPayrollThb / analytics.schoolTotals.totalPayrollThb) * 100)
                  : 0;
              return (
                <div key={b.branchKey} className="branch-share-row">
                  <div className="branch-share-labels">
                    <span>{b.branchName}</span>
                    <span>
                      {formatTHB(b.totalPayrollThb)} ({share}%)
                    </span>
                  </div>
                  <div className="branch-share-track">
                    <div className="branch-share-fill" style={{ width: `${share}%` }} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Breakdown Table */}
          <div className="branch-table-wrapper">
            <table className="branch-table">
              <thead>
                <tr>
                  <th>{t.table.branch}</th>
                  <th className="branch-table-num">{t.table.sessions}</th>
                  <th className="branch-table-num">{t.table.hours}</th>
                  <th className="branch-table-num">{t.table.payroll}</th>
                  <th className="branch-table-num">{t.table.teachers}</th>
                  <th className="branch-table-num">{t.table.students}</th>
                  <th className="branch-table-num">{t.table.avgRate}</th>
                  <th className="branch-table-num">{t.table.routineShare}</th>
                  <th className="branch-table-num">{t.table.intensiveShare}</th>
                  <th className="branch-table-num">{t.table.workshopShare}</th>
                </tr>
              </thead>
              <tbody>
                {analytics.branches.map((b) => (
                  <tr key={b.branchKey}>
                    <td>
                      <strong>{b.branchName}</strong>
                    </td>
                    <td className="branch-table-num">{b.totalSessions}</td>
                    <td className="branch-table-num">{b.totalHours}h</td>
                    <td className="branch-table-num">
                      <strong>{formatTHB(b.totalPayrollThb)}</strong>
                    </td>
                    <td className="branch-table-num">{b.activeTeacherCount}</td>
                    <td className="branch-table-num">{b.enrolledStudentCount}</td>
                    <td className="branch-table-num">{formatTHB(b.averageHourlyRateThb)}</td>
                    <td className="branch-table-num">{b.byMode.routine.percentage}%</td>
                    <td className="branch-table-num">{b.byMode.intensive.percentage}%</td>
                    <td className="branch-table-num">{b.byMode.single.percentage}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
