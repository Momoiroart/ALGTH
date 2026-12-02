import type { BrowserContext } from '@playwright/test';

export type Locale = 'th' | 'en';
export const FIXTURE_BACKEND = 'http://127.0.0.1:54399';
export const WIZARD_ROUTE = '/admin/classes#class-setup';
export const COURSE = { th: 'HKICO Python (คอร์สทดสอบ)', en: 'HKICO Python (demo fixture)' };
export const CAMPUS = 'Samyan';
export const RATE = { amount: 600, per_minutes: 90 };
const id = (n: number) => `ca550000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const ORG = id(1), ADMIN = id(2), TEACHERS = [id(3), id(4)], COURSE_ID = id(5), SOLD_ID = id(6);
type Row = Record<string, unknown>;

/** Real app on loopback, but all data responses below are browser-local fixtures. Nothing reaches a DB. */
export async function mockClassWizard(context: BrowserContext, appOrigin: string, locale: Locale, unlinked = false) {
  const linkWrites: unknown[] = [];
  const denied: string[] = [], reads: string[] = [];
  const user = {
    id: ADMIN, aud: 'authenticated', role: 'authenticated', email: 'demo.admin.a@example.test',
    created_at: '2026-01-01T00:00:00Z', app_metadata: { provider: 'email' }, user_metadata: {}, factors: [],
  };
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
  // An unsigned placeholder for SDK parsing. Auth, role, and MFA responses never leave Playwright.
  const session = {
    access_token: `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ sub: ADMIN, aud: 'authenticated', role: 'authenticated', aal: 'aal1', exp, amr: [] })}.fixture-only`,
    refresh_token: 'class-wizard-review-fixture-only', user, token_type: 'bearer', expires_in: 3600, expires_at: exp,
  };
  await context.addInitScript(({ locale, origin, session }) => {
    if (location.origin !== origin) return;
    localStorage.setItem('algorithmics.language', locale);
    localStorage.setItem(`algorithmics:admin-workspace:v3:${session.user.id}`, 'on');
    localStorage.setItem('sb-127-auth-token', JSON.stringify(session));
  }, { locale, origin: appOrigin, session });

  const tables: Record<string, Row[]> = {
    profiles: [
      { id: ADMIN, org_id: ORG, display_name: 'Demo Admin', locale, status: 'active', must_change_password: false },
      ...TEACHERS.map((teacher, i) => ({ id: teacher, org_id: ORG, display_name: `Demo Teacher ${i + 1}`, status: 'active' })),
    ],
    user_roles: [{ org_id: ORG, user_id: ADMIN, role: 'admin' }, ...TEACHERS.map(user_id => ({ org_id: ORG, user_id, role: 'teacher' }))],
    classes: [{ id: id(7), org_id: ORG, name: 'Demo Class', branch: CAMPUS, status: 'active', teacher_id: TEACHERS[0], platform: 'ours' }],
    rooms: [{ id: id(8), org_id: ORG, name: 'Demo Room', branch: CAMPUS, active: true }],
    courses: [{ id: COURSE_ID, slug: 'hkico-python', title: COURSE, published: true }],
    lessons: [{ id: id(9), course_id: COURSE_ID }, { id: id(10), course_id: COURSE_ID }],
    operational_courses: [{
      id: SOLD_ID, org_id: ORG, name: 'Demo Sold Python', kind: 'local', status: 'active', revision: 1,
      lesson_course_id: unlinked ? null : COURSE_ID, restrict_teachers: true, default_pay_kind: 'regular', default_course_levels: ['python-start'],
    }],
    operational_course_teachers: TEACHERS.map(teacher_id => ({ org_id: ORG, course_id: SOLD_ID, teacher_id })),
    pay_rates: [{ id: id(11), org_id: ORG, pay_kind: 'regular', course_level: 'python-start', ...RATE,
      valid_from: '2026-01-01', confirmed_at: '2026-01-01T00:00:00Z' }],
    class_members: [], student_profiles: [], course_versions: [], modules: [], class_courses: [], class_operational_courses: [],
    class_lesson_access: [], lesson_progress: [], sessions: [], teaching_logs: [], attendance: [], payouts: [], audit_log: [],
    person_refs: [], ops_settings: [], pay_periods: [],
  };
  // These specific read RPCs use POST in the app. No write RPC, auth mutation or edge function is allowed.
  const readRpcs: Record<string, unknown> = {
    platform_health: { service: 'algorithmics-thailand', status: 'ok', phase: 0 },
    my_fee_access: { finance: false, can_correct: false },
    class_meeting_dates: [], staff_password_pending: [], get_calendar_sessions: [],
  };
  await context.routeWebSocket('**/*', socket => {
    // Permit Vite's own local HMR socket, never Realtime or another network peer.
    const url = new URL(socket.url());
    if (`${url.protocol === 'wss:' ? 'https:' : 'http:'}//${url.host}` === appOrigin && !url.pathname.startsWith('/realtime/')) socket.connectToServer();
    else { denied.push(`WS ${url.origin}${url.pathname}`); socket.close(); }
  });
  await context.route('**/*', async route => {
    const request = route.request(), url = new URL(request.url()), method = request.method();
    const api = /^\/(?:auth|rest|functions|storage|realtime)\/v1(?:\/|$)/.test(url.pathname);
    const label = `${method} ${url.origin}${url.pathname}`;
    const reject = () => { denied.push(label); return route.abort('blockedbyclient'); };
    if (!api && url.origin === appOrigin && method === 'GET' && !['fetch', 'xhr'].includes(request.resourceType())) {
      const response = await route.fetch({ maxRedirects: 0 });
      if (response.status() >= 300 && response.status() < 400 && response.status() !== 304) return reject();
      return route.fulfill({ response });
    }
    if (!api || url.origin !== FIXTURE_BACKEND) return reject();
    const cors = {
      'access-control-allow-origin': appOrigin,
      'access-control-allow-headers': request.headers()['access-control-request-headers'] ?? 'authorization,apikey,content-type,x-client-info',
      'access-control-allow-methods': 'GET, POST, OPTIONS',
    };
    const send = (json: unknown) => route.fulfill({ status: 200, headers: cors, json });
    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (method === 'GET' && url.pathname === '/auth/v1/user') { reads.push(label); return send(user); }
    const rpc = /^\/rest\/v1\/rpc\/(\w+)$/.exec(url.pathname)?.[1];
    if (method === 'POST' && rpc && Object.hasOwn(readRpcs, rpc)) { reads.push(label); return send(readRpcs[rpc]); }
    if (method === 'POST' && rpc === 'set_operational_course_lesson' && unlinked) {
      const args = request.postDataJSON();
      linkWrites.push(args);
      const sold = tables.operational_courses[0];
      if (args.p_course !== SOLD_ID || args.p_lesson_course !== COURSE_ID || args.p_revision !== 1 || sold.lesson_course_id !== null) return reject();
      Object.assign(sold, { lesson_course_id: COURSE_ID, revision: 2 });
      return send(sold);
    }
    const table = /^\/rest\/v1\/(\w+)$/.exec(url.pathname)?.[1];
    if (method === 'GET' && table && Object.hasOwn(tables, table)) {
      const result = fixturePage(tables[table], url.searchParams);
      if (!result) return reject();
      reads.push(label);
      return send(request.headers().accept?.includes('vnd.pgrst.object') ? result[0] ?? null : result);
    }
    return reject();
  });
  return { denied, reads, linkWrites };
}

