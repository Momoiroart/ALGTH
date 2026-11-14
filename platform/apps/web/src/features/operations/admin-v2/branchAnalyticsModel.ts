import type { OpsData, Row } from '../useOps';
import { calculateSalaryRevisionPay, detectScheduleMode, type ScheduleMode } from './payrollPreviewModel';

export interface BranchModeMetrics {
  sessions: number;
  hours: number;
  payrollThb: number;
  percentage: number;
}

export interface SingleBranchSummary {
  branchKey: string;
  branchName: string;
  totalSessions: number;
  totalHours: number;
  totalPayrollThb: number;
  activeTeacherCount: number;
  enrolledStudentCount: number;
  byMode: Record<ScheduleMode, BranchModeMetrics>;
  averageHourlyRateThb: number;
}

export interface CrossBranchAnalytics {
  startDate: string;
  endDate: string;
  branches: SingleBranchSummary[];
  schoolTotals: {
    totalSessions: number;
    totalHours: number;
    totalPayrollThb: number;
    activeTeacherCount: number;
    totalStudents: number;
    topBranchByHours: string;
    topBranchByPayroll: string;
  };
}

/**
 * Normalizes branch name for grouping (e.g. 'central' -> 'Central').
 */
export function normalizeBranchName(rawBranch: string | null | undefined): string {
  if (!rawBranch || typeof rawBranch !== 'string') return 'Unassigned';
  const clean = rawBranch.trim();
  if (!clean) return 'Unassigned';
  return clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
}

/**
 * Aggregates multi-branch operational performance and payroll metrics.
 */
export function aggregateBranchAnalytics(
  data: OpsData,
  startDate: string,
  endDate: string,
): CrossBranchAnalytics {
  const classes = data.classes || [];
  const sessions = data.sessions || [];
  const payRates = data.pay_rates || [];
  const classMembers = data.class_members || [];

  const classMap = new Map(classes.map((c) => [c.id, c]));

  // Group classes and sessions by branch
  const branchMap = new Map<
    string,
    {
      sessions: Row[];
      teachers: Set<string>;
      students: Set<string>;
    }
  >();

  // Filter sessions in period
  for (const session of sessions) {
    if (session.status === 'cancelled') continue;
    const sessionDate = session.starts_at ? session.starts_at.slice(0, 10) : '';
    if (sessionDate < startDate || sessionDate > endDate) continue;

    const classRow = classMap.get(session.class_id);
    const branchName = normalizeBranchName(classRow?.branch);

    let branchGroup = branchMap.get(branchName);
    if (!branchGroup) {
      branchGroup = { sessions: [], teachers: new Set(), students: new Set() };
      branchMap.set(branchName, branchGroup);
    }

    branchGroup.sessions.push(session);
    if (session.teacher_id) {
      branchGroup.teachers.add(session.teacher_id);
    }
  }

  // Populate enrolled students by branch
  for (const member of classMembers) {
    const classRow = classMap.get(member.class_id);
    const branchName = normalizeBranchName(classRow?.branch);
    const branchGroup = branchMap.get(branchName);
    if (branchGroup && member.student_id) {
      branchGroup.students.add(member.student_id);
    }
  }

  const allSchoolTeachers = new Set<string>();
  const allSchoolStudents = new Set<string>();
  let totalSchoolSessions = 0;
  let totalSchoolHours = 0;
  let totalSchoolPayrollThb = 0;

  const branchSummaries: SingleBranchSummary[] = [];

  for (const [branchName, group] of branchMap.entries()) {
    let branchHours = 0;
    let branchPayroll = 0;

    const modeCounts: Record<ScheduleMode, { sessions: number; hours: number; pay: number }> = {
      routine: { sessions: 0, hours: 0, pay: 0 },
      single: { sessions: 0, hours: 0, pay: 0 },
      intensive: { sessions: 0, hours: 0, pay: 0 },
      custom: { sessions: 0, hours: 0, pay: 0 },
    };

    for (const session of group.sessions) {
      const classRow = classMap.get(session.class_id);
      const sessionsOfClass = sessions.filter((s) => s.class_id === session.class_id);
      const mode = detectScheduleMode(classRow, sessionsOfClass);

      const startMs = new Date(session.starts_at).getTime();
      const endMs = new Date(session.ends_at).getTime();
      const durationMin = Math.max(0, Math.round((endMs - startMs) / 60000));
      const hours = durationMin / 60;
      const sessionDate = session.starts_at ? session.starts_at.slice(0, 10) : '';

      const rateResult = calculateSalaryRevisionPay(payRates, session, durationMin, sessionDate);
      const pay = rateResult?.total || 0;

      modeCounts[mode].sessions += 1;
      modeCounts[mode].hours += Math.round(hours * 10) / 10;
      modeCounts[mode].pay += pay;

      branchHours += hours;
      branchPayroll += pay;
    }

    const totalSessions = group.sessions.length;
    const roundedHours = Math.round(branchHours * 10) / 10;

    const byMode: Record<ScheduleMode, BranchModeMetrics> = {
      routine: {
        sessions: modeCounts.routine.sessions,
        hours: modeCounts.routine.hours,
        payrollThb: modeCounts.routine.pay,
        percentage: branchPayroll > 0 ? Math.round((modeCounts.routine.pay / branchPayroll) * 100) : 0,
      },
      single: {
        sessions: modeCounts.single.sessions,
        hours: modeCounts.single.hours,
        payrollThb: modeCounts.single.pay,
        percentage: branchPayroll > 0 ? Math.round((modeCounts.single.pay / branchPayroll) * 100) : 0,
      },
      intensive: {
        sessions: modeCounts.intensive.sessions,
        hours: modeCounts.intensive.hours,
        payrollThb: modeCounts.intensive.pay,
        percentage: branchPayroll > 0 ? Math.round((modeCounts.intensive.pay / branchPayroll) * 100) : 0,
      },
      custom: {
        sessions: modeCounts.custom.sessions,
        hours: modeCounts.custom.hours,
        payrollThb: modeCounts.custom.pay,
        percentage: branchPayroll > 0 ? Math.round((modeCounts.custom.pay / branchPayroll) * 100) : 0,
      },
    };

    const averageHourlyRateThb =
      roundedHours > 0 ? Math.round(branchPayroll / roundedHours) : 0;

    branchSummaries.push({
      branchKey: branchName.toLowerCase(),
      branchName,
      totalSessions,
      totalHours: roundedHours,
      totalPayrollThb: branchPayroll,
      activeTeacherCount: group.teachers.size,
      enrolledStudentCount: group.students.size,
      byMode,
      averageHourlyRateThb,
    });

    totalSchoolSessions += totalSessions;
    totalSchoolHours += roundedHours;
    totalSchoolPayrollThb += branchPayroll;
    group.teachers.forEach((t) => allSchoolTeachers.add(t));
    group.students.forEach((s) => allSchoolStudents.add(s));
  }

  // Sort branches by payroll descending
  branchSummaries.sort((a, b) => b.totalPayrollThb - a.totalPayrollThb);

  const topBranchByHours =
    [...branchSummaries].sort((a, b) => b.totalHours - a.totalHours)[0]?.branchName || '-';
  const topBranchByPayroll = branchSummaries[0]?.branchName || '-';

  return {
    startDate,
    endDate,
    branches: branchSummaries,
    schoolTotals: {
      totalSessions: totalSchoolSessions,
      totalHours: Math.round(totalSchoolHours * 10) / 10,
      totalPayrollThb: totalSchoolPayrollThb,
      activeTeacherCount: allSchoolTeachers.size,
      totalStudents: allSchoolStudents.size,
      topBranchByHours,
      topBranchByPayroll,
    },
  };
}

