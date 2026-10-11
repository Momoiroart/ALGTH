import { openSignIn } from './sign-in';
import { readFile } from 'node:fs/promises';
import { expect, type Download, type Page, type Route } from '@playwright/test';
import { keysetPage } from './keyset-mock';

// Browser-only synthetic reads. No fixture SQL, service-role client or persisted rows.
// Real demo AuthProvider profile/role reads continue; mocked operation reads do not prove RLS.
type Row = Record<string, any>;
export type PayrollLocale = 'en' | 'th';
export const payrollDemo = {
  org: '11111111-1111-4111-8111-111111111111',
  admin: '00000000-0000-4000-8000-000000000001',
  teacher: '00000000-0000-4000-8000-000000000002',
  pupil: '00000000-0000-4000-8000-000000000004',
};
export const payrollHeaders = [
  'period_start', 'period_end', 'payday', 'teaching_date', 'starts_at', 'ends_at', 'duration_minutes',
  'report_id', 'session_id', 'teacher_id', 'teacher', 'class_id', 'class_code', 'class', 'branch',
  'kind', 'pay_kind', 'course', 'present', 'total', 'english', 'ta', 'session_status', 'payable',
  'amount_thb', 'reasons', 'approved_at',
] as const;
const id = (n: number) => `e1800000-0000-4000-8000-${String(n).padStart(12, '0')}`;
export const payrollPrivateSentinels = ['PUPIL_PRIVATE_SENTINEL', 'PRIVATE_REPORT_NOTE_SENTINEL',
  'PRIVATE_PUPIL_COMMENT_SENTINEL', 'payroll.synthetic@example.test'];