/** Keyset fixture for this screen's reads, not a general PostgREST parser. Nonempty pages get followed to exhaustion. */
function fixturePage(rows: Row[], params: URLSearchParams): Row[] | undefined {
  const order = (params.get('order') ?? '').split(',').filter(Boolean).map(field => field.split('.'));
  const limit = Number(params.get('limit') ?? 500);
  if (!Number.isSafeInteger(limit) || limit < 1) return undefined;
  const filtered = rows.filter(row => [...params].every(([key, condition]) => {
    if (condition.startsWith('eq.')) return String(row[key]) === condition.slice(3);
    if (condition.startsWith('in.(')) return condition.slice(4, -1).split(',').includes(String(row[key]));
    if (condition.startsWith('gte.')) return String(row[key] ?? '') >= condition.slice(4);
    return true;
  })).sort((a, b) => {
    for (const [column, direction] of order) {
      const left = String(a[column]), right = String(b[column]);
      if (left !== right) return (left < right ? -1 : 1) * (direction === 'desc' ? -1 : 1);
    }
    return 0;
  });
  const cursor = params.get('or');
  const after = cursor ? filtered.findIndex(row => cursor === `(${order.map(([column], i) => {
    const clauses = order.slice(0, i).map(([previous]) => `${previous}.eq."${row[previous]}"`);
    clauses.push(`${column}.gt."${row[column]}"`);
    return clauses.length === 1 ? clauses[0] : `and(${clauses.join(',')})`;
  }).join(',')})`) : -1;
  if (cursor && after === -1) return undefined;
  return filtered.slice(after + 1, after + 1 + limit);
}
