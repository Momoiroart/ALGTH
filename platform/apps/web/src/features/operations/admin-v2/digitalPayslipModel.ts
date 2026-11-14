import type { OpsData } from '../useOps';
import { calculateSalaryRevisionPay, detectScheduleMode, type ScheduleMode } from './payrollPreviewModel';

export interface PayslipSessionItem {
  sessionId: string;
  date: string;
  className: string;
  courseLevel: string;
  scheduleMode: ScheduleMode;
  durationMinutes: number;
  rateAmount: number;
  perMinutes: number;
  totalAmount: number;
  isConfirmed: boolean;
  isDisputed?: boolean;
  disputeReason?: string;
  disputeCreatedAt?: string;
  disputeStatus?: 'open' | 'resolved';
  disputeResolution?: string;
}

export interface PayslipAdjustmentItem {
  id: string;
  descriptionEn: string;
  descriptionTh: string;
  amount: number; // positive for bonus/addition, negative for deduction
  category: 'dispute_resolution' | 'bonus' | 'tax_withholding' | 'other';
}

export interface TeacherFinancialInfo {
  teacherId: string;
  teacherName: string;
  branch: string;
  bankName: string;
  accountNumber: string;
  taxId?: string;
}

export interface DigitalPayslip {
  payslipNumber: string;
  issueDate: string;
  payPeriod: {
    startDate: string;
    endDate: string;
  };
  teacher: TeacherFinancialInfo;
  sessions: PayslipSessionItem[];
  modeSubtotals: Record<ScheduleMode, { hours: number; sessions: number; amount: number }>;
  adjustments: PayslipAdjustmentItem[];
  grossPay: number;
  totalAdjustments: number;
  totalDeductions: number;
  netPayable: number;
  netPayableBahtTextTh: string;
  netPayableWordsEn: string;
  /** Display reference only; not a signature, checksum, or proof of approval. */
  draftReference: string;
  // Overhaul metrics for Target 04 KPI tiles and reconciliation
  totalHours: number;
  routineAmount: number;
  campWorkshopsAmount: number;
  hasUnpricedSessions: boolean;
  unpricedSessionsCount: number;
  hasDisputedSessions: boolean;
  disputedSessionsCount: number;
  cycleName?: string;
}

export interface BankExportSafetyResult {
  canExport: boolean;
  reasonsEn: string[];
  reasonsTh: string[];
  unpricedCount: number;
  disputeCount: number;
}

export type BankExportFormat = 'csv_universal' | 'krungthai' | 'kasikorn' | 'scb';

/**
 * Converts integer THB into Thai Baht Text (e.g. 3500 -> "สามพันห้าร้อยบาทถ้วน").
 */
