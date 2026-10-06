import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import { PayrollExport } from './PayrollExport';
import type { OpsData } from './useOps';
import { buildPayrollExport } from './payrollExportModel';

const fixture = (unpriced: boolean): OpsData => ({
  classes: [{ id: 'class', name: 'Synthetic class', code: 'TEST', branch: 'Samyan' }],
  profiles: [{ id: 'teacher', display_name: 'Synthetic teacher' }],
  sessions: [{ id: 'meeting', class_id: 'class', status: 'scheduled', kind: 'group', pay_kind: 'regular',
    starts_at: '2026-10-05T03:00:00Z', ends_at: '2026-10-05T04:00:00Z' }],
  teaching_logs: [{ id: 'report', session_id: 'meeting', author_id: 'teacher', status: 'approved',
    payable: !unpriced, pay_amount: unpriced ? '0.00' : '125.35', present: 1, total: 1,
    pay_detail: { reasons: unpriced ? ['no-rate'] : [] }, reviewed_at: '2026-10-05T05:00:00Z' }],
  class_members: [], student_profiles: [], courses: [], course_versions: [], lessons: [], modules: [], class_courses: [],
  class_lesson_access: [], lesson_progress: [], rooms: [], attendance: [], pay_rates: [], payouts: [], audit_log: [], user_roles: [],
});

function render(data: OpsData, locale: 'en' | 'th') {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-10-08T05:00:00Z'));
  return renderToStaticMarkup(createElement(MemoryRouter, { children: createElement(PayrollExport, { data, locale }) }));
}
afterEach(() => vi.useRealTimers());

it.each(['en', 'th'] as const)('names an unresolved meeting and links directly to its pay report in %s', locale => {
  const html = render(fixture(true), locale);
  expect(html).toContain('class="payroll-unpriced-meetings"');
  expect(html).toContain('Synthetic class');
  expect(html).toContain('href="/admin/pay?from=2026-10-01&amp;to=2026-10-15&amp;class=class&amp;report=report#pay-report-report"');
  expect(html).toContain(locale === 'en' ? 'Use “Set course for pay”, then “Recalculate pay”.' : 'กด “กำหนดหลักสูตรสำหรับค่าสอน” แล้วกด “คำนวณค่าสอนใหม่”');
  expect(html).toContain('10:00');
});

it.each(['en', 'th'] as const)('uses the exact prepared scope and its extra integrity guards in %s', locale => {
  const data = fixture(false);
  const result = buildPayrollExport(data, '2026-10-01', '2026-10-15');
  result.issueCount = 1; // The scope projection found ambiguous cross-filter identity.
  const html = renderToStaticMarkup(createElement(PayrollExport, { data, locale, prepared: { result, label: 'Synthetic Samyan · Teacher A' } }));
  expect(html).toContain('Synthetic Samyan · Teacher A');
  expect(html).toContain('role="alert"');
  expect(html.match(/<button\b[^>]*>/)?.[0]).toContain('disabled');
  expect(html).not.toContain('id="payroll-start"');
  expect(html).not.toContain('id="payroll-end"');
  expect(html).not.toContain('class="payroll-export-summary"');
});

it('keeps an invalid selected scope blocked even when a priced export result exists', () => {
  const data = fixture(false), result = buildPayrollExport(data, '2026-10-01', '2026-10-15');
  const html = renderToStaticMarkup(createElement(PayrollExport, { data, locale: 'en', prepared: { result, label: 'Synthetic missing teacher', blocked: 'Select an available teacher' } }));
  expect(html).toContain('Select an available teacher');
  expect(html.match(/<button\b[^>]*>/)?.[0]).toContain('disabled');
});

