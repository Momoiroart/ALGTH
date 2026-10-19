// Rule 39i: the automatic slip QR check, run by the payment-slip function after a slip is submitted (and by an admin's
// "Check again"). Only the QR text goes to the processor (EasySlip); only the verdict, amount, transfer time, match
// marks and a keyed hash are recorded (migration 20261019170000). Names, accounts, references and the processor's
// reply are dropped here, in memory, and never logged. The check advises only: it never changes the slip's status, and
// every failure records "not_checked" with a reason code so the admin checks by eye.
// The image decoder and the processor client are injected (index.ts wires the real ones; tests use fakes).
import { ApiError } from './auth-core.mjs';

const encoder = new TextEncoder();

/** CRC-16/CCITT-FALSE as 4 upper-case hex digits, the EMVCo CRC the slip QR ends with (tag 91). */
export function crc16(text) {
  let crc = 0xffff;
  for (const byte of encoder.encode(text)) {
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function tlv(text) {
  const out = {};
  for (let i = 0; i < text.length;) {
    const head = text.slice(i, i + 4);
    if (!/^\d{4}$/.test(head)) return null;
    const value = text.slice(i + 4, i + 4 + Number(head.slice(2)));
    if (value.length !== Number(head.slice(2))) return null;
    out[head.slice(0, 2)] = value; i += 4 + value.length;
  }
  return out;
}

/** A Thai bank slip's mini-QR: tag 00 holds 00 = '000001' (API type), 01 = sending bank code, 02 = transaction reference;
 * 51 = 'TH'; 91 = CRC. Returns {bank, ref} or {problem}. The format is from the open-source thai-qr-payment docs, not a
 * bank spec; a wrong guess only ever yields "not checked", never "invalid". */
export function parseSlipPayload(text) {
  if (typeof text !== 'string' || text.length < 1 || text.length > 128 || !/^[\x20-\x7e]+$/.test(text)) return { problem: 'unsupported_qr' };
  const top = tlv(text);
  if (!top || top['91'] === undefined || !text.endsWith(`9104${top['91']}`)) return { problem: 'unsupported_qr' };
  if (crc16(text.slice(0, -4)) !== top['91'].toUpperCase()) return { problem: 'bad_checksum' };
  const inner = top['00'] === undefined ? null : tlv(top['00']);
  if (!inner || inner['00'] !== '000001' || top['51'] !== 'TH' || !/^\d{3}$/.test(inner['01'] ?? '') || !/^[0-9A-Za-z]{1,40}$/.test(inner['02'] ?? '')) return { problem: 'unsupported_qr' };
  return { bank: inner['01'], ref: inner['02'] };
}

/** HMAC-SHA256(key, bank + ':' + reference) as 64 hex digits (rule 23); the reference itself is never stored. */
export async function qrHash(key, bank, ref) {
  const k = await crypto.subtle.importKey('raw', encoder.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = new Uint8Array(await crypto.subtle.sign('HMAC', k, encoder.encode(`${bank}:${ref}`)));
  return Array.from(signature, byte => byte.toString(16).padStart(2, '0')).join('');
}

/** The real processor call: only the QR text, plus the flag asking EasySlip to compare the receiver with the account the
 * Owner registered in its portal. No amount, fee, remark or duplicate flag is ever sent. Returns {status, body}. */
export function createEasySlipClient({ apiKey, fetch: send = fetch, timeoutMs = 8000, url = 'https://api.easyslip.com/v2/verify/bank' }) {
  return async payload => {
    const response = await send(url, { method: 'POST', signal: AbortSignal.timeout(timeoutMs),
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ payload, matchAccount: true }) });
    return { status: response.status, body: await response.json().catch(() => null) };
  };
}

const notChecked = reason => ({ verdict: 'not_checked', reason, amount: null, transferred_at: null, receiver_match: null });

/** The processor's reply to the kept fields only; everything else in it is dropped here.
 * shortcut: field names follow EasySlip's v2 docs as read on 19 Oct 2026 (rawSlip.amount.amount, rawSlip.date,
 * matchedAccount); confirm them against one stubbed reply from the live docs at the 39i g gate. */
export function mapEasySlip(reply) {
  const status = reply?.status, body = reply?.body;
  const code = [body?.error?.code, body?.code, body?.message].find(value => typeof value === 'string') ?? '';
  if (status === 200 && body?.data && body.success !== false) {
    const data = body.data, slip = data.rawSlip ?? data;
    const amount = Number(slip.amount?.amount ?? slip.amount), time = new Date(slip.date ?? NaN);
    return { verdict: 'valid', reason: null, amount: Number.isFinite(amount) && amount >= 0 ? Math.round(amount * 100) / 100 : null,
      transferred_at: Number.isNaN(time.getTime()) ? null : time.toISOString(),
      receiver_match: 'matchedAccount' in data ? data.matchedAccount != null && data.matchedAccount !== false : null };
  }
  if (status === 404 || code === 'SLIP_NOT_FOUND') return { ...notChecked(null), verdict: 'not_found' };
  if (code === 'QUOTA_EXCEEDED') return notChecked('quota');
  if (status === 429 || code === 'RATE_LIMIT_EXCEEDED') return notChecked('rate_limited');
  if (status === 401 || status === 403) return notChecked('vendor_auth');
  if (status >= 500) return notChecked('vendor_down');
  if (status === 400 && /INVALID/.test(code)) return { ...notChecked('vendor_rejected'), verdict: 'invalid' };
  return notChecked('vendor_error');
}

/** Pixels to QR text with injected libraries: decodeJpeg/decodePng give {width, height, data (RGBA bytes)}, jsQR reads them. */
export function createQrDecoder({ jsQR, decodeJpeg, decodePng }) {
  return (bytes, mime) => {
    const image = mime === 'image/jpeg' ? decodeJpeg(bytes) : mime === 'image/png' ? decodePng(bytes) : null;
    if (!image) return null;
    const data = new Uint8ClampedArray(image.data.buffer, image.data.byteOffset, image.data.byteLength);
    return jsQR(data, image.width, image.height, { inversionAttempts: 'dontInvert' })?.data ?? null;
  };
}

const START_REFUSALS = { '55000': [403, 'qr_check_off'], '42501': [403, 'slip_access_denied'], P0002: [404, 'not_found'] };

/** One check of one slip. recheck false: right after the confirm step (bytes already read); refusals are quiet (null).
 * recheck true: an admin's "Check again"; refusals throw. Returns {verdict, reason, reused_of} once recorded. */
export async function runSlipQrCheck({ client, bucket, qr, actor, slipId, recheck, bytes, log }) {
  const start = await client.rpc('payment_slip_qr_start', { p_actor: actor, p_slip: slipId, p_recheck: recheck });
  if (start.error) {
    if (!recheck) return null; // switch off or not the uploader's to check: nothing is read or sent
    const [status, code] = START_REFUSALS[start.error.code] ?? [409, 'operation_failed'];
    throw new ApiError(status, code);
  }
  const record = async (fields, hash = null) => {
    const saved = await client.rpc('record_payment_slip_qr_check', { p_actor: actor, p_slip: slipId, p_recheck: recheck,
      p_verdict: fields.verdict, p_reason: fields.reason, p_amount: fields.amount, p_transferred_at: fields.transferred_at,
      // No fee per session exists in the schema, so the amount is never compared (null = "not compared").
      p_amount_match: null, p_receiver_match: fields.receiver_match, p_hash: hash });
    if (saved.error) { log('qr-record'); throw new ApiError(409, 'operation_failed'); }
    return saved.data;
  };
  // Marks the check as started, so a run cut short (time or memory limit) shows "not checked" instead of nothing.
  await record(notChecked('incomplete'));
  const { path, mime } = start.data;
  let fields = mime === 'application/pdf' ? notChecked('pdf') : mime === 'image/webp' ? notChecked('unsupported_format') : null, hash = null;
  if (!fields && !bytes) {
    const file = await bucket.download(path);
    if (file.error || !file.data) fields = notChecked('file_missing');
    else bytes = new Uint8Array(await file.data.arrayBuffer());
  }
  if (!fields) {
    let text = null;
    try { text = await qr.decode(bytes, mime); } catch { text = null; }
    const parsed = text ? parseSlipPayload(text) : { problem: 'unreadable' };
    if (parsed.problem) fields = notChecked(parsed.problem);
    else {
      hash = await qrHash(qr.hashKey, parsed.bank, parsed.ref);
      try { fields = mapEasySlip(await qr.verify(text)); }
      catch (error) { fields = notChecked(error?.name === 'TimeoutError' || error?.name === 'AbortError' ? 'timeout' : 'vendor_down'); }
    }
  }
  const saved = await record(fields, hash);
  return { verdict: fields.verdict, reason: fields.reason, reused_of: saved?.reused_of ?? null };
}
