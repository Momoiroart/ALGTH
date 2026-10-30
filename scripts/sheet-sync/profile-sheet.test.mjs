import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync, symlinkSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { LIMITS, profileCsv, safeError } from './profile-sheet.mjs';

const cli = fileURLToPath(new URL('./profile-sheet.mjs', import.meta.url));
const canary = 'SYNTHETIC_PRIVATE_CANARY@example.invalid';
function withInput(contents, callback) {
  const directory = mkdtempSync(join(tmpdir(), 'synthetic-sheet-profiler-'));
  const path = join(directory, `${canary}.csv`);
  try {
    writeFileSync(path, contents);
    callback(path);
  } finally {
    assert.equal(dirname(resolve(directory)), resolve(tmpdir()));
    assert.ok(basename(directory).startsWith('synthetic-sheet-profiler-'));
    rmSync(directory, { recursive: true, force: true });
  }
}
const catchError = (callback) => { try { callback(); } catch (error) { return error; } return null; };
const run = (args, nodeArgs = []) => spawnSync(process.execPath, [...nodeArgs, cli, ...args], { encoding: 'utf8' });
test('CLI runs through a directory junction with the same redacted output', () => {
  withInput('id\nx', (path) => {
    const linked = join(dirname(path), 'cli-link');
    symlinkSync(dirname(cli), linked, 'junction');
    try {
      const result = spawnSync(process.execPath, [join(linked, 'profile-sheet.mjs'), '--input', path], { encoding: 'utf8' });
      assert.equal(result.status, 0);
      assert.equal(result.stderr, '');
      assert.equal(result.stdout, run(['--input', path]).stdout);
      assert.notEqual(result.stdout, '');
    } finally {
      unlinkSync(linked);
    }
  });
});
function assertSafeFailure(result, code) {
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.deepEqual(Object.keys(JSON.parse(result.stderr)), ['error']);
  assert.equal(JSON.parse(result.stderr).error.code, code);
  assert.ok(!result.stderr.includes(canary));
  assert.ok(!result.stderr.includes('.csv'));
  assert.ok(!result.stderr.includes('stack'));
}

test('counts records with quoted commas, escaped quotes, embedded newlines and BOM', () => {
  const result = profileCsv('\uFEFFclass_code,teacher\r\n"demo,1","a""b\nc"\r\nx,y\r\nx,y\r\nx,y\r\nx,y\r\n');
  assert.deepEqual(result, {
    rows: 5, columnCount: 2,
    columns: [
      { index: 1, header: 'class_code', filled: 5, types: { numericLike: 0, booleanLike: 0, text: 5 } },
      { index: 2, header: 'teacher', filled: 5, types: { numericLike: 0, booleanLike: 0, text: 5 } },
    ],
  });
});

test('only exact safe headers survive; body values never enter the report', () => {
  const result = profileCsv(`${canary}, name,NAME,name\n${canary},x,x,x`);
  assert.deepEqual(result.columns.map((column) => column.header), ['column_1', 'column_2', 'column_3', 'name']);
  assert.ok(!JSON.stringify(result).includes(canary));
  assert.ok(result.columns.every((column) => column.filled === '<5'));
});

test('suppresses small fill counts and exposes no complementary counts or percentages', () => {
  const result = profileCsv('id,room\n1,\n2,\n3,\n4,\n5,x');
  assert.equal(result.columns[0].filled, 5);
  assert.equal(result.columns[1].filled, '<5');
  assert.deepEqual(Object.keys(result.columns[1]), ['index', 'header', 'filled', 'types']);
});

test('small empty counts cannot be reconstructed from rows minus filled or type bins', () => {
  for (const shapes of [false, true]) {
    const result = profileCsv(`id\n${Array(10).fill('synthetic').join('\n')}\n\n\n\n`, { shapes });
    assert.equal(result.rows, 13);
    assert.equal(result.columns[0].filled, 'suppressed');
    assert.equal(result.columns[0].types, 'suppressed');
    if (shapes) assert.equal(result.columns[0].shapes, 'suppressed');
  }
});

test('base type totals also suppress small differences even without shape mode', () => {
  const input = `id\n${[...Array(8).fill('123'), ...Array(5).fill('synthetic')].join('\n')}`;
  assert.equal(profileCsv(input).columns[0].types, 'suppressed');
});

test('header only, trailing empty cell, blank records and line endings have defined counts', () => {
  assert.equal(profileCsv('id').rows, 0);
  assert.equal(profileCsv('id,room\nx,').rows, 1);
  assert.equal(profileCsv('id\rx\ry\r').rows, 2);
  assert.equal(profileCsv('id\n\n').rows, 1);
});

test('malformed header and body CLI canaries emit codes and coordinates only', () => {
  for (const input of [`"${canary}`, `id\n"${canary}"bad`, `id\n${canary},x`]) {
    withInput(input, (path) => assertSafeFailure(run(['--input', path]), input.endsWith(',x') ? 'CSV_WIDTH' : 'CSV_QUOTE'));
  }
});

test('missing path and invalid arguments never expose their content', () => {
  assertSafeFailure(run(['--input', join(tmpdir(), canary, 'absent.csv')]), 'INPUT_READ');
  assertSafeFailure(run([canary]), 'ARGUMENTS');
  assertSafeFailure(run([]), 'ARGUMENTS');
});

