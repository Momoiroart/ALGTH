// Local/synthetic QA only. No app instrumentation, network, SQL, credentials or environment readers.
// Response bytes below are decoded body bytes; request-duration sums are not elapsed page time.
import { lstat, mkdir, open, readdir, realpath } from 'node:fs/promises';
import { basename, dirname, isAbsolute, join, resolve } from 'node:path';

export const OPERATION_TABLES = Object.freeze([
  'classes', 'profiles', 'user_roles', 'class_members', 'student_profiles', 'courses', 'course_versions',
  'lessons', 'modules', 'class_courses', 'class_lesson_access', 'lesson_progress', 'rooms', 'sessions',
  'teaching_logs', 'attendance', 'pay_rates', 'payouts', 'audit_log', 'person_refs', 'ops_settings', 'pay_periods',
  'operational_courses', 'class_operational_courses',
]);
const READ_RPCS = Object.freeze(['get_teaching_context', 'my_pay_summary']);
const MAX = Number.MAX_SAFE_INTEGER;
const invalid = () => { throw new Error('Invalid operations measurement'); };
const number = value => { if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > MAX) invalid(); return value; };
const integer = value => { number(value); if (!Number.isSafeInteger(value)) invalid(); return value; };
const record = (value, keys) => {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(value))) invalid();
  const actual = Reflect.ownKeys(value);
  if (actual.length !== keys.length || actual.some(key => typeof key !== 'string' || !keys.includes(key))) invalid();
  return value;
};
const array = (value, max, min = 0) => {
  if (!Array.isArray(value) || value.length < min || value.length > max ||
      Reflect.ownKeys(value).length !== value.length + 1) invalid();
  for (let i = 0; i < value.length; i++) if (!Object.hasOwn(value, i)) invalid();
  return value;
};
const choice = (value, allowed) => { if (!allowed.includes(value)) invalid(); return value; };
const status = value => { integer(value); if (value < 100 || value > 599) invalid(); return value; };
const plus = (a, b) => number(a + b);
const sameNumber = (a, b) => Math.abs(a - b) <= Number.EPSILON * 16 * Math.max(1, a, b);

/** loadOpsData plus the warm income view's readonly pay summary; narrow AuthProvider and health/password reads are excluded. */
export function classifyOperation({ url, method } = {}) {
  if (typeof url !== 'string' || typeof method !== 'string') return null;
  let parsed;
  try { parsed = new URL(url); } catch { return null; }
  if (parsed.protocol !== 'http:' || !['127.0.0.1', 'localhost', '[::1]'].includes(parsed.hostname) ||
      parsed.port !== '54321' || parsed.username || parsed.password || parsed.hash) return null;
  const rpc = /^\/rest\/v1\/rpc\/([a-z_]+)$/.exec(parsed.pathname)?.[1];
  if (rpc) return method === 'POST' && READ_RPCS.includes(rpc) ? { kind: 'rpc', key: rpc, offset: 0, limit: 0 } : null;
  const table = /^\/rest\/v1\/([a-z_]+)$/.exec(parsed.pathname)?.[1];
  if (method !== 'GET' || !OPERATION_TABLES.includes(table) || parsed.searchParams.getAll('select').length !== 1 ||
      parsed.searchParams.get('select') !== '*') return null;
  const pageValue = (name, fallback) => {
    const values = parsed.searchParams.getAll(name);
    if (!values.length) return fallback;
    if (values.length !== 1 || !/^(0|[1-9][0-9]*)$/.test(values[0])) return null;
    const value = Number(values[0]);
    return Number.isSafeInteger(value) && value <= MAX ? value : null;
  };
  const offset = pageValue('offset', 0), limit = pageValue('limit', table === 'audit_log' ? 200 : 500);
  if (offset === null || limit === null || limit < 1) return null;
  return { kind: 'table', key: table, offset, limit };
}

