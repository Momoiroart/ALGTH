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
 * Generates a draft estimate, not a finalized payroll or approved payment instruction.
 * OpsData has no authoritative bank-details or payout-approval source; do not infer either.
 */
export function generateDigitalPayslip(
  teacherId: string,
  startDate: string,
  endDate: string,
  data: OpsData,
  manualAdjustments: PayslipAdjustmentItem[] = [],
  issueDate = new Date().toISOString().slice(0, 10),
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

  for (const session of teacherSessions) {
    const classRow = classMap.get(session.class_id);
    const className = classRow?.name || 'Class';
    const sessionsOfClass = sessions.filter((s) => s.class_id === session.class_id);
    const mode = detectScheduleMode(classRow, sessionsOfClass);

    const startMs = new Date(session.starts_at).getTime();
    const endMs = new Date(session.ends_at).getTime();
    const durationMinutes = Math.max(0, Math.round((endMs - startMs) / 60000));
    const sessionDate = session.starts_at ? session.starts_at.slice(0, 10) : '';

    const rateResult = calculateSalaryRevisionPay(payRates, session, durationMinutes, sessionDate);
    const amount = rateResult?.total || 0;
    const isConfirmed = Boolean(rateResult?.confirmed);

    const levels = Array.isArray(session.course_levels) ? session.course_levels.join(', ') : 'Standard';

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
  };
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
