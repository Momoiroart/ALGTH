import { createHash, randomBytes } from 'node:crypto';
import { mkdir, readFile, realpath, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { parseArgs } from 'node:util';
import { parseCsv } from '../import/csv.ts';
import { MigrationError } from './errors.ts';
import { checkOutputRoot, isDrivePath, isInside, openRunFolder, PLACES, type Places } from './files.ts';
import type { Io } from './handler.ts';
import { ROLES, type Role } from './layout.ts';
import { project, tabHashes, type LoadPlan, type Previous } from './project.ts';
import { isWeakRefKey, parseRefKey, refKeyFingerprint } from './refs.ts';
import { TABS, VALIDATORS, type TabKey } from './tabs.ts';
import { readDecisions, tabText, writeTab } from './workbook.ts';

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const date = (value: string | undefined) => {
  const match = value === undefined ? null : DATE.exec(value);
  const parsed = match ? new Date(Date.UTC(+match[1], +match[2] - 1, +match[3])) : null;
  if (!parsed || parsed.toISOString().slice(0, 10) !== value) throw new MigrationError('usage');
  return value;
};

/** Reads one export: strict UTF-8 (a BOM is dropped), the project's strict CSV parser, and the whole-file SHA-256. */
async function readExport(path: string) {
  const bytes = await readFile(path);
  let text: string;
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { throw new MigrationError('file_not_utf8'); }
  // A trailing blank line parses as a record with one empty cell; it is dropped before the layout check.
  const records = parseCsv(text, { maxRecords: 200_001, maxColumns: 128 }).filter(record => !(record.length === 1 && record[0] === ''));
  return { records, sha256: createHash('sha256').update(bytes).digest('hex'), bytes: bytes.length };
}

/** The one ref-key file of real runs (DATA_RULES rule 15). */
export const refKeyPath = (places: Places) => join(places.realData, 'keys', 'ref-key.txt');

/**
 * Header fingerprint (review P2): every header cell of every export, as keyed HMACs (no header text is kept),
 * recorded at the first real run and compared at each later one, so a reordered or renamed column stops the run
 * with its position instead of reading the wrong field. The file lives under the real-data root.
 */
async function checkHeaders(inputs: Record<Role, string[][]>, key: Uint8Array, places: Places) {
  const current = Object.fromEntries(ROLES.map(role => [role, inputs[role][0].map((header, index) =>
    createHash('sha256').update(key).update(`${role}:${index}:${header.normalize('NFC').trim()}`).digest('hex').slice(0, 16))]));
  const path = join(places.realData, 'migration', 'header-fingerprint.json');
  const stored = await readFile(path, 'utf8').then(text => JSON.parse(text) as Record<Role, string[]>).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  if (!stored) {
    await mkdir(join(places.realData, 'migration'), { recursive: true });
    await writeFile(path, JSON.stringify(current, null, 1), { flag: 'wx' });
    return 'recorded' as const;
  }
  for (const role of ROLES) {
    const was = stored[role] ?? [], now = current[role];
    for (let index = 0; index < Math.max(was.length, now.length); index++) {
      if (was[index] !== now[index]) throw new MigrationError('layout_mismatch', { row: 1, column: index + 1 });
    }
  }
  return 'checked' as const;
}

/**
 * `create-ref-key`: writes the one ref key (32 random bytes as 64 hex) to D:/algth-realdata/keys/ref-key.txt, once;
 * it never overwrites. The Owner copies it into the password manager (rule 15). Prints counts only.
 */
export async function createRefKeyCommand(io: Io, args: readonly string[], places: Places = PLACES) {
  if (args.length) throw new MigrationError('usage');
  const realData = await realpath(places.realData);
  if (!isDrivePath(realData)) throw new MigrationError('root_not_allowed');
  await mkdir(join(realData, 'keys'), { recursive: true });
  await writeFile(refKeyPath({ ...places, realData }), `${randomBytes(32).toString('hex')}\n`, { flag: 'wx' });
  io.out('files 1');
}

/** The previous run for the Sunday diff: its load-plan hashes and the decisions read back from its workbook. */
async function readPrevious(folder: string): Promise<Previous> {
  const plan = JSON.parse(await readFile(join(folder, 'load-plan.json'), 'utf8')) as LoadPlan;
  if (plan?.version !== 1) throw new MigrationError('usage');
  const hashes = new Map<string, string>();
  for (const list of [plan.classes, plan.teachers, plan.pupils, plan.rooms, plan.branches, plan.courses, plan.clashes]) {
    for (const row of list) hashes.set(row.row_id, row.hash);
  }
  for (const row of plan.classes) {
    const parts = tabHashes(row);
    hashes.set(`${row.row_id}#running`, parts.running);
    hashes.set(`${row.row_id}#schedule`, parts.schedule);
  }
  const decisions: Partial<Record<TabKey, Map<string, Record<string, string>>>> = {};
  for (const tab of Object.keys(TABS) as TabKey[]) {
    if (TABS[tab].decisions.length) decisions[tab] = await readDecisions(join(folder, 'workbook', `${TABS[tab].name}.csv`), TABS[tab], VALIDATORS[tab]);
  }
  return { hashes, decisions };
}

/**
 * `project --classdb F --registrations F --applications F --feedback F --key F --root D --go-live D --as-of D
 * [--drift-from D] [--previous RUN]`: projects the four exports into a new run folder under ROOT/migration (the
 * workbook tabs, load-plan.json and manifest.json) and prints counts only. Real inputs need ROOT and the key
 * under D:/algth-realdata (DATA_RULES rules 2, 15 and 25).
 */
export async function projectCommand(io: Io, args: readonly string[], places: Places = PLACES, now = new Date()) {
  let values: Record<string, string | undefined>;
  try {
    values = parseArgs({
      args: [...args], strict: true, allowPositionals: false,
      options: Object.fromEntries(['classdb', 'registrations', 'applications', 'feedback', 'key', 'root', 'go-live', 'as-of', 'drift-from', 'previous'].map(name => [name, { type: 'string' }])),
    }).values as Record<string, string | undefined>;
  } catch {
    throw new MigrationError('usage');
  }
  const paths = Object.fromEntries(ROLES.map(role => [role, values[role]])) as Record<Role, string | undefined>;
  const { key: keyPath, root, previous } = values;
  if (ROLES.some(role => !paths[role]) || !keyPath || !root) throw new MigrationError('usage');
  const options = { goLive: date(values['go-live']), asOf: date(values['as-of']), driftFrom: date(values['drift-from'] ?? '2026-08-01') };
  const sources = [...ROLES.map(role => paths[role]!), keyPath, ...(previous ? [previous] : [])];
  // A real run uses the one ref-key file under the real-data root, and never a weak or test key (rule 15).
  const { real } = await checkOutputRoot(root, sources, places);
  const key = parseRefKey(await readFile(keyPath, 'utf8'));
  if (real) {
    const [given, expected] = await Promise.all([realpath(keyPath), realpath(refKeyPath(places)).catch(() => '')]);
    if (!expected || given.toLowerCase() !== expected.toLowerCase() || !isInside(await realpath(places.realData), given)) throw new MigrationError('root_not_allowed');
    if (isWeakRefKey(key)) throw new MigrationError('ref_key_invalid');
  }
  const inputs = {} as Record<Role, string[][]>, files = [];
  for (const role of ROLES) {
    const file = await readExport(paths[role]!);
    inputs[role] = file.records;
    files.push({ role, sha256: file.sha256, bytes: file.bytes, records: file.records.length });
  }
  const before = previous ? await readPrevious(previous) : undefined;
  // project checks every layout first, so a wrong file never becomes the recorded header fingerprint.
  const { tabs, plan, counts } = project(inputs, { ...options, key }, before);
  const headers = real ? await checkHeaders(inputs, key, places) : null;
  counts.add('files', ROLES.length);
  if (headers) counts.add(`headers.${headers}`);
  // Every tab is checked before a folder exists, so a refused tab leaves nothing half-written.
  for (const tab of tabs) tabText(tab);
  const { folder } = await openRunFolder(root, sources, now, places);
  await mkdir(join(folder, 'workbook'));
  for (const tab of tabs) await writeTab(join(folder, 'workbook'), tab);
  const planText = JSON.stringify(plan, null, 1);
  await writeFile(join(folder, 'load-plan.json'), planText, { flag: 'wx' });
  const manifest = {
    version: 1, command: 'project', run: basename(folder), created_at: now.toISOString(), files,
    go_live: options.goLive, as_of: options.asOf, drift_from: options.driftFrom, previous: previous ? basename(previous) : null,
    ref_key_fingerprint: refKeyFingerprint(key),
    // apply, verify and undo refuse a load plan changed after projection (review P3).
    load_plan_sha256: createHash('sha256').update(planText, 'utf8').digest('hex'),
    counts: counts.lines(),
  };
  await writeFile(join(folder, 'manifest.json'), JSON.stringify(manifest, null, 1), { flag: 'wx' });
  for (const line of counts.lines()) io.out(line);
}