/** Consume only in memory. No body/string/row survives in the returned value. HTTP errors have no successful rows. */
export function measurePayload(bytes, responseStatus) {
  status(responseStatus);
  if (!Buffer.isBuffer(bytes)) invalid();
  const decodedBodyBytes = bytes.length;
  if (responseStatus < 200 || responseStatus >= 300) return { decodedBodyBytes, rows: 0 };
  let data;
  try { data = JSON.parse(bytes.toString('utf8')); } catch { throw new Error('Invalid successful operation payload'); }
  if (Array.isArray(data)) return { decodedBodyBytes, rows: data.length };
  if (data === null) return { decodedBodyBytes, rows: 0 };
  if (data && typeof data === 'object' && ['classes', 'profiles', 'class_members'].every(key => Array.isArray(data[key])))
    return { decodedBodyBytes, rows: data.classes.length + data.profiles.length + data.class_members.length };
  if (data && typeof data === 'object') return { decodedBodyBytes, rows: 1 };
  throw new Error('Invalid successful operation payload');
}

function safeDescriptor(value) {
  record(value, ['kind', 'key', 'offset', 'limit']);
  const kind = choice(value.kind, ['table', 'rpc']);
  const key = choice(value.key, kind === 'table' ? OPERATION_TABLES : READ_RPCS);
  const offset = integer(value.offset), limit = integer(value.limit);
  if ((kind === 'rpc' && (offset !== 0 || limit !== 0)) || (kind === 'table' && limit === 0)) invalid();
  return { kind, key, offset, limit };
}
const emptyCounts = () => ({ requests: 0, rows: 0, decodedBodyBytes: 0, httpErrors: 0, failedRequests: 0, sumRequestDurationMs: 0 });
const COUNT_KEYS = Object.freeze(Object.keys(emptyCounts()));

/** One request can finish once. Finalization fails closed until every measured request has drained or failed. */
export function createCollector() {
  let next = 0, closed = false;
  const waiting = new Map(), operations = new Map(), statuses = new Map();
  const active = () => { if (closed) throw new Error('Operations measurement already closed'); };
  const finish = (id, measured) => {
    active();
    const descriptor = waiting.get(id);
    if (!descriptor) throw new Error('Unknown operations measurement request');
    const label = `${descriptor.kind}:${descriptor.key}`;
    const previous = operations.get(label) ?? { kind: descriptor.kind, key: descriptor.key, ...emptyCounts() };
    const delta = { requests: 1, rows: measured.rows, decodedBodyBytes: measured.decodedBodyBytes,
      httpErrors: measured.status >= 400 ? 1 : 0, failedRequests: measured.status === 0 ? 1 : 0,
      sumRequestDurationMs: measured.durationMs };
    const counts = Object.fromEntries(COUNT_KEYS.map(key => [key, plus(previous[key], delta[key])]));
    const count = plus(statuses.get(measured.status) ?? 0, 1);
    operations.set(label, { kind: descriptor.kind, key: descriptor.key, ...counts });
    statuses.set(measured.status, count);
    waiting.delete(id);
  };
  return {
    begin(value) { active(); const descriptor = safeDescriptor(value); const id = ++next; waiting.set(id, descriptor); return id; },
    complete(id, value) {
      record(value, ['status', 'decodedBodyBytes', 'rows', 'durationMs']);
      const measured = { status: status(value.status), decodedBodyBytes: integer(value.decodedBodyBytes),
        rows: integer(value.rows), durationMs: number(value.durationMs) };
      if ((measured.status < 200 || measured.status >= 300) && measured.rows !== 0) invalid();
      finish(id, measured);
    },
    fail(id, value = { durationMs: 0 }) {
      record(value, ['durationMs']);
      finish(id, { status: 0, decodedBodyBytes: 0, rows: 0, durationMs: number(value.durationMs) });
    },
    pending() { return waiting.size; },
    close(value) {
      active(); record(value, ['elapsedMs']); const elapsedMs = number(value.elapsedMs);
      if (waiting.size) throw new Error('Operations measurement requests have not drained');
      const tableCounts = [...operations.values()].sort((a, b) => `${a.kind}:${a.key}`.localeCompare(`${b.kind}:${b.key}`));
      const totals = emptyCounts();
      for (const row of tableCounts) for (const key of COUNT_KEYS) totals[key] = plus(totals[key], row[key]);
      const result = { elapsedMs, ...totals,
        statusCounts: [...statuses].sort(([a], [b]) => a - b).map(([responseStatus, count]) => ({ status: responseStatus, count })),
        tableCounts, pending: 0 };
      closed = true;
      return result;
    },
  };
}

