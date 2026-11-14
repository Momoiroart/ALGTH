import type { OpsData, Row } from '../useOps';
import { toCSV } from '../csv';
import type { ScheduleMode } from './guidedSetupScheduleModel';
export type { ScheduleMode };

export interface ModeBreakdown {
  sessionCount: number;
  minutes: number;
  hours: number;
  totalPay: number;
  unpricedCount: number;
}

export interface TeacherPayrollSummary {
  teacherId: string;
  teacherName: string;
  routine: ModeBreakdown;
  single: ModeBreakdown;
  intensive: ModeBreakdown;
  custom: ModeBreakdown;
  totalSessions: number;
  totalMinutes: number;
  totalHours: number;
  totalPay: number;
  unpricedCount: number;
}

export interface MultiModePayrollPreview {
  startDate: string;
  endDate: string;
  teachers: TeacherPayrollSummary[];
  schoolTotals: {
    totalPay: number;
    totalHours: number;
    totalSessions: number;
    totalTeachers: number;
    unpricedSessions: number;
    byMode: Record<
      ScheduleMode,
      { pay: number; sessions: number; hours: number; percentage: number }
    >;
  };
  unpricedSessionsList: Array<{
    sessionId: string;
    className: string;
    teacherName: string;
    date: string;
    duration: number;
    reason: string;
  }>;
}

const emptyModeBreakdown = (): ModeBreakdown => ({
  sessionCount: 0,
  minutes: 0,
  hours: 0,
  totalPay: 0,
  unpricedCount: 0,
});

/**
 * Detects the class schedule mode (routine, single, intensive) from class metadata and session density.
 */
export function detectScheduleMode(
  classRow?: Row,
  sessionsOfClass: readonly Row[] = [],
): ScheduleMode {
  if (
    classRow?.schedule_mode &&
    ['routine', 'single', 'intensive', 'custom'].includes(classRow.schedule_mode)
  ) {
    return classRow.schedule_mode as ScheduleMode;
  }

  if (sessionsOfClass.length <= 1) {
    return 'single';
  }

  // Check for intensive camp pattern:
  // e.g. multiple sessions on the same calendar day, or tightly packed consecutive dates
  const dates = sessionsOfClass
    .map((s) => (s.starts_at ? new Date(s.starts_at).toISOString().slice(0, 10) : ''))
    .filter(Boolean)
    .sort();

  if (dates.length >= 2) {
    const uniqueDates = new Set(dates);
    if (uniqueDates.size < dates.length) {
      // Multiple sessions on the same day -> intensive camp
      return 'intensive';
    }

    const firstTime = new Date(dates[0]).getTime();
    const lastTime = new Date(dates[dates.length - 1]).getTime();
    const spanDays = Math.round((lastTime - firstTime) / 86_400_000) + 1;

    // High density: >= 4 sessions in <= 10 days
    if (dates.length >= 4 && spanDays <= 10) {
      return 'intensive';
    }
  }

  return 'routine';
}

/**
 * Calculates SalaryRevision-compliant pay rate for a session.
 * Adheres strictly to:
 * - confirmed_at is not null
 * - valid_from <= sessionDate
 * - amount > 0 and per_minutes in [60, 90]
 * - selects latest valid_from, then highest amount
 * - never invents or hardcodes a rate
 */
