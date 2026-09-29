import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { MigrationError } from './errors.ts';
import { isInside, PLACES, type Places } from './files.ts';
import type { AdminSession, Target } from './session.ts';

/**
 * Where `apply` may write (DATA_RULES rule 9). A run whose inputs are real writes only to a target on the allow-list
 * in D:/algth-realdata/targets.json (the real-data DB's loopback URL, and production after the admin types its project
 * ref) that carries the matching real-data marker. A synthetic run (the R17 rehearsal, tests) refuses any listed
 * target and any target that carries a marker.
 */
export type Listed = { name: string; kind: 'real-data' | 'production'; url: string; anon_key: string; project_ref?: string };

const LOOPBACK = /^http:\/\/127\.0\.0\.1:\d{2,5}$/;
const HOSTED = /^https:\/\/([a-z0-9]{20})\.supabase\.co$/;

export async function loadAllowList(places: Places = PLACES): Promise<Listed[]> {
  const list = JSON.parse(await readFile(join(places.realData, 'targets.json'), 'utf8')) as unknown;
  if (!Array.isArray(list) || list.length > 10) throw new MigrationError('target_invalid');
  return list.map(entry => {
    const { name, kind, url, anon_key: anonKey, project_ref: ref } = (entry ?? {}) as Record<string, unknown>;
    const hosted = typeof url === 'string' ? HOSTED.exec(url) : null;
    if (typeof name !== 'string' || !/^[a-z0-9-]{1,32}$/.test(name) || typeof anonKey !== 'string' || anonKey.length < 20
      || (kind === 'real-data' ? typeof url !== 'string' || !LOOPBACK.test(url) : kind !== 'production' || !hosted || ref !== hosted[1]))
      throw new MigrationError('target_invalid');
    return { name, kind, url, anon_key: anonKey, project_ref: ref } as Listed;
  });
}

/** The listed target for a real run, or the given URL for a synthetic one after checking it is not listed. */
export function chooseTarget(real: boolean, allowList: readonly Listed[], choice: { name?: string; url?: string; anonKey?: string }) {
  if (real) {
    const listed = allowList.find(entry => entry.name === choice.name);
    if (!listed || choice.url !== undefined) throw new MigrationError('target_not_allowed');
    return { target: { url: listed.url, anonKey: listed.anon_key }, listed };
  }
  const url = choice.url === undefined ? '' : new URL(choice.url).origin;
  if (!url || !choice.anonKey || choice.name !== undefined || allowList.some(entry => new URL(entry.url).origin === url))
    throw new MigrationError('target_not_allowed');
  return { target: { url, anonKey: choice.anonKey } as Target, listed: null };
}

/** The marker check after sign-in: a real run needs the listed kind's marker; a synthetic run needs none. */
export async function checkMarker(session: AdminSession, listed: Listed | null) {
  const rows = await session.select<{ real_data_marker: string | null }[]>('ops_settings?select=real_data_marker');
  const markers = Array.isArray(rows) ? rows.map(row => row?.real_data_marker ?? null) : [];
  if (listed === null) {
    if (markers.some(marker => marker !== null)) throw new MigrationError('target_marker_found');
    return;
  }
  if (markers.length !== 1 || markers[0] !== listed.kind) throw new MigrationError('target_marker_missing');
}

/** A run folder under the real-data root holds a real projection. */
export const isRealRun = (runFolder: string, places: Places = PLACES) => isInside(places.realData, runFolder);
