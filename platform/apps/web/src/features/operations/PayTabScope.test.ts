import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PayTab } from './PayTab';
import type { OpsData } from './useOps';
import { adminPayEn } from '../../i18n/adminPay.en';
import { adminPayTh } from '../../i18n/adminPay.th';
import { coursePayEn } from '../../i18n/course-pay.en';
import { coursePayTh } from '../../i18n/course-pay.th';
import { payPageEn, payPageTh } from './admin-v2/pay-imports.i18n';

const auth = vi.hoisted(() => ({ locale: 'en' as 'en' | 'th', roles: ['admin'], session: { user: { id: 'admin' } } }));
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => auth }));

const data = (): OpsData => ({
  classes: [{ id: 'samyan', name: 'Synthetic Samyan', branch: 'Samyan' }, { id: 'pinklao', name: 'Synthetic Pinklao', branch: 'Pinklao' }],
  profiles: [{ id: 'a', display_name: 'Synthetic Teacher A' }, { id: 'b', display_name: 'Synthetic Teacher B' }],
  user_roles: [{ user_id: 'a', role: 'teacher' }, { user_id: 'b', role: 'teacher' }],
  sessions: ['a', 'b', 'c', 'waiting', 'draft'].map((id, i) => ({ id, class_id: id === 'c' ? 'pinklao' : 'samyan', teacher_id: 'b',
    starts_at: `2026-10-0${i + 1}T03:00:00Z`, ends_at: `2026-10-0${i + 1}T04:00:00Z`, status: 'scheduled', course_levels: [] })),
  teaching_logs: ['a', 'b', 'c', 'waiting', 'draft'].map((id, i) => ({ id, session_id: id, author_id: id === 'b' ? 'b' : 'a',
    status: id === 'waiting' ? 'submitted' : id === 'draft' ? 'draft' : 'approved', payable: !['waiting', 'draft'].includes(id), pay_amount: String((i + 1) * 100), pay_detail: { reasons: [] },
    note: `report-${id}-marker`, present: 1, total: 1, lessons: [], created_at: '2026-10-01T00:00:00Z' })),
  payouts: [{ id: 'p1', period_start: '2026-10-01', teacher_id: 'a', amount: 400, log_count: 2 }, { id: 'old', period_start: '2026-09-16', teacher_id: 'a', amount: 900, log_count: 1 }],
  pay_periods: [],
  class_members: [], student_profiles: [], courses: [], course_versions: [], lessons: [], modules: [], class_courses: [],
  class_lesson_access: [], lesson_progress: [], rooms: [], attendance: [], pay_rates: [], audit_log: [],
});
function render(query: string, admin = true, fixture = data()) {
  vi.useFakeTimers(); vi.setSystemTime(new Date('2026-10-08T05:00:00Z'));
  return renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: [`/${admin ? 'admin/pay' : 'teach/income'}${query}`],
    children: createElement(QueryClientProvider, { client: new QueryClient(), children: createElement(PayTab, { data: fixture, admin, run: async () => true }) }) }));
}
afterEach(() => { vi.useRealTimers(); auth.locale = 'en'; auth.roles = ['admin']; auth.session.user.id = 'admin'; });

