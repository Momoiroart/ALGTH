import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, realpath } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { MigrationError } from './errors.ts';

/** The fixed places of DATA_RULES rules 1, 2 and 5. The tools use these; tests pass stand-ins. */
export type Places = { originals: string; realData: string; repo: string };
export const PLACES: Places = { originals: 'D:/prototype1/data', realData: 'D:/algth-realdata', repo: 'D:/prototype1' };

/** Whole-file SHA-256, which logs and chat may carry (rule 23). */
export async function sha256File(path: string): Promise<string> {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path)) hash.update(chunk as Buffer);
  return hash.digest('hex');
}

const comparable = (path: string) => {
  const full = resolve(path).replaceAll('\\', '/').replace(/\/+$/, '');
  return process.platform === 'win32' ? full.toLowerCase() : full;
};
/** True when `path` is `root` or inside it; case-insensitive on Windows. Pass real paths. */
export function isInside(root: string, path: string) {
  const r = comparable(root), p = comparable(path);
  return p === r || p.startsWith(r + '/');
}

/** Names the tools give folders and files: fixed words, dates and counters only, never a source value. */
export function safeName(name: string): string {
  if (typeof name !== 'string' || !/^[a-z0-9][a-z0-9._-]{0,63}$/.test(name) || name.includes('..')) throw new MigrationError('unsafe_name');
  return name;
}

/** Run folder name from the Bangkok wall clock (UTC+7, no DST) and a counter, e.g. 20261001-1930-01. */
export function runName(at: Date, counter: number): string {
  if (Number.isNaN(at.getTime())) throw new MigrationError('internal_error');
  if (!Number.isSafeInteger(counter) || counter < 1 || counter > 99) throw new MigrationError('run_folder_limit');
  const t = new Date(at.getTime() + 7 * 3_600_000).toISOString();
  return `${t.slice(0, 4)}${t.slice(5, 7)}${t.slice(8, 10)}-${t.slice(11, 13)}${t.slice(14, 16)}-${String(counter).padStart(2, '0')}`;
}

const canonical = (path: string) =>
  realpath(path).catch((error: NodeJS.ErrnoException) => { if (error.code === 'ENOENT') return resolve(path); throw error; });

/**
 * Where a run may write (rules 2, 5 and 25), checked on real paths so a link cannot hide an original. A run
 * that reads an original, or anything under the real-data root, writes only under the real-data root; a
 * synthetic run never writes there; no run writes inside the repository. Inputs and root must exist.
 */
export async function checkOutputRoot(root: string, inputs: readonly string[], places: Places = PLACES) {
  const [out, originals, realData, repo] = await Promise.all([realpath(root), canonical(places.originals), canonical(places.realData), canonical(places.repo)]);
  const sources = await Promise.all(inputs.map(input => realpath(input)));
  const real = sources.some(source => isInside(originals, source) || isInside(realData, source));
  if (isInside(repo, out)) throw new MigrationError('path_in_repo');
  if (real !== isInside(realData, out)) throw new MigrationError('root_not_allowed');
  return { real };
}

/** Checks the root for these inputs, then creates <root>/migration/<run> with the next free counter; never reuses one. */
export async function openRunFolder(root: string, inputs: readonly string[], at: Date, places: Places = PLACES) {
  const { real } = await checkOutputRoot(root, inputs, places);
  const parent = join(root, 'migration');
  await mkdir(parent, { recursive: true });
  for (let counter = 1; counter <= 99; counter++) {
    const folder = join(parent, runName(at, counter));
    try {
      await mkdir(folder);
      return { folder, real };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    }
  }
  throw new MigrationError('run_folder_limit');
}
