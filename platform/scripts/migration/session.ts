import { request as httpRequest } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { isCode, type Code } from './codes.ts';
import { MigrationError } from './errors.ts';

/** One Supabase target: the only host the CLI contacts (MIGRATION_PLAN 7.7). */
export type Target = { url: string; anonKey: string };
type Fetch = (url: string, init: RequestInit) => Promise<Response>;

/**
 * A minimal fetch over node:http(s) with no connection reuse. The built-in fetch keeps pooled sockets and worker
 * handles open, and on Windows exiting right after it can abort in libuv with a native message outside the
 * handler's control; closed sockets let the CLI exit cleanly. Bodies are capped at 8 MiB; a request times out at 2 min.
 */
export const nodeFetch: Fetch = (url, init) => new Promise((resolve, reject) => {
  const target = new URL(url);
  const send = target.protocol === 'https:' ? httpsRequest : target.protocol === 'http:' ? httpRequest : null;
  if (!send) return reject(new MigrationError('target_invalid'));
  const body = typeof init.body === 'string' ? init.body : '';
  // Certificates are always checked, TLS 1.2 at least (review P3); a switched-off check is refused in AdminSession.
  const request = send(target, {
    method: init.method ?? 'GET', agent: false, timeout: 120_000, rejectUnauthorized: true, minVersion: 'TLSv1.2',
    headers: { ...(init.headers as Record<string, string>), ...(body ? { 'content-length': String(Buffer.byteLength(body)) } : {}) },
  }, response => {
    const chunks: Buffer[] = [];
    let size = 0;
    response.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > 8 * 1024 * 1024) { request.destroy(); return reject(new MigrationError('http_failed')); }
      chunks.push(chunk);
    });
    response.on('end', () => resolve(new Response(response.statusCode === 204 ? null : Buffer.concat(chunks), { status: response.statusCode ?? 502 })));
    response.on('error', () => reject(new MigrationError('http_failed')));
  });
  request.on('timeout', () => request.destroy(new MigrationError('timeout')));
  request.on('error', error => reject(error));
  request.end(body);
});
type Tokens = { access: string; refresh: string; expiresAt: number };