it.each(['en', 'th'] as const)('explains an unpriced export block in %s and connects it to the disabled download', locale => {
  const html = render(fixture(true), locale);
  const button = html.match(/<button\b[^>]*>/)?.[0] ?? '';
  expect(button).toContain('disabled=""');
  expect(button).toContain('aria-describedby="payroll-error"');
  const alert = html.match(/<p id="payroll-error"[^>]*>(.*?)<\/p>/)?.[0] ?? '';
  expect(alert).toContain('role="alert"');
  expect(alert).toContain('1');
  expect(alert).toContain(locale === 'en' ? 'no confirmed rate' : 'ยังไม่มีอัตราค่าสอนที่ยืนยันแล้ว');
  expect(alert).toContain(locale === 'en' ? 'when approved' : 'ณ เวลาอนุมัติ');
  expect(alert).toContain(locale === 'en' ? 'Open Reports by class below' : 'เปิดรายงานแยกตามชั้นเรียนด้านล่าง');
  expect(html).not.toContain('class="payroll-export-summary"');
});

it.each(['en', 'th'] as const)('keeps a valid priced export available in %s', locale => {
  const html = render(fixture(false), locale);
  expect(html.match(/<button\b[^>]*>/)?.[0]).not.toContain('disabled');
  expect(html).not.toContain('role="alert"');
  expect(html).toContain('class="payroll-export-summary"');
  expect(html).toContain('฿125.35');
  expect(html).not.toContain('<small>');
});

it.each(['en', 'th'] as const)('shows a blocking data warning in %s when an approved report repeats', locale => {
  const data = fixture(false);
  data.teaching_logs.push({ ...data.teaching_logs[0] });
  const html = render(data, locale);
  const button = html.match(/<button\b[^>]*>/)?.[0] ?? '';
  expect(button).toContain('disabled=""');
  expect(button).toContain('aria-describedby="payroll-error"');
  expect(html).toContain('role="alert"');
  expect(html).toContain(locale === 'en' ? 'repeated' : 'รายการซ้ำ');
  expect(html).not.toContain('class="payroll-export-summary"');
});

it.each(['en', 'th'] as const)('prioritizes duplicate data over a separate unpriced warning in %s', locale => {
  const data = fixture(false);
  data.teaching_logs.push({ ...data.teaching_logs[0] }, { ...fixture(true).teaching_logs[0], id: 'unpriced' });
  const html = render(data, locale);
  const button = html.match(/<button\b[^>]*>/)?.[0] ?? '';
  expect(button).toContain('disabled=""');
  expect(button).toContain('aria-describedby="payroll-error"');
  const alert = html.match(/<p id="payroll-error"[^>]*>(.*?)<\/p>/)?.[0] ?? '';
  expect(alert).toContain('role="alert"');
  expect(alert).toContain(locale === 'en' ? '1 approved reports are repeated' : '1 รายการซ้ำ');
  expect(alert).not.toContain(locale === 'en' ? 'no confirmed rate' : 'ยังไม่มีอัตราค่าสอนที่ยืนยันแล้ว');
  expect(html).not.toContain('class="payroll-export-summary"');
});

it.each([
  { locale: 'en', reason: 'no-attendance' }, { locale: 'th', reason: 'no-attendance' },
  { locale: 'en', reason: 'not-taught' }, { locale: 'th', reason: 'not-taught' },
] as const)('keeps export and the summary available for no-rate plus $reason in $locale', ({ locale, reason }) => {
  const data = fixture(false);
  data.teaching_logs.push({ ...fixture(true).teaching_logs[0], id: 'not-payable',
    pay_detail: { reasons: [reason, 'no-rate'] } });
  const html = render(data, locale);
  const button = html.match(/<button\b[^>]*>/)?.[0] ?? '';
  expect(button).not.toContain('disabled');
  expect(button).not.toContain('aria-describedby');
  expect(html).not.toContain('role="alert"');
  const summary = html.match(/<dl class="payroll-export-summary"[^>]*>(.*?)<\/dl>/)?.[0] ?? '';
  expect(summary).toContain('<dd>2</dd>');
  expect(summary).toContain('<dd>1</dd>');
  expect(summary).toContain('125.35');
  expect(summary).not.toContain('<small>');
  expect(summary).not.toContain(locale === 'en' ? 'Unpriced' : 'ยังไม่มีอัตราค่าสอน');
});
