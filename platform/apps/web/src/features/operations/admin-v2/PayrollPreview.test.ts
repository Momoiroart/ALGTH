import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import * as auth from '../../auth/AuthProvider';
import { PayrollPreview } from './PayrollPreview';
import { payrollPreviewEn, payrollPreviewTh } from './payroll-preview.i18n';

describe('PayrollPreview component', () => {
  const mockData = {
    sessions: [
      {
        id: 's1',
        class_id: 'c1',
        teacher_id: 't1',
        starts_at: '2026-10-05T09:00:00Z',
        ends_at: '2026-10-05T10:30:00Z',
        course_levels: ['posn-1'],
        status: 'completed',
      },
    ],
    classes: [{ id: 'c1', name: 'Python Basics', branch: 'central' }],
    profiles: [{ id: 't1', display_name: 'Teacher Alice', role: 'teacher' }],
    pay_rates: [
      {
        amount: 600,
        per_minutes: 60,
        confirmed_at: '2026-09-01T00:00:00Z',
        valid_from: '2026-09-01',
        pay_kind: 'regular',
        course_level: 'posn-1',
      },
    ],
    teaching_logs: [],
  };

  for (const locale of ['en', 'th'] as const) {
    const copy = locale === 'en' ? payrollPreviewEn : payrollPreviewTh;

    it(`${locale}: renders title, KPI cards, mode breakdowns, and tables`, () => {
      vi.spyOn(auth, 'useAuth').mockReturnValue({
        locale,
        roles: ['admin'],
      } as unknown as ReturnType<typeof auth.useAuth>);

      const html = renderToStaticMarkup(
        createElement(PayrollPreview, {
          data: mockData as any,
          defaultStartDate: '2026-10-01',
          defaultEndDate: '2026-10-31',
        }),
      );

      // HTML escapes & to &amp;
      expect(html).toContain(copy.title.replace('&', '&amp;'));
      expect(html).toContain(copy.exportCsv);

      // Tab navigation
      expect(html).toContain(copy.tabs.teachers);
      expect(html).toContain(copy.tabs.ledger);
      expect(html).toContain(copy.tabs.simulator);
      expect(html).toContain(copy.tabs.branches);

      // Section metadata
      expect(html).toContain(copy.sectionBadge.replace('&', '&amp;'));

      // KPI Cards
      expect(html).toContain(copy.kpis.totalPay.replace('&', '&amp;'));
      expect(html).toContain(copy.kpis.totalHours);
      expect(html).toContain(copy.kpis.unpricedAlerts);

      // Mode Breakdown
      expect(html).toContain(copy.modeBreakdownTitle);
      expect(html).toContain(copy.modes.routine);
      expect(html).toContain(copy.modes.single);
      expect(html).toContain(copy.modes.intensive);

      // Table Data
      expect(html).toContain('Teacher Alice');
      expect(html).toContain(copy.table.teacher);
      expect(html).toContain(copy.table.totalPay);
      expect(html).toContain(locale === 'th' ? 'สลิป' : 'Payslip');
      expect(html).toContain(locale === 'th' ? 'วิเคราะห์ตามสาขา' : 'Branch Analytics');

      // Calculation check (90 min * 600/60 = 900 THB)
      expect(html).toContain('900');
    });
  }

  it('renders unpriced alert banner when sessions lack confirmed rates', () => {
    vi.spyOn(auth, 'useAuth').mockReturnValue({
      locale: 'en',
      roles: ['admin'],
    } as unknown as ReturnType<typeof auth.useAuth>);

    const unpricedData = {
      sessions: [
        {
          id: 's_unpriced',
          class_id: 'c1',
          teacher_id: 't1',
          starts_at: '2026-10-05T09:00:00Z',
          ends_at: '2026-10-05T10:30:00Z',
          course_levels: [], // missing rate level
          status: 'completed',
        },
      ],
      classes: [{ id: 'c1', name: 'Python Basics', branch: 'central' }],
      profiles: [{ id: 't1', display_name: 'Teacher Alice', role: 'teacher' }],
      pay_rates: [],
      teaching_logs: [],
    };

    const html = renderToStaticMarkup(
      createElement(PayrollPreview, {
        data: unpricedData as any,
        defaultStartDate: '2026-10-01',
        defaultEndDate: '2026-10-31',
      }),
    );

    expect(html).toContain('alert-banner severe');
    expect(html).toContain('lack an active SalaryRevision rate');
  });

  it('renders empty state when no data matches filters', () => {
    vi.spyOn(auth, 'useAuth').mockReturnValue({
      locale: 'en',
      roles: ['admin'],
    } as unknown as ReturnType<typeof auth.useAuth>);

    const emptyData = { sessions: [], classes: [], profiles: [], pay_rates: [], teaching_logs: [] };

    const html = renderToStaticMarkup(
      createElement(PayrollPreview, {
        data: emptyData as any,
        defaultStartDate: '2026-10-01',
        defaultEndDate: '2026-10-31',
      }),
    );

    expect(html).toContain(payrollPreviewEn.noData);
    expect(html).not.toContain(payrollPreviewEn.kpis.totalPay);
  });
});
