import type { PayCorrectionCopy } from '../../i18n/payCorrection.en';

export type PaySnapshot = { payable: boolean; amount: number | string | null; detail: { reasons?: string[]; [key: string]: unknown } | null };
export type PayPreview = {
  log_id: string; before: PaySnapshot; after: PaySnapshot; changed: boolean; token: string;
  context: { reviewed_at: string | null; starts_at: string; ends_at: string; [key: string]: unknown };
};

function snapshot(value: unknown): value is PaySnapshot {
  if (!value || typeof value !== 'object') return false;
  const s = value as PaySnapshot;
  if (typeof s.payable !== 'boolean') return false;
  if (s.amount === null) { if (s.payable) return false; }
  else if ((typeof s.amount !== 'number' && typeof s.amount !== 'string') || !/^\d+(\.\d{1,2})?$/.test(String(s.amount)) || !Number.isFinite(Number(s.amount))) return false;
  if (s.detail !== null && (!s.detail || typeof s.detail !== 'object' || Array.isArray(s.detail))) return false;
  return s.detail?.reasons === undefined || (Array.isArray(s.detail.reasons) && s.detail.reasons.every(reason => typeof reason === 'string'));
}

/** A malformed/partial reply must never present a confirmable amount. Keep the whole server token unchanged. */
export function parsePayPreview(value: unknown, logId: string): PayPreview | null {
  if (!value || typeof value !== 'object') return null;
  const p = value as PayPreview;
  if (p.log_id !== logId || typeof p.changed !== 'boolean' || typeof p.token !== 'string' || !/^[a-f0-9]{32}$/.test(p.token)
    || !snapshot(p.before) || !snapshot(p.after) || !p.context || typeof p.context !== 'object'
    || typeof p.context.starts_at !== 'string' || typeof p.context.ends_at !== 'string'
    || !Number.isFinite(Date.parse(p.context.starts_at)) || !Number.isFinite(Date.parse(p.context.ends_at))
    || Date.parse(p.context.ends_at) <= Date.parse(p.context.starts_at)
    || (p.context.reviewed_at !== null && (typeof p.context.reviewed_at !== 'string' || !Number.isFinite(Date.parse(p.context.reviewed_at))))) return null;
  return p;
}

export function correctionError(error: unknown, copy: PayCorrectionCopy, saving = false): string {
  switch ((error as { code?: unknown } | null)?.code) {
    case '40001': return copy.stale;
    case '55000': return copy.closed;
    case '42501': return copy.denied;
    case '22023': return copy.invalidReason;
    default: return saving ? copy.failed : copy.loadFailed;
  }
}

export function validCorrectionReason(value: string): boolean { return value.trim().length >= 1 && value.trim().length <= 500; }