/** Small sequential samples: no percentile or simultaneous-capacity interpretation. */
export function summary(samples) {
  array(samples, 10_000);
  const values = samples.map(number).sort((a, b) => a - b), count = values.length;
  if (!count) return { count: 0, min: null, median: null, max: null };
  const mid = Math.floor(count / 2);
  const median = count % 2 ? values[mid] : values[mid - 1] + (values[mid] - values[mid - 1]) / 2;
  return { count, min: values[0], median, max: values[count - 1] };
}

const METRIC_KEYS = ['elapsedMs', ...COUNT_KEYS, 'statusCounts', 'tableCounts', 'pending'];
function safeCounts(value) {
  return Object.fromEntries(COUNT_KEYS.map(key => [key, key === 'sumRequestDurationMs' ? number(value[key]) : integer(value[key])]));
}
function safeMetrics(value) {
  const counts = safeCounts(value), elapsedMs = number(value.elapsedMs);
  if (value.pending !== 0) invalid();
  array(value.statusCounts, 501);
  array(value.tableCounts, OPERATION_TABLES.length + READ_RPCS.length);
  const seenStatuses = new Set(), seenOperations = new Set();
  const statusCounts = value.statusCounts.map(row => {
    record(row, ['status', 'count']);
    const responseStatus = row.status === 0 ? 0 : status(row.status), count = integer(row.count);
    if (!count || seenStatuses.has(responseStatus)) invalid();
    seenStatuses.add(responseStatus);
    return { status: responseStatus, count };
  }).sort((a, b) => a.status - b.status);
  const tableCounts = value.tableCounts.map(row => {
    record(row, ['kind', 'key', ...COUNT_KEYS]);
    const kind = choice(row.kind, ['table', 'rpc']), key = choice(row.key, kind === 'table' ? OPERATION_TABLES : READ_RPCS);
    const label = `${kind}:${key}`, safe = safeCounts(row);
    if (!safe.requests || safe.httpErrors + safe.failedRequests > safe.requests || seenOperations.has(label)) invalid();
    seenOperations.add(label);
    return { kind, key, ...safe };
  }).sort((a, b) => `${a.kind}:${a.key}`.localeCompare(`${b.kind}:${b.key}`));
  const total = emptyCounts();
  for (const row of tableCounts) for (const key of COUNT_KEYS) total[key] = plus(total[key], row[key]);
  if (COUNT_KEYS.some(key => key === 'sumRequestDurationMs' ? !sameNumber(counts[key], total[key]) : counts[key] !== total[key]) ||
      statusCounts.reduce((sum, row) => plus(sum, row.count), 0) !== counts.requests ||
      statusCounts.filter(row => row.status >= 400).reduce((sum, row) => plus(sum, row.count), 0) !== counts.httpErrors ||
      statusCounts.filter(row => row.status === 0).reduce((sum, row) => plus(sum, row.count), 0) !== counts.failedRequests) invalid();
  return { elapsedMs, ...counts, statusCounts, tableCounts, pending: 0 };
}

const SAMPLE_KEYS = ['role', 'mode', 'project', 'viewport', 'sample', 'phase', 'fixtureClasses',
  'classCount', 'resultCount', 'forbiddenAttempts', ...METRIC_KEYS];
const utc = value => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value) ||
      Number.isNaN(Date.parse(value)) || new Date(value).toISOString() !== value) invalid();
  return value;
};
const hash = (value, length) => { if (typeof value !== 'string' || !new RegExp(`^[a-f0-9]{${length}}$`).test(value)) invalid(); return value; };

