import { afterEach, describe, expect, it } from 'vitest';
import { link, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { classifyOperation, createCollector, measurePayload, sanitizeMeasurementReport, summary,
  validateMeasurementReport, writeMeasurementReport } from './ops-measurement.mjs';
import { loadOpsData, runAction } from '../../apps/web/src/features/operations/useOps.ts';
import { readAllRows } from '../../apps/web/src/features/operations/pagedRead.ts';
import { opsEn } from '../../apps/web/src/i18n/ops.en.ts';
import { allowedMeasurementRequest, measurementFixturePage } from '../../tests/support/ops-measurement.ts';

const canary = 'PRIVATE-CANARY-name-note-token'; // Wholly fictional, never a real record.
const base = 'http://127.0.0.1:54321/rest/v1/';
const descriptor = (table = 'classes', search = 'select=*') => classifyOperation({ url: `${base}${table}?${search}`, method: 'GET' });
const encoded = value => Buffer.from(JSON.stringify(value), 'utf8');
const pack = '2026-10-01_1305_ops-measurement';
const temporary = [];
afterEach(async () => {
  for (const directory of temporary.splice(0)) {
    // Check the final absolute target before recursive cleanup on Windows; native fs only, never a shell.
    const target = resolve(directory);
    if (dirname(target) !== resolve(tmpdir()) || !/^ops-measurement-test-[A-Za-z0-9]+$/.test(basename(target)))
      throw new Error('Unsafe measurement test cleanup');
    await rm(target, { recursive: true, force: true });
  }
});
async function tempReview() {
  const directory = await mkdtemp(join(tmpdir(), 'ops-measurement-test-'));
  temporary.push(directory);
  const reviewRoot = join(directory, 'review');
  await mkdir(reviewRoot);
  return { directory, reviewRoot };
}
function validReport() {
  const collector = createCollector(), id = collector.begin(descriptor());
  collector.complete(id, { status: 200, ...measurePayload(encoded([{ id: canary, note: canary }]), 200), durationMs: 2.5 });
  return { schema: 1, measuredAt: '2026-10-01T06:05:00.000Z', source: { commit: 'a'.repeat(40), webTree: 'b'.repeat(40) },
    build: { origin: 'http://127.0.0.1:5175', assets: [
      { path: '/assets/index-CWfpH5Ld.js', sha256: 'c'.repeat(64), bytes: 500 },
      { path: '/assets/index-Bh_tLKaI.css', sha256: 'd'.repeat(64), bytes: 100 },
    ] }, samples: [{ role: 'admin', mode: 'actual-local-small-readonly', project: 'desktop',
      viewport: { width: 1440, height: 900 }, sample: 1, phase: 'cold-classes', fixtureClasses: null,
      classCount: 4, resultCount: 4, forbiddenAttempts: 0, ...collector.close({ elapsedMs: 20 }) }] };
}

describe('operation classification and payload privacy', () => {
  it('keeps only a fixed label and numeric page metadata even when the URL contains fictional private values', () => {
    const value = descriptor('classes', `select=*&offset=500&limit=500&name=eq.${canary}&order=id.asc`);
    expect(value).toEqual({ kind: 'table', key: 'classes', offset: 500, limit: 500 });
    expect(JSON.stringify(value)).not.toContain(canary);
    expect(descriptor('audit_log')).toEqual({ kind: 'table', key: 'audit_log', offset: 0, limit: 200 });
    expect(descriptor('pay_periods', `select=*&order=org_id.asc,start_date.asc&org_id=eq.${canary}`))
      .toEqual({ kind: 'table', key: 'pay_periods', offset: 0, limit: 500 });
    expect(classifyOperation({ url: `${base}rpc/get_teaching_context`, method: 'POST' })).toEqual({ kind: 'rpc', key: 'get_teaching_context', offset: 0, limit: 0 });
    expect(classifyOperation({ url: `${base}rpc/my_pay_summary`, method: 'POST' })).toEqual({ kind: 'rpc', key: 'my_pay_summary', offset: 0, limit: 0 });
  });
  it('excludes real AuthProvider shapes and auxiliary RPCs instead of counting them as loadOpsData', () => {
    for (const url of [
      `${base}profiles?select=id,org_id,display_name,locale,status,must_change_password&id=eq.${canary}`,
      `${base}profiles?select=id,org_id,display_name,locale,status`,
      `${base}user_roles?select=role,org_id&user_id=eq.${canary}`,
      `${base}student_profiles?select=user_id,username,avatar`,
      'http://127.0.0.1:54321/auth/v1/token?grant_type=password',
    ]) expect(classifyOperation({ url, method: 'GET' })).toBeNull();
    for (const key of ['platform_health', 'staff_password_pending', 'submit_teaching_log'])
      expect(classifyOperation({ url: `${base}rpc/${key}`, method: 'POST' })).toBeNull();
  });
  it('rejects remote/credentialed targets, writes and malformed or duplicated page parameters', () => {
    for (const url of ['https://example.test/rest/v1/classes?select=*', 'http://127.0.0.1:54322/rest/v1/classes?select=*',
      `http://user:${canary}@127.0.0.1:54321/rest/v1/classes?select=*`, `${base}classes?select=*&offset=-1`,
      `${base}classes?select=*&limit=0`, `${base}classes?select=*&offset=1.5`, `${base}classes?select=*&limit=500&limit=500`,
      `${base}classes?select=*&select=*`, `${base}classes?select=*&offset=9007199254740992`, `${base}unknown?select=*`])
      expect(classifyOperation({ url, method: 'GET' })).toBeNull();
    for (const table of ['classes', 'pay_periods']) for (const method of ['POST', 'PATCH', 'DELETE', 'HEAD'])
      expect(classifyOperation({ url: `${base}${table}?select=*`, method })).toBeNull();
  });
  it('counts decoded UTF-8 bytes and rows without returning body values or confusing characters with bytes', () => {
    const bytes = encoded([{ id: canary, note: 'ภาษาไทย 🤖' }, { note: canary }]);
    const result = measurePayload(bytes, 200);
    expect(result).toEqual({ decodedBodyBytes: bytes.length, rows: 2 });
    expect(bytes.length).toBeGreaterThan(bytes.toString('utf8').length);
    expect(JSON.stringify(result)).not.toContain(canary);
    expect(measurePayload(encoded({ classes: [{ note: canary }], profiles: [{ id: canary }], class_members: [{ id: 1 }, { id: 2 }] }), 200).rows).toBe(4);
    expect(measurePayload(encoded(null), 200).rows).toBe(0);
    const pay = encoded({ estimated: 0, teaching_count: 0, private_note: canary });
    expect(measurePayload(pay, 200)).toEqual({ decodedBodyBytes: pay.length, rows: 1 });
    expect(JSON.stringify(measurePayload(pay, 200))).not.toContain(canary);
  });
  it('keeps error-byte cost explicit and refuses malformed successful payloads with fixed private-free errors', () => {
    const bytes = Buffer.from(canary, 'utf8');
    expect(measurePayload(bytes, 503)).toEqual({ decodedBodyBytes: bytes.length, rows: 0 });
    expect(() => measurePayload(bytes, 200)).toThrow('Invalid successful operation payload');
    expect(() => measurePayload(encoded(canary), 200)).toThrow('Invalid successful operation payload');
    expect(() => measurePayload(bytes, 0)).toThrow('Invalid operations measurement');
  });
});

describe('collector lifecycle and honest timings', () => {
  it('cannot finalize outstanding work, cannot finish a request twice and never retains descriptor extras', () => {
    const collector = createCollector(), id = collector.begin(descriptor());
    expect(collector.pending()).toBe(1);
    expect(() => collector.close({ elapsedMs: 10 })).toThrow('have not drained');
    expect(() => collector.begin({ ...descriptor(), privateBody: canary })).toThrow('Invalid operations measurement');
    collector.complete(id, { status: 200, decodedBodyBytes: 2, rows: 0, durationMs: 2 });
    expect(collector.pending()).toBe(0);
    expect(() => collector.fail(id)).toThrow('Unknown operations measurement request');
    const result = collector.close({ elapsedMs: 9 });
    expect(result.requests).toBe(1);
    expect(result.pending).toBe(0);
    expect(JSON.stringify(result)).not.toContain(canary);
    expect(() => collector.begin(descriptor())).toThrow('already closed');
  });
  it('distinguishes HTTP failures, network failures, decoded bytes, summed request durations and page elapsed time', () => {
    const collector = createCollector(), first = collector.begin(descriptor()), second = collector.begin(descriptor()), third = collector.begin(descriptor('profiles'));
    collector.complete(first, { status: 200, decodedBodyBytes: 12, rows: 1, durationMs: 12.5 });
    collector.complete(second, { status: 503, decodedBodyBytes: 20, rows: 0, durationMs: 8 });
    collector.fail(third, { durationMs: 3 });
    const value = collector.close({ elapsedMs: 15 });
    expect(value).toMatchObject({ requests: 3, rows: 1, decodedBodyBytes: 32, httpErrors: 1, failedRequests: 1,
      sumRequestDurationMs: 23.5, elapsedMs: 15, pending: 0 });
    expect(value.statusCounts).toEqual([{ status: 0, count: 1 }, { status: 200, count: 1 }, { status: 503, count: 1 }]);
    expect(value.tableCounts.find(row => row.key === 'classes')).toMatchObject({ requests: 2, httpErrors: 1, failedRequests: 0 });
    expect(() => {
      const bad = createCollector(), id = bad.begin(descriptor());
      bad.complete(id, { status: 503, decodedBodyBytes: 4, rows: 1, durationMs: 1 });
    }).toThrow('Invalid operations measurement');
  });
  it('summarizes a small sequential sample honestly without mutation, percentiles or invented empty results', () => {
    const values = [12, 2, 6, 4];
    expect(summary(values)).toEqual({ count: 4, min: 2, median: 5, max: 12 });
    expect(values).toEqual([12, 2, 6, 4]);
    expect(summary([6, 2, 4])).toEqual({ count: 3, min: 2, median: 4, max: 6 });
    expect(summary([])).toEqual({ count: 0, min: null, median: null, max: null });
    for (const values of [[NaN], [Infinity], [-1], [canary], Array(1)]) expect(() => summary(values)).toThrow('Invalid operations measurement');
  });
});

describe('actual browser guard pure allowlist', () => {
  const allow = overrides => allowedMeasurementRequest({ url: `${base}classes?select=*`, method: 'GET',
    role: 'admin', authenticated: true, ...overrides });
  const tokenUrl = 'http://127.0.0.1:54321/auth/v1/token?grant_type=password';
  const password = role => ({ email: `demo.${role}.a@example.test`, password: 'LocalDemo!2026' });
  it('permits the built app reads and the precise authenticated local operation table shape', () => {
    expect(allow({ url: 'http://127.0.0.1:5175/admin/classes', authenticated: false })).toBe('app-read');
    expect(allow({ url: 'http://127.0.0.1:5175/assets/index-CWfpH5Ld.js', method: 'HEAD' })).toBe('app-read');
    expect(allow({ url: `${base}classes?select=*&order=id.asc&offset=500&limit=500` })).toBe('operation-table');
    expect(allow({ authenticated: false })).toBeNull();
    expect(allow({ body: { note: canary } })).toBeNull();
  });
  it('rejects remote targets, credentialed URLs, redirects and every operation/learning/Edge/storage/GraphQL write', () => {
    for (const url of ['https://example.test/rest/v1/classes?select=*', 'http://127.0.0.1:54322/rest/v1/classes?select=*',
      `http://user:${canary}@127.0.0.1:54321/rest/v1/classes?select=*`, `${base}classes?select=*#${canary}`])
      expect(allow({ url })).toBeNull();
    expect(allow({ redirected: true })).toBeNull();
    for (const url of [`${base}classes?select=*`, `${base}lesson_progress?select=*`, 'http://127.0.0.1:54321/functions/v1/create-students',
      'http://127.0.0.1:54321/storage/v1/object/worlds', 'http://127.0.0.1:54321/graphql/v1'])
      for (const method of ['POST', 'PATCH', 'DELETE']) expect(allow({ url, method, body: { note: canary } })).toBeNull();
    for (const prefix of ['functions/v1', 'storage/v1', 'graphql/v1'])
      expect(allow({ url: `http://127.0.0.1:54321/${prefix}` })).toBeNull();
  });
  it('permits password exchange only for the selected public synthetic actor and exact credential/body shape', () => {
    for (const role of ['admin', 'teacher']) {
      expect(allow({ url: tokenUrl, method: 'POST', role, body: password(role), authenticated: false })).toBe('auth-token');
      expect(allow({ url: tokenUrl, method: 'POST', role, body: { ...password(role), gotrue_meta_security: {} } })).toBe('auth-token');
      for (const body of [{ ...password(role), email: `demo.${role === 'admin' ? 'teacher' : 'admin'}.a@example.test` },
        { ...password(role), password: canary }, { ...password(role), arbitrary: canary },
        { ...password(role), gotrue_meta_security: { captcha_token: canary } }, [password(role)], JSON.stringify(password(role)), null])
        expect(allow({ url: tokenUrl, method: 'POST', role, body })).toBeNull();
    }
    expect(allow({ url: `${tokenUrl}&grant_type=password`, method: 'POST', body: password('admin') })).toBeNull();
  });
  it('permits refresh only for a previously observed selected-actor token, without a broad token endpoint allowance', () => {
    const known = new Set(['synthetic-observed-refresh']), url = 'http://127.0.0.1:54321/auth/v1/token?grant_type=refresh_token';
    expect(allow({ url, method: 'POST', body: { refresh_token: 'synthetic-observed-refresh' }, knownRefreshTokens: known })).toBe('auth-token');
    expect(allow({ url, method: 'POST', body: { refresh_token: canary }, knownRefreshTokens: known })).toBeNull();
    expect(allow({ url, method: 'POST', body: { refresh_token: 'synthetic-observed-refresh', email: canary }, knownRefreshTokens: known })).toBeNull();
    expect(allow({ url, method: 'POST', body: { refresh_token: 'synthetic-observed-refresh' } })).toBeNull();
    expect(allow({ url: 'http://127.0.0.1:54321/auth/v1/logout', method: 'POST', body: {} })).toBeNull();
  });
  it('permits only the role-specific named readonly RPC with an exact empty body', () => {
    for (const [key, role, authenticated] of [['platform_health', 'admin', false], ['staff_password_pending', 'admin', true],
      ['get_teaching_context', 'teacher', true], ['my_pay_summary', 'teacher', true]])
      expect(allow({ url: `${base}rpc/${key}`, method: 'POST', role, authenticated, body: {} })).toBe('readonly-rpc');
    for (const overrides of [{ role: 'admin' }, { authenticated: false }, { body: { teacher: canary } }, { body: [] }, { method: 'GET' }])
      expect(allow({ url: `${base}rpc/my_pay_summary`, method: 'POST', role: 'teacher', body: {}, ...overrides })).toBeNull();
    for (const url of [`${base}rpc/submit_teaching_log`, `${base}rpc/get_teaching_context?select=*`, `${base}rpc/approve_teaching_log`])
      expect(allow({ url, method: 'POST', role: 'teacher', body: {} })).toBeNull();
  });
  it('permits narrow AuthProvider reads for the selected actor only, with no extra or duplicated filters', () => {
    const admin = '00000000-0000-4000-8000-000000000001', teacher = '00000000-0000-4000-8000-000000000002';
    const profile = id => `${base}profiles?select=id,org_id,display_name,locale,status,must_change_password&id=eq.${id}`;
    expect(allow({ url: profile(admin) })).toBe('own-auth-row');
    expect(allow({ url: profile(teacher), role: 'teacher' })).toBe('own-auth-row');
    expect(allow({ url: profile(teacher) })).toBeNull();
    expect(allow({ url: `${profile(admin)}&id=eq.${admin}` })).toBeNull();
    expect(allow({ url: `${profile(admin)}&offset=0` })).toBeNull();
    expect(allow({ url: `${base}user_roles?select=role,org_id&user_id=eq.${admin}` })).toBe('own-auth-row');
    expect(allow({ url: `${base}user_roles?select=role,org_id&user_id=eq.${teacher}` })).toBeNull();
    expect(allow({ url: 'http://127.0.0.1:54321/auth/v1/settings', authenticated: false })).toBe('auth-read');
    expect(allow({ url: 'http://127.0.0.1:54321/auth/v1/user', authenticated: false })).toBeNull();
    expect(allow({ url: 'http://127.0.0.1:54321/auth/v1/user' })).toBe('auth-read');
  });
  it('rejects malformed page queries or unrelated filters rather than silently measuring an unapproved read', () => {
    for (const suffix of ['select=*&offset=-1', 'select=*&limit=0', 'select=*&offset=0.5', 'select=*&offset=9007199254740992',
      'select=*&select=*', 'select=*&limit=500&limit=500', `select=*&name=eq.${canary}`])
      expect(allow({ url: `${base}classes?${suffix}` })).toBeNull();
    expect(allow({ url: `${base}unknown_table?select=*` })).toBeNull();
    expect(allow({ role: 'student' })).toBeNull();
  });
});

describe('strict public report and fresh-file output', () => {
  it('reconstructs a safe report and rejects raw fields, identities and inconsistent totals at every nested level', () => {
    const report = validReport(), safe = sanitizeMeasurementReport(report);
    expect(validateMeasurementReport(report)).toEqual(safe);
    expect(safe).not.toBe(report);
    expect(safe.samples[0]).not.toBe(report.samples[0]);
    expect(JSON.stringify(safe)).not.toContain(canary);
    const corruptions = [
      value => { value.privateRows = [{ note: canary }]; },
      value => { value.source.privateIdentifier = canary; },
      value => { value.samples[0].rawError = canary; },
      value => { value.samples[0].tableCounts[0].body = canary; },
      value => { value.samples[0].role = canary; },
      value => { value.samples[0].requests++; },
      value => { value.samples[0].rows++; },
      value => { value.samples[0].pending = 1; },
      value => { value.samples[0].forbiddenAttempts = 1; },
      value => { value.samples[0].elapsedMs = NaN; },
      value => { value.build.assets[1] = { ...value.build.assets[0] }; },
      value => { value.build.assets = Array(2); },
      value => { value.samples = Array(1); },
      value => { value.samples[0].tableCounts.privateRows = canary; },
      value => { value.measuredAt = '2026-02-30T00:00:00.000Z'; },
      value => { value.source.commit = 'a'.repeat(39); },
    ];
    for (const mutate of corruptions) { const value = structuredClone(report); mutate(value); expect(() => sanitizeMeasurementReport(value)).toThrow('Invalid operations measurement'); }
  });
  it('requires mode/fixture/viewport parity and rejects duplicate sample or status identities', () => {
    for (const mutate of [value => { value.samples[0].fixtureClasses = 500; }, value => { value.samples[0].viewport.width = 375; },
      value => { value.samples.push(structuredClone(value.samples[0])); }, value => { value.samples[0].statusCounts.push({ status: 200, count: 1 }); },
      value => { value.samples[0].httpErrors = 1; }, value => { value.samples[0].resultCount = 5; }]) {
      const report = validReport(); mutate(report); expect(() => sanitizeMeasurementReport(report)).toThrow('Invalid operations measurement');
    }
    const fixture = validReport(); fixture.samples[0].mode = 'browser-fixture-readonly'; fixture.samples[0].fixtureClasses = 501;
    expect(validateMeasurementReport(fixture).samples[0].fixtureClasses).toBe(501);
  });
  it('writes only a fresh fixed measurement.json and never overwrites it', async () => {
    const { reviewRoot } = await tempReview(), report = validReport();
    await mkdir(join(reviewRoot, pack)); // A caller may pre-create an empty topic directory, but nothing else.
    const result = await writeMeasurementReport({ reviewRoot, pack, report });
    const text = await readFile(join(reviewRoot, pack, 'measurement.json'), 'utf8');
    expect(result).toEqual({ file: 'measurement.json', bytes: Buffer.byteLength(text, 'utf8') });
    expect(JSON.parse(text)).toEqual(sanitizeMeasurementReport(report));
    expect(text).not.toContain(canary);
    await expect(writeMeasurementReport({ reviewRoot, pack, report })).rejects.toThrow('already exists');
    expect(await readFile(join(reviewRoot, pack, 'measurement.json'), 'utf8')).toBe(text);
    expect(await readdir(join(reviewRoot, pack))).toEqual(['measurement.json']);
  });
  it('does not append a new report to an existing delivered pack with other artifacts', async () => {
    const { reviewRoot } = await tempReview();
    await mkdir(join(reviewRoot, pack)); await writeFile(join(reviewRoot, pack, 'index.html'), 'old synthetic pack', 'utf8');
    await expect(writeMeasurementReport({ reviewRoot, pack, report: validReport() })).rejects.toThrow('must be fresh');
    expect(await readdir(join(reviewRoot, pack))).toEqual(['index.html']);
    expect(await readFile(join(reviewRoot, pack, 'index.html'), 'utf8')).toBe('old synthetic pack');
  });
  it('validates report and pack before creating anything and refuses loose output roots', async () => {
    const { directory, reviewRoot } = await tempReview();
    const bad = validReport(); bad.privateBody = canary;
    await expect(writeMeasurementReport({ reviewRoot, pack, report: bad })).rejects.toThrow('Invalid operations measurement');
    for (const badPack of ['../escape', '2026-02-30_1305_ops-measurement', '2026-10-01_2460_ops-measurement', `${pack}/extra`])
      await expect(writeMeasurementReport({ reviewRoot, pack: badPack, report: validReport() })).rejects.toThrow('Invalid operations measurement');
    await expect(writeMeasurementReport({ reviewRoot: directory, pack, report: validReport() })).rejects.toThrow('Invalid operations measurement');
    expect(await readdir(reviewRoot)).toEqual([]);
  });
  it('refuses a redirected ancestor or pack and preserves the destination', async () => {
    const { directory, reviewRoot } = await tempReview(), target = join(directory, 'target');
    await mkdir(target); await mkdir(join(target, 'review'));
    const kind = process.platform === 'win32' ? 'junction' : 'dir';
    const alias = join(directory, 'alias'); await symlink(target, alias, kind);
    await expect(writeMeasurementReport({ reviewRoot: join(alias, 'review'), pack, report: validReport() })).rejects.toThrow('must be ordinary');
    await symlink(target, join(reviewRoot, pack), kind);
    await expect(writeMeasurementReport({ reviewRoot, pack, report: validReport() })).rejects.toThrow('must be ordinary');
    expect(await readdir(target)).toEqual(['review']);
  });
  it('refuses an existing hard-linked leaf without modifying either link', async () => {
    const { directory, reviewRoot } = await tempReview(), original = join(directory, 'original.json');
    await writeFile(original, 'untouched synthetic sentinel', 'utf8');
    await mkdir(join(reviewRoot, pack)); await link(original, join(reviewRoot, pack, 'measurement.json'));
    await expect(writeMeasurementReport({ reviewRoot, pack, report: validReport() })).rejects.toThrow('already exists');
    expect(await readFile(original, 'utf8')).toBe('untouched synthetic sentinel');
  });
});

// In-memory PostgREST stand-in. These tests call actual production exports; no SQL, HTTP or app write exists.
function fakeBackend({ tables = {}, failure = () => null, context = { classes: [], profiles: [], class_members: [] } } = {}) {
  const collector = createCollector(), requests = [];
  const finish = (key, payload, error, from = 0, limit = 500, kind = 'table') => {
    const id = collector.begin({ kind, key, offset: kind === 'rpc' ? 0 : from, limit: kind === 'rpc' ? 0 : limit });
    const responseStatus = error?.status ?? (error ? 403 : 200);
    collector.complete(id, { status: responseStatus, ...measurePayload(encoded(error ? { code: error.code, message: canary } : payload), responseStatus), durationMs: 1 });
    requests.push({ kind, key, from, limit });
    return { data: error ? null : payload, error: error ? { code: error.code, message: canary } : null };
  };
  const client = {
    from(key) {
      let from = 0, limit = 500, cursor = null;
      const orders = [];
      const query = {
        select: () => query,
        order: (column, { ascending = true } = {}) => { orders.push(`${column}.${ascending ? 'asc' : 'desc'}`); return query; },
        or: filter => { cursor = `(${filter})`; return query; },
        range: (start, end) => { from = start; limit = end - start + 1; return query; },
        limit: count => { limit = count; return query; },
        then(resolvePage, reject) {
          const url = new URL(`${base}${key}`);
          url.searchParams.set('order', orders.join(',') || 'id.asc');
          url.searchParams.set('offset', String(from)); url.searchParams.set('limit', String(Math.min(1000, limit)));
          if (cursor) url.searchParams.set('or', cursor);
          const page = measurementFixturePage(tables[key] ?? [], url);
          const result = finish(key, page.rows, failure(key, page.start), page.start, limit);
          return Promise.resolve(result).then(resolvePage, reject);
        },
      };
      return query;
    },
    rpc: async key => finish(key, context, failure(key, 0), 0, 0, 'rpc'),
  };
  return { client, collector, requests };
}

describe('actual exported operations reads with wholly fictional clients', () => {
  it.each([[['admin'], 24], [['teacher'], 21], [['admin', 'teacher'], 25]])('counts the complete production load for roles %j', async (roles, expected) => {
    const fake = fakeBackend();
    await loadOpsData(fake.client, roles);
    const measured = fake.collector.close({ elapsedMs: 40 });
    expect(measured.requests).toBe(expected);
    expect(measured.httpErrors).toBe(0);
    expect(measured.failedRequests).toBe(0);
    expect(fake.requests.filter(row => row.kind === 'rpc').map(row => row.key)).toEqual(roles.includes('teacher') ? ['get_teaching_context'] : []);
    expect(fake.requests.some(row => row.key === 'person_refs')).toBe(roles.includes('admin'));
    expect(fake.requests.some(row => row.key === 'pay_periods')).toBe(roles.includes('admin'));
    expect(fake.requests.filter(row => ['operational_courses', 'class_operational_courses', 'operational_course_teachers'].includes(row.key)).map(row => row.key).sort())
      .toEqual(['class_operational_courses', 'operational_courses']);
  });
  it('counts populated pay-period pages without retaining their values in the public report', async () => {
    const periods = ['2026-09-01', '2026-09-16'].map(start_date => ({
      org_id: 'e1900000-0000-4000-8000-000000000001', start_date, locked_at: '2026-10-01T00:00:00Z', note: canary,
    }));
    const fake = fakeBackend({ tables: { pay_periods: periods } });
    expect((await loadOpsData(fake.client, ['admin'])).pay_periods).toEqual(periods);
    const measured = fake.collector.close({ elapsedMs: 40 });
    expect(measured.requests).toBe(25); // Includes the terminal empty pay-period page.
    expect(measured.tableCounts.find(row => row.key === 'pay_periods')).toMatchObject({
      requests: 2, rows: 2, decodedBodyBytes: encoded(periods).length + encoded([]).length, httpErrors: 0,
    });
    const report = validReport(); Object.assign(report.samples[0], measured);
    expect(validateMeasurementReport(report)).toEqual(sanitizeMeasurementReport(report));
    expect(JSON.stringify(sanitizeMeasurementReport(report))).not.toContain(canary);
  });
  it.each(['operational_courses', 'class_operational_courses'])('counts every %s page and omits its fictional values from the report', async table => {
    const rows = Array.from({ length: 501 }, (_, index) => {
      const id = `e1900000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`;
      return table === 'operational_courses' ? { id, name: canary } : { org_id: 'e1900000-0000-4000-8000-000000000001', class_id: id, course_id: id };
    });
    expect(descriptor(table)).toEqual({ kind: 'table', key: table, offset: 0, limit: 500 });
    const fake = fakeBackend({ tables: { [table]: rows } });
    const data = await loadOpsData(fake.client, ['admin']);
    expect(data[table]).toEqual(rows);
    const measured = fake.collector.close({ elapsedMs: 50 });
    expect(measured.requests).toBe(26);
    expect(measured.tableCounts.find(row => row.key === table)).toMatchObject({ requests: 3, rows: 501 });
    expect(fake.requests.filter(row => row.key === table).map(row => row.from)).toEqual([0, 500, 501]);
    expect(JSON.stringify(measured)).not.toContain(canary);
  });
  it('records a failed required pay-period read while the production loader refuses partial admin data', async () => {
    const fake = fakeBackend({ failure: key => key === 'pay_periods' ? { code: '42501', status: 403 } : null });
    await expect(loadOpsData(fake.client, ['admin'])).rejects.toThrow('load');
    const measured = fake.collector.close({ elapsedMs: 40 });
    expect(measured).toMatchObject({ requests: 24, httpErrors: 1, failedRequests: 0, pending: 0 });
    expect(measured.tableCounts.find(row => row.key === 'pay_periods')).toMatchObject({ requests: 1, rows: 0, httpErrors: 1 });
    expect(JSON.stringify(measured)).not.toContain(canary);
  });
  it.each([0, 499, 500, 501, 1000])('counts exact terminal-page behaviour for %i classes through real loadOpsData/readAllRows', async length => {
    const rows = Array.from({ length }, (_, id) => ({ id: `e1900000-0000-4000-8000-${String(id + 1).padStart(12, '0')}`, note: canary }));
    const fake = fakeBackend({ tables: { classes: rows } });
    const data = await loadOpsData(fake.client, ['admin']);
    expect(data.classes).toEqual(rows);
    const expectedPages = Math.ceil(length / 500) + 1;
    expect(fake.requests.filter(row => row.key === 'classes').map(row => row.from)).toEqual(
      [...Array.from({ length: expectedPages - 1 }, (_, i) => i * 500), length]);
    const measured = fake.collector.close({ elapsedMs: 50 });
    expect(measured.requests).toBe(23 + expectedPages);
    expect(measured.tableCounts.find(row => row.key === 'classes')).toMatchObject({ requests: expectedPages, rows: length });
    expect(JSON.stringify(measured)).not.toContain(canary);
  });
  it('skips audit for teachers, uses audit200 for admins without paging it, and preserves teacher context deduplication', async () => {
    const current = { id: 'e1900000-0000-4000-8000-000000000001' }, historical = { id: 'e1900000-0000-4000-8000-000000000002' };
    const fake = fakeBackend({ tables: { classes: [current], audit_log: Array.from({ length: 250 }, (_, id) => ({ id })) },
      context: { classes: [current, historical], profiles: [], class_members: [] } });
    const data = await loadOpsData(fake.client, ['teacher']);
    expect(data.audit_log).toEqual([]);
    expect(data.classes).toEqual([current, historical]);
    expect(fake.requests.filter(row => row.key === 'audit_log')).toEqual([]);
    expect(fake.collector.close({ elapsedMs: 50 }).requests).toBe(22);
    const admin = fakeBackend({ tables: { audit_log: Array.from({ length: 250 }, (_, id) => ({ id })) } });
    expect((await loadOpsData(admin.client, ['admin'])).audit_log).toHaveLength(200);
    expect(admin.requests.filter(row => row.key === 'audit_log')).toEqual([{ kind: 'table', key: 'audit_log', from: 0, limit: 200 }]);
  });
  it('does not hide optional-admin read errors which the production loader intentionally catches', async () => {
    const fake = fakeBackend({ failure: key => key === 'person_refs' ? { code: 'PGRST205', status: 404 } : key === 'ops_settings' ? { code: '42501', status: 403 } : null });
    const data = await loadOpsData(fake.client, ['admin']);
    expect(data.person_refs).toEqual([]);
    expect(data.ops_settings).toBeNull();
    const measured = fake.collector.close({ elapsedMs: 50 });
    expect(measured).toMatchObject({ requests: 24, httpErrors: 2, pending: 0 });
    expect(measured.tableCounts.find(row => row.key === 'person_refs').httpErrors).toBe(1);
    expect(measured.tableCounts.find(row => row.key === 'ops_settings').httpErrors).toBe(1);
  });
  it('refuses partial data after a later real readAllRows page fails', async () => {
    const rows = Array.from({ length: 500 }, (_, id) => ({ id: `e1900000-0000-4000-8000-${String(id + 1).padStart(12, '0')}`, note: canary }));
    const fake = fakeBackend({ tables: { classes: rows }, failure: (key, from) => key === 'classes' && from > 0 ? { code: '42501' } : null });
    await expect(readAllRows(() => fake.client.from('classes').select('*'), [{ column: 'id', kind: 'uuid' }])).rejects.toThrow('load');
    expect(fake.requests.filter(row => row.key === 'classes').map(row => row.from)).toEqual([0, 500]);
  });
  it('proves one fake successful action triggers another complete production load, with no network write', async () => {
    const fake = fakeBackend(), busy = [], messages = [];
    await loadOpsData(fake.client, ['admin']);
    let fakeActions = 0;
    const result = await runAction(async () => { fakeActions++; return { error: null }; },
      { setBusy: value => busy.push(value), setMessage: value => messages.push(value),
        refetch: () => loadOpsData(fake.client, ['admin']), copy: opsEn }, 'Synthetic saved');
    expect(result).toBe(true);
    expect(fakeActions).toBe(1);
    expect(busy).toEqual([true, false]);
    expect(messages).toEqual(['', 'Synthetic saved']);
    expect(fake.collector.close({ elapsedMs: 80 }).requests).toBe(48);
  });
  it.each([false, true])('measures failure refetch only when reloadOnFailure=%s and releases busy state', async reloadOnFailure => {
    const fake = fakeBackend(), busy = [], messages = [];
    await loadOpsData(fake.client, ['teacher']);
    const result = await runAction(async () => { throw { code: '42501', message: canary }; },
      { setBusy: value => busy.push(value), setMessage: value => messages.push(value),
        refetch: () => loadOpsData(fake.client, ['teacher']), copy: opsEn }, 'Synthetic saved', { reloadOnFailure });
    expect(result).toBe(false);
    expect(busy).toEqual([true, false]);
    expect(messages.at(-1)).toBe(opsEn.errors.denied);
    expect(fake.collector.close({ elapsedMs: 80 }).requests).toBe(reloadOnFailure ? 42 : 21);
  });
});
