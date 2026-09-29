export class ApiError extends Error {
  constructor(status, code) { super(code); this.status = status; }
}
export function requireValue(condition, status = 400, code = 'invalid_request') {
  if (!condition) throw new ApiError(status, code);
}
export function text(value, min, max) {
  requireValue(typeof value === 'string' && value.trim().length >= min && value.trim().length <= max);
  return value.trim();
}
export function uuid(value) {
  requireValue(typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value));
  return value;
}
export function username(value) {
  requireValue(typeof value === 'string' && /^[a-z0-9][a-z0-9._-]{2,39}$/.test(value)); return value;
}
export function password(value) {
  requireValue(typeof value === 'string' && value.length >= 6 && value.length <= 128 && !/[\u0000-\u001f]/.test(value)); return value;
}
export function email(value) {
  const result = text(value, 3, 254).toLowerCase();
  requireValue(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result)); return result;
}
// K12: must equal the database's nologin_email_domain().
export const NOLOGIN_EMAIL_DOMAIN = 'nologin.algorithmics.invalid';
// True for the domain itself and any subdomain; trailing dots are ignored.
export function inEmailDomain(address, domain) {
  const host = address.slice(address.lastIndexOf('@') + 1).toLowerCase().replace(/\.+$/, '');
  return host === domain || host.endsWith(`.${domain}`);
}
export function secret(bytes = 24) {
  return Array.from(crypto.getRandomValues(new Uint8Array(bytes)), byte => byte.toString(16).padStart(2, '0')).join('');
}
// DATA_RULES 26, MIGRATION_PLAN 7.5: every temporary password shown on a card is 12 characters from a
// 32-symbol alphabet without I, O, 0 or 1 (about 60 bits, CSPRNG). 256 is a multiple of 32, so byte % 32
// is unbiased. Tokens keep secret().
export const CARD_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function cardPassword() {
  // At least one letter and one digit, so a hosted password rule that asks for both never refuses a card.
  for (;;) {
    const card = Array.from(crypto.getRandomValues(new Uint8Array(12)), byte => CARD_ALPHABET[byte % 32]).join('');
    if (/[A-Z]/.test(card) && /[2-9]/.test(card)) return card;
  }
}
// K12: a no-login Auth user's password is set once and never shown or stored: 48 random bytes as 64
// base64url characters. GoTrue hashes with bcrypt, which takes at most 72 bytes, so 96 hex would not fit.
export function discardedPassword() {
  return btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(48)))).replaceAll('+', '-').replaceAll('/', '_');
}
export async function hash(value) {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))), byte => byte.toString(16).padStart(2, '0')).join('');
}
export async function boundedJson(request) {
  requireValue(request.headers.get('content-type')?.split(';')[0].trim() === 'application/json', 415, 'json_required');
  requireValue(Number(request.headers.get('content-length') || 0) <= 32768, 413, 'request_too_large');
  const reader = request.body?.getReader(); requireValue(reader);
  let size = 0; const chunks = [];
  while (true) { const {done, value} = await reader.read(); if (done) break; size += value.length;
    if (size > 32768) { await reader.cancel(); throw new ApiError(413, 'request_too_large'); } chunks.push(value); }
  try { const buffer = new Uint8Array(size); let offset = 0; for (const chunk of chunks) {buffer.set(chunk, offset); offset += chunk.length;}
    const result = JSON.parse(new TextDecoder().decode(buffer)); requireValue(result && typeof result === 'object' && !Array.isArray(result)); return result;
  } catch { throw new ApiError(400, 'invalid_json'); }
}
export function cors(request, configuredOrigins) {
  const origin = request.headers.get('origin');
  const allowed = configuredOrigins.split(',').map(value => value.trim()).filter(Boolean);
  requireValue(!origin || allowed.includes(origin), 403, 'origin_not_allowed');
  return { ...(origin ? {'Access-Control-Allow-Origin': origin, Vary: 'Origin'} : {}),
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Cache-Control': 'no-store', 'Content-Type': 'application/json' };
}