/** Strict reconstruction, not arbitrary-object serialization. Unknown fields, private labels and inconsistent totals fail. */
export function validateMeasurementReport(value) {
  record(value, ['schema', 'measuredAt', 'source', 'build', 'samples']);
  if (value.schema !== 1) invalid();
  const measuredAt = utc(value.measuredAt);
  record(value.source, ['commit', 'webTree']);
  const source = { commit: hash(value.source.commit, 40), webTree: hash(value.source.webTree, 40) };
  record(value.build, ['origin', 'assets']);
  if (value.build.origin !== 'http://127.0.0.1:5175') invalid();
  array(value.build.assets, 2, 2);
  const assetKinds = new Set();
  const assets = value.build.assets.map(row => {
    record(row, ['path', 'sha256', 'bytes']);
    const match = typeof row.path === 'string' && /^\/assets\/index-[A-Za-z0-9_-]+\.(js|css)$/.exec(row.path);
    if (!match || assetKinds.has(match[1])) invalid();
    assetKinds.add(match[1]);
    const bytes = integer(row.bytes); if (!bytes) invalid();
    return { path: row.path, sha256: hash(row.sha256, 64), bytes };
  });
  array(value.samples, 128, 1);
  const seen = new Set();
  const samples = value.samples.map(row => {
    record(row, SAMPLE_KEYS);
    const role = choice(row.role, ['admin', 'teacher']), mode = choice(row.mode, ['actual-local-small-readonly', 'browser-fixture-readonly']);
    const project = choice(row.project, ['desktop', 'phone']), phase = choice(row.phase, ['cold-classes', 'warm-navigation']);
    record(row.viewport, ['width', 'height']);
    const viewport = { width: integer(row.viewport.width), height: integer(row.viewport.height) };
    const dimensions = project === 'desktop' ? [1440, 900] : [390, 844];
    if (viewport.width !== dimensions[0] || viewport.height !== dimensions[1]) invalid();
    const sample = choice(row.sample, [1, 2]);
    const fixtureClasses = mode === 'actual-local-small-readonly' ? choice(row.fixtureClasses, [null]) : choice(row.fixtureClasses, [0, 500, 501, 1000]);
    const classCount = integer(row.classCount), resultCount = integer(row.resultCount);
    if (row.forbiddenAttempts !== 0 || resultCount > classCount) invalid();
    const identity = `${role}:${mode}:${project}:${sample}:${phase}:${fixtureClasses}`;
    if (seen.has(identity)) invalid(); seen.add(identity);
    return { role, mode, project, viewport, sample, phase, fixtureClasses, classCount, resultCount,
      forbiddenAttempts: 0, ...safeMetrics(row) };
  });
  return { schema: 1, measuredAt, source, build: { origin: value.build.origin, assets }, samples };
}
export const sanitizeMeasurementReport = validateMeasurementReport;

async function ordinaryAncestors(path) {
  const paths = []; for (let current = resolve(path);; current = dirname(current)) { paths.push(current); if (dirname(current) === current) break; }
  for (const current of paths.reverse()) {
    const info = await lstat(current);
    if (!info.isDirectory() || info.isSymbolicLink()) throw new Error('Measurement output directory must be ordinary');
    const canonical = await realpath(current);
    const normalized = value => process.platform === 'win32' ? value.toLowerCase() : value;
    if (normalized(resolve(canonical)) !== normalized(resolve(current))) throw new Error('Measurement output directory must be ordinary');
  }
}
function validPack(pack) {
  const match = typeof pack === 'string' && /^(\d{4}-\d{2}-\d{2})_(\d{2})(\d{2})_ops-measurement$/.exec(pack);
  if (!match) invalid();
  const value = `${match[1]}T${match[2]}:${match[3]}:00.000Z`; utc(value);
  return pack;
}

/** Caller pins reviewRoot to main checkout's git-common-dir parent. No loose filename, overwrite or linked output. */
export async function writeMeasurementReport(options) {
  record(options, ['reviewRoot', 'pack', 'report']);
  const report = validateMeasurementReport(options.report), pack = validPack(options.pack);
  if (typeof options.reviewRoot !== 'string' || !isAbsolute(options.reviewRoot)) invalid();
  const root = resolve(options.reviewRoot);
  if (basename(root) !== 'review') invalid();
  await ordinaryAncestors(root);
  const directory = join(root, pack), output = join(directory, 'measurement.json');
  let exists = false;
  try { await lstat(directory); exists = true; } catch (error) { if (error.code !== 'ENOENT') throw error; }
  if (exists) await ordinaryAncestors(directory);
  try { await lstat(output); throw new Error('Measurement report already exists'); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  if (exists && (await readdir(directory)).length !== 0) throw new Error('Measurement output directory must be fresh');
  // All metadata/report/path checks finish before a directory or file is created.
  if (!exists) await mkdir(directory);
  await ordinaryAncestors(directory);
  const text = `${JSON.stringify(report, null, 2)}\n`;
  const file = await open(output, 'wx', 0o600);
  try {
    const info = await file.stat();
    if (!info.isFile() || info.nlink !== 1) throw new Error('Measurement output file must be ordinary');
    await ordinaryAncestors(directory);
    await file.writeFile(text, 'utf8');
  } finally { await file.close(); }
  return { file: 'measurement.json', bytes: Buffer.byteLength(text, 'utf8') };
}
