import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { CsvError } from '../import/csv.ts';
import type { Code } from './codes.ts';
import { MigrationError, mapError } from './errors.ts';
import { checkOutputRoot, isInside, openRunFolder, runName, safeName, sha256File } from './files.ts';
import { Counts, failureLine, isSafeLine } from './output.ts';
import { keyedRef, parseRefKey } from './refs.ts';

const temp = mkdtempSync(join(tmpdir(), 'migration-test-'));
afterAll(() => rmSync(temp, { recursive: true, force: true }));
const caught = async (work: () => unknown) => { try { await work(); } catch (error) { return mapError(error); } return null; };

describe('mapError keeps codes and positions only', () => {
  it('passes registered codes with positions and drops the rest', () => {
    const error = new MigrationError('csv_unclosed_quote', { row: 3, column: 2 });
    expect(error.message).toBe('csv_unclosed_quote');
    expect(mapError(error)).toEqual({ code: 'csv_unclosed_quote', row: 3, column: 2 });
    expect(mapError(new CsvError(7, 4, 'csv_unexpected_character'))).toEqual({ code: 'csv_unexpected_character', row: 7, column: 4 });
    expect(mapError(new MigrationError('Synthetic value' as Code, { row: -1, column: 1.5 }))).toEqual({ code: 'unregistered_code' });
  });
  it('maps database errors by SQLSTATE or exact fixed text', () => {
    const messages = new Map<string, Code>([['Synthetic fixed text', 'db_check_violation']]);
    expect(mapError({ code: '23505', message: 'x', details: 'y' })).toEqual({ code: 'db_unique_violation' });
    expect(mapError({ code: '23P01' })).toEqual({ code: 'db_exclusion_violation' });
    expect(mapError({ code: '22008', message: 'x' })).toEqual({ code: 'db_error', sqlstate: '22008' });
    expect(mapError({ code: '08006' })).toEqual({ code: 'db_connection_failed', sqlstate: '08006' });
    expect(mapError({ code: 'PGRST116' })).toEqual({ code: 'db_no_rows' });
    expect(mapError({ code: 'PGRST999' })).toEqual({ code: 'db_request_failed' });
    expect(mapError({ code: 'P0001', message: 'Synthetic fixed text' }, messages)).toEqual({ code: 'db_check_violation' });
    expect(mapError({ code: 'P0001', message: 'Synthetic fixed text ' }, messages)).toEqual({ code: 'db_raised' });
  });
  it('maps Auth, system, network and parse errors to fixed codes', () => {
    expect(mapError({ __isAuthError: true, code: 'email_exists', message: 'x' })).toEqual({ code: 'auth_email_exists' });
    expect(mapError({ __isAuthError: true, code: 'Synthetic value' })).toEqual({ code: 'auth_failed' });
    expect(mapError(Object.assign(new Error('x'), { code: 'EPERM', syscall: 'open' }))).toEqual({ code: 'file_access_denied' });
    expect(mapError(Object.assign(new Error('x'), { code: 'ENOENT' }))).toEqual({ code: 'file_not_found' });
    expect(mapError(new DOMException('x', 'AbortError'))).toEqual({ code: 'aborted' });
    expect(mapError(new DOMException('x', 'TimeoutError'))).toEqual({ code: 'timeout' });
    expect(mapError(new TypeError('fetch failed', { cause: { code: 'ECONNREFUSED' } }))).toEqual({ code: 'connection_refused' });
    expect(mapError(new TypeError('fetch failed'))).toEqual({ code: 'network_failed' });
    expect(mapError((() => { try { JSON.parse('{'); } catch (error) { return error; } })())).toEqual({ code: 'syntax_error' });
  });
  it('treats anything else, including hostile objects, as internal_error', () => {
    const hostile = new Proxy({}, { get() { throw new Error('Synthetic value'); }, getPrototypeOf() { throw new Error('x'); } });
    for (const value of ['Synthetic value', 42, null, undefined, new RangeError('x'), { code: 'Synthetic value' }, hostile]) {
      expect(mapError(value)).toEqual({ code: 'internal_error' });
    }
  });
});

describe('output is counts and codes only', () => {
  it('accepts only the safe line shapes with registered keys', () => {
    for (const line of ['ok', 'rows 3', 'rows 0', 'files.rows 12', 'rows.2026-10-06 <5', 'suppressed.console 2',
      'error internal_error', 'error db_error sqlstate 22008', 'error csv_unclosed_quote row 2 column 1']) expect(isSafeLine(line), line).toBe(true);
    for (const line of ['ok ', 'rows 3 ', 'rows 3\r', 'Rows 3', 'rows -1', 'rows 1.5', 'rows <4', 'bogus 1', 'rows.bogus 1',
      'rows.2026-13-01 1', '2026-10-06 3', 'error', 'error bogus', 'error internal_error row x', 'error rows 2',
      'rows 3\nok', 'error internal_error sqlstate 2200']) expect(isSafeLine(line), line).toBe(false);
    expect(failureLine({ code: 'Synthetic value' as Code })).toBe('error internal_error');
    expect(failureLine({ code: 'db_error', sqlstate: '22008', row: 2 })).toBe('error db_error sqlstate 22008 row 2');
  });
  it('sorts counts and prints 1-4 in a by-date breakdown as <5', () => {
    const counts = new Counts();
    counts.add('rows', 2); counts.add('files'); counts.add('rows', 3);
    counts.addByDate('rows', '2026-10-06', 4); counts.addByDate('rows', '2026-10-07', 5); counts.addByDate('rows', '2026-10-08', 0);
    expect(counts.lines()).toEqual(['files 1', 'rows 5', 'rows.2026-10-06 <5', 'rows.2026-10-07 5', 'rows.2026-10-08 0']);
  });
  it('refuses unregistered keys, dates outside addByDate and bad increments', () => {
    const counts = new Counts();
    for (const bad of [() => counts.add('Synthetic value'), () => counts.add('rows.2026-10-06'), () => counts.add('rows', -1),
      () => counts.add('rows', 1.5), () => counts.addByDate('rows', 'Synthetic value'), () => counts.addByDate('bogus', '2026-10-06')]) {
      expect(bad).toThrow(MigrationError);
    }
    expect(counts.lines()).toEqual([]);
  });
});

