import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import * as auth from '../../auth/AuthProvider';
import { DigitalPayslip } from './DigitalPayslip';
import { digitalPayslipEn, digitalPayslipTh } from './digital-payslip.i18n';
import type { DigitalPayslip as DigitalPayslipData } from './digitalPayslipModel';

describe('DigitalPayslip component', () => {
  const mockPayslip: DigitalPayslipData = {
    payslipNumber: 'DRAFT:t1:2026-10-01:2026-10-31',
    issueDate: '2026-10-31',
    payPeriod: { startDate: '2026-10-01', endDate: '2026-10-31' },
    teacher: {
      teacherId: 't1',
      teacherName: 'Teacher Alice',
      branch: 'Central',
      bankName: '',
      accountNumber: '',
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
      custom: { hours: 0, sessions: 0, amount: 0 },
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
    draftReference: 'DRAFT:t1:2026-10-01:2026-10-31',
    totalHours: 1.5,
    routineAmount: 900,
    campWorkshopsAmount: 0,
    hasUnpricedSessions: false,
    unpricedSessionsCount: 0,
    hasDisputedSessions: false,
    disputedSessionsCount: 0,
    cycleName: 'Cycle 1',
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
      expect(html).toContain('DRAFT:t1:2026-10-01:2026-10-31');
      expect(html).toContain('Teacher Alice');
      expect(html).toContain('Central');
      expect(html).toContain('Python Routine');
      expect(html).toContain(t.modes.routine);
      expect(html).toContain(t.financials.netPayable);
      expect(html).toContain(locale === 'th' ? 'หนึ่งพันสี่ร้อยบาทถ้วน' : 'One Thousand Four Hundred Baht Only');
      expect(html).toContain(t.actions.print);
      expect(html).toContain(t.actions.exportUnavailable);
      expect(html).toContain(t.exportUnavailable);
      expect(html).toContain(t.draftNotice);
      expect(html).toContain(t.unavailable);
      expect(html).toMatch(/<button[^>]*disabled=""[^>]*aria-describedby="payslip-export-unavailable"/);
      expect(html).not.toMatch(/Digitally verified|Official compensation|Krungthai|Kasikorn|Verification Hash/);
      expect(html).not.toMatch(/123-4-56789-0|0-1055-66000-00-1/);
    });
  }

  it('does not present client-provided banking strings as authoritative details', () => {
    vi.spyOn(auth, 'useAuth').mockReturnValue({ locale: 'en' } as ReturnType<typeof auth.useAuth>);
    const html = renderToStaticMarkup(createElement(DigitalPayslip, {
      payslip: {
        ...mockPayslip,
        teacher: {
          ...mockPayslip.teacher,
          bankName: 'Unverified synthetic bank',
          accountNumber: 'SYNTHETIC-UNVERIFIED-ACCOUNT',
        },
      },
    }));
    expect(html).not.toContain('Unverified synthetic bank');
    expect(html).not.toContain('SYNTHETIC-UNVERIFIED-ACCOUNT');
    expect(html).toContain(digitalPayslipEn.unavailable);
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*aria-describedby="payslip-export-unavailable"/);
  });

  it('renders Target 04 showcase KPI summary grid matching mockup', () => {
    vi.spyOn(auth, 'useAuth').mockReturnValue({ locale: 'en', roles: ['admin'] } as ReturnType<typeof auth.useAuth>);
    const html = renderToStaticMarkup(
      createElement(DigitalPayslip, {
        payslip: mockPayslip,
      }),
    );

    expect(html).toContain('Track 2 · Priority 12');
    expect(html).toContain('Staff Monthly Statement: Teacher Alice');
    expect(html).toContain('Teaching Hours');
    expect(html).toContain('1.5 hrs');
    expect(html).toContain('Routine Sessions');
    expect(html).toContain('Camp Workshops');
    expect(html).toContain('Net Payable');
    expect(html).toContain('highlight-net');
    expect(html).toContain('⬇ Export Bank CSV');
  });

  it('renders dispute alert banner and disabled export button when disputed sessions exist', () => {
    vi.spyOn(auth, 'useAuth').mockReturnValue({ locale: 'en', roles: ['admin'] } as ReturnType<typeof auth.useAuth>);
    const disputedPayslip = {
      ...mockPayslip,
      sessions: [
        {
          ...mockPayslip.sessions[0],
          isDisputed: true,
          disputeStatus: 'open' as const,
          disputeReason: 'Calculated hours mismatch',
        },
      ],
    };

    const html = renderToStaticMarkup(
      createElement(DigitalPayslip, {
        payslip: disputedPayslip,
      }),
    );

    expect(html).toContain('Disputed');
    expect(html).toContain('1 disputed session(s) pending reconciliation. Payout release is blocked.');
    expect(html).toContain('Resolve Dispute');
    expect(html).toMatch(/<button[^>]*class="export-btn"[^>]*disabled=""/);
  });

  it('renders unpriced warning banner when an unpriced session exists', () => {
    vi.spyOn(auth, 'useAuth').mockReturnValue({ locale: 'en', roles: ['admin'] } as ReturnType<typeof auth.useAuth>);
    const unpricedPayslip = {
      ...mockPayslip,
      sessions: [
        {
          ...mockPayslip.sessions[0],
          isConfirmed: false,
          rateAmount: 0,
          totalAmount: 0,
        },
      ],
    };

    const html = renderToStaticMarkup(
      createElement(DigitalPayslip, {
        payslip: unpricedPayslip,
      }),
    );

    expect(html).toContain('1 unpriced session(s) detected. All sessions must have confirmed rates before export.');
    expect(html).toMatch(/<button[^>]*class="export-btn"[^>]*disabled=""/);
  });
});