export function numberToThaiBahtText(amount: number): string {
  if (!Number.isFinite(amount) || amount === 0) return 'ศูนย์บาทถ้วน';

  const numbers = ['', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'];
  const places = ['', 'สิบ', 'ร้อย', 'พัน', 'หมื่น', 'แสน', 'ล้าน'];

  const isNegative = amount < 0;
  const absAmount = Math.abs(Math.round(amount));

  function convertGroup(num: number): string {
    let result = '';
    const str = String(num);
    const len = str.length;

    for (let i = 0; i < len; i++) {
      const digit = Number(str[i]);
      const place = len - i - 1;

      if (digit === 0) continue;

      if (place === 0) {
        // Unit place
        if (digit === 1 && len > 1 && Number(str[len - 2]) !== 0) {
          result += 'เอ็ด';
        } else {
          result += numbers[digit];
        }
      } else if (place === 1) {
        // Tens place
        if (digit === 1) {
          result += 'สิบ';
        } else if (digit === 2) {
          result += 'ยี่สิบ';
        } else {
          result += numbers[digit] + 'สิบ';
        }
      } else {
        result += numbers[digit] + places[place];
      }
    }
    return result;
  }

  // Handle millions
  let text = '';
  if (absAmount >= 1_000_000) {
    const millions = Math.floor(absAmount / 1_000_000);
    const remainder = absAmount % 1_000_000;
    text = convertGroup(millions) + 'ล้าน' + (remainder > 0 ? convertGroup(remainder) : '');
  } else {
    text = convertGroup(absAmount);
  }

  return (isNegative ? 'ลบ' : '') + text + 'บาทถ้วน';
}

/**
 * Converts integer THB into simple English number words (e.g. 3500 -> "Three Thousand Five Hundred Baht Only").
 */
export function numberToEnglishWords(amount: number): string {
  if (!Number.isFinite(amount) || amount === 0) return 'Zero Baht Only';

  const units = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const absAmount = Math.abs(Math.round(amount));

  function toWords(num: number): string {
    if (num === 0) return '';
    if (num < 20) return units[num];
    if (num < 100) return tens[Math.floor(num / 10)] + (num % 10 !== 0 ? ' ' + units[num % 10] : '');
    if (num < 1000) return units[Math.floor(num / 100)] + ' Hundred' + (num % 100 !== 0 ? ' ' + toWords(num % 100) : '');
    if (num < 1_000_000) return toWords(Math.floor(num / 1000)) + ' Thousand' + (num % 1000 !== 0 ? ' ' + toWords(num % 1000) : '');
    return toWords(Math.floor(num / 1_000_000)) + ' Million' + (num % 1_000_000 !== 0 ? ' ' + toWords(num % 1_000_000) : '');
  }

  return `${amount < 0 ? 'Negative ' : ''}${toWords(absAmount).trim()} Baht Only`;
}

/**
 * Generates an itemized payslip statement with mode subtotals and reconciliation metrics.
 */
export function generateDigitalPayslip(
  teacherId: string,
  startDate: string,
  endDate: string,
  data: OpsData,
  manualAdjustments: PayslipAdjustmentItem[] = [],
  issueDate = new Date().toISOString().slice(0, 10),
  disputes: Record<string, { reason: string; status?: 'open' | 'resolved'; resolution?: string }> = {},
): DigitalPayslip {
  const teacherProfile = data.profiles?.find((p) => p.id === teacherId);
  const teacherName = teacherProfile?.display_name || teacherId;
  const classes = data.classes || [];
  const classMap = new Map(classes.map((c) => [c.id, c]));
  const payRates = data.pay_rates || [];

  const sessions = data.sessions || [];
  const teacherSessions = sessions.filter((s) => {
    if (s.teacher_id !== teacherId || s.status === 'cancelled') return false;
    const sessionDate = s.starts_at ? s.starts_at.slice(0, 10) : '';
    return sessionDate >= startDate && sessionDate <= endDate;
  });

  const sessionItems: PayslipSessionItem[] = [];
  const modeSubtotals: Record<ScheduleMode, { hours: number; sessions: number; amount: number }> = {
    routine: { hours: 0, sessions: 0, amount: 0 },
    single: { hours: 0, sessions: 0, amount: 0 },
    intensive: { hours: 0, sessions: 0, amount: 0 },
    custom: { hours: 0, sessions: 0, amount: 0 },
  };

  let grossPay = 0;
  let totalMinutes = 0;
  let unpricedSessionsCount = 0;
  let disputedSessionsCount = 0;

  for (const session of teacherSessions) {
    const classRow = classMap.get(session.class_id);
    const className = classRow?.name || 'Class';
    const sessionsOfClass = sessions.filter((s) => s.class_id === session.class_id);
    const mode = detectScheduleMode(classRow, sessionsOfClass);

    const startMs = new Date(session.starts_at).getTime();
    const endMs = new Date(session.ends_at).getTime();
    const durationMinutes = Math.max(0, Math.round((endMs - startMs) / 60000));
    totalMinutes += durationMinutes;
    const sessionDate = session.starts_at ? session.starts_at.slice(0, 10) : '';

    const rateResult = calculateSalaryRevisionPay(payRates, session, durationMinutes, sessionDate);
    const amount = rateResult?.total || 0;
    const isConfirmed = Boolean(rateResult?.confirmed);

    if (!isConfirmed || amount <= 0) {
      unpricedSessionsCount++;
    }

    const levels = Array.isArray(session.course_levels) ? session.course_levels.join(', ') : 'Standard';

    const disputeEntry = disputes[session.id];
    const isDisputed = Boolean(disputeEntry);
    const disputeStatus = disputeEntry?.status || (isDisputed ? 'open' : undefined);
    if (isDisputed && disputeStatus !== 'resolved') {
      disputedSessionsCount++;
    }

    sessionItems.push({
      sessionId: session.id,
      date: sessionDate,
      className,
      courseLevel: levels,
      scheduleMode: mode,
      durationMinutes,
      rateAmount: rateResult?.amount || 0,
      perMinutes: rateResult?.perMinutes || 60,
      totalAmount: amount,
      isConfirmed,
      isDisputed,
      disputeReason: disputeEntry?.reason,
      disputeStatus,
      disputeResolution: disputeEntry?.resolution,
    });

    modeSubtotals[mode].sessions += 1;
    modeSubtotals[mode].hours += Math.round((durationMinutes / 60) * 10) / 10;
    modeSubtotals[mode].amount += amount;
    grossPay += amount;
  }

  let totalAdjustments = 0;
  let totalDeductions = 0;

  for (const adj of manualAdjustments) {
    if (adj.amount >= 0) {
      totalAdjustments += adj.amount;
    } else {
      totalDeductions += Math.abs(adj.amount);
    }
  }

  const netPayable = Math.max(0, grossPay + totalAdjustments - totalDeductions);

  // This reference identifies a preview only. It is neither unique nor tamper-evident.
  const draftReference = `DRAFT:${teacherId}:${startDate}:${endDate}`;
  const payslipNumber = draftReference;
  const defaultBranch = classes.find((c) => c.teacher_id === teacherId)?.branch || '';

  const totalHours = Math.round((totalMinutes / 60) * 10) / 10;
  const routineAmount = modeSubtotals.routine.amount;
  const campWorkshopsAmount = modeSubtotals.intensive.amount + modeSubtotals.single.amount;

  return {
    payslipNumber,
    issueDate,
    payPeriod: { startDate, endDate },
    teacher: {
      teacherId,
      teacherName,
      branch: defaultBranch,
      bankName: '',
      accountNumber: '',
    },
    sessions: sessionItems,
    modeSubtotals,
    adjustments: manualAdjustments,
    grossPay,
    totalAdjustments,
    totalDeductions,
    netPayable,
    netPayableBahtTextTh: numberToThaiBahtText(netPayable),
    netPayableWordsEn: numberToEnglishWords(netPayable),
    draftReference,
    totalHours,
    routineAmount,
    campWorkshopsAmount,
    hasUnpricedSessions: unpricedSessionsCount > 0,
    unpricedSessionsCount,
    hasDisputedSessions: disputedSessionsCount > 0,
    disputedSessionsCount,
    cycleName: 'Cycle 1',
  };
}

/**
 * Validates dispute reason string.
 */
export function validateDisputeReason(reason: string): { valid: boolean; error?: string } {
  if (!reason || reason.trim() === '') {
    return { valid: false, error: 'Dispute reason cannot be empty.' };
  }
  if (reason.trim().length < 5) {
    return { valid: false, error: 'Dispute reason must be at least 5 characters.' };
  }
  return { valid: true };
}

/**
 * Flags a session item as disputed with a mandatory reason.
 */
export function flagSessionDispute(
  session: PayslipSessionItem,
  reason: string,
): PayslipSessionItem {
  const validation = validateDisputeReason(reason);
  if (!validation.valid) {
    throw new Error(validation.error || 'Invalid dispute reason');
  }
  return {
    ...session,
    isDisputed: true,
    disputeReason: reason.trim(),
    disputeStatus: 'open',
    disputeCreatedAt: new Date().toISOString(),
  };
}

/**
 * Marks a disputed session item as resolved with an administrative note.
 */
export function resolveSessionDispute(
  session: PayslipSessionItem,
  resolutionNote = 'Resolved by administrator',
): PayslipSessionItem {
  return {
    ...session,
    isDisputed: false,
    disputeStatus: 'resolved',
    disputeResolution: resolutionNote.trim(),
  };
}

/**
 * Escapes a single CSV field according to RFC 4180 specification.
 */
export function escapeRfc4180Field(value: string | number | undefined | null): string {
  if (value === undefined || value === null) return '';
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Evaluates bank export safety under strict fail-closed constraints.
 * Blocks release if:
 * 1. No payslips are provided.
 * 2. Any unpriced session exists.
 * 3. Any unresolved dispute exists.
 * 4. Net payable is invalid or non-positive.
 */
export function validateBankExportSafety(
  payslips: readonly DigitalPayslip[],
): BankExportSafetyResult {
  const reasonsEn: string[] = [];
  const reasonsTh: string[] = [];
  let unpricedCount = 0;
  let disputeCount = 0;

  if (!payslips || payslips.length === 0) {
    return {
      canExport: false,
      reasonsEn: ['No payslips available in export batch.'],
      reasonsTh: ['ไม่มีข้อมูลสลิปเงินเดือนในชุดข้อมูลส่งออก'],
      unpricedCount: 0,
      disputeCount: 0,
    };
  }

  for (const p of payslips) {
    for (const s of p.sessions) {
      if (!s.isConfirmed || s.rateAmount <= 0) {
        unpricedCount++;
      }
      if (s.isDisputed && s.disputeStatus !== 'resolved') {
        disputeCount++;
      }
    }
    if (!p.teacher.teacherName || p.teacher.teacherName.trim() === '') {
      reasonsEn.push(`Missing teacher name for payslip ${p.payslipNumber}`);
      reasonsTh.push(`ไม่พบชื่อครูผู้สอนสำหรับสลิป ${p.payslipNumber}`);
    }
    if (!Number.isFinite(p.netPayable) || p.netPayable <= 0) {
      reasonsEn.push(`Invalid net payable amount (${p.netPayable}) for teacher ${p.teacher.teacherName}`);
      reasonsTh.push(`ยอดสุทธิไม่ถูกต้อง (${p.netPayable}) สำหรับครู ${p.teacher.teacherName}`);
    }
  }

  if (unpricedCount > 0) {
    reasonsEn.push(`${unpricedCount} unpriced session(s) detected. All sessions must have confirmed rates.`);
    reasonsTh.push(`พบคาบสอนที่ยังไม่มีอัตราค่าสอน ${unpricedCount} คาบ ต้องยืนยันอัตราค่าสอนให้ครบถ้วนก่อนส่งออก`);
  }

  if (disputeCount > 0) {
    reasonsEn.push(`${disputeCount} disputed session(s) pending reconciliation. Payout release is blocked.`);
    reasonsTh.push(`มีข้อพิพาทอัตราค่าสอนค้างการแก้ไข ${disputeCount} คาบ การส่งออกถูกระงับเพื่อความปลอดภัย`);
  }

  return {
    canExport: reasonsEn.length === 0,
    reasonsEn,
    reasonsTh,
    unpricedCount,
    disputeCount,
  };
}

/**
 * Generates an RFC 4180 compliant CSV string for bank disbursement.
 * Fails closed if safety verification does not pass.
 */
export function generateRfc4180BankCsv(
  payslips: readonly DigitalPayslip[],
  options?: { exportDate?: string; cycleName?: string },
): string {
  const safety = validateBankExportSafety(payslips);
  if (!safety.canExport) {
    throw new Error(`BANK_EXPORT_BLOCKED: ${safety.reasonsEn.join('; ')}`);
  }

  const exportDate = options?.exportDate || new Date().toISOString().slice(0, 10);
  const headers = [
    'Recipient Name',
    'Branch',
    'Pay Period',
    'Cycle',
    'Teaching Hours',
    'Routine Pay (THB)',
    'Camp Pay (THB)',
    'Gross Pay (THB)',
    'Adjustments (THB)',
    'Net Payable (THB)',
    'Reference',
    'Export Date',
  ];

  const rows: string[] = [headers.map(escapeRfc4180Field).join(',')];

  for (const p of payslips) {
    const periodStr = `${p.payPeriod.startDate} - ${p.payPeriod.endDate}`;
    const cycle = options?.cycleName || p.cycleName || 'Cycle 1';
    const netAdj = p.totalAdjustments - p.totalDeductions;
    const row = [
      escapeRfc4180Field(p.teacher.teacherName),
      escapeRfc4180Field(p.teacher.branch || 'Headquarters'),
      escapeRfc4180Field(periodStr),
      escapeRfc4180Field(cycle),
      escapeRfc4180Field(p.totalHours.toFixed(1)),
      escapeRfc4180Field(p.routineAmount.toFixed(2)),
      escapeRfc4180Field(p.campWorkshopsAmount.toFixed(2)),
      escapeRfc4180Field(p.grossPay.toFixed(2)),
      escapeRfc4180Field(netAdj.toFixed(2)),
      escapeRfc4180Field(p.netPayable.toFixed(2)),
      escapeRfc4180Field(p.draftReference),
      escapeRfc4180Field(exportDate),
    ];
    rows.push(row.join(','));
  }

  return rows.join('\r\n') + '\r\n';
}

/**
 * Kept as an explicit fail-closed boundary for existing callers.
 * Draft estimates have no authoritative payment details or finalized ledger approval,
 * and no bank-specific format has been validated. Filling client-side fields must not
 * turn a preview into a payment instruction.
 */
export function exportBankTransferFile(
  _payslips: readonly DigitalPayslip[],
  _format: BankExportFormat = 'csv_universal',
  _transferDate = new Date().toISOString().slice(0, 10),
): never {
  throw new Error('PAYMENT_EXPORT_UNAVAILABLE');
}
