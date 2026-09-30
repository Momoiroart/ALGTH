import { CsvError } from '../import/csv.ts';
import { isCode, type Code } from './codes.ts';

/** A failure that carries a registered code and positions only. Its message is the code, never a source value. */
export class MigrationError extends Error {
  readonly code: Code;
  readonly row?: number;
  readonly column?: number;
  constructor(code: Code, at: { row?: number; column?: number } = {}) {
    super(code);
    this.name = 'MigrationError';
    this.code = code;
    if (at.row !== undefined) this.row = at.row;
    if (at.column !== undefined) this.column = at.column;
  }
}

/** What a failure may say: a code, a SQLSTATE for unmapped database errors, and a row and column. */
export type Failure = { code: Code; sqlstate?: string; row?: number; column?: number };

const SQLSTATE: Readonly<Record<string, Code>> = {
  '23505': 'db_unique_violation', '23503': 'db_foreign_key_violation', '23514': 'db_check_violation',
  '23502': 'db_not_null_violation', '23P01': 'db_exclusion_violation', '22P02': 'db_invalid_text',
  '22023': 'db_invalid_parameter', '22001': 'db_value_too_long', '42501': 'db_permission_denied',
  '42883': 'db_undefined_function', '40001': 'db_serialization_failure', '40P01': 'db_deadlock',
  '55P03': 'db_lock_not_available', '57014': 'db_query_canceled', 'P0001': 'db_raised', 'P0002': 'db_no_data_found',
  PGRST116: 'db_no_rows', PGRST301: 'db_jwt_rejected', PGRST303: 'db_jwt_rejected', PGRST202: 'db_undefined_function',
  PGRST204: 'db_request_failed',
};
const AUTH: Readonly<Record<string, Code>> = {
  email_exists: 'auth_email_exists', user_already_exists: 'auth_user_already_exists', user_not_found: 'auth_user_not_found',
  user_banned: 'auth_user_banned', invalid_credentials: 'auth_invalid_credentials',
  email_not_confirmed: 'auth_email_not_confirmed', weak_password: 'auth_weak_password',
  session_expired: 'auth_session_expired', bad_jwt: 'auth_bad_jwt', not_admin: 'auth_not_admin',
  validation_failed: 'auth_validation_failed', over_request_rate_limit: 'auth_over_request_rate_limit',
};
const SYSTEM: Readonly<Record<string, Code>> = {
  ENOENT: 'file_not_found', EACCES: 'file_access_denied', EPERM: 'file_access_denied', EISDIR: 'file_is_directory',
  ENOTDIR: 'file_error', EEXIST: 'file_exists', EBUSY: 'file_busy', ENOSPC: 'disk_full', EMFILE: 'file_error',
  ECONNREFUSED: 'connection_refused', ECONNRESET: 'network_failed', ENOTFOUND: 'host_not_found',
  EAI_AGAIN: 'host_not_found', ETIMEDOUT: 'timeout', UND_ERR_CONNECT_TIMEOUT: 'timeout',
  ERR_MODULE_NOT_FOUND: 'module_not_found', EPIPE: 'network_failed', ELOOP: 'file_error', EROFS: 'file_access_denied',
  ENAMETOOLONG: 'file_error', EXDEV: 'file_error', ENOTEMPTY: 'file_error', EINVAL: 'file_error',
  ERR_ENCODING_INVALID_ENCODED_DATA: 'file_not_utf8',
};
// SQLSTATE classes that Postgres defines (the first two characters); anything else is not echoed as a SQLSTATE.
// P0, XX, F0 and 72 list their few codes, so a value shaped like P0123 is never echoed.
const SQLSTATE_CLASS = /^(?:(?:0[0-9A-Z]|2[0-9A-F]|3[4-9BDF]|4[024]|5[3-8]|HV)[0-9A-Z]{3}|P000[0-4]|XX00[0-2]|F000[01]|72000)$/;

const position = (value: unknown) => Number.isSafeInteger(value) && (value as number) >= 0 && (value as number) <= 9_999_999 ? value as number : undefined;
const at = (code: Code, row: unknown, column: unknown): Failure => {
  const failure: Failure = { code };
  if (position(row) !== undefined) failure.row = position(row);
  if (position(column) !== undefined) failure.column = position(column);
  return failure;
};
const field = (value: object, key: string): unknown => (value as Record<string, unknown>)[key];
const table = (codes: Readonly<Record<string, Code>>, key: unknown) =>
  typeof key === 'string' && Object.hasOwn(codes, key) ? codes[key] : undefined;

/**
 * Maps anything thrown to a Failure (DATA_RULES rule 25, K21). Only fixed codes survive: messages, stacks,
 * causes, Postgres DETAIL and hints and API bodies are read at most to pick a code and are never returned.
 * `messages` maps a database raise's exact fixed text to its code; the text itself is never printed.
 */
export function mapError(error: unknown, messages: ReadonlyMap<string, Code> = new Map()): Failure {
  try {
    if (error instanceof MigrationError) return at(isCode(error.code) ? error.code : 'unregistered_code', error.row, error.column);
    if (error instanceof CsvError) return at(isCode(error.code) ? error.code : 'unregistered_code', error.record, error.column);
    if (error === null || typeof error !== 'object') return { code: 'internal_error' };
    const code = field(error, 'code'), name = field(error, 'name');
    if (field(error, '__isAuthError') === true) return { code: table(AUTH, code) ?? 'auth_failed' };
    const system = table(SYSTEM, code);
    if (system) return { code: system };
    // A certificate or TLS failure (expired, self-signed, wrong host, bad protocol) is its own code (review P3).
    if (typeof code === 'string' && (/^ERR_(?:TLS|SSL)_/.test(code) || /CERT|SELF_SIGNED|^UNABLE_TO_/.test(code) || code === 'EPROTO'))
      return { code: 'tls_failed' };
    // Any other Node errno-style code (EPIPE, ...) is a file or network failure, never a SQLSTATE.
    if (typeof code === 'string' && /^E[A-Z0-9_]{2,}$/.test(code)) return { code: 'file_error' };
    if (name === 'AuthRetryableFetchError') return { code: 'network_failed' };
    if (typeof code === 'string' && (SQLSTATE_CLASS.test(code) || /^PGRST\d{3}$/.test(code))) {
      const message = field(error, 'message');
      const fixed = typeof message === 'string' ? messages.get(message) : undefined;
      if (fixed !== undefined && isCode(fixed)) return { code: fixed };
      const mapped = table(SQLSTATE, code);
      if (mapped) return { code: mapped };
      if (code.startsWith('PGRST')) return { code: 'db_request_failed' };
      return { code: code.startsWith('08') ? 'db_connection_failed' : 'db_error', sqlstate: code };
    }
    if (name === 'AbortError') return { code: 'aborted' };
    if (name === 'TimeoutError') return { code: 'timeout' };
    if (name === 'SyntaxError') return { code: 'syntax_error' };
    if (name === 'TypeError' && field(error, 'message') === 'fetch failed') {
      const cause = field(error, 'cause');
      return { code: (cause !== null && typeof cause === 'object' ? table(SYSTEM, field(cause, 'code')) : undefined) ?? 'network_failed' };
    }
    return { code: 'internal_error' };
  } catch {
    return { code: 'internal_error' };
  }
}
