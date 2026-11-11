import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import * as auth from '../../auth/AuthProvider';
import { DigitalPayslip } from './DigitalPayslip';
import { digitalPayslipEn, digitalPayslipTh } from './digital-payslip.i18n';
import type { DigitalPayslip as DigitalPayslipData } from './digitalPayslipModel';

describe('DigitalPayslip component', () => {
  const mockPayslip: DigitalPayslipData = {
    payslipNumber: 'PS-202610-T1-A4B2',
    issueDate: '2026-10-31',
    payPeriod: { startDate: '2026-10-01', endDate: '2026-10-31' },
    teacher: {
      teacherId: 't1',
      teacherName: 'Teacher Alice',
      branch: 'Central',
      bankName: 'Kasikornbank',
      accountNumber: '123-4-56789-0',
      taxId: '0-1055-66000-00-1',
    },
    sessions: [
      {
        sessionId: 's1',
        date: '2026-10-10',
        className: 'Python Routine',
        courseLevel: 'posn-1',
        scheduleMode: 'routine',
        durationMinutes: 90,
        rateAmount: 600,
        perMinutes: 60,
        totalAmount: 900,
        isConfirmed: true,
      },
    ],
    modeSubtotals: {
      routine: { hours: 1.5, sessions: 1, amount: 900 },
      single: { hours: 0, sessions: 0, amount: 0 },
      intensive: { hours: 0, sessions: 0, amount: 0 },
    },
    adjustments: [
      {
        id: 'adj-1',
        descriptionEn: 'Senior Mentor Bonus',
        descriptionTh: 'โบนัสติวเตอร์อาวุโส',
        amount: 500,
        category: 'bonus',
      },
    ],
    grossPay: 900,
    totalAdjustments: 500,
    totalDeductions: 0,
    netPayable: 1400,
    netPayableBahtTextTh: 'หนึ่งพันสี่ร้อยบาทถ้วน',
    netPayableWordsEn: 'One Thousand Four Hundred Baht Only',
    verificationHash: 'PS-202610-T1-A4B2:A4B2',
  };

  for (const locale of ['en', 'th'] as const) {
    const t = locale === 'th' ? digitalPayslipTh : digitalPayslipEn;

    it(`${locale}: renders itemized payslip header, teacher metadata, mode breakdowns, and totals`, () => {
      vi.spyOn(auth, 'useAuth').mockReturnValue({
        locale,
        roles: ['admin'],
        session: { user: { id: 'admin-1' } },
      } as unknown as ReturnType<typeof auth.useAuth>);

      const html = renderToStaticMarkup(
        createElement(DigitalPayslip, {
          payslip: mockPayslip,
          onClose: vi.fn(),
        }),
      );

      expect(html).toContain(t.title);
      expect(html).toContain(t.subtitle);
      expect(html).toContain('PS-202610-T1-A4B2');
      expect(html).toContain('Teacher Alice');
      expect(html).toContain('Central');
      expect(html).toContain('Python Routine');
      expect(html).toContain(t.modes.routine);
      expect(html).toContain(t.financials.netPayable);
      expect(html).toContain(locale === 'th' ? 'หนึ่งพันสี่ร้อยบาทถ้วน' : 'One Thousand Four Hundred Baht Only');
      expect(html).toContain(t.actions.print);
      expect(html).toContain(t.actions.exportBankUniversal);
      expect(html).toContain(t.actions.exportKrungthai);
      expect(html).toContain(t.actions.exportKasikorn);
    });
  }
});
