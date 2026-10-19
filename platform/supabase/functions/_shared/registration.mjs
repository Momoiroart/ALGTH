// submit-registration (DATA_RULES 38): the public parent registration form's only endpoint. No sign-in; the client,
// fetch and environment are injected so every rule here is unit tested (registration.test.mjs). Submitted values are
// never logged or echoed: every refusal is a fixed word.
import { ApiError, requireValue, boundedJson, cors, email } from './auth-core.mjs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Same set the database refuses (control, soft hyphen, zero-width, bidi, separators, BOM).
const HIDDEN = /[\p{Cc}\u00ad\u200b-\u200f\u2028-\u202f\u2060-\u2064\ufeff]/u;
const BANDS = ['morning', 'afternoon', 'evening', 'any'];
const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const ENTRY_KEYS = ['email', 'contact_name', 'phone', 'children', 'course_id', 'weekdays', 'time_band', 'consent_version', 'turnstile_token'];

const invalid = () => new ApiError(400, 'invalid');
const check = condition => { if (!condition) throw invalid(); };
const exactKeys = (value, keys) => check(value && typeof value === 'object' && !Array.isArray(value)
  && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key)));

/** NFC, trimmed, inner space runs folded to one; refuses hidden characters and lengths outside min..max code points. */
export function personName(value, max) {
  check(typeof value === 'string' && !HIDDEN.test(value));
  const result = value.normalize('NFC').trim().replace(/ {2,}/g, ' ');
  const length = [...result].length;
  check(length >= 1 && length <= max);
  return result;
}

/** Thai numbers (0812345678, 081-234-5678, +66 81 234 5678, 66812345678) and other E.164, as E.164; null otherwise. */
export function normalizePhone(value) {
  if (typeof value !== 'string' || value.length > 32 || !/^\+?[0-9 ().-]+$/.test(value.trim())) return null;
  const digits = value.replace(/[ ().-]/g, '');
  if (/^0[0-9]{8,9}$/.test(digits)) return `+66${digits.slice(1)}`;
  if (/^66[0-9]{8,9}$/.test(digits)) return `+${digits}`;
  if (digits.startsWith('+66')) return /^\+66[1-9][0-9]{7,8}$/.test(digits) ? digits : null;
  return /^\+[1-9][0-9]{7,14}$/.test(digits) ? digits : null;
}

/** The checked entry the database receives (the Turnstile token stays here). Throws 400 invalid on any other shape. */
export function normalizeEntry(body, now = Date.now()) {
  exactKeys(body, ENTRY_KEYS);
  const thisYear = new Date(now + 7 * 3600000).getUTCFullYear(); // Asia/Bangkok, like the database
  let address;
  try { address = email(body.email); } catch { throw invalid(); }
  const phone = normalizePhone(body.phone); check(phone);
  check(Array.isArray(body.children) && body.children.length >= 1 && body.children.length <= 4);
  const children = body.children.map(child => {
    exactKeys(child, ['nickname', 'birth_year']);
    check(Number.isInteger(child.birth_year) && child.birth_year >= thisYear - 20 && child.birth_year <= thisYear - 2);
    return { nickname: personName(child.nickname, 40), birth_year: child.birth_year };
  });
  check(body.course_id === null || (typeof body.course_id === 'string' && UUID.test(body.course_id)));
  check(Array.isArray(body.weekdays) && body.weekdays.every(day => Number.isInteger(day) && day >= 1 && day <= 7)
    && new Set(body.weekdays).size === body.weekdays.length);
  check(BANDS.includes(body.time_band));
  check(typeof body.consent_version === 'string' && /^[A-Za-z0-9._-]{1,100}$/.test(body.consent_version));
  check(typeof body.turnstile_token === 'string' && body.turnstile_token.length >= 1 && body.turnstile_token.length <= 2048);
  return {
    entry: { email: address, contact_name: personName(body.contact_name, 80), phone, children, course_id: body.course_id,
      weekdays: [...body.weekdays].sort((a, b) => a - b), time_band: body.time_band, consent_version: body.consent_version },
    token: body.turnstile_token,
  };
}