describe('keyed refs (K11)', () => {
  const key = parseRefKey('ab'.repeat(32));
  it('are stable, kind-separated and 16 hex long', () => {
    expect(keyedRef('reg', 'P0001', key)).toBe('reg:8ae7b1ac7e4e2d1b');
    expect(keyedRef('app', 'P0001', key)).toBe('app:9baca499acd901a4');
    expect(keyedRef('reg', ' p0001\n', key)).toBe('reg:8ae7b1ac7e4e2d1b');
    expect(keyedRef('reg', 'caf\u00e9', key)).toBe(keyedRef('reg', 'cafe\u0301', key));
    expect(keyedRef('reg', 'P0001', parseRefKey('cd'.repeat(32)))).not.toBe('reg:8ae7b1ac7e4e2d1b');
  });
  it('refuse bad keys and IDs', () => {
    for (const text of ['ab'.repeat(31), 'ab'.repeat(33), 'zz'.repeat(32), ` ${'ab'.repeat(32)}`]) expect(() => parseRefKey(text)).toThrow(MigrationError);
    expect(parseRefKey(`${'AB'.repeat(32)}\r\n`)).toEqual(key);
    for (const id of ['', '   ', 'a\u0000b', 'x'.repeat(201)]) expect(() => keyedRef('reg', id, key)).toThrow(MigrationError);
    expect(() => keyedRef('reg', 'P0001', key.subarray(0, 16))).toThrow(MigrationError);
    expect(() => keyedRef('pid' as 'reg', 'P0001', key)).toThrow(MigrationError);
  });
});

describe('files and places', () => {
  it('hashes whole files', async () => {
    const file = join(temp, 'abc.txt');
    writeFileSync(file, 'abc');
    expect(await sha256File(file)).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });
  it('compares paths by prefix segments', () => {
    expect(isInside('D:/a/b', 'D:/a/b')).toBe(true);
    expect(isInside('D:/a/b/', 'D:/a/b/c.csv')).toBe(true);
    expect(isInside('D:/a/b', 'D:/a/bc')).toBe(false);
    expect(isInside('D:/a/b', 'D:/a')).toBe(false);
    if (process.platform === 'win32') expect(isInside('d:/A/B', 'D:\\a\\b\\c')).toBe(true);
  });
  it('names folders and files by fixed words, dates and counters', () => {
    for (const name of ['workbook.csv', 'load-plan.json', '01-classes.csv']) expect(safeName(name)).toBe(name);
    for (const name of ['', '.hidden', 'a/b', 'a\\b', 'A.csv', '..', 'a..b', 'x'.repeat(65), 'ห้อง.csv']) expect(() => safeName(name)).toThrow(MigrationError);
    expect(runName(new Date('2026-10-01T12:30:00Z'), 1)).toBe('20261001-1930-01');
    expect(runName(new Date('2026-09-30T17:30:00Z'), 12)).toBe('20261001-0030-12');
    for (const counter of [0, 100, 1.5]) expect(() => runName(new Date(), counter)).toThrow(MigrationError);
  });
  it('writes real runs only under the real-data root, synthetic runs never there, and nothing in the repo', async () => {
    const places = { originals: join(temp, 'repo', 'data'), realData: join(temp, 'real-data'), repo: join(temp, 'repo') };
    for (const dir of [places.originals, places.realData, join(temp, 'synthetic'), join(temp, 'out')]) mkdirSync(dir, { recursive: true });
    const original = join(places.originals, 'export.csv'), synthetic = join(temp, 'synthetic', 'input.csv'), workbook = join(places.realData, 'decisions.csv');
    for (const file of [original, synthetic, workbook]) writeFileSync(file, 'a\n');
    const at = new Date('2026-10-01T12:30:00Z');
    const first = await openRunFolder(join(temp, 'out'), [synthetic], at, places);
    expect(first).toEqual({ folder: join(temp, 'out', 'migration', '20261001-1930-01'), real: false });
    expect((await openRunFolder(join(temp, 'out'), [synthetic], at, places)).folder).toBe(join(temp, 'out', 'migration', '20261001-1930-02'));
    expect(await checkOutputRoot(places.realData, [original, synthetic], places)).toEqual({ real: true });
    expect(await checkOutputRoot(places.realData, [workbook], places)).toEqual({ real: true });
    expect(await caught(() => checkOutputRoot(join(temp, 'out'), [original], places))).toEqual({ code: 'root_not_allowed' });
    expect(await caught(() => checkOutputRoot(places.realData, [synthetic], places))).toEqual({ code: 'root_not_allowed' });
    expect(await caught(() => checkOutputRoot(places.originals, [original], places))).toEqual({ code: 'path_in_repo' });
    expect(await caught(() => checkOutputRoot(join(temp, 'missing'), [synthetic], places))).toEqual({ code: 'file_not_found' });
    // A link cannot hide an original: the check runs on real paths.
    symlinkSync(places.originals, join(temp, 'synthetic', 'link'), 'junction');
    expect(await caught(() => checkOutputRoot(join(temp, 'out'), [join(temp, 'synthetic', 'link', 'export.csv')], places))).toEqual({ code: 'root_not_allowed' });
  });
});