export function calculateSalaryRevisionPay(
  payRates: readonly Row[] | undefined,
  session: Row,
  durationMinutes: number,
  sessionDate: string,
): { amount: number; perMinutes: number; total: number; confirmed: boolean; rateId?: string } | null {
  if (!payRates || !payRates.length || durationMinutes <= 0 || !sessionDate) {
    return null;
  }

  const kind = session.pay_kind || 'regular';
  const levels = Array.isArray(session.course_levels) ? session.course_levels : [];

  const eligibleRates = payRates.filter((r) => {
    if (!r.confirmed_at) return false;
    if (typeof r.valid_from !== 'string' || r.valid_from > sessionDate) return false;
    const amount = Number(r.amount);
    const perMinutes = Number(r.per_minutes);
    if (!Number.isFinite(amount) || amount <= 0) return false;
    if (![60, 90].includes(perMinutes)) return false;

    if (kind === 'regular') {
      if (r.pay_kind !== 'regular') return false;
      if (r.course_level && !levels.includes(r.course_level)) {
        return false;
      }
      return true;
    }

    return r.pay_kind === kind;
  });

  if (!eligibleRates.length) {
    return null;
  }

  const topRate = [...eligibleRates].sort((a, b) => {
    const dateCmp = (b.valid_from || '').localeCompare(a.valid_from || '');
    if (dateCmp !== 0) return dateCmp;
    return Number(b.amount) - Number(a.amount);
  })[0];

  if (!topRate) return null;

  const rateAmount = Number(topRate.amount);
  const perMinutes = Number(topRate.per_minutes);
  const total = Math.round((durationMinutes / perMinutes) * rateAmount);

  return {
    amount: rateAmount,
    perMinutes,
    total,
    confirmed: true,
    rateId: topRate.id,
  };
}

/**
 * Builds multi-mode payroll preview aggregation across teachers and schedule patterns.
 */
export function buildMultiModePayrollPreview(
  data: OpsData,
  startDate: string,
  endDate: string,
  teacherIdFilter = '',
  branchFilter = '',
): MultiModePayrollPreview {
  const sessions = data.sessions || [];
  const classes = data.classes || [];
  const profiles = data.profiles || [];
  const payRates = data.pay_rates || [];
  const teachingLogs = data.teaching_logs || [];

  const classMap = new Map<string, Row>(classes.map((c) => [c.id, c]));
  const profileMap = new Map<string, Row>(profiles.map((p) => [p.id, p]));
  const sessionsByClass = new Map<string, Row[]>();

  for (const s of sessions) {
    if (s.class_id) {
      const arr = sessionsByClass.get(s.class_id) || [];
      arr.push(s);
      sessionsByClass.set(s.class_id, arr);
    }
  }

  // Filter relevant sessions in range
  const scopedSessions = sessions.filter((s) => {
    if (s.status === 'cancelled') return false;
    const date = s.starts_at ? new Date(s.starts_at).toISOString().slice(0, 10) : '';
    if (!date || date < startDate || date > endDate) return false;
    if (teacherIdFilter && s.teacher_id !== teacherIdFilter) return false;

    if (branchFilter) {
      const cls = classMap.get(s.class_id);
      const branch = (cls?.branch || '').trim();
      if (branch !== branchFilter) return false;
    }

    return true;
  });

  const teacherMap = new Map<string, TeacherPayrollSummary>();
  const unpricedSessionsList: MultiModePayrollPreview['unpricedSessionsList'] = [];

  for (const session of scopedSessions) {
    const teacherId = session.teacher_id || 'unassigned';
    const profile = profileMap.get(teacherId);
    const teacherName = profile?.display_name || teacherId;
    const classRow = classMap.get(session.class_id);
    const className = classRow?.name || session.class_id || '';
    const classSessions = sessionsByClass.get(session.class_id) || [];

    const mode = detectScheduleMode(classRow, classSessions);
    const sessionDate = session.starts_at ? new Date(session.starts_at).toISOString().slice(0, 10) : '';

    const startMs = new Date(session.starts_at).getTime();
    const endMs = new Date(session.ends_at).getTime();
    const durationMinutes = Math.max(0, Math.round((endMs - startMs) / 60_000)) || 90;

    // Check if there is an existing approved teaching log with snapshot pay
    const log = teachingLogs.find((l) => l.session_id === session.id);
    let payAmount = 0;
    let isUnpriced = false;

    if (log && log.status === 'approved' && log.payable && Number.isFinite(Number(log.pay_amount))) {
      payAmount = Number(log.pay_amount);
    } else {
      const calculated = calculateSalaryRevisionPay(payRates, session, durationMinutes, sessionDate);
      if (calculated) {
        payAmount = calculated.total;
      } else {
        isUnpriced = true;
        unpricedSessionsList.push({
          sessionId: session.id,
          className,
          teacherName,
          date: sessionDate,
          duration: durationMinutes,
          reason: !session.course_levels?.length ? 'Missing course level' : 'No confirmed rate',
        });
      }
    }

    if (!teacherMap.has(teacherId)) {
      teacherMap.set(teacherId, {
        teacherId,
        teacherName,
        routine: emptyModeBreakdown(),
        single: emptyModeBreakdown(),
        intensive: emptyModeBreakdown(),
        custom: emptyModeBreakdown(),
        totalSessions: 0,
        totalMinutes: 0,
        totalHours: 0,
        totalPay: 0,
        unpricedCount: 0,
      });
    }

    const tSummary = teacherMap.get(teacherId)!;
    const mBreakdown = tSummary[mode];

    mBreakdown.sessionCount += 1;
    mBreakdown.minutes += durationMinutes;
    mBreakdown.hours = Number((mBreakdown.minutes / 60).toFixed(1));
    mBreakdown.totalPay += payAmount;
    if (isUnpriced) mBreakdown.unpricedCount += 1;

    tSummary.totalSessions += 1;
    tSummary.totalMinutes += durationMinutes;
    tSummary.totalHours = Number((tSummary.totalMinutes / 60).toFixed(1));
    tSummary.totalPay += payAmount;
    if (isUnpriced) tSummary.unpricedCount += 1;
  }

  const teachers = [...teacherMap.values()].sort((a, b) =>
    a.teacherName.localeCompare(b.teacherName, ['th', 'en'], { sensitivity: 'base' }),
  );

  let grandPay = 0;
  let grandMinutes = 0;
  let grandSessions = 0;
  let grandUnpriced = 0;

  const modeTotals: Record<ScheduleMode, { pay: number; sessions: number; hours: number; percentage: number }> = {
    routine: { pay: 0, sessions: 0, hours: 0, percentage: 0 },
    single: { pay: 0, sessions: 0, hours: 0, percentage: 0 },
    intensive: { pay: 0, sessions: 0, hours: 0, percentage: 0 },
    custom: { pay: 0, sessions: 0, hours: 0, percentage: 0 },
  };

  for (const t of teachers) {
    grandPay += t.totalPay;
    grandMinutes += t.totalMinutes;
    grandSessions += t.totalSessions;
    grandUnpriced += t.unpricedCount;

    for (const mode of ['routine', 'single', 'intensive', 'custom'] as const) {
      modeTotals[mode].pay += t[mode].totalPay;
      modeTotals[mode].sessions += t[mode].sessionCount;
      modeTotals[mode].hours = Number(((modeTotals[mode].hours * 60 + t[mode].minutes) / 60).toFixed(1));
    }
  }

  if (grandPay > 0) {
    for (const mode of ['routine', 'single', 'intensive', 'custom'] as const) {
      modeTotals[mode].percentage = Math.round((modeTotals[mode].pay / grandPay) * 100);
    }
  }

  return {
    startDate,
    endDate,
    teachers,
    schoolTotals: {
      totalPay: grandPay,
      totalHours: Number((grandMinutes / 60).toFixed(1)),
      totalSessions: grandSessions,
      totalTeachers: teachers.length,
      unpricedSessions: grandUnpriced,
      byMode: modeTotals,
    },
    unpricedSessionsList,
  };
}

