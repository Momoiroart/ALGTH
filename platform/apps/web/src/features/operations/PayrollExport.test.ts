import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { PayrollExport } from './PayrollExport';
import type { OpsData } from './useOps';

const fixture = (unpriced: boolean): OpsData => ({
  classes: [{ id: 'class', name: 'Synthetic class', code: 'TEST', branch: 'Samyan' }],
  profiles: [{ id: 'teacher', display_name: 'Synthetic teacher' }],
  sessions: [{ id: 'meeting', class_id: 'class', status: 'taught', kind: 'group', pay_kind: 'regular',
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
  return renderToStaticMarkup(createElement(PayrollExport, { data, locale }));
}
afterEach(() => vi.useRealTimers());

it.each(['en', 'th'] as const)('explains an unpriced export block in %s and connects it to the disabled download', locale => {
  const html = render(fixture(true), locale);
  const button = html.match(/<button\b[^>]*>/)?.[0] ?? '';
  expect(button).toContain('disabled=""');
  expect(button).toContain('aria-describedby="payroll-error"');
  const alert = html.match(/<p id="payroll-error"[^>]*>(.*?)<\/p>/)?.[0] ?? '';
  expect(alert).toContain('role="alert"');
  expect(alert).toContain('1');
  expect(alert).toContain(locale === 'en' ? 'no confirmed rate' : 'ยังไม่มีอัตราค่าสอนที่ยืนยันแล้ว');
  expect(html).not.toContain('class="payroll-export-summary"');
});

it.each(['en', 'th'] as const)('keeps a valid priced export available in %s', locale => {
  const html = render(fixture(false), locale);
  expect(html.match(/<button\b[^>]*>/)?.[0]).not.toContain('disabled');
  expect(html).not.toContain('role="alert"');
  expect(html).toContain('class="payroll-export-summary"');
});

it('shows a blocking data warning instead of a misleading total when an approved report repeats', () => {
  const data = fixture(false);
  data.teaching_logs.push({ ...data.teaching_logs[0] });
  const html = render(data, 'en');
  expect(html.match(/<button\b[^>]*>/)?.[0]).toContain('disabled=""');
  expect(html).toContain('role="alert"');
  expect(html).toContain('repeated');
  expect(html).not.toContain('class="payroll-export-summary"');
});
