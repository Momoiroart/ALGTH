import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { lstat, mkdir, realpath, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { MigrationError } from './errors.ts';

/**
 * The fixed places of DATA_RULES rules 1, 2 and 5, and the synthetic roots: the only places a run counts as synthetic
 * (the system temp folder, where tests and the R17 rehearsal keep their synthetic exports). The tools use these;
 * tests pass stand-ins.
 */
export type Places = { originals: string; realData: string; repo: string; synthetic: readonly string[] };
export const PLACES: Places = { originals: 'D:/prototype1/data', realData: 'D:/algth-realdata', repo: 'C:/prototype1', synthetic: [tmpdir()] };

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

/**
 * A real path on a drive letter (D:\...) on Windows, or an absolute path elsewhere. UNC shares (\\host\D$\...),
 * \\?\ and device paths are refused: realpath keeps them as they are, so they could alias an original or the repo.
 */
export const isDrivePath = (path: string) => process.platform === 'win32' ? /^[a-z]:[\\/]/i.test(path) : path.startsWith('/');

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
/** The real path of an existing file or folder, on a drive letter. */
async function real(path: string) {
  const found = await realpath(path);
  if (!isDrivePath(found)) throw new MigrationError('root_not_allowed');
  return found;
}
/** An input's real path. A file with other hard links is refused: each link keeps its own path, so one could alias an original. */
async function realInput(path: string) {
  const found = await real(path);
  const info = await stat(found);
  if (info.isFile() && info.nlink > 1) throw new MigrationError('root_not_allowed');
  return found;
}

/** The places as real paths, and the rule for where a run may write. */
async function rules(places: Places, isReal: boolean) {
  const [realData, repo, synthetic] = await Promise.all([canonical(places.realData), canonical(places.repo), Promise.all(places.synthetic.map(canonical))]);
  const allowed = (path: string) => isDrivePath(path) && !isInside(repo, path)
    && (isReal ? isInside(realData, path) : synthetic.some(root => isInside(root, path)) && !isInside(realData, path));
  return { realData, repo, synthetic, allowed };
}

/** A run is synthetic only when every input's real path is under a synthetic root; anything else is real (fail closed). */
export async function isRealInputs(inputs: readonly string[], places: Places = PLACES) {
  const [sources, synthetic] = await Promise.all([Promise.all(inputs.map(realInput)), Promise.all(places.synthetic.map(canonical))]);
  return !(sources.length > 0 && sources.every(source => synthetic.some(root => isInside(root, source))));
}

/**
 * Where a run may write (rules 2, 5 and 25). Real runs write only under the real-data root; synthetic runs only
 * under a synthetic root and never under the real-data root; no run writes inside the repository. Everything is
 * checked on real paths on a drive letter. Inputs and root must exist.
 */
export async function checkOutputRoot(root: string, inputs: readonly string[], places: Places = PLACES) {
  const isReal = await isRealInputs(inputs, places);
  const [out, place] = await Promise.all([real(root), rules(places, isReal)]);
  if (isInside(place.repo, out)) throw new MigrationError('path_in_repo');
  if (!place.allowed(out)) throw new MigrationError('root_not_allowed');
  return { real: isReal, out, allowed: place.allowed };
}

/** A folder just made (or found): not a link or junction, and its real path still where the run may write. */
async function checkedFolder(path: string, allowed: (path: string) => boolean) {
  const info = await lstat(path);
  if (info.isSymbolicLink() || !info.isDirectory()) throw new MigrationError('root_not_allowed');
  const found = await real(path);
  if (!allowed(found) || comparable(found) !== comparable(path)) throw new MigrationError('root_not_allowed');
  return found;
}

/**
 * Checks the root for these inputs, then creates <root>/migration/<run> with the next free counter and never reuses
 * one. Each folder is checked after it is made, so a junction or link planted at either level is refused. Returns
 * the checked real path of the run folder.
 */
export async function openRunFolder(root: string, inputs: readonly string[], at: Date, places: Places = PLACES) {
  const { real: isReal, out, allowed } = await checkOutputRoot(root, inputs, places);
  const parent = join(out, 'migration');
  await mkdir(parent, { recursive: true });
  await checkedFolder(parent, allowed);
  for (let counter = 1; counter <= 99; counter++) {
    const folder = join(parent, runName(at, counter));
    try {
      await mkdir(folder);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'EEXIST') continue;
      throw error;
    }
    return { folder: await checkedFolder(folder, allowed), real: isReal };
  }
  throw new MigrationError('run_folder_limit');
}