/**
 * Generates RFC 4180 compliant CSV export with schedule mode, hours, and pay breakdowns.
 */
export function exportMultiModePayrollCSV(
  preview: MultiModePayrollPreview,
  locale: 'en' | 'th' = 'en',
): string {
  const headers = [
    'Teacher ID',
    'Teacher Name',
    'Routine Sessions',
    'Routine Hours',
    'Routine Pay (THB)',
    'Single Workshop Sessions',
    'Single Workshop Hours',
    'Single Workshop Pay (THB)',
    'Intensive Camp Sessions',
    'Intensive Camp Hours',
    'Intensive Camp Pay (THB)',
    'Custom Flexible Sessions',
    'Custom Flexible Hours',
    'Custom Flexible Pay (THB)',
    'Total Sessions',
    'Total Hours',
    'Grand Total Pay (THB)',
    'Unpriced Sessions',
  ];

  const rows: (string | number)[][] = [headers];

  for (const t of preview.teachers) {
    rows.push([
      t.teacherId,
      t.teacherName,
      t.routine.sessionCount,
      t.routine.hours,
      t.routine.totalPay,
      t.single.sessionCount,
      t.single.hours,
      t.single.totalPay,
      t.intensive.sessionCount,
      t.intensive.hours,
      t.intensive.totalPay,
      t.custom.sessionCount,
      t.custom.hours,
      t.custom.totalPay,
      t.totalSessions,
      t.totalHours,
      t.totalPay,
      t.unpricedCount,
    ]);
  }

  // Summary Row
  rows.push([
    'TOTAL',
    locale === 'th' ? 'รวมทั้งหมด' : 'School Total',
    preview.schoolTotals.byMode.routine.sessions,
    preview.schoolTotals.byMode.routine.hours,
    preview.schoolTotals.byMode.routine.pay,
    preview.schoolTotals.byMode.single.sessions,
    preview.schoolTotals.byMode.single.hours,
    preview.schoolTotals.byMode.single.pay,
    preview.schoolTotals.byMode.intensive.sessions,
    preview.schoolTotals.byMode.intensive.hours,
    preview.schoolTotals.byMode.intensive.pay,
    preview.schoolTotals.byMode.custom.sessions,
    preview.schoolTotals.byMode.custom.hours,
    preview.schoolTotals.byMode.custom.pay,
    preview.schoolTotals.totalSessions,
    preview.schoolTotals.totalHours,
    preview.schoolTotals.totalPay,
    preview.schoolTotals.unpricedSessions,
  ]);

  return toCSV(rows);
}