describe.each(['en', 'th'] as const)('integrated admin pay scope (%s)', locale => {
  it('narrows report authors, branch, totals and export under one filter bar', () => {
    auth.locale = locale;
    const html = render('?branch=Samyan&teacher=a');
    expect(html).toContain('report-a-marker'); expect(html).toContain('report-waiting-marker'); expect(html).toContain('report-draft-marker');
    expect(html).not.toContain('report-b-marker'); expect(html).not.toContain('report-c-marker');
    const summary = html.match(/<dl class="admin-pay-summary"[^>]*>[\s\S]*?<\/dl>/)?.[0] ?? '';
    expect(summary).toContain('100.00'); expect(summary.match(/<dd>1<\/dd>/g)).toHaveLength(2);
    expect((html.match(/id="payroll-start"/g) ?? [])).toHaveLength(1);
    expect((html.match(/id="payroll-end"/g) ?? [])).toHaveLength(1);
    const exportBox = html.slice(html.indexOf('aria-labelledby="payroll-title"'));
    expect(exportBox).toContain('Samyan · Synthetic Teacher A');
    expect(html).not.toContain('name="date"'); // A teacher/branch slice must not close everybody's period.
    expect(html).not.toContain('900.00'); // Old unrelated payout omitted.
  });
  it('shows one period across all teachers by default and offers school-wide closing only there', () => {
    auth.locale = locale;
    const html = render('');
    for (const id of ['a', 'b', 'c']) expect(html).toContain(`report-${id}-marker`);
    expect(html).toContain('600.00');
    expect(html).toContain('name="date"');
    const payouts = html.match(/<ul class="ops-sessions">([\s\S]*?)<\/ul>/)?.[1] ?? '';
    expect(payouts).toContain('Synthetic Teacher A'); expect(payouts).toContain('400.00');
    expect(payouts).toContain('2026-10-01');
    expect(html).not.toContain('900.00');
  });
  it('fails closed on unknown filters instead of silently exporting all teachers', () => {
    auth.locale = locale;
    const html = render('?teacher=missing');
    expect(html).not.toContain('report-a-marker'); expect(html).not.toContain('class="admin-pay-summary"');
    expect(html.match(/<button[^>]*class="payroll-download"[^>]*>/)?.[0]).toContain('disabled');
    expect(html).not.toContain('name="date"');
  });
  it.each(['?teacher=a', '?class=samyan'])('hides whole-school close and payout rows for the full-period slice %s', query => {
    auth.locale = locale;
    const html = render(query);
    expect(html).not.toContain('name="date"');
    const payouts = html.match(/<ul class="ops-sessions">([\s\S]*?)<\/ul>/)?.[1] ?? '';
    expect(payouts).not.toContain('Synthetic Teacher A');
    expect(payouts).not.toContain('<li');
    const copy = locale === 'en' ? adminPayEn : adminPayTh;
    expect(html).toContain(copy.payoutScope); expect(html).toContain(copy.lockScope);
  });
  it('keeps an unresolved-price period open with an explicit reason', () => {
    auth.locale = locale;
    const fixture = data();
    Object.assign(fixture.teaching_logs[0], { payable: false, pay_amount: 0, pay_detail: { reasons: ['no-rate'] } });
    const html = render('', true, fixture);
    expect(html).not.toContain('name="date"');
    expect(html).toContain(locale === 'en' ? 'Resolve the unpriced reports before closing this period.' : 'แก้ไขรายงานที่ยังคำนวณค่าแรงไม่ได้ก่อนปิดรอบนี้');
  });
  it.each(['draft', 'submitted', 'approved'])('offers pay course assignment for a %s report and opens the linked report group', status => {
    auth.locale = locale;
    const fixture = data();
    fixture.payouts = [];
    fixture.sessions[0].pay_kind = 'regular'; fixture.teaching_logs[0].status = status;
    if (status === 'approved') fixture.teaching_logs[0].pay_detail = { reasons: ['no-rate'] };
    const html = render('?class=samyan&report=a', true, fixture);
    expect(html).toContain('class="pay-course-open"');
    expect(html).toContain('class="report-group" open=""');
    expect(html).toContain('id="pay-report-a" tabindex="-1"');
  });
  it.each([
    { reasons: ['no-attendance', 'no-rate'], allowed: true },
    { reasons: ['no-rate', 'not-taught'], allowed: true },
    { reasons: ['no-attendance'], allowed: false },
    { reasons: [], allowed: false },
    { reasons: null, allowed: false },
  ])('keeps mixed-report recovery available only while every report is unpriced: $reasons', ({ reasons, allowed }) => {
    auth.locale = locale;
    const fixture = data(); fixture.payouts = []; fixture.sessions[0].pay_kind = 'regular';
    Object.assign(fixture.teaching_logs[0], { payable: false, pay_amount: 0, pay_detail: { reasons: ['no-rate'] } });
    fixture.teaching_logs.push({ ...fixture.teaching_logs[0], id: 'assistant', author_id: 'other', pay_detail: { reasons } });
    const html = render('', true, fixture);
    expect(html.includes('class="pay-course-open"')).toBe(allowed);
    expect(html).not.toContain('name="date"'); // Recovery does not itself reprice or close the period.
  });
  it.each(['locked', 'unknown', 'open', 'another-period'])('checks the teaching period, even with no payout: %s', kind => {
    auth.locale = locale;
    const fixture = data(); fixture.payouts = []; fixture.sessions[0].pay_kind = 'regular';
    fixture.teaching_logs[0].pay_detail = { reasons: ['no-rate'] };
    fixture.pay_periods = kind === 'unknown' ? undefined : [{ start_date: kind === 'another-period' ? '2026-09-16' : '2026-10-01',
      end_date: kind === 'another-period' ? '2026-09-30' : '2026-10-15', locked_at: kind === 'open' ? null : '2026-10-16T00:00:00Z' }];
    expect(render('', true, fixture).includes('class="pay-course-open"')).toBe(['open', 'another-period'].includes(kind));
  });
  it.each(['self-author', 'self-teacher', 'imported', 'cancelled', 'IL', 'priced', 'other-reason', 'paid-author', 'paid-teacher', 'other-priced-report'])('does not offer course assignment for %s', kind => {
    auth.locale = locale;
    const fixture = data(); fixture.sessions[0].pay_kind = 'regular'; fixture.payouts = [];
    fixture.teaching_logs[0].pay_detail = { reasons: ['no-rate'] };
    if (kind === 'self-author') fixture.teaching_logs[0].author_id = 'admin';
    else if (kind === 'self-teacher') fixture.sessions[0].teacher_id = 'admin';
    else if (kind === 'imported') fixture.teaching_logs[0].status = 'imported';
    else if (kind === 'cancelled') fixture.sessions[0].status = 'cancelled';
    else if (kind === 'IL') fixture.sessions[0].pay_kind = 'IL';
    else if (kind === 'priced') fixture.teaching_logs[0].pay_detail = { reasons: [] };
    else if (kind === 'other-reason') fixture.teaching_logs[0].pay_detail = { reasons: ['no-rate', 'no-attendance'] };
    else if (kind === 'other-priced-report') fixture.teaching_logs.push({ ...fixture.teaching_logs[0], id: 'assistant', author_id: 'other', pay_detail: { reasons: [] } });
    else fixture.payouts.push({ id: 'paid', period_start: '2026-10-01', teacher_id: kind === 'paid-author' ? 'a' : 'b' });
    expect(render('', true, fixture)).not.toContain('class="pay-course-open"');
  });
});