// Edge refusal codes that may be printed; any other Edge failure prints edge_failed.
const EDGE_CODES = ['account_not_eligible', 'provision_cleanup_required', 'adult_email_required', 'admin_required'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** What an expected refusal answered (nologin-check): the HTTP status and one fixed word, never the body. */
export type ProbeReply = { status: number; word: string | null };
/** Only a short code word or a SQLSTATE survives; any other text (a message, a value) becomes null. */
const word = (value: unknown) => typeof value === 'string' && /^(?:[a-z][a-z_]{0,40}|[0-9A-Z]{5})$/.test(value) ? value : null;

/** The body as JSON, or null; a body is read to pick a code and is never printed or returned in an error. */
async function json(response: Response): Promise<unknown> {
  try { return await response.json(); } catch { return null; }
}
const field = (value: unknown, key: string) => value !== null && typeof value === 'object' ? (value as Record<string, unknown>)[key] : undefined;

/**
 * An admin session held in memory only (DATA_RULES rule 8 spirit: nothing is written down). Every request goes to
 * the one target URL; the access token is refreshed before it expires (jwt_expiry 3600 s) and signOut ends it.
 * Errors carry codes only: a PostgREST error keeps its SQLSTATE and exact message for mapError's K21 table, an
 * Auth or HTTP failure becomes a registered code; no response body is ever printed.
 */
export class AdminSession {
  readonly #target: Target;
  readonly #fetch: Fetch;
  readonly #now: () => number;
  #tokens: Tokens | null = null;
  constructor(target: Target, fetchImpl: Fetch = nodeFetch, now: () => number = Date.now) {
    const url = new URL(target.url);
    if (url.pathname !== '/' || url.search || url.hash || url.username || url.password) throw new MigrationError('target_invalid');
    if (process.env.NODE_TLS_REJECT_UNAUTHORIZED === '0') throw new MigrationError('tls_failed');
    this.#target = { url: url.origin, anonKey: target.anonKey };
    this.#fetch = fetchImpl;
    this.#now = now;
  }
  #headers(auth = true) {
    const headers: Record<string, string> = { apikey: this.#target.anonKey, 'content-type': 'application/json' };
    if (auth && this.#tokens) headers.authorization = `Bearer ${this.#tokens.access}`;
    return headers;
  }
  async #token(body: Record<string, string>, grant: 'password' | 'refresh_token') {
    const response = await this.#fetch(`${this.#target.url}/auth/v1/token?grant_type=${grant}`, { method: 'POST', headers: this.#headers(false), body: JSON.stringify(body) });
    const data = await json(response);
    const access = field(data, 'access_token'), refresh = field(data, 'refresh_token'), expires = field(data, 'expires_in');
    if (!response.ok || typeof access !== 'string' || typeof refresh !== 'string' || typeof expires !== 'number') {
      this.#tokens = null;
      throw new MigrationError(response.status === 400 ? 'auth_invalid_credentials' : 'auth_failed');
    }
    this.#tokens = { access, refresh, expiresAt: this.#now() + expires * 1000 };
  }
  async signIn(email: string, password: string) {
    await this.#token({ email, password }, 'password');
  }
  /** Refreshes the token when less than 5 minutes are left, so long runs never use an expired one. */
  async #fresh() {
    if (!this.#tokens) throw new MigrationError('auth_session_expired');
    if (this.#tokens.expiresAt - this.#now() < 300_000) await this.#token({ refresh_token: this.#tokens.refresh }, 'refresh_token');
  }
  async rpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
    if (!/^[a-z_][a-z0-9_]{0,62}$/.test(name)) throw new MigrationError('internal_error');
    await this.#fresh();
    const response = await this.#fetch(`${this.#target.url}/rest/v1/rpc/${name}`, { method: 'POST', headers: this.#headers(), body: JSON.stringify(args) });
    const data = await json(response);
    if (response.ok) return data as T;
    const code = field(data, 'code'), message = field(data, 'message');
    // Shaped for mapError: the SQLSTATE picks the code, and a short fixed K21 text (plain words, no quotes, digits
    // or brackets, so no value) is kept only to be matched against the caller's table. Nothing else survives.
    const fixed = typeof message === 'string' && /^[A-Z][a-z]+(?: [a-z]+){0,9}$/.test(message) ? message : '';
    if (typeof code === 'string') throw Object.assign(new Error('rpc'), { code, message: fixed, rpc: true });
    throw new MigrationError(response.status === 401 ? 'auth_session_expired' : 'http_failed');
  }
  async select<T>(path: string): Promise<T> {
    if (!/^[a-z_]+\?select=[a-z_,]+$/.test(path)) throw new MigrationError('internal_error');
    await this.#fresh();
    const response = await this.#fetch(`${this.#target.url}/rest/v1/${path}`, { method: 'GET', headers: this.#headers() });
    const data = await json(response);
    if (!response.ok) throw new MigrationError(response.status === 401 ? 'auth_session_expired' : 'http_failed');
    return data as T;
  }
  /**
   * One row by its id, as the signed-in admin (RLS applies): GET <table>?select=<columns>&id=eq.<id>, for purge-pupil.
   * The table and the columns are fixed words (a-z and _, columns joined by commas) and the id is a lower-case UUID,
   * so no value can add a filter or name another table. The rows come back as sent; the caller checks their shape.
   */
  async selectById<T>(table: string, columns: string, id: string): Promise<T> {
    if (!/^[a-z_]+$/.test(table) || !/^[a-z_]+(?:,[a-z_]+)*$/.test(columns) || !UUID.test(id)) throw new MigrationError('internal_error');
    await this.#fresh();
    const response = await this.#fetch(`${this.#target.url}/rest/v1/${table}?select=${columns}&id=eq.${id}`, { method: 'GET', headers: this.#headers() });
    const data = await json(response);
    if (!response.ok) throw new MigrationError(response.status === 401 ? 'auth_session_expired' : 'http_failed');
    return data as T;
  }
  async edge<T>(name: string, body: Record<string, unknown>): Promise<T> {
    if (!/^[a-z][a-z0-9-]{0,62}$/.test(name)) throw new MigrationError('internal_error');
    await this.#fresh();
    const response = await this.#fetch(`${this.#target.url}/functions/v1/${name}`, { method: 'POST', headers: this.#headers(), body: JSON.stringify(body) });
    const data = await json(response);
    if (response.ok) return data as T;
    const code = field(data, 'error');
    throw new MigrationError(typeof code === 'string' && EDGE_CODES.includes(code) && isCode(code) ? code as Code : 'edge_failed');
  }
  /**
   * An Edge call that must be refused (nologin-check): the HTTP status and the reply's error word, never the body.
   * A refusal is an answer here, not an error; a transport failure still throws.
   */
  async edgeProbe(name: string, body: Record<string, unknown>): Promise<ProbeReply> {
    if (!/^[a-z][a-z0-9-]{0,62}$/.test(name)) throw new MigrationError('internal_error');
    await this.#fresh();
    const response = await this.#fetch(`${this.#target.url}/functions/v1/${name}`, { method: 'POST', headers: this.#headers(), body: JSON.stringify(body) });
    return { status: response.status, word: word(field(await json(response), 'error')) };
  }
  /**
   * A browser-style write that the database must refuse (nologin-check), in one of two fixed shapes: the pupil's
   * status set to active (PATCH profiles), or a guardian link to the pupil (POST guardian_links). Nothing else can be
   * written this way. The HTTP status and the PostgREST SQLSTATE come back, never the body.
   */
  async restProbe(kind: 'status' | 'link', user: string): Promise<ProbeReply> {
    if (!UUID.test(user)) throw new MigrationError('internal_error');
    await this.#fresh();
    const [method, path, body]: [string, string, Record<string, string>] = kind === 'status'
      ? ['PATCH', `profiles?id=eq.${user}`, { status: 'active' }]
      : ['POST', 'guardian_links', { guardian_id: user, student_id: user }];
    const response = await this.#fetch(`${this.#target.url}/rest/v1/${path}`, { method, headers: { ...this.#headers(), prefer: 'return=minimal' }, body: JSON.stringify(body) });
    return { status: response.status, word: word(field(await json(response), 'code')) };
  }
  /** Ends the session on the server and forgets the tokens; a failure here still forgets them. */
  async signOut() {
    const tokens = this.#tokens;
    this.#tokens = null;
    if (!tokens) return;
    try {
      await this.#fetch(`${this.#target.url}/auth/v1/logout?scope=local`, { method: 'POST', headers: { ...this.#headers(false), authorization: `Bearer ${tokens.access}` } });
    } catch { /* the tokens are gone from memory either way */ }
  }
}