/**
 * Interactive salary simulation result for the admin wage calculator.
 */
export interface PaySimulationResult {
  courseLevel: string;
  durationMinutes: number;
  sessionCount: number;
  matchedRate: {
    id: string;
    amount: number;
    perMinutes: number;
    validFrom: string;
    payKind: string;
  } | null;
  isConfirmed: boolean;
  perSessionPay: number;
  totalPay: number;
  formula: string;
}

/**
 * Simulates teacher wage calculation against SalaryRevision rules on the fly.
 * Enforces confirmed_at, valid_from <= asOfDate, duration scaling, and never invents rates.
 */
export function simulateSalaryRevisionPay(
  payRates: readonly Row[] | undefined,
  courseLevel: string,
  durationMinutes: number,
  sessionCount = 1,
  asOfDate: string = new Date().toISOString().slice(0, 10),
  payKind = 'regular',
): PaySimulationResult {
  const count = Math.max(1, Math.round(sessionCount) || 1);
  const duration = Math.max(0, Math.round(durationMinutes) || 0);

  if (!payRates || !payRates.length || duration <= 0) {
    return {
      courseLevel,
      durationMinutes: duration,
      sessionCount: count,
      matchedRate: null,
      isConfirmed: false,
      perSessionPay: 0,
      totalPay: 0,
      formula: 'No confirmed rates available',
    };
  }

  const dummySession: Row = {
    pay_kind: payKind,
    course_levels: courseLevel ? [courseLevel] : [],
  };

  const calculated = calculateSalaryRevisionPay(payRates, dummySession, duration, asOfDate);

  if (!calculated) {
    return {
      courseLevel,
      durationMinutes: duration,
      sessionCount: count,
      matchedRate: null,
      isConfirmed: false,
      perSessionPay: 0,
      totalPay: 0,
      formula: `No confirmed rate rule for level "${courseLevel || 'unspecified'}" on ${asOfDate}`,
    };
  }

  const matchedRow = payRates.find((r) => r.id === calculated.rateId);
  const perSession = calculated.total;
  const total = perSession * count;
  const formula = `${count} session${count > 1 ? 's' : ''} × (${duration}m / ${calculated.perMinutes}m) × ฿${calculated.amount.toLocaleString()} = ฿${total.toLocaleString()}`;

  return {
    courseLevel,
    durationMinutes: duration,
    sessionCount: count,
    matchedRate: {
      id: calculated.rateId || 'rate',
      amount: calculated.amount,
      perMinutes: calculated.perMinutes,
      validFrom: matchedRow?.valid_from || asOfDate,
      payKind: matchedRow?.pay_kind || payKind,
    },
    isConfirmed: calculated.confirmed,
    perSessionPay: perSession,
    totalPay: total,
    formula,
  };
}