it('hides the lock section and anchor when pay locking is switched off', () => {
  const fixture = data(); fixture.ops_settings = [{ pay_locks_enabled: false }];
  const html = render('', true, fixture);
  expect(html).not.toContain('href="#pay-lock"');
  expect(html).not.toContain('id="pay-lock"');
  expect(html).toContain('id="pay-download"');
});

it('keeps the teacher meeting list author-scoped even with admin filter parameters in the URL', () => {
  auth.roles = ['teacher']; auth.session.user.id = 'a';
  const html = render('?teacher=b&branch=Pinklao', false);
  const list = html.match(/<ul class="pay-meetings">([\s\S]*?)<\/ul>/)?.[1] ?? '';
  expect(list.match(/<li /g)).toHaveLength(3);
  expect(list).toContain('100.00'); expect(list).toContain('300.00');
  expect(list).not.toContain('200.00'); expect(html).not.toContain('payroll-download');
});

describe.each(['en', 'th'] as const)('teacher My rates relevance and plain names (%s)', locale => {
  const rateFixture = (): OpsData => {
    const f = data();
    f.classes = [
      { id: 'samyan', name: 'Synthetic Samyan', branch: 'Samyan', teacher_id: 'teacher-me' },
      { id: 'other', name: 'Other Teacher Class', branch: 'Pinklao', teacher_id: 'teacher-other' },
    ];
    f.operational_courses = [
      { id: 'c1', org_id: 'org', name: 'Python Start', kind: 'algonova', status: 'active', restrict_teachers: false, revision: 1, default_pay_kind: 'regular', default_course_levels: ['python-start'] },
      { id: 'c2', org_id: 'org', name: 'Game Design', kind: 'algonova', status: 'active', restrict_teachers: false, revision: 1, default_pay_kind: 'regular', default_course_levels: ['game-design'] },
      { id: 'c-il', org_id: 'org', name: 'Intro', kind: 'algonova', status: 'active', restrict_teachers: false, revision: 1, default_pay_kind: 'IL', default_course_levels: [] },
    ];
    f.class_operational_courses = [
      { org_id: 'org', class_id: 'samyan', course_id: 'c1' },
      { org_id: 'org', class_id: 'other', course_id: 'c2' },
    ];
    f.pay_rates = [
      { id: 'r1', pay_kind: 'regular', course_level: 'python-start', amount: 300, per_minutes: 90, valid_from: '2026-10-01', confirmed_at: '2026-10-01T00:00:00Z' },
      { id: 'r2', pay_kind: 'regular', course_level: 'game-design', amount: 350, per_minutes: 90, valid_from: '2026-10-01', confirmed_at: '2026-10-01T00:00:00Z' },
      { id: 'r3', pay_kind: 'regular', course_level: 'unity-game-design', amount: 450, per_minutes: 90, valid_from: '2026-10-01', confirmed_at: '2026-10-01T00:00:00Z' },
      { id: 'r4', pay_kind: 'IL', course_level: '', amount: 250, per_minutes: 60, valid_from: '2026-10-01', confirmed_at: '2026-10-01T00:00:00Z' },
    ];
    f.sessions = [
      { id: 's1', class_id: 'samyan', teacher_id: 'teacher-me', starts_at: '2026-10-02T03:00:00Z', ends_at: '2026-10-02T04:30:00Z', status: 'scheduled', pay_kind: 'regular', course_levels: ['python-start'] },
    ];
    f.teaching_logs = [];
    return f;
  };

  it('filters rates strictly by relevant assigned class and meeting scope for teachers', () => {
    auth.locale = locale;
    auth.roles = ['teacher'];
    auth.session.user.id = 'teacher-me';
    const html = render('', false, rateFixture());
    const expectedName = locale === 'en' ? coursePayEn.keyNames['python-start'] : coursePayTh.keyNames['python-start'];
    const otherName = locale === 'en' ? coursePayEn.keyNames['game-design'] : coursePayTh.keyNames['game-design'];

    expect(html).toContain(expectedName);
    expect(html).not.toContain(otherName);
    expect(html).not.toContain('python-start');
    expect(html).not.toContain('game-design');
    expect(html).not.toContain('unity-game-design');
  });

  it('keeps dual-role users scoped to own relevant rates when viewing as teacher', () => {
    auth.locale = locale;
    auth.roles = ['admin', 'teacher'];
    auth.session.user.id = 'teacher-me';
    const html = render('', false, rateFixture());
    const otherName = locale === 'en' ? coursePayEn.keyNames['game-design'] : coursePayTh.keyNames['game-design'];

    expect(html).not.toContain(otherName);
    expect(html).not.toContain('unity-game-design');
  });

  it('preserves full raw course_level and admin controls in the admin view', () => {
    auth.locale = locale;
    auth.roles = ['admin'];
    auth.session.user.id = 'admin';
    const f = rateFixture();
    f.pay_rates[0].confirmed_at = null;
    const html = render('', true, f);

    expect(html).toContain('<button type="button">' + (locale === 'en' ? 'Confirm' : 'ยืนยัน'));
    expect(html).toContain('python-start');
    expect(html).toContain('game-design');
    expect(html).toContain('unity-game-design');
  });

  it('shows the empty state message when a teacher has no relevant rates', () => {
    auth.locale = locale;
    auth.roles = ['teacher'];
    auth.session.user.id = 'teacher-empty';
    const copy = locale === 'en' ? payPageEn : payPageTh;
    const html = render('', false, rateFixture());

    expect(html).toContain(copy.noRates);
    expect(html).not.toContain('Python Start');
  });

  it('uses own report authorship, ignores hostile filters, and excludes other-period meeting rates', () => {
    auth.locale = locale; auth.roles = ['admin', 'teacher']; auth.session.user.id = 'teacher-me';
    const f = rateFixture();
    f.classes = []; // No class defaults: only booked inputs can make a rate relevant.
    f.sessions = [
      { ...f.sessions[0], id: 'covered', teacher_id: 'teacher-other', pay_kind: 'IL', course_levels: [] },
      { ...f.sessions[0], id: 'old', starts_at: '2026-09-02T03:00:00Z', course_levels: ['unity-game-design'] },
      { ...f.sessions[0], id: 'other', teacher_id: 'teacher-other', course_levels: ['game-design'] },
    ];
    f.teaching_logs = [{ id: 'cover-report', session_id: 'covered', author_id: 'teacher-me', status: 'submitted' }];
    const html = render('?teacher=teacher-other&branch=Pinklao&class=other', false, f);
    const table = html.slice(html.indexOf('<h2 id="pay-rates">'));
    expect(table).toContain('<td>250</td>');
    for (const amount of [300, 350, 450]) expect(table).not.toContain(`<td>${amount}</td>`);
    expect(table).not.toContain('<button');
  });

  it.each(['IL', 'CUD'])('matches a course-independent %s rate only for an assigned class default', kind => {
    auth.locale = locale; auth.roles = ['teacher']; auth.session.user.id = 'teacher-me';
    const f = rateFixture(); f.sessions = [];
    f.operational_courses![0].default_pay_kind = kind;
    f.operational_courses![0].default_course_levels = [];
    f.pay_rates[3].pay_kind = kind;
    const html = render('', false, f);
    expect(html).toContain('<td>250</td>');
    expect(html).not.toContain('<td>300</td>');
    expect(html).not.toContain('<td>350</td>');
  });

  it('includes cover teaching meeting rates for meetings taught outside own assigned class', () => {
    auth.locale = locale;
    auth.roles = ['teacher'];
    auth.session.user.id = 'teacher-me';
    const f = rateFixture();
    f.sessions.push({
      id: 'cover-session', class_id: 'other', teacher_id: 'teacher-me',
      starts_at: '2026-10-03T03:00:00Z', ends_at: '2026-10-03T04:30:00Z',
      status: 'scheduled', pay_kind: 'regular', course_levels: ['game-design'],
    });
    const html = render('', false, f);
    const coverName = locale === 'en' ? coursePayEn.keyNames['game-design'] : coursePayTh.keyNames['game-design'];
    expect(html).toContain(coverName);
  });
});
