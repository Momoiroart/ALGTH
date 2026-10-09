import { bangkokInputToIso } from './domain';
export function rangeBounds(from: string, to: string) {
  const valid = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(`${s}T00:00Z`)) && new Date(`${s}T00:00Z`).toISOString().slice(0,10) === s;
  if (!valid(from) || !valid(to) || to < from) return null;
  if (to === '9999-12-31') return null;
  const next = new Date(Date.parse(`${to}T00:00Z`) + 86400000).toISOString().slice(0,10);
  return { start: bangkokInputToIso(`${from}T00:00`), end: bangkokInputToIso(`${next}T00:00`) };
}
export function validRangeReceipt(value: unknown, ids: string[]) {
  const row = value as {count?: number; session_ids?: unknown[]};
  return !!row && row.count === ids.length && Array.isArray(row.session_ids) && row.session_ids.length === ids.length && new Set(row.session_ids).size === ids.length && ids.every(id => row.session_ids!.includes(id));
}
