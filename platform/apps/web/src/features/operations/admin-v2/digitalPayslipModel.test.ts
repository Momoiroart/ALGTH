import { describe, expect, it } from 'vitest';
import type { OpsData } from '../useOps';
import {
  exportBankTransferFile,
  generateDigitalPayslip,
  numberToEnglishWords,
  numberToThaiBahtText,
} from './digitalPayslipModel';

describe('digitalPayslipModel', () => {
  describe('numberToThaiBahtText and numberToEnglishWords', () => {
    it('converts amounts to accurate Thai Baht text', () => {
      expect(numberToThaiBahtText(0)).toBe('ศูนย์บาทถ้วน');
      expect(numberToThaiBahtText(500)).toBe('ห้าร้อยบาทถ้วน');
      expect(numberToThaiBahtText(1250)).toBe('หนึ่งพันสองร้อยห้าสิบบาทถ้วน');
      expect(numberToThaiBahtText(21)).toBe('ยี่สิบเอ็ดบาทถ้วน');
      expect(numberToThaiBahtText(3500)).toBe('สามพันห้าร้อยบาทถ้วน');
      expect(numberToThaiBahtText(15000)).toBe('หนึ่งหมื่นห้าพันบาทถ้วน');
    });

    it('converts amounts to English words', () => {
      expect(numberToEnglishWords(0)).toBe('Zero Baht Only');
      expect(numberToEnglishWords(500)).toBe('Five Hundred Baht Only');
      expect(numberToEnglishWords(3500)).toBe('Three Thousand Five Hundred Baht Only');
      expect(numberToEnglishWords(1250)).toBe('One Thousand Two Hundred Fifty Baht Only');
    });
  });

  describe('generateDigitalPayslip', () => {
    const mockData: OpsData = {
      profiles: [{ id: 't1', display_name: 'Teacher Alice' }],
      classes: [
        { id: 'c1', name: 'Python Basics Weekly', branch: 'central' },
        { id: 'c2', name: 'Winter Intensive Camp', branch: 'pinklao' },
      ],
      sessions: [
        // Session 1: Routine weekly class, 90 mins
        {
          id: 's1',
          class_id: 'c1',
          teacher_id: 't1',
          starts_at: '2026-10-05T09:00:00Z',
          ends_at: '2026-10-05T10:30:00Z',
          course_levels: ['posn-1'],
          status: 'completed',
        },
        // Session 1b: Routine weekly class (following week)
        {
          id: 's1b',
          class_id: 'c1',
          teacher_id: 't1',
          starts_at: '2026-10-12T09:00:00Z',
          ends_at: '2026-10-12T10:30:00Z',
          course_levels: ['posn-1'],
          status: 'completed',
        },
        // Session 2: Intensive camp, 90 mins
        {
          id: 's2',
          class_id: 'c2',
          teacher_id: 't1',
          starts_at: '2026-10-20T09:00:00Z',
          ends_at: '2026-10-20T10:30:00Z',
          course_levels: ['posn-1'],
          status: 'completed',
        },
        // Session 3 on same date -> marks c2 as intensive
        {
          id: 's3',
          class_id: 'c2',
          teacher_id: 't1',
          starts_at: '2026-10-20T13:00:00Z',
          ends_at: '2026-10-20T14:30:00Z',
          course_levels: ['posn-1'],
          status: 'completed',
        },
      ],
      pay_rates: [
        {
          id: 'r1',
          amount: 600,
          per_minutes: 60,
          confirmed_at: '2026-09-01T00:00:00Z',
          valid_from: '2026-09-01',
          pay_kind: 'regular',
          course_level: 'posn-1',
        },
      ],
    } as unknown as OpsData;

    it('generates itemized payslip with accurate calculations and mode breakdowns', () => {
      const payslip = generateDigitalPayslip(
        't1',
        '2026-10-01',
        '2026-10-31',
        mockData,
        [
          {
            id: 'adj-1',
            descriptionEn: 'Senior Mentor Bonus',
            descriptionTh: 'โบนัสติวเตอร์อาวุโส',
            amount: 500,
            category: 'bonus',
          },
          {
            id: 'adj-2',
            descriptionEn: 'Supplied deduction (synthetic fixture)',
            descriptionTh: 'รายการหักที่ระบุ (ข้อมูลทดสอบ)',
            amount: -96,
            category: 'tax_withholding',
          },
        ],
      );

      // 4 sessions, each 90 min at 600/60 = 900 THB each -> 3600 gross pay
      expect(payslip.sessions.length).toBe(4);
      expect(payslip.grossPay).toBe(3600);

      // Mode subtotals
      expect(payslip.modeSubtotals.routine.sessions).toBe(2);
      expect(payslip.modeSubtotals.routine.amount).toBe(1800);
      expect(payslip.modeSubtotals.intensive.sessions).toBe(2);
      expect(payslip.modeSubtotals.intensive.amount).toBe(1800);

      // Adjustments: +500 bonus, -96 deduction
      expect(payslip.totalAdjustments).toBe(500);
      expect(payslip.totalDeductions).toBe(96);
      expect(payslip.netPayable).toBe(4004); // 3600 + 500 - 96

      // Thai Baht text
      expect(payslip.netPayableBahtTextTh).toContain('สี่พันสี่บาทถ้วน');
      expect(payslip.netPayableWordsEn).toBe('Four Thousand Four Baht Only');

      expect(payslip.payslipNumber).toBe('DRAFT:t1:2026-10-01:2026-10-31');
      expect(payslip.draftReference).toBe(payslip.payslipNumber);
      expect(payslip).not.toHaveProperty('verificationHash');
      expect(payslip.teacher.bankName).toBe('');
      expect(payslip.teacher.accountNumber).toBe('');
      expect(payslip.teacher.taxId).toBeUndefined();
      expect(payslip.teacher.branch).toBe('');
    });

    it('does not invent deductions or expose plausible default payment details', () => {
      const payslip = generateDigitalPayslip('t1', '2026-10-01', '2026-10-31', mockData);
      expect(payslip.totalDeductions).toBe(0);
      expect(payslip.adjustments).toEqual([]);
      expect(payslip.netPayable).toBe(payslip.grossPay);
      expect(JSON.stringify(payslip)).not.toMatch(/Kasikornbank|123-4-56789-0|0-1055-66000-00-1/);
    });

    for (const format of ['csv_universal', 'krungthai', 'kasikorn', 'scb'] as const) {
      it(`fails closed for ${format}: no authoritative details or approved ledger`, () => {
        const payslip = generateDigitalPayslip('t1', '2026-10-01', '2026-10-31', mockData);
        expect(() => exportBankTransferFile([payslip], format)).toThrow('PAYMENT_EXPORT_UNAVAILABLE');
        // Client-provided banking strings do not establish an authoritative source or approval.
        payslip.teacher.bankName = 'Synthetic Bank';
        payslip.teacher.accountNumber = 'SYNTHETIC-NOT-A-REAL-ACCOUNT';
        expect(() => exportBankTransferFile([payslip], format)).toThrow('PAYMENT_EXPORT_UNAVAILABLE');
      });
    }

    it('blocks empty, unpriced, and invalid-value drafts from export', () => {
      expect(() => exportBankTransferFile([])).toThrow('PAYMENT_EXPORT_UNAVAILABLE');
      const payslip = generateDigitalPayslip('t1', '2026-10-01', '2026-10-31', {
        ...mockData,
        pay_rates: [],
      });
      expect(payslip.sessions.every((item) => !item.isConfirmed)).toBe(true);
      expect(() => exportBankTransferFile([payslip])).toThrow('PAYMENT_EXPORT_UNAVAILABLE');
      payslip.netPayable = Number.NaN;
      expect(() => exportBankTransferFile([payslip])).toThrow('PAYMENT_EXPORT_UNAVAILABLE');
    });
  });
});
