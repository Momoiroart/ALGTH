// Canary scenarios (synthetic, test-only). Each one pushes the marker through a way a value could leak.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseCsv } from '../../import/csv.ts';
import type { Code } from '../codes.ts';
import { MigrationError } from '../errors.ts';
import { openRunFolder, safeName } from '../files.ts';
import type { Io } from '../handler.ts';
import { Counts } from '../output.ts';
import { keyedRef, parseRefKey } from '../refs.ts';

type Scenario = (io: Io, marker: string, folder: string) => Promise<void>;
const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const leaky = (marker: string, extra: Record<string, unknown> = {}) =>
  Object.assign(new Error(marker, { cause: new Error(marker) }), { detail: marker }, extra);

const scenarios: Record<string, Scenario> = {
  // A normal run over cells that all hold the marker: only counts come out.
  async counts(io, marker) {
    const rows = parseCsv(`a,b\r\n"${marker}","${marker} ""quoted"""\r\n${marker},${marker}\r\n`);
    const counts = new Counts();
    counts.add('files');
    counts.add('rows', rows.length - 1);
    counts.addByDate('rows', '2026-10-06', 2);
    counts.addByDate('rows', '2026-10-07', 7);
    if (!/^reg:[0-9a-f]{16}$/.test(keyedRef('reg', marker, parseRefKey('ab'.repeat(32))))) throw new MigrationError('internal_error');
    for (const line of counts.lines()) io.out(line);
  },
  async 'migration-error'() { throw new MigrationError('csv_unclosed_quote', { row: 4, column: 2 }); },
  async 'unregistered-code'(_io, marker) { throw new MigrationError(marker as Code, { row: 1 }); },
  async 'error-message'(_io, marker) { throw leaky(marker); },
  async 'csv-error'(_io, marker) { parseCsv(`a,b\n"${marker},x`); },
  async 'db-error'(_io, marker) { throw leaky(marker, { code: '23505', details: marker, hint: marker }); },
  async 'db-unmapped'(_io, marker) { throw { code: '22008', message: marker, details: marker }; },
  async 'db-fixed-message'() { throw { code: 'P0001', message: 'Synthetic fixed raise text' }; },
  async 'db-raise'(_io, marker) { throw { code: 'P0001', message: marker, hint: marker }; },
  async 'auth-error'(_io, marker) { throw leaky(marker, { __isAuthError: true, status: 422, code: 'email_exists' }); },
  async 'auth-unknown'(_io, marker) { throw leaky(marker, { __isAuthError: true, status: 400, code: marker }); },
  async 'file-error'(_io, marker, folder) { await readFile(join(folder, `${marker}.csv`)); },
  async rejection(_io, marker) { void Promise.reject(leaky(marker)); await pause(2000); },
  async uncaught(_io, marker) { setTimeout(() => { throw leaky(marker); }, 0); await pause(2000); },
  async console(_io, marker) { console.log(marker); console.error(marker); console.warn(marker); console.info({ marker }); console.table([[marker]]); },
  async 'raw-writes'(_io, marker) {
    process.stdout.write(`${marker}\n`);
    process.stderr.write(Buffer.from(marker));
    process.stdout.write(`ok\n${marker}\n`);
  },
  async warning(_io, marker) { process.emitWarning(marker); process.emitWarning(leaky(marker)); await pause(50); },
  async 'unsafe-out'(io, marker) { io.out(`rows ${marker}`); },
  async 'unsafe-key'(_io, marker) { new Counts().add(`rows.${marker}`); },
  async 'unsafe-name'(_io, marker) { safeName(`${marker}.csv`); },
  async 'throw-string'(_io, marker) { throw marker; },
  async 'throw-object'(_io, marker) { throw { toString: () => marker, code: marker, message: marker, name: marker }; },
  async 'load-failure'() { await import('./canary-load-failure.ts'); },
  async syntax(_io, marker) { JSON.parse(`{"${marker}":`); },
  // P3 #2 and #4: an exit listener that throws, end(chunk) on both streams, and a phone used as a count.
  async 'exit-listener'(_io, marker) { process.on('exit', () => { throw leaky(marker); }); },
  async 'end-write'(_io, marker) { process.stdout.end(`${marker}\n`); process.stderr.end(`rows 1\n${marker}\n`); },
  async 'digit-count'() { new Counts().add('rows', 811111111); },
  // Files: contents may hold values (the workbook does), names never do.
  async 'run-folder'(io, marker, folder) {
    const input = join(folder, 'synthetic-input.csv'), out = join(folder, 'out');
    await writeFile(input, `a\n${marker}\n`);
    await mkdir(out, { recursive: true });
    const places = { originals: join(folder, 'originals'), realData: join(folder, 'real-data'), repo: join(folder, 'repo'), synthetic: [folder] };
    const { folder: run } = await openRunFolder(out, [input], new Date('2026-10-01T12:30:00Z'), places);
    await writeFile(join(run, safeName('workbook.csv')), marker);
    io.out('files 1');
  },
};

export async function runScenario(name: string, io: Io, marker: string, folder: string) {
  const scenario = Object.hasOwn(scenarios, name) ? scenarios[name] : undefined;
  if (!scenario) throw new MigrationError('usage');
  await scenario(io, marker, folder);
}
