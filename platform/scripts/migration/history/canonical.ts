import { createHash, createHmac } from 'node:crypto';
import { MigrationError } from '../errors.ts';
import type { Code } from '../codes.ts';
import linkFixture from './fixtures/note-links-v1.json' with { type: 'json' };

export function requireHistory(condition: unknown, code: Code = 'history_invalid'): asserts condition {
  if (!condition) throw new MigrationError(code);
}
const unicode = (s: string) => !/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(s);
/** RFC 8785 JSON data only: reject non-JSON values, invalid Unicode and non-finite numbers. */
export function canonical(value: unknown): string {
  const seen = new Set<object>();
  const visit = (v: unknown): string => {
    if (v === null || typeof v === 'boolean') return JSON.stringify(v);
    if (typeof v === 'string') { requireHistory(unicode(v)); return JSON.stringify(v); }
    if (typeof v === 'number') { requireHistory(Number.isFinite(v)); return JSON.stringify(v); }
    requireHistory(typeof v === 'object' && v !== null && !seen.has(v));
    seen.add(v);
    let result: string;
    if (Array.isArray(v)) {
      requireHistory(Object.keys(v).length === v.length);
      result = '[' + Array.from(v, visit).join(',') + ']';
    } else {
      requireHistory(Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null);
      requireHistory(Reflect.ownKeys(v).length === Object.keys(v).length);
      result = '{' + Object.keys(v).sort().map(k => { requireHistory(unicode(k)); return JSON.stringify(k) + ':' + visit((v as Record<string, unknown>)[k]); }).join(',') + '}';
    }
    seen.delete(v); return result;
  };
  return visit(value);
}
export const digest = (value: unknown) => createHash('sha256').update(canonical(value), 'utf8').digest('hex');
export const ascii = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
export const SHA = /^[0-9a-f]{64}$/;
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const HST = /^hst:[0-9a-f]{16}$/;
export function historyKey(kind: 'hc' | 'hm' | 'hr' | 'hst', parts: readonly (string | null | number)[], key: Uint8Array) {
  requireHistory(key.length === 32, 'ref_key_invalid');
  requireHistory(['hc', 'hm', 'hr', 'hst'].includes(kind));
  for (const p of parts) requireHistory(p === null || (typeof p === 'number' ? Number.isInteger(p) && p >= 2 && p <= 99
    : typeof p === 'string' && p === p.normalize('NFC') && [...p].length >= 1 && [...p].length <= 200 && !/[\p{Cc}\p{Cf}\p{Cs}\p{Co}\p{Cn}]/u.test(p)), 'ref_id_invalid');
  return kind + ':' + createHmac('sha256', key).update(canonical(['algth-history-key', 1, kind, ...parts]), 'utf8').digest('hex').slice(0, 16);
}
export function historyName(value: string) {
  const name = value.replace(/[\u200B-\u200D\u2060\uFEFF]/gu, '').normalize('NFC').trim().replace(/\s+/gu, ' ');
  requireHistory([...name].length >= 1 && [...name].length <= 100 && !/[\p{Cc}\p{Cf}\p{Cs}\p{Co}\p{Cn}]/u.test(name), 'history_person');
  return name;
}
/** Workbook source identities contain only allow-listed cells and use a separate framed HMAC domain. */
export function sourceKey(cells: readonly string[], key: Uint8Array) {
  requireHistory(key.length === 32, 'ref_key_invalid');
  return 'src:' + createHmac('sha256', key).update(canonical(['algth-history-source', 1, ...cells]), 'utf8').digest('hex');
}
export function isoDate(value: string) {
  requireHistory(/^\d{4}-\d{2}-\d{2}$/.test(value) && Number(value.slice(0, 4)) >= 2000 && Number(value.slice(0, 4)) <= 2099, 'history_date');
  requireHistory(new Date(value + 'T00:00:00Z').toISOString().slice(0, 10) === value, 'history_date');
  return value;
}
export const bangkok = (ms: number) => new Date(ms + 7 * 3600000).toISOString().slice(0, 19) + '+07:00';
export function minute(value: string) {
  requireHistory(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00\+07:00$/.test(value), 'meeting_time_seconds');
  isoDate(value.slice(0, 10)); const ms = Date.parse(value);
  requireHistory(Number.isFinite(ms) && bangkok(ms) === value, 'history_date'); return ms;
}
const linkPatterns = linkFixture.patterns.map(({regex}) => new RegExp(regex, 'u'));
/** Exact shared H0 boundary. Callers supply NFC/LF wire text; no Unicode case folding. */
export function hasLink(s: string) {
  const prepared=s.replace(/[A-Z]/g,c=>String.fromCharCode(c.charCodeAt(0)+32));
  return linkPatterns.some(pattern=>pattern.test(prepared));
}
export function note(value: string | null) {
  if (value === null) return null;
  const s = value.replace(/\r\n?/g, '\n').normalize('NFC');
  if (!s.replace(/[\u200B-\u200D\u2060\uFEFF]/gu, '').trim()) return null;
  requireHistory(unicode(s) && !s.includes('\0'));
  // A link is named first, as for lesson tokens: one to remove, not text to shorten (Relief 9 Oct 00:24 P3).
  requireHistory(!hasLink(s), 'history_link');
  requireHistory([...s].length <= 50000, 'history_text_limit'); return s;
}
