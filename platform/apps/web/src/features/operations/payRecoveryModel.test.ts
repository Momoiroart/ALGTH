import { describe, expect, it } from 'vitest';
import { canSetSessionPayCourses, payReportHref } from './payRecoveryModel';
import type { OpsData } from './useOps';
import { friendlyError } from './useOps';
import { opsEn } from '../../i18n/ops.en';
import { opsTh } from '../../i18n/ops.th';

it.each([undefined, null, 'no-rate', { 'no-rate': true }])('refuses malformed approved reasons: %s', reasons => {
  const session = { id: 'meeting', teacher_id: 'teacher', starts_at: '2026-10-01T03:00:00Z', pay_kind: 'regular', status: 'scheduled' };
  const data = { pay_periods: [], payouts: [], teaching_logs: [
    { session_id: 'meeting', author_id: 'teacher', status: 'approved', pay_detail: { reasons: ['no-rate'] } },
    { session_id: 'meeting', author_id: 'assistant', status: 'approved', pay_detail: { reasons } },
  ] } as unknown as OpsData;
  expect(canSetSessionPayCourses(data, session, 'admin')).toBe(false);
});

describe('pay report recovery links', () => {
  it.each([
    ['2026-10-15T16:59:59Z', '2026-10-01', '2026-10-15'],
    ['2026-10-15T17:00:00Z', '2026-10-16', '2026-10-31'],
    ['2024-02-29T03:00:00Z', '2024-02-16', '2024-02-29'],
  ])('uses the exact Bangkok teaching period for %s', (starts_at, from, to) => {
    const url = new URL(payReportHref({ id: 'report' }, { class_id: 'class', starts_at }), 'http://local.test');
    expect(url.pathname).toBe('/admin/pay');
    expect(Object.fromEntries(url.searchParams)).toEqual({ from, to, class: 'class', report: 'report' });
    expect(url.hash).toBe('#pay-report-report');
  });
  it('encodes IDs and does not let metadata add filters', () => {
    const url = new URL(payReportHref({ id: 'report&teacher=x' }, { class_id: 'class&branch=x', starts_at: '2026-10-01T00:00:00Z' }), 'http://local.test');
    expect(url.searchParams.get('class')).toBe('class&branch=x');
    expect(url.searchParams.get('report')).toBe('report&teacher=x');
    expect(url.searchParams.has('branch')).toBe(false);
    expect(url.searchParams.has('teacher')).toBe(false);
    expect(decodeURIComponent(url.hash)).toBe('#pay-report-report&teacher=x');
  });
  it.each([undefined, 'invalid', '2026-10-01T00:00:00'])('does not invent a teaching period for %s', starts_at => {
    const url = new URL(payReportHref({ id: 'report' }, { starts_at }), 'http://local.test');
    expect(url.searchParams.has('from')).toBe(false);
    expect(url.searchParams.has('to')).toBe(false);
  });
});

it.each([opsEn, opsTh])('explains only the exact known period-lock refusal', copy => {
  expect(friendlyError({ code: '55000', message: 'Resolve unpriced reports before locking pay period' }, copy)).toBe(copy.errors.unpricedPeriod);
  expect(friendlyError({ code: '55000', message: 'Private server detail' }, copy)).toBe(copy.errors.unavailable);
  expect(friendlyError({ code: '42501', message: 'Resolve unpriced reports before locking pay period' }, copy)).toBe(copy.errors.denied);
});