// unrated: by default an approved report unpaid for no attendance and no rate, which is exported with its reasons;
// 'blocking' gives it only the missing rate, which blocks the export until an admin repairs and recalculates it.
export function payrollFixture(options: { mode?: 'populated' | 'empty'; teacherId?: string; adminId?: string; unrated?: 'no-attendance' | 'blocking' } = {}) {
  const teacher = options.teacherId ?? payrollDemo.teacher, admin = options.adminId ?? payrollDemo.admin;
  const ids = { paid: id(1), unrated: id(2), cancelled: id(3), before: id(4), next: id(5),
    submitted: id(6), imported: id(7), classA: id(101), classB: id(102), teacher, admin };
  const sessions = [
    { id: id(201), starts_at: '2026-09-30T17:00:00.000Z', ends_at: '2026-09-30T18:30:00.000Z' },
    { id: id(202), starts_at: '2026-10-15T16:30:00.000Z', ends_at: '2026-10-15T18:00:00.000Z' },
    { id: id(203), starts_at: '2026-10-08T09:00:00.000Z', ends_at: '2026-10-08T10:00:00.000Z', status: 'cancelled' },
    { id: id(204), starts_at: '2026-09-30T16:59:59.000Z', ends_at: '2026-09-30T17:29:59.000Z' },
    { id: id(205), starts_at: '2026-10-15T17:00:00.000Z', ends_at: '2026-10-15T18:00:00.000Z' },
    { id: id(206), starts_at: '2026-10-07T09:00:00.000Z', ends_at: '2026-10-07T10:00:00.000Z' },
    { id: id(207), starts_at: '2026-10-09T09:00:00.000Z', ends_at: '2026-10-09T10:00:00.000Z' },
  ].map((row, index) => ({ org_id: payrollDemo.org, class_id: index === 1 ? ids.classB : ids.classA,
    teacher_id: teacher, status: 'scheduled', kind: 'group', pay_kind: 'regular',
    course_levels: ['basic'], room_id: null, ...row }));
  const logs = [
    { id: ids.paid, payable: true, pay_amount: 125.35, reasons: [], reviewed_at: '2026-11-01T00:00:00.000Z' },
    options.unrated === 'blocking' ? { id: ids.unrated, payable: false, pay_amount: 0, reasons: ['no-rate'] }
      : { id: ids.unrated, payable: false, pay_amount: 0, reasons: ['no-attendance', 'no-rate'], present: 0 },
    { id: ids.cancelled, payable: false, pay_amount: 42, reasons: ['not-taught'] },
    { id: ids.before, payable: true, pay_amount: 333, reasons: [] },
    { id: ids.next, payable: true, pay_amount: 999, reasons: [] },
    { id: ids.submitted, status: 'submitted', payable: true, pay_amount: 777, reasons: [] },
    { id: ids.imported, status: 'imported', payable: true, pay_amount: 888, reasons: [] },
    // H0 decision 13 (GPT a1ca32e1): the old approved log on an 'imported' meeting is gone. sessions.status is only
    // scheduled/cancelled in the database, and the export now blocks such a row instead of skipping it (unit-tested).
  ].map((row, index) => ({ org_id: payrollDemo.org, author_id: teacher, session_id: sessions[index].id,
    status: 'approved', present: 2, total: 3, guests: 0, english: index === 0, is_ta: index === 1,
    lessons: ['SYNTHETIC LESSON'], note: payrollPrivateSentinels[1],
    created_at: '2026-10-20T00:00:00.000Z', submitted_at: '2026-10-20T00:00:00.000Z', updated_at: '2026-10-20T00:00:00.000Z',
    reviewed_at: '2026-10-20T00:00:00.000Z', ...row,
    pay_detail: { reasons: row.reasons, private_note: payrollPrivateSentinels[1] } }));
  const rows: Record<string, Row[]> = Object.fromEntries([
    'classes', 'profiles', 'user_roles', 'class_members', 'student_profiles', 'courses', 'course_versions',
    'lessons', 'modules', 'class_courses', 'class_lesson_access', 'lesson_progress', 'rooms', 'sessions',
    'teaching_logs', 'attendance', 'pay_rates', 'payouts', 'audit_log', 'person_refs', 'ops_settings', 'pay_periods',
    // W1: every operations load also reads the course catalog and its class links.
    'operational_courses', 'class_operational_courses',
  ].map(table => [table, []]));
  rows.classes = [
    { id: ids.classA, org_id: payrollDemo.org, code: 'sy-payroll-qa', name: '+Payroll "Group", ไทย',
      branch: 'Samyan', teacher_id: teacher, status: 'active', learning_platform: 'algonova', weekly_pattern: [], needs_admin_review: false },
    { id: ids.classB, org_id: payrollDemo.org, code: 'pk-payroll-qa', name: 'Payroll QA without a rate',
      branch: 'Pinklao', teacher_id: teacher, status: 'active', learning_platform: 'algonova', weekly_pattern: [], needs_admin_review: false },
  ];
  rows.profiles = [
    { id: teacher, org_id: payrollDemo.org, display_name: '=Payroll "Teacher", ไทย', status: 'active', email: payrollPrivateSentinels[3] },
    { id: admin, org_id: payrollDemo.org, display_name: 'Payroll QA Admin', status: 'active' },
    { id: payrollDemo.pupil, org_id: payrollDemo.org, display_name: payrollPrivateSentinels[0], status: 'active' },
  ];
  rows.user_roles = [{ user_id: teacher, org_id: payrollDemo.org, role: 'teacher' },
    { user_id: admin, org_id: payrollDemo.org, role: 'admin' }];
  rows.sessions = sessions;
  rows.teaching_logs = options.mode === 'empty' ? [] : logs;
  rows.attendance = [{ org_id: payrollDemo.org, log_id: ids.paid, student_id: payrollDemo.pupil,
    present: true, comment: payrollPrivateSentinels[2] }];
  rows.pay_rates = [{ id: id(301), org_id: payrollDemo.org, pay_kind: 'regular', course_level: 'basic',
    amount: 99999.99, per_minutes: 90, valid_from: '2026-01-01', confirmed_at: '2026-01-01T00:00:00Z' }];
  rows.ops_settings = [{ org_id: payrollDemo.org, cutover_at: '2026-10-01T00:00:00+07:00',
    imports_enabled: false, pay_locks_enabled: false, real_data_marker: null }];
  return { rows, ids, expectedHeaders: payrollHeaders,
    expectedPeriod: { start: '2026-10-01', end: '2026-10-15', payday: '2026-10-16' },
    expectedCsvRows: [
      { report_id: ids.paid, session_id: id(201), teaching_date: '2026-10-01', duration_minutes: '90', payable: 'true', amount: 125.35 },
      { report_id: ids.cancelled, session_id: id(203), teaching_date: '2026-10-08', duration_minutes: '60', payable: 'false', amount: 42 },
      { report_id: ids.unrated, session_id: id(202), teaching_date: '2026-10-15', duration_minutes: '90', payable: 'false', amount: 0 },
    ] };
}
export type PayrollFixture = ReturnType<typeof payrollFixture>;