/**
 * Itemized session row for the detailed payroll ledger view.
 */
export interface ItemizedSessionRow {
  sessionId: string;
  date: string;
  teacherId: string;
  teacherName: string;
  classId: string;
  className: string;
  branch: string;
  mode: ScheduleMode;
  courseLevel: string;
  durationMinutes: number;
  rateText: string;
  rateAmount: number;
  perMinutes: number;
  status: 'verified' | 'confirmed' | 'pending' | 'unpriced';
  payAmount: number;
  isUnpriced: boolean;
  unpricedReason?: string;
}

/**
 * Detailed ledger structure aggregating itemized session rows and rich KPI metrics.
 */
export interface ItemizedSessionLedger {
  sessions: ItemizedSessionRow[];
  totalEstimatedPay: number;
  taughtAndVerifiedPay: number;
  pendingSessionsPay: number;
  activeTeachersCount: number;
  unpricedSessionsCount: number;
  totalHours: number;
  totalSessions: number;
}

/**
 * Builds the itemized session ledger for the period with teacher, branch, and mode filters.
 */
export function buildItemizedSessionLedger(
  data: OpsData,
  startDate: string,
  endDate: string,
  teacherIdFilter = '',
  branchFilter = '',
  scheduleModeFilter = '',
): ItemizedSessionLedger {
  const sessions = data.sessions || [];
  const classes = data.classes || [];
  const profiles = data.profiles || [];
  const payRates = data.pay_rates || [];
  const teachingLogs = data.teaching_logs || [];

  const classMap = new Map<string, Row>(classes.map((c) => [c.id, c]));
  const profileMap = new Map<string, Row>(profiles.map((p) => [p.id, p]));
  const sessionsByClass = new Map<string, Row[]>();

  for (const s of sessions) {
    if (s.class_id) {
      const arr = sessionsByClass.get(s.class_id) || [];
      arr.push(s);
      sessionsByClass.set(s.class_id, arr);
    }
  }

  const nowTime = Date.now();
  const rows: ItemizedSessionRow[] = [];
  const teacherIdSet = new Set<string>();

  let totalEstimatedPay = 0;
  let taughtAndVerifiedPay = 0;
  let pendingSessionsPay = 0;
  let unpricedSessionsCount = 0;
  let totalMinutes = 0;

  for (const session of sessions) {
    if (session.status === 'cancelled') continue;
    const date = session.starts_at ? new Date(session.starts_at).toISOString().slice(0, 10) : '';
    if (!date || date < startDate || date > endDate) continue;
    if (teacherIdFilter && session.teacher_id !== teacherIdFilter) continue;

    const classRow = classMap.get(session.class_id);
    const branch = (classRow?.branch || '').trim();
    if (branchFilter && branch !== branchFilter) continue;

    const classSessions = sessionsByClass.get(session.class_id) || [];
    const mode = detectScheduleMode(classRow, classSessions);
    if (scheduleModeFilter && mode !== scheduleModeFilter) continue;

    const teacherId = session.teacher_id || 'unassigned';
    const profile = profileMap.get(teacherId);
    const teacherName = profile?.display_name || teacherId;
    if (teacherId !== 'unassigned') teacherIdSet.add(teacherId);

    const className = classRow?.name || session.class_id || '';
    const courseLevel = Array.isArray(session.course_levels) && session.course_levels.length
      ? session.course_levels.join(', ')
      : (classRow?.course_level || 'General');

    const startMs = new Date(session.starts_at).getTime();
    const endMs = new Date(session.ends_at).getTime();
    const durationMinutes = Math.max(0, Math.round((endMs - startMs) / 60_000)) || 90;
    totalMinutes += durationMinutes;

    const log = teachingLogs.find((l) => l.session_id === session.id);
    const hasVerifiedLog = !!(log && log.status === 'approved' && log.payable && Number.isFinite(Number(log.pay_amount)));

    let status: ItemizedSessionRow['status'];
    let payAmount = 0;
    let rateText = 'No Rate';
    let rateAmount = 0;
    let perMinutes = 60;
    let isUnpriced = false;
    let unpricedReason: string | undefined;

    if (hasVerifiedLog) {
      payAmount = Number(log.pay_amount);
      status = 'verified';
      taughtAndVerifiedPay += payAmount;
      totalEstimatedPay += payAmount;
      rateText = `฿${payAmount.toLocaleString()} (Verified)`;
    } else {
      const calculated = calculateSalaryRevisionPay(payRates, session, durationMinutes, date);
      if (calculated) {
        payAmount = calculated.total;
        rateAmount = calculated.amount;
        perMinutes = calculated.perMinutes;
        rateText = `฿${rateAmount.toLocaleString()} / ${perMinutes}m`;
        totalEstimatedPay += payAmount;

        const isPast = endMs < nowTime || session.status === 'completed';
        if (isPast) {
          status = 'confirmed';
        } else {
          status = 'pending';
          pendingSessionsPay += payAmount;
        }
      } else {
        isUnpriced = true;
        unpricedSessionsCount += 1;
        status = 'unpriced';
        payAmount = 0;
        rateText = 'No Rate';
        unpricedReason = !session.course_levels?.length ? 'Missing course level' : 'No confirmed rate rule';
      }
    }

    rows.push({
      sessionId: session.id,
      date,
      teacherId,
      teacherName,
      classId: session.class_id,
      className,
      branch,
      mode,
      courseLevel,
      durationMinutes,
      rateText,
      rateAmount,
      perMinutes,
      status,
      payAmount,
      isUnpriced,
      unpricedReason,
    });
  }

  // Sort by date ascending, then teacherName
  rows.sort((a, b) => {
    const d = a.date.localeCompare(b.date);
    if (d !== 0) return d;
    return a.teacherName.localeCompare(b.teacherName, ['th', 'en'], { sensitivity: 'base' });
  });

  return {
    sessions: rows,
    totalEstimatedPay,
    taughtAndVerifiedPay,
    pendingSessionsPay,
    activeTeachersCount: teacherIdSet.size,
    unpricedSessionsCount,
    totalHours: Number((totalMinutes / 60).toFixed(1)),
    totalSessions: rows.length,
  };
}