test('keyCheck and over500 give only 0/>0 and yes/no, matching the reader\'s key and cell rules', () => {
  const long = 'x'.repeat(501);
  const result = profileCsv(`id,room\nK1,${long}\nK2,x\nK1,x\n K3 ,x\n,x\nK4,${'y'.repeat(500)}`, { keyColumn: 'A', longCells: true });
  assert.deepEqual(result.keyCheck, { index: 1, duplicates: '>0', keyShaped: 'yes' });
  assert.deepEqual(result.columns.map(column => column.over500), ['0', '>0']);
  assert.ok(!JSON.stringify(result).includes('K1'));
  assert.deepEqual(profileCsv('id\nA-1\nB/2\nC.3', { keyColumn: 'A' }).keyCheck, { index: 1, duplicates: '0', keyShaped: 'no' });
  // over500 stays even where the fill count is suppressed; without the options nothing new appears.
  assert.equal(profileCsv(`id\n${long}`, { longCells: true }).columns[0].over500, '>0');
  assert.deepEqual(Object.keys(profileCsv('id\nx')), ['rows', 'columnCount', 'columns']);
  for (const keyColumn of ['B', 'a', '1', ''])
    assert.equal(safeError(catchError(() => profileCsv('id\nx', { keyColumn }))).code, 'ARGUMENTS', keyColumn);
});

test('the check CLI options are opt-in and strict', () => {
  withInput(`id,room\n${canary},x\n${canary},y`, path => {
    const result = run(['--input', path, '--key-column', 'A', '--long-cells']);
    assert.equal(result.status, 0);
    assert.ok(!result.stdout.includes(canary));
    assert.deepEqual(JSON.parse(result.stdout).keyCheck, { index: 1, duplicates: '>0', keyShaped: 'no' });
    for (const args of [['--key-column'], ['--key-column', 'a'], ['--key-column', 'C'], ['--long-cells', '--long-cells'], ['--key-column', 'A', '--key-column', 'B']])
      assertSafeFailure(run(['--input', path, ...args]), 'ARGUMENTS');
  });
});

test('invalid UTF-8 is rejected without decoder details', () => {
  withInput(Buffer.from([0xff, 0xfe]), (path) => assertSafeFailure(run(['--input', path]), 'ENCODING'));
});

test('success CLI output has no filename, arbitrary header or body value', () => {
  withInput(`${canary}\n${canary}`, (path) => {
    const result = run(['--input', path]);
    assert.equal(result.status, 0);
    assert.equal(result.stderr, '');
    assert.ok(!result.stdout.includes(canary));
    assert.deepEqual(JSON.parse(result.stdout), {
      rows: 1, columnCount: 1, columns: [{ index: 1, header: 'column_1', filled: '<5', types: 'suppressed' }],
    });
  });
});

test('shape CLI is opt-in and preserves redaction and argument failures', () => {
  withInput(`${canary}\n${Array(5).fill(canary).join('\n')}`, path => {
    const result = run(['--input', path, '--shapes']);
    assert.equal(result.status, 0);
    assert.equal(result.stderr, '');
    assert.ok(!result.stdout.includes(canary));
    assert.equal(JSON.parse(result.stdout).columns[0].shapes.counts.emailLike, 5);
    assert.equal(JSON.parse(run(['--input', path]).stdout).columns[0].shapes, undefined);
    assertSafeFailure(run(['--input', path, '--shapes', canary]), 'ARGUMENTS');
  });
});

test('coarse lexical types have no samples or guessed dates and suppress rare partitions', () => {
  const values = ['001', '-12.5', '+0', '123', '4', 'true', 'FALSE', 'True', 'false', 'true',
    '2026-10-20', '01/02/03', 'not a date', canary, '123e5'];
  const column = profileCsv(`id\n${values.join('\n')}`).columns[0];
  assert.deepEqual(column.types, { numericLike: 5, booleanLike: 5, text: 5 });
  assert.ok(!JSON.stringify(column).includes(canary));
  // Publishing text=5 alongside filled=6 would reveal the lone numeric cell.
  assert.equal(profileCsv(`id\n1\n${Array(5).fill(canary).join('\n')}`).columns[0].types, 'suppressed');
  assert.equal(profileCsv('id\n\n').columns[0].types, 'suppressed');
});

test('bounded input, columns, cells and records fail with mapped errors', () => {
  for (const [input, code] of [
    ['', 'EMPTY_INPUT'],
    ['x'.repeat(LIMITS.bytes + 1), 'INPUT_LIMIT'],
    [Array(LIMITS.columns + 1).fill('id').join(','), 'COLUMN_LIMIT'],
    ['x'.repeat(LIMITS.cellCharacters + 1), 'CELL_LIMIT'],
    ['id\n' + 'x\n'.repeat(LIMITS.rows + 1), 'ROW_LIMIT'],
    ['id\nx"y', 'CSV_QUOTE'],
  ]) assert.throws(() => profileCsv(input), (error) => safeError(error).code === code);
});

test('unknown thrown values and hostile error properties are never serialized', () => {
  const error = new Error(canary, { cause: canary });
  Object.defineProperty(error, 'code', { get() { throw new Error(canary); } });
  assert.deepEqual(safeError(error), { code: 'INTERNAL', row: 0, column: 0 });
  assert.deepEqual(safeError(canary), { code: 'INTERNAL', row: 0, column: 0 });
});

test('top-level exception and rejection handlers suppress canary messages and stacks', () => {
  for (const action of [`throw new Error('${canary}')`, `Promise.reject(new Error('${canary}'))`]) {
    withInput('id\nx', (path) => {
      const preload = `data:text/javascript,setImmediate(()=>{${action}})`;
      assertSafeFailure(run(['--input', path], ['--import', preload]), 'INTERNAL');
    });
  }
});