function demoUrl(url: URL) {
  return url.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) && url.port === '54321';
}
function emptyBody(route: Route) {
  try { const body = JSON.parse(route.request().postData() || '{}'); return body !== null &&
    typeof body === 'object' && !Array.isArray(body) && Object.keys(body).length === 0; } catch { return false; }
}
export async function installPayrollReadMocks(page: Page, fixture: PayrollFixture, role: 'admin' | 'teacher' = 'admin') {
  const blockedWrites: string[] = [], blockedReads: string[] = [];
  const refuse = async (route: Route, kind: 'write' | 'read', code: string) => {
    (kind === 'write' ? blockedWrites : blockedReads).push(code);
    await route.fulfill({ status: 403, contentType: 'application/json', body: JSON.stringify({ code: '42501', message: 'Payroll QA blocks this request' }) });
  };
  await page.route('**/auth/v1/**', async route => {
    const request = route.request(), url = new URL(request.url()), method = request.method();
    if (!demoUrl(url)) return refuse(route, 'read', 'non_demo_auth');
    const grant = url.searchParams.get('grant_type');
    if ((method === 'GET' && ['/auth/v1/user', '/auth/v1/settings'].includes(url.pathname)) ||
      (method === 'POST' && url.pathname === '/auth/v1/token' && ['password', 'refresh_token'].includes(grant || ''))) return route.continue();
    return refuse(route, 'write', `${method} ${url.pathname}`);
  });
  await page.route('**/functions/v1/**', route => refuse(route, route.request().method() === 'GET' ? 'read' : 'write', 'edge_function'));
  await page.route('**/storage/v1/**', route => refuse(route, route.request().method() === 'GET' ? 'read' : 'write', 'storage'));
  await page.route('**/graphql/v1/**', route => refuse(route, 'write', 'graphql'));
  await page.route('**/rest/v1/**', async route => {
    const request = route.request(), url = new URL(request.url()), method = request.method();
    if (!demoUrl(url)) return refuse(route, 'read', 'non_demo_rest');
    const rpc = /^\/rest\/v1\/rpc\/([a-z_]+)$/.exec(url.pathname)?.[1];
    if (rpc) {
      if (method !== 'POST' || !emptyBody(route)) return refuse(route, 'write', `rpc ${rpc}`);
      if (rpc === 'get_teaching_context') return route.fulfill({ json: {
        classes: fixture.rows.classes, profiles: fixture.rows.profiles, class_members: fixture.rows.class_members,
      } });
      if (rpc === 'platform_health' || rpc === 'staff_password_pending' || (rpc === 'my_pay_summary' && role === 'teacher')) return route.continue();
      return refuse(route, 'write', `rpc ${rpc}`);
    }
    const table = /^\/rest\/v1\/([a-z_]+)$/.exec(url.pathname)?.[1];
    if (method !== 'GET') return refuse(route, 'write', `${method} ${table || 'rest'}`);
    const authProfile = table === 'profiles' && url.searchParams.get('select') === 'id,org_id,display_name,locale,status,must_change_password' &&
      [fixture.ids.admin, fixture.ids.teacher].some(actor => url.searchParams.get('id') === `eq.${actor}`);
    const authRoles = table === 'user_roles' && url.searchParams.get('select') === 'role,org_id' &&
      [fixture.ids.admin, fixture.ids.teacher].some(actor => url.searchParams.get('user_id') === `eq.${actor}`);
    if (authProfile || authRoles) return route.continue();
    if (!table || !Object.hasOwn(fixture.rows, table)) return refuse(route, 'read', `GET ${table || 'rest'}`);
    await route.fulfill({ status: 200, json: keysetPage(url, fixture.rows[table]) });
  });
  return { blockedWrites, blockedReads,
    assertNoWrites() { expect(blockedWrites, 'No app writes may be attempted in read-only payroll QA').toEqual([]);
      expect(blockedReads, 'Only explicit synthetic operations/narrow demo auth reads are allowed').toEqual([]); },
    setMode(mode: 'populated' | 'empty') { fixture.rows.teaching_logs = mode === 'empty' ? [] : payrollFixture({
      teacherId: fixture.ids.teacher, adminId: fixture.ids.admin }).rows.teaching_logs; },
  };
}

export async function loginPayroll(page: Page, locale: PayrollLocale = 'en', role: 'admin' | 'teacher' = 'admin') {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(`demo.${role}.a@example.test`);
  await page.locator('#login-password').fill('LocalDemo!2026');
  await page.locator('form .auth-primary').click();
  await page.waitForURL(role === 'admin' ? /\/admin$/ : /\/teach$/);
}
export async function setPayrollDates(page: Page, start: string, end: string) {
  await page.locator('#payroll-start').fill(start);
  await page.locator('#payroll-end').fill(end);
}
export function parsePayrollCsv(text: string): string[][] {
  const rows: string[][] = [], row: string[] = [];
  let cell = '', quoted = false;
  const source = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (char === '"') {
      if (quoted && source[i + 1] === '"') { cell += '"'; i++; } else quoted = !quoted;
    } else if (!quoted && char === ',') { row.push(cell); cell = ''; }
    else if (!quoted && (char === '\n' || char === '\r')) {
      if (char === '\r' && source[i + 1] === '\n') i++;
      row.push(cell); rows.push([...row]); row.length = 0; cell = '';
    } else cell += char;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  if (quoted) throw new Error('Unterminated CSV quote');
  return rows;
}
export async function readPayrollDownload(download: Download) {
  const path = await download.path();
  expect(path, 'Browser must create an actual download').not.toBeNull();
  const bytes = await readFile(path!);
  expect([...bytes.subarray(0, 3)], 'CSV must carry its UTF-8 BOM').toEqual([0xef, 0xbb, 0xbf]);
  const text = bytes.toString('utf8'), matrix = parsePayrollCsv(text), headers = matrix[0];
  expect(headers).toEqual([...payrollHeaders]);
  for (const row of matrix.slice(1)) expect(row).toHaveLength(payrollHeaders.length);
  for (const sentinel of payrollPrivateSentinels) expect(text).not.toContain(sentinel);
  const rows = matrix.slice(1).map(values => Object.fromEntries(headers.map((header, index) => [header, values[index]])) as Record<string, string>);
  return { bytes, text, matrix, rows };
}
export async function assertPayrollGeometry(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  const panel = page.locator('.payroll-export');
  expect(await panel.locator('input,button:visible').evaluateAll(elements => elements.every(element => {
    const rect = element.getBoundingClientRect(); return rect.height >= 44 && rect.width >= 44;
  }))).toBe(true);
}
