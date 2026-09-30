import { createHmac } from 'node:crypto';
import { MigrationError } from './errors.ts';

/** K11 kinds, plus 'tel' for workbook row IDs of teachers without an application (never stored in person_refs). */
export type RefKind = 'reg' | 'app' | 'tel';

/**
 * The ref key file holds 64 hex characters (32 random bytes). It lives in D:/algth-realdata and in the Owner's
 * password manager, never in the repo or as an Edge secret (DATA_RULES rule 15).
 */
export function parseRefKey(text: string): Uint8Array {
  const match = /^([0-9a-fA-F]{64})(?:\r?\n)?$/.exec(text);
  if (!match) throw new MigrationError('ref_key_invalid');
  return Buffer.from(match[1], 'hex');
}

/** The key's fingerprint for migration_runs (review P3 #8): every run of a school must use the same key. */
export const refKeyFingerprint = (key: Uint8Array) => createHmac('sha256', key).update('algth:ref-key-fingerprint:v1').digest('hex').slice(0, 16);

/** A key with fewer than 16 distinct bytes is not from randomBytes(32) (the tests' 'ab'.repeat(32) is one such). */
export const isWeakRefKey = (key: Uint8Array) => new Set(key).size < 16;

/**
 * K11 person ref for an old registration ('reg') or teacher-application ('app') ID: the kind, a colon and the
 * first 16 hex characters of HMAC-SHA256(key, kind NUL id). Old IDs are never stored raw (rule 15). IDs are
 * compared after NFC, trimming and upper-casing, so the same ID from two files gives the same ref.
 */
export function keyedRef(kind: RefKind, id: string, key: Uint8Array): string {
  if (key.length !== 32) throw new MigrationError('ref_key_invalid');
  if (kind !== 'reg' && kind !== 'app' && kind !== 'tel') throw new MigrationError('ref_id_invalid');
  const normalized = typeof id === 'string' ? id.normalize('NFC').trim().toUpperCase() : '';
  if (!normalized || normalized.length > 200 || /[\p{Cc}\p{Cf}\p{Cs}\p{Co}\p{Cn}]/u.test(normalized)) throw new MigrationError('ref_id_invalid');
  return `${kind}:${createHmac('sha256', key).update(`${kind}\u0000${normalized}`, 'utf8').digest('hex').slice(0, 16)}`;
}
