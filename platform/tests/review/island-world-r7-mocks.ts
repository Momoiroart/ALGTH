import { readFileSync } from 'node:fs';
import type { BrowserContext } from '@playwright/test';

export const USER = 'a7770000-0000-4000-8000-000000000001';
const ORG = 'a7770000-0000-4000-8000-000000000002';
export const MODULE5 = 'e1000000-0000-4000-8000-000000000005';
export const MEADOW = 'f1300000-0000-4000-8000-000025600001';
export const TRAIN = 'f1300000-0000-4000-8000-000025640002';
type MapRow = { id: string; slug: string; kind: string; module_id: string; content_version: string };
export const reads = JSON.parse(readFileSync(new URL('./fixtures/posn-p3-3d-student-reads.json', import.meta.url), 'utf8')) as {
  get_my_course_map: MapRow[]; modules: { id: string }[];
} & Record<string, unknown>;
export const SCOPE = 'Real production UI; ALL auth, profile, course reads and lesson writes are browser-mocked using local synthetic data. No backend request is allowed through. Not account, RLS, persistence, hosted or physical-device acceptance.';

/** Fail closed: even an unrecognised API request is answered here, never continued to the local/shared backend. */
export async function mockIslandWorld(context: BrowserContext, locale: 'en' | 'th') {
  const requests: string[] = [], unexpected: string[] = [];
  const user = { id: USER, aud: 'authenticated', role: 'authenticated', email: 'demo.student.ready@students.algorithmics.invalid', app_metadata: { provider: 'email', providers: ['email'] }, user_metadata: {}, created_at: '2026-10-12T00:00:00Z' };
  const exp = Math.floor(Date.now() / 1000) + 86400;
  const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
  // This is only syntactically a JWT for auth-js parsing. It is never signed, trusted or transmitted to a backend.
  const session = { access_token: `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ sub: USER, aud: 'authenticated', role: 'authenticated', exp })}.review-only`, refresh_token: 'synthetic-review-only', token_type: 'bearer', expires_in: 86400, expires_at: exp, user };
  await context.addInitScript(({ locale, user }) => {
    localStorage.setItem('algorithmics.language', locale);
    localStorage.setItem('posn.gardenTour.v1', '1');
    for (const scope of ['posn-loops', 'posn-arrays-strings', 'trace', 'home', '/learn/courses']) localStorage.setItem(`algth.tour.v1:${encodeURIComponent(user)}:${encodeURIComponent(scope)}`, '1');
  }, { locale, user: USER });
  await context.route('**/*', async route => {
    const request = route.request(); const url = new URL(request.url());
    if (!/\/(auth|rest|functions|storage)\/v1(?:\/|$)/.test(url.pathname)) return route.continue();
    const name = `${request.method()} ${url.pathname}`; requests.push(name);
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization,apikey,content-type,x-client-info,prefer', 'access-control-allow-methods': 'GET,POST,PATCH,DELETE,OPTIONS' };
    const send = (json: unknown) => route.fulfill({ status: 200, headers, contentType: 'application/json', body: JSON.stringify(json) });
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (url.pathname === '/auth/v1/token') return send(session);
    if (url.pathname === '/auth/v1/user') return send(user);
    if (url.pathname === '/auth/v1/logout') return route.fulfill({ status: 204 });
    const rpc = url.pathname.match(/^\/rest\/v1\/rpc\/(\w+)$/)?.[1];
    if (rpc === 'platform_health') return send({ service: 'algorithmics-thailand', status: 'ok', phase: 0 });
    if (rpc === 'get_my_course_map') return send(reads.get_my_course_map);
    if (rpc && ['save_lesson_draft', 'save_notebook', 'record_learning_time', 'use_lesson_hint', 'record_prediction', 'start_lesson_retry'].includes(rpc)) return send(null);
    if (rpc === 'record_lesson_run') return send({ attempts: 1 });
    const table = url.pathname.match(/^\/rest\/v1\/(\w+)$/)?.[1];
    if (request.method() === 'GET' && table) {
      let rows: unknown[] | undefined;
      if (table === 'profiles') rows = [{ id: USER, org_id: ORG, display_name: 'Demo Explorer', locale, status: 'active', must_change_password: false }];
      else if (table === 'user_roles') rows = [{ role: 'student', org_id: ORG }];
      else if (table === 'student_profiles') rows = [{ user_id: USER, org_id: ORG, username: 'demo.student.ready', must_change_password: false, onboarding_complete: true, avatar: {}, theme_color: '#8b5cf6', theme_mode: 'light', world_name: 'Demo Meadow' }];
      else if (table === 'lessons') {
        const id = url.searchParams.get('id')?.replace(/^eq\./, '');
        rows = reads.get_my_course_map.filter(row => row.id === id).map(({ id, slug, kind, content_version }) => ({ id, slug, kind, content_version }));
      } else if (['courses', 'modules', 'classes', 'class_courses'].includes(table)) rows = reads[table] as unknown[];
      else if (['lesson_progress', 'predictions', 'notebook_entries', 'xp_ledger', 'student_achievements', 'achievements', 'compliments', 'inventory', 'items', 'world_placements'].includes(table)) rows = [];
      if (rows) return send(request.headers().accept?.includes('vnd.pgrst.object') ? rows[0] ?? null : rows);
    }
    unexpected.push(name);
    return route.fulfill({ status: 501, json: { error: 'Unmodelled review API request; blocked without reaching backend.' } });
  });
  return { requests, unexpected };
}