/**
 * Escapes CSV values for RFC 4180 and formula injection security.
 */
function escapeCsv(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '""';
  const str = String(value);
  const safeStr = /^[=+\-@]/.test(str) ? `'${str}` : str;
  return `"${safeStr.replace(/"/g, '""')}"`;
}

/**
 * Exports branch analytics into RFC 4180 compliant CSV.
 */
export function exportBranchAnalyticsCSV(
  analytics: CrossBranchAnalytics,
  locale: 'en' | 'th' = 'en',
): string {
  const isTh = locale === 'th';
  const headers = isTh
    ? [
        'สาขา',
        'จำนวนคาบทั้งหมด',
        'ชั่วโมงสอนรวม',
        'ยอดจ่ายครูรวม (บาท)',
        'ครูที่สอน',
        'นักเรียน',
        'ค่าสอนเฉลี่ย/ชม. (บาท)',
        'คาบประจำ',
        'เวิร์กช็อปเดี่ยว',
        'แคมป์เข้มข้น',
      ]
    : [
        'Branch',
        'Total Sessions',
        'Total Hours',
        'Total Payroll THB',
        'Active Teachers',
        'Enrolled Students',
        'Avg Rate/Hr THB',
        'Routine Sessions',
        'Single Sessions',
        'Intensive Sessions',
      ];

  const rows: string[] = [headers.map(escapeCsv).join(',')];

  for (const b of analytics.branches) {
    rows.push(
      [
        b.branchName,
        b.totalSessions,
        b.totalHours,
        b.totalPayrollThb,
        b.activeTeacherCount,
        b.enrolledStudentCount,
        b.averageHourlyRateThb,
        b.byMode.routine.sessions,
        b.byMode.single.sessions,
        b.byMode.intensive.sessions,
      ]
        .map(escapeCsv)
        .join(','),
    );
  }

  // Summary row
  rows.push(
    [
      isTh ? 'รวมทั้งโรงเรียน' : 'School Total',
      analytics.schoolTotals.totalSessions,
      analytics.schoolTotals.totalHours,
      analytics.schoolTotals.totalPayrollThb,
      analytics.schoolTotals.activeTeacherCount,
      analytics.schoolTotals.totalStudents,
      analytics.schoolTotals.totalHours > 0
        ? Math.round(analytics.schoolTotals.totalPayrollThb / analytics.schoolTotals.totalHours)
        : 0,
      '-',
      '-',
      '-',
    ]
      .map(escapeCsv)
      .join(','),
  );

  return '﻿' + rows.join('\r\n');
}