/** Lowercase hex HMAC-SHA256 of `message` under `key` (rule 23 keyed hash). */
export async function hmacHex(key, message) {
  const cryptoKey = await crypto.subtle.importKey('raw', new TextEncoder().encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign('HMAC', cryptoKey, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(signature), byte => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * The caller's network address. cf-connecting-ip first: Cloudflare (in front of Supabase's hosted functions) sets it
 * and overwrites any client copy. Otherwise the first x-forwarded-for entry, which Supabase's edge runtime documents
 * as the client address. Neither (local runs): 'unknown', one shared rate-limit bucket.
 */
export function clientIp(request) {
  const candidate = (request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for')?.split(',')[0] || '').trim();
  return /^[0-9a-fA-F:.]{2,45}$/.test(candidate) ? candidate : 'unknown';
}

/** Open only when REGISTRATION_OPEN is 'true' and every setting is present and well formed (38h: closed by default). */
export function registrationConfig(env = {}) {
  const ready = env.REGISTRATION_OPEN === 'true' && UUID.test(env.REGISTRATION_ORG_ID || '') && !!env.TURNSTILE_SECRET_KEY
    && !!env.TURNSTILE_SITE_KEY && typeof env.REGISTRATION_HASH_KEY === 'string' && env.REGISTRATION_HASH_KEY.length >= 32;
  return ready ? { open: true, org: env.REGISTRATION_ORG_ID, secret: env.TURNSTILE_SECRET_KEY, siteKey: env.TURNSTILE_SITE_KEY,
    hashKey: env.REGISTRATION_HASH_KEY } : { open: false };
}

async function turnstilePassed(fetcher, secret, token, ip) {
  const form = new URLSearchParams({ secret, response: token });
  if (ip !== 'unknown') form.set('remoteip', ip);
  const reply = await fetcher(SITEVERIFY, { method: 'POST', body: form, signal: AbortSignal.timeout(8000) });
  if (!reply.ok) throw new Error('turnstile_unavailable');
  const result = await reply.json();
  return result?.success === true;
}

/** settings: {origins, env, fetch, log?}. log receives fixed stage words only. */
export function createRegistrationHandler(client, settings) {
  const config = registrationConfig(settings.env);
  const fetcher = settings.fetch ?? fetch;
  const log = settings.log ?? (stage => console.error(`submit-registration: ${stage}`));
  return async request => {
    let headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
    let stage = 'request';
    try {
      headers = { ...cors(request, settings.origins), 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };
      if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
      requireValue(request.method === 'GET' || request.method === 'POST', 405, 'method_not_allowed');
      if (request.method === 'GET') {
        if (!config.open) return Response.json({ open: false }, { headers });
        stage = 'courses';
        const courses = await client.rpc('registration_courses', { p_org: config.org });
        if (courses.error || !Array.isArray(courses.data)) throw new Error(stage);
        return Response.json({ open: true, site_key: config.siteKey,
          courses: courses.data.map(course => ({ id: course.id, name: course.name })) }, { headers });
      }
      if (!config.open) return Response.json({ error: 'closed' }, { status: 503, headers });
      const { entry, token } = normalizeEntry(await boundedJson(request));
      const ip = clientIp(request);
      stage = 'turnstile';
      if (!await turnstilePassed(fetcher, config.secret, token, ip)) throw invalid();
      stage = 'submit';
      const [ipKey, emailKey, phoneKey] = await Promise.all([
        hmacHex(config.hashKey, `ip:${ip}`), hmacHex(config.hashKey, `email:${entry.email}`), hmacHex(config.hashKey, `phone:${entry.phone}`)]);
      const result = await client.rpc('submit_parent_registration',
        { p_org: config.org, p_entry: entry, p_ip_key: ipKey, p_email_key: emailKey, p_phone_key: phoneKey });
      if (result.error?.code === '22023') throw invalid();
      // 'ok' and 'limited' answer alike, so the reply never tells whether an email or network was seen (38f).
      if (result.error || !['ok', 'limited'].includes(result.data)) throw new Error(stage);
      return Response.json({ ok: true }, { status: 202, headers });
    } catch (error) {
      if (error instanceof ApiError) {
        // Fixed transport words pass through; every other refusal is one word, so nothing about the entry leaks.
        const kept = [403, 405, 413, 415].includes(error.status);
        return Response.json({ error: kept ? error.message : 'invalid' }, { status: kept ? error.status : 400, headers });
      }
      log(stage);
      return Response.json({ error: 'unavailable' }, { status: 500, headers });
    }
  };
}