/**
 * Generates RFC 4180 compliant CSV export for itemized session ledger.
 */
export function exportItemizedSessionLedgerCSV(
  ledger: ItemizedSessionLedger,
  locale: 'en' | 'th' = 'en',
): string {
  const headers = [
    locale === 'th' ? 'วันที่' : 'Date',
    locale === 'th' ? 'ครูผู้สอน' : 'Teacher',
    locale === 'th' ? 'คลาสเรียน' : 'Class Name',
    locale === 'th' ? 'สาขา' : 'Branch',
    locale === 'th' ? 'รูปแบบตาราง' : 'Schedule Mode',
    locale === 'th' ? 'คอร์สและระดับ' : 'Course & Level',
    locale === 'th' ? 'ระยะเวลา (นาที)' : 'Duration (min)',
    locale === 'th' ? 'อัตราค่าจ้าง' : 'Rate',
    locale === 'th' ? 'สถานะ' : 'Status',
    locale === 'th' ? 'ยอดรวม (บาท)' : 'Total (THB)',
    locale === 'th' ? 'หมายเหตุเตือน' : 'Alert / Reason',
  ];

  const rows: (string | number)[][] = [headers];

  for (const s of ledger.sessions) {
    rows.push([
      s.date,
      s.teacherName,
      s.className,
      s.branch,
      s.mode,
      s.courseLevel,
      s.durationMinutes,
      s.rateText,
      s.status,
      s.payAmount,
      s.unpricedReason || '',
    ]);
  }

  rows.push([
    'TOTAL',
    `${ledger.activeTeachersCount} Teachers`,
    `${ledger.totalSessions} Sessions`,
    '',
    '',
    '',
    `${ledger.totalHours * 60}m (${ledger.totalHours}h)`,
    '',
    '',
    ledger.totalEstimatedPay,
    ledger.unpricedSessionsCount ? `${ledger.unpricedSessionsCount} Unpriced` : 'OK',
  ]);

  return toCSV(rows);
}

