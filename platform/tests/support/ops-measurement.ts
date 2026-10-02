import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstat, readdir, realpath } from 'node:fs/promises';
import { basename, dirname, isAbsolute, join, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import type { BrowserContext, Request, Route } from '@playwright/test';
import { payrollDemo, payrollFixture } from './payroll-export';

// Instrumentation only: actual reads are forwarded unchanged, with redirect following disabled.
// Auth sign-in/refresh bookkeeping is real; no operations-data or learning writes are allowed.
// No response values, credentials, tokens, request headers/URLs or storage state enter the report.
export type MeasureRole = 'admin' | 'teacher';
export type MeasureProject = 'desktop' | 'phone';
export type FixtureClasses = 0 | 500 | 501 | 1000;
const refusalCategories = ['admin-context-rpc', 'rpc-role', 'rpc-shape', 'unknown-rpc', 'rest-shape',
  'auth-shape', 'other-origin', 'redirect', 'unexpected-path'] as const;
type RefusalCategory = typeof refusalCategories[number];
export type MeasurementDiagnostics = { forbiddenAttempts: number; routePromises: number; measuredRequests: number;
  collectorPending: number; internalFailures: number; pageErrors: number; refusals: Record<RefusalCategory, number> };
export type Descriptor = { kind: 'table' | 'rpc'; key: string; offset: number; limit: number };
type Counts = { requests: number; rows: number; decodedBodyBytes: number; httpErrors: number;
  failedRequests: number; sumRequestDurationMs: number };
export type Aggregate = Counts & { elapsedMs: number; pending: 0;
  statusCounts: { status: number; count: number }[];
  tableCounts: (Counts & { kind: 'table' | 'rpc'; key: string })[] };
type Collector = { begin(value: Descriptor): number;
  complete(id: number, value: { status: number; decodedBodyBytes: number; rows: number; durationMs: number }): void;
  fail(id: number, value?: { durationMs: number }): void; pending(): number; close(value: { elapsedMs: number }): Aggregate };
export type Sample = Aggregate & { role: MeasureRole; mode: 'actual-local-small-readonly' | 'browser-fixture-readonly';
  project: MeasureProject; viewport: { width: number; height: number }; sample: 1 | 2;
  phase: 'cold-classes' | 'warm-navigation'; fixtureClasses: FixtureClasses | null;
  classCount: number; resultCount: number; forbiddenAttempts: 0 };
export type Report = { schema: 1; measuredAt: string; source: { commit: string; webTree: string };
  build: { origin: typeof APP_ORIGIN; assets: { path: string; sha256: string; bytes: number }[] }; samples: Sample[] };
type Tools = { OPERATION_TABLES: readonly string[]; classifyOperation(value: { url: string; method: string }): Descriptor | null;
  measurePayload(value: Buffer, status: number): { decodedBodyBytes: number; rows: number };
  createCollector(): Collector; validateMeasurementReport(value: unknown): Report;
  writeMeasurementReport(value: { reviewRoot: string; pack: string; report: Report }): Promise<unknown> };

export const APP_ORIGIN = 'http://127.0.0.1:5175';
export const EXPECTED_WEB_TREE = '63687becba9fb8f8ae865912bc5bc64c6e43b3b9';
const operationTables = [
  'classes', 'profiles', 'user_roles', 'class_members', 'student_profiles', 'courses', 'course_versions',
  'lessons', 'modules', 'class_courses', 'class_lesson_access', 'lesson_progress', 'rooms', 'sessions',
  'teaching_logs', 'attendance', 'pay_rates', 'payouts', 'audit_log', 'person_refs', 'ops_settings',
] as const;
const EXPECTED_ASSETS = [
  { path: '/assets/index-CWfpH5Ld.js', sha256: 'f51fac75c95ff64ac44b91c54de292d1a9497365fc883c79f515682f1a063167', bytes: 778395 },
  { path: '/assets/index-Bh_tLKaI.css', sha256: 'd674587165d059da5b165bd83eff18cc6c7958db9c14e4b260df1429a2735c24', bytes: 120418 },
] as const;
const platform = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const fixedFailure = () => new Error('Read-only operations measurement refused or incomplete');
export async function measurementTools(): Promise<Tools> {
  const location = new URL('../../scripts/measure/ops-measurement.mjs', import.meta.url).href;
  return await import(location) as Tools;
}
export async function assertLocalDemo() {
  const location = new URL('../../scripts/demo-target.mjs', import.meta.url).href;
  const guard = await import(location) as { assertDemoTarget(value: { apiUrl: string }): void };
  // Existing guard performs its own local-target/private-data checks without printing configuration.
  guard.assertDemoTarget({ apiUrl: 'http://127.0.0.1:54321' });
}
const samePath = (a: string, b: string) => process.platform === 'win32'
  ? resolve(a).toLowerCase() === resolve(b).toLowerCase() : resolve(a) === resolve(b);
async function ordinaryDirectory(path: string) {
  const chain: string[] = [];
  for (let current = resolve(path);; current = dirname(current)) {
    chain.push(current); if (dirname(current) === current) break;
  }
  for (const current of chain.reverse()) {
    const stat = await lstat(current);
    if (!stat.isDirectory() || stat.isSymbolicLink() || !samePath(await realpath(current), current)) throw fixedFailure();
  }
}
export async function measurementIdentity() {
  const git = (args: string[]) => execFileSync('git', args, { cwd: platform, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  const commit = git(['rev-parse', 'HEAD']), webTree = git(['rev-parse', 'HEAD:platform/apps/web']);
  if (!/^[a-f0-9]{40}$/.test(commit) || webTree !== EXPECTED_WEB_TREE) throw fixedFailure();
  // Runtime HEAD includes the reviewed harness commit; the fixed web tree identifies the product baseline.
  const common = git(['rev-parse', '--git-common-dir']);
  const reviewRoot = join(dirname(resolve(platform, common)), 'review');
  const output = process.env.OPS_MEASURE_DIR;
  if (!output || !isAbsolute(output) || !samePath(dirname(output), reviewRoot)) throw fixedFailure();
  const pack = basename(output), date = /^(\d{4}-\d{2}-\d{2})_(\d{2})(\d{2})_ops-measurement$/.exec(pack);
  if (!date || Number(date[2]) > 23 || Number(date[3]) > 59 ||
      new Date(`${date[1]}T00:00:00.000Z`).toISOString().slice(0, 10) !== date[1]) throw fixedFailure();
  await ordinaryDirectory(reviewRoot);
  try { await lstat(output); await ordinaryDirectory(output); if ((await readdir(output)).length) throw fixedFailure(); }
  catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw fixedFailure(); }
  try { await lstat(join(output, 'measurement.json')); throw fixedFailure(); }
  catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw fixedFailure(); }
  const assets = [];
  for (const expected of EXPECTED_ASSETS) {
    const response = await fetch(`${APP_ORIGIN}${expected.path}`, { method: 'GET', redirect: 'error' });
    if (response.status !== 200) throw fixedFailure();
    const bytes = Buffer.from(await response.arrayBuffer());
    const sha256 = createHash('sha256').update(bytes).digest('hex');
    if (bytes.length !== expected.bytes || sha256 !== expected.sha256) throw fixedFailure();
    assets.push({ path: expected.path, sha256, bytes: bytes.length });
  }
  return { source: { commit, webTree }, build: { origin: APP_ORIGIN as typeof APP_ORIGIN, assets }, reviewRoot, pack };
}

function fixtureRows(count: FixtureClasses) {
  const fixture = payrollFixture({ mode: 'empty' });
  const rows = Object.fromEntries(Object.keys(fixture.rows).map(table => [table, []])) as typeof fixture.rows;
  // Shape shared with the reviewed payroll fixture; no pupils, contacts, pay amounts or report notes.
  rows.profiles = [{ id: payrollDemo.admin, org_id: payrollDemo.org, display_name: 'QA Admin', status: 'active' },
    { id: payrollDemo.teacher, org_id: payrollDemo.org, display_name: 'QA Teacher', status: 'active' }];
  rows.user_roles = fixture.rows.user_roles;
  rows.ops_settings = fixture.rows.ops_settings;
  rows.classes = Array.from({ length: count }, (_, index) => ({ ...fixture.rows.classes[0],
    id: `e1900000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
    code: `qa-measure-${String(index + 1).padStart(6, '0')}`, name: 'Synthetic measurement class',
    branch: ['Samyan', 'Pinklao', 'Ekkamai', 'Online'][index % 4] }));
  return rows;
}

const cursorQuote = (value: unknown) => `"${String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
const cursorExpression = (row: Record<string, unknown>, columns: string[]) => `(${columns.map((column, index) => {
  const parts = columns.slice(0, index).map(previous => `${previous}.eq.${cursorQuote(row[previous])}`);
  parts.push(`${column}.gt.${cursorQuote(row[column])}`);
  return parts.length === 1 ? parts[0] : `and(${parts.join(',')})`;
}).join(',')})`;
function orderedColumns(url: URL) {
  return (url.searchParams.get('order') ?? 'id.asc').split(',').map(part => {
    const match = /^([a-z_][a-z0-9_]*)\.(asc|desc)$/.exec(part);
    if (!match) throw fixedFailure();
    return { column: match[1], ascending: match[2] === 'asc' };
  });
}
/** Accept the production reader's exact lexicographic shape, not arbitrary PostgREST expressions. */
function validCursor(url: URL): boolean {
  const cursor = url.searchParams.get('or');
  if (cursor === null) return true;
  if (!cursor || cursor.length > 8192 || (url.searchParams.get('offset') ?? '0') !== '0') return false;
  try {
    const order = orderedColumns(url), columns = order.map(key => key.column);
    if (order.some(key => !key.ascending) || new Set(columns).size !== columns.length) return false;
    const values: Record<string, string> = {};
    for (const match of cursor.matchAll(/([a-z_][a-z0-9_]*)\.gt\."((?:[^"\\]|\\.)*)"/g)) {
      if (Object.hasOwn(values, match[1])) return false;
      values[match[1]] = match[2].replace(/\\([\\"])/g, '$1');
    }
    return Object.keys(values).length === columns.length && columns.every(column => Object.hasOwn(values, column))
      && cursorExpression(values, columns) === cursor;
  } catch { return false; }
}

/** Only fictional in-memory rows; never forwards a request or persists cursor values. */
export function measurementFixturePage(rows: Record<string, unknown>[], url: URL) {
  if (!validCursor(url)) throw fixedFailure();
  const order = orderedColumns(url), columns = order.map(key => key.column);
  const sorted = [...rows].sort((a, b) => {
    for (const { column, ascending } of order) {
      if (a[column] === b[column]) continue;
      const left = a[column], right = b[column];
      const less = typeof left === 'number' && typeof right === 'number' ? left < right : String(left) < String(right);
      return (less ? -1 : 1) * (ascending ? 1 : -1);
    }
    return 0;
  });
  let start = Number(url.searchParams.get('offset') ?? 0);
  const limit = Number(url.searchParams.get('limit') ?? 500), cursor = url.searchParams.get('or');
  if (!Number.isSafeInteger(start) || start < 0 || !Number.isSafeInteger(limit) || limit < 1) throw fixedFailure();
  if (cursor !== null) {
    const found = sorted.findIndex(row => cursorExpression(row, columns) === cursor);
    if (found < 0) throw fixedFailure();
    start = found + 1;
  }
  return { start, rows: sorted.slice(start, start + limit) };
}
function objectBody(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value) &&
    [Object.prototype, null].includes(Object.getPrototypeOf(value)) ? value as Record<string, unknown> : null;
}
function requestBody(request: Request): unknown {
  try { return JSON.parse(request.postData() ?? 'null') as unknown; } catch { return null; }
}
const exactKeys = (body: Record<string, unknown>, keys: string[]) =>
  Object.keys(body).length === keys.length && keys.every(key => Object.hasOwn(body, key));
const oneQuery = (url: URL, values: Record<string, string>) =>
  [...url.searchParams.keys()].length === Object.keys(values).length &&
  Object.entries(values).every(([key, value]) => url.searchParams.getAll(key).length === 1 && url.searchParams.get(key) === value);

export type RequestDecision = 'app-read' | 'auth-token' | 'auth-read' | 'readonly-rpc' | 'own-auth-row' | 'operation-table';
export type ReadRequest = { url: string; method: string; role: MeasureRole; body?: unknown; redirected?: boolean;
  authenticated?: boolean; knownRefreshTokens?: ReadonlySet<string> };
/** Pure allowlist. authenticated/knownRefreshTokens come only from this context's selected public actor sign-in. */
export function allowedMeasurementRequest(value: ReadRequest): RequestDecision | null {
  if (!['admin', 'teacher'].includes(value.role) || value.redirected) return null;
  let url: URL; try { url = new URL(value.url); } catch { return null; }
  const method = value.method, role = value.role, actor = payrollDemo[role], body = objectBody(value.body);
  if (url.username || url.password || url.hash) return null;
  if (['GET', 'HEAD'].includes(method) && value.body !== undefined && value.body !== null) return null;
  if (url.origin === APP_ORIGIN && ['GET', 'HEAD'].includes(method)) return 'app-read';
  if (url.protocol !== 'http:' || !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) || url.port !== '54321') return null;
  if (url.pathname === '/auth/v1/token' && method === 'POST' && body) {
    const keys = Object.hasOwn(body, 'gotrue_meta_security') ? ['email', 'password', 'gotrue_meta_security'] : ['email', 'password'];
    const meta = body.gotrue_meta_security;
    const emptyMeta = meta === undefined || (objectBody(meta) !== null && Object.keys(meta as object).length === 0);
    const password = oneQuery(url, { grant_type: 'password' }) && exactKeys(body, keys) &&
      body.email === `demo.${role}.a@example.test` && body.password === 'LocalDemo!2026' && emptyMeta;
    const refresh = oneQuery(url, { grant_type: 'refresh_token' }) && exactKeys(body, ['refresh_token']) &&
      typeof body.refresh_token === 'string' && Boolean(value.knownRefreshTokens?.has(body.refresh_token));
    return password || refresh ? 'auth-token' : null;
  }
  if (method === 'GET' && !url.search && (url.pathname === '/auth/v1/settings' ||
      (url.pathname === '/auth/v1/user' && value.authenticated))) return 'auth-read';
  const rpc = /^\/rest\/v1\/rpc\/([a-z_]+)$/.exec(url.pathname)?.[1];
  if (rpc && method === 'POST' && !url.search && body && exactKeys(body, [])) {
    // A selected admin can also hold the teacher role; loadOpsData then reads this same historical context.
    return rpc === 'platform_health' || (value.authenticated && (rpc === 'get_teaching_context' ||
      (rpc === 'staff_password_pending' && role === 'admin') || (rpc === 'my_pay_summary' && role === 'teacher'))) ? 'readonly-rpc' : null;
  }
  const table = /^\/rest\/v1\/([a-z_]+)$/.exec(url.pathname)?.[1];
  if (!value.authenticated || method !== 'GET' || !table || !(operationTables as readonly string[]).includes(table)) return null;
  const profile = table === 'profiles' && ['id,org_id,display_name,locale,status,must_change_password', 'id,org_id,display_name,locale,status']
    .some(select => oneQuery(url, { select, id: `eq.${actor}` }));
  const roles = table === 'user_roles' && oneQuery(url, { select: 'role,org_id', user_id: `eq.${actor}` });
  if (profile || roles) return 'own-auth-row';
  if (url.searchParams.get('select') !== '*' || [...url.searchParams.keys()].some(key => !['select', 'order', 'offset', 'limit', 'or'].includes(key)) ||
      [...new Set(url.searchParams.keys())].some(key => url.searchParams.getAll(key).length !== 1)) return null;
  if (!validCursor(url)) return null;
  for (const key of ['offset', 'limit']) {
    const parameter = url.searchParams.get(key);
    if (parameter !== null && (!/^(0|[1-9][0-9]*)$/.test(parameter) || !Number.isSafeInteger(Number(parameter)) ||
        (key === 'limit' && Number(parameter) === 0))) return null;
  }
  return 'operation-table';
}

/** Fixed diagnostic categories only; never serialize the input or expand the request allowlist. */
function refusalCategory(value: ReadRequest): RefusalCategory {
  if (value.redirected) return 'redirect';
  let url: URL; try { url = new URL(value.url); } catch { return 'other-origin'; }
  const localApi = url.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) && url.port === '54321';
  if (url.origin !== APP_ORIGIN && !localApi) return 'other-origin';
  if (url.pathname.startsWith('/auth/')) return 'auth-shape';
  const rpc = /^\/rest\/v1\/rpc\/([a-z_]+)$/.exec(url.pathname)?.[1];
  if (rpc) {
    if (!['platform_health', 'staff_password_pending', 'get_teaching_context', 'my_pay_summary'].includes(rpc)) return 'unknown-rpc';
    const body = objectBody(value.body), validShape = value.method === 'POST' && !url.search && body && exactKeys(body, []);
    if (!validShape || !value.authenticated || url.username || url.password || url.hash) return 'rpc-shape';
    if (rpc === 'get_teaching_context' && value.role === 'admin') return 'admin-context-rpc';
    return 'rpc-role';
  }
  return url.pathname.startsWith('/rest/') ? 'rest-shape' : 'unexpected-path';
}

export function emptyMeasurementDiagnostics(): MeasurementDiagnostics {
  return { forbiddenAttempts: 0, routePromises: 0, measuredRequests: 0, collectorPending: 0,
    internalFailures: 0, pageErrors: 0, refusals: Object.fromEntries(refusalCategories.map(key => [key, 0])) as Record<RefusalCategory, number> };
}

/** All browser traffic is guarded, including during sign-in. Bodies are drained before a phase closes. */
export async function installMeasurement(context: BrowserContext, tools: Tools, role: MeasureRole, count: FixtureClasses | null) {
  const actor = payrollDemo[role], email = `demo.${role}.a@example.test`;
  const accessTokens = new Set<string>(), refreshTokens = new Set<string>();
  const rows = count === null ? null : fixtureRows(count);
  let forbiddenAttempts = 0, internalFailures = 0, pageErrors = 0, active: Collector | null = null;
  let phaseStarted = 0, phaseCompleted = 0, lastActivity = performance.now();
  const pending = new Set<Promise<void>>(), measured = new Map<Request, { collector: Collector; id: number; started: number }>();
  const assetPaths = new Set<string>();
  const refusals = emptyMeasurementDiagnostics().refusals;
  const touch = () => { lastActivity = performance.now(); };
  const keep = (promise: Promise<void>) => {
    pending.add(promise); void promise.catch(() => { internalFailures++; }).finally(() => { pending.delete(promise); touch(); });
  };
  context.on('page', page => { page.on('pageerror', () => { pageErrors++; }); });
  context.on('request', request => {
    touch(); const descriptor = tools.classifyOperation({ url: request.url(), method: request.method() });
    if (active && descriptor) measured.set(request, { collector: active, id: active.begin(descriptor), started: performance.now() });
  });
  context.on('requestfinished', request => {
    const item = measured.get(request); if (!item) { touch(); return; }
    measured.delete(request);
    keep((async () => {
      try {
        const response = await request.response(); if (!response) throw fixedFailure();
        const value = tools.measurePayload(await response.body(), response.status());
        item.collector.complete(item.id, { status: response.status(), ...value, durationMs: performance.now() - item.started });
      } catch { item.collector.fail(item.id, { durationMs: performance.now() - item.started }); internalFailures++; }
      phaseCompleted = performance.now();
    })());
  });
  context.on('requestfailed', request => {
    const item = measured.get(request); if (item) {
      measured.delete(request); item.collector.fail(item.id, { durationMs: performance.now() - item.started });
      phaseCompleted = performance.now();
    }
    touch(); // Never retain or print request.failure() or its URL.
  });
  const refuse = async (route: Route, category: RefusalCategory) => {
    forbiddenAttempts++; refusals[category]++; await route.abort('blockedbyclient');
  };
  const forward = async (route: Route, authToken = false) => {
    // A transport failure is counted by requestfailed, including optional reads whose UI recovers.
    const response = await route.fetch({ maxRedirects: 0, timeout: 30_000 }).catch(() => null);
    if (!response) { await route.abort('failed'); return; }
    if (response.status() >= 300 && response.status() < 400) { await refuse(route, 'redirect'); return; }
    if (authToken && response.ok()) {
      const data = await response.json() as { user?: { id?: unknown; email?: unknown }; access_token?: unknown; refresh_token?: unknown };
      if (data.user?.id !== actor || data.user.email !== email || typeof data.access_token !== 'string' ||
          typeof data.refresh_token !== 'string' || !data.access_token || !data.refresh_token) { await refuse(route, 'auth-shape'); return; }
      accessTokens.add(data.access_token); refreshTokens.add(data.refresh_token);
    }
    await route.fulfill({ response });
  };
  await context.route('**/*', route => {
    const task = (async () => {
      const request = route.request(), url = new URL(request.url()), method = request.method();
      const bearer = request.headers().authorization?.replace(/^Bearer /, '') ?? '';
      const readRequest = { url: request.url(), method, role, body: requestBody(request),
        redirected: Boolean(request.redirectedFrom()), authenticated: accessTokens.has(bearer), knownRefreshTokens: refreshTokens };
      const decision = allowedMeasurementRequest(readRequest);
      if (!decision) { await refuse(route, refusalCategory(readRequest)); return; }
      if (decision === 'app-read') {
        if (url.pathname.startsWith('/assets/')) assetPaths.add(url.pathname);
        await forward(route); return;
      }
      if (rows && decision === 'readonly-rpc' && url.pathname === '/rest/v1/rpc/get_teaching_context') {
        // Real selected-actor roles may include teacher. Do not merge retained historical rows into a browser fixture.
        await route.fulfill({ status: 200, json: { classes: [], profiles: [], class_members: [] } }); return;
      }
      if (decision !== 'operation-table') { await forward(route, decision === 'auth-token'); return; }
      const descriptor = tools.classifyOperation({ url: request.url(), method });
      const table = descriptor?.key;
      if (!descriptor || descriptor.kind !== 'table' || !table || !tools.OPERATION_TABLES.includes(table)) { await refuse(route, 'rest-shape'); return; }
      if (rows) await route.fulfill({ status: 200, json: measurementFixturePage(rows[table], url).rows });
      else await forward(route);
    })().catch(async () => { internalFailures++; await route.abort('failed').catch(() => undefined); });
    keep(task); return task;
  });
  async function drain() {
    const until = performance.now() + 30_000;
    while (pending.size || measured.size || performance.now() - lastActivity < 150) {
      if (performance.now() > until) throw fixedFailure();
      await new Promise(resolveWait => setTimeout(resolveWait, 25));
    }
    if (forbiddenAttempts || internalFailures || pageErrors) throw fixedFailure();
  }
  return {
    async begin() { await drain(); if (active) throw fixedFailure(); active = tools.createCollector(); phaseStarted = performance.now(); phaseCompleted = phaseStarted; },
    async close(uiReadyAt: number) {
      await drain(); if (!active || active.pending()) throw fixedFailure();
      const result = active.close({ elapsedMs: Math.max(uiReadyAt, phaseCompleted) - phaseStarted }); active = null;
      return result;
    },
    drain,
    diagnostics(): MeasurementDiagnostics {
      return { forbiddenAttempts, routePromises: pending.size, measuredRequests: measured.size,
        collectorPending: active?.pending() ?? 0, internalFailures, pageErrors, refusals: { ...refusals } };
    },
    assertSafeBuild() { if (forbiddenAttempts || internalFailures || pageErrors || !EXPECTED_ASSETS.every(asset => assetPaths.has(asset.path))) throw fixedFailure(); },
  };
}
