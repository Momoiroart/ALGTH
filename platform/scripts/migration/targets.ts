import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { MigrationError } from './errors.ts';
import { PLACES, type Places } from './files.ts';
import { addDays, type IsoDate } from './parse.ts';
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
// A synthetic target (tests, the R17 rehearsal): a hosted project, or a local stack on this PC (review P3).
const SYNTHETIC = /^(?:https:\/\/[a-z0-9]{20}\.supabase\.co|http:\/\/(?:127\.0\.0\.1|localhost):\d{2,5})$/;
const LOCAL = new Set(['127.0.0.1', 'localhost']);
/** Two URLs name the same target: loopback ones by port (127.0.0.1 and localhost are one stack), others by origin. */
const sameTarget = (a: string, b: string) => {
  const x = new URL(a), y = new URL(b);
  return LOCAL.has(x.hostname) && LOCAL.has(y.hostname) ? x.port === y.port : x.origin === y.origin;
};

/** What the repo-root .env names for the TEST and PROD projects (Owner, 29 Sep); every other line is ignored. */
export type ProjectEnv = { test: { url: string; anonKey: string } | null; productionUrl: string | null };
export async function projectEnv(places: Places = PLACES): Promise<ProjectEnv> {
  const text = await readFile(join(places.repo, '.env'), 'utf8').catch((error: NodeJS.ErrnoException) => {
    if (error?.code === 'ENOENT') return '';
    throw error;
  });
  const found = new Map<string, string>();
  for (const line of text.split(/\r?\n/)) {
    const match = /^(TEST|PROD)_VITE_SUPABASE_(URL|PUBLISHABLE_KEY)=(.*)$/.exec(line.trim());
    if (match) found.set(`${match[1]}_${match[2]}`, match[3].trim().replace(/^(['"])(.*)\1$/, '$2'));
  }
  const testUrl = found.get('TEST_URL'), testKey = found.get('TEST_PUBLISHABLE_KEY');
  return { test: testUrl && testKey ? { url: testUrl, anonKey: testKey } : null, productionUrl: found.get('PROD_URL') ?? null };
}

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

/**
 * The target, always named on purpose. A real run takes a listed target by name (--target), and production only
 * from the day before go-live (the Monday load, 8.4). A synthetic run takes --target test (the TEST project from the
 * repo-root .env) or an explicit --url and --anon-key: a hosted project or a local stack, never a listed target
 * and never the production project.
 */
export function chooseTarget(real: boolean, allowList: readonly Listed[], choice: { name?: string; url?: string; anonKey?: string },
  env: ProjectEnv = { test: null, productionUrl: null }, when?: { today: IsoDate; goLive: IsoDate }) {
  if (real) {
    const listed = allowList.find(entry => entry.name === choice.name);
    if (!listed || choice.url !== undefined || choice.anonKey !== undefined) throw new MigrationError('target_not_allowed');
    if (listed.kind === 'production' && (!when || when.today < addDays(when.goLive, -1))) throw new MigrationError('target_not_allowed');
    return { target: { url: listed.url, anonKey: listed.anon_key }, listed };
  }
  let raw: string | undefined, anonKey: string | undefined;
  if (choice.name === 'test' && choice.url === undefined && choice.anonKey === undefined && env.test) ({ url: raw, anonKey } = env.test);
  else if (choice.name === undefined) ({ url: raw, anonKey } = choice);
  let url = '';
  try { url = raw === undefined ? '' : new URL(raw).origin; } catch { throw new MigrationError('target_invalid'); }
  if (!SYNTHETIC.test(url) || !anonKey || allowList.some(entry => sameTarget(entry.url, url))
    || (env.productionUrl !== null && URL.canParse(env.productionUrl) && sameTarget(env.productionUrl, url)))
    throw new MigrationError('target_not_allowed');
  return { target: { url, anonKey } as Target, listed: null };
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

