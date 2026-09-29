import { createHash } from 'node:crypto';
import { mkdir, readFile, realpath, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { parseArgs } from 'node:util';
import { parseCsv } from '../import/csv.ts';
import { MigrationError } from './errors.ts';
import { checkOutputRoot, isInside, openRunFolder, PLACES, type Places } from './files.ts';
import type { Io } from './handler.ts';
import { ROLES, type Role } from './layout.ts';
import { project, type LoadPlan, type Previous } from './project.ts';
import { parseRefKey } from './refs.ts';
import { TABS, VALIDATORS, type TabKey } from './tabs.ts';
import { readDecisions, writeTab } from './workbook.ts';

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
  const records = parseCsv(text, { maxRecords: 200_001, maxColumns: 128 });
  return { records, sha256: createHash('sha256').update(bytes).digest('hex'), bytes: bytes.length };
}

/** The previous run for the Sunday diff: its load-plan hashes and the decisions read back from its workbook. */
async function readPrevious(folder: string): Promise<Previous> {
  const plan = JSON.parse(await readFile(join(folder, 'load-plan.json'), 'utf8')) as LoadPlan;
  if (plan?.version !== 1) throw new MigrationError('usage');
  const hashes = new Map<string, string>();
  for (const list of [plan.classes, plan.teachers, plan.pupils, plan.rooms, plan.branches, plan.courses, plan.clashes]) {
    for (const row of list) hashes.set(row.row_id, row.hash);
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
  // The hashing key of a real run stays with the real data (rule 15).
  const { real } = await checkOutputRoot(root, sources, places);
  if (real && !isInside(await realpath(places.realData).catch(() => places.realData), await realpath(keyPath))) throw new MigrationError('root_not_allowed');
  const key = parseRefKey(await readFile(keyPath, 'utf8'));
  const inputs = {} as Record<Role, string[][]>, files = [];
  for (const role of ROLES) {
    const file = await readExport(paths[role]!);
    inputs[role] = file.records;
    files.push({ role, sha256: file.sha256, bytes: file.bytes, records: file.records.length });
  }
  const before = previous ? await readPrevious(previous) : undefined;
  const { tabs, plan, counts } = project(inputs, { ...options, key }, before);
  counts.add('files', ROLES.length);
  const { folder } = await openRunFolder(root, sources, now, places);
  await mkdir(join(folder, 'workbook'));
  for (const tab of tabs) await writeTab(join(folder, 'workbook'), tab);
  await writeFile(join(folder, 'load-plan.json'), JSON.stringify(plan, null, 1), { flag: 'wx' });
  const manifest = {
    version: 1, command: 'project', run: basename(folder), created_at: now.toISOString(), files,
    go_live: options.goLive, as_of: options.asOf, drift_from: options.driftFrom, previous: previous ? basename(previous) : null,
    counts: counts.lines(),
  };
  await writeFile(join(folder, 'manifest.json'), JSON.stringify(manifest, null, 1), { flag: 'wx' });
  for (const line of counts.lines()) io.out(line);
}
