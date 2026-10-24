import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { LAYOUT } from './layout.ts';
import { isSafeLine } from './output.ts';
import { R19_HEADERS } from './r19.ts';

// R19 canary (DATA_RULES rule 25): the real CLI runs in its own process over synthetic files. Every label, name and
// comment holds a "cx" marker; only the Owner's teacher codes may reach the run folder. No marker may reach stdout,
// stderr, a file or folder name, or a written file.
const cli = fileURLToPath(new URL('./cli.ts', import.meta.url));
const temp = mkdtempSync(join(tmpdir(), 'migration-test-'));
afterAll(() => rmSync(temp, { recursive: true, force: true }));
const token = Array.from(randomBytes(10), byte => String.fromCharCode(97 + byte % 26)).join('');
const cx = (label: string) => `cx${label}${token}`;
const MARKERS = new RegExp(`cx[a-z0-9]*${token}`, 'g');

const csv = (name: string, rows: string[][], mutate?: (text: string) => Buffer) => {
  const text = rows.map(row => row.map(value => `"${value.replaceAll('"', '""')}"`).join(',')).join('\r\n') + '\r\n';
  const path = join(temp, name);
  writeFileSync(path, mutate ? mutate(text) : text);
  return path;
};
const { width, headers } = LAYOUT.feedback;
// Session cells are readable; every other cell (student names, statuses, comments, notes, links) is a marker.
const session = (time: string) => Array.from({ length: width }, (_, index) => ({
  4: '30/9/2026 20:00:00', 5: cx('teacher'), 6: cx('class'), 7: cx('type'), 8: time, 9: cx('course'), 10: '3/3', 37: cx('lang'), 38: '1:30',
} as Record<number, string>)[index] ?? cx(`c${index}x`));

type Extra = { map?: string[][]; reference?: string[][]; rules?: string[][]; mutate?: (text: string) => Buffer };
function inputs(folder: string, { map = [], reference = [], rules = [], mutate }: Extra = {}) {
  mkdirSync(join(temp, folder));
  return {
    feedback: csv(join(folder, 'feedback.csv'), [Array.from({ length: width }, (_, index) => headers[index] ?? `Synthetic column ${index}`),
      session('26/9/2026 10:00:00'), session('27/9/2026 10:00:00'), session('3/10/2026 10:00:00')], mutate),
    reference: csv(join(folder, 'reference.csv'), [[...R19_HEADERS.reference], [cx('oldteacher'), '2026-09-01', '2026-09-30', '1,600.00'], ...reference]),
    map: csv(join(folder, 'map.csv'), [[...R19_HEADERS.teacherMap], ['reference', cx('oldteacher'), 'T01'], ['feedback', cx('teacher'), 'T01'], ...map]),
    rules: csv(join(folder, 'rules.csv'), [[...R19_HEADERS.rules], ['course', cx('course'), 'python-start', 'yes'],
      ['class_type', cx('type'), 'regular', 'yes'], ['language', cx('lang'), 'english', 'yes'], ...rules]),
  };
}
function run(files: ReturnType<typeof inputs>, out: string) {
  mkdirSync(out);
  const args = [cli, 'r19', '--feedback', files.feedback, '--reference', files.reference, '--teacher-map', files.map, '--rules', files.rules,
    '--root', out, '--basis', 'month', '--from', '2026-09-01', '--to', '2026-09-30'];
  const result = spawnSync(process.execPath, args, { encoding: 'utf8', env: { ...process.env, NODE_OPTIONS: '' }, timeout: 60_000 });
  const lines = (text: string) => text.split('\n').filter(Boolean);
  expect(result.stdout + result.stderr).not.toContain(token);
  for (const line of [...lines(result.stdout), ...lines(result.stderr)]) expect(isSafeLine(line), line).toBe(true);
  return { status: result.status, out: lines(result.stdout), err: lines(result.stderr) };
}
const walk = (folder: string) => readdirSync(folder, { recursive: true, encoding: 'utf8' });

describe('R19 canary: r19', { timeout: 60_000 }, () => {
  it('prints counts only and writes teacher codes, cents and positions only', () => {
    const out = join(temp, 'out-ok');
    const result = run(inputs('in-ok'), out);
    expect(result.status).toBe(0);
    expect(result.out).toEqual(expect.arrayContaining(['files 4', 'r19.feedback.rows 3', 'r19.feedback.out_of_window 1', 'r19.case_pass 1', 'ok']));
    const names = walk(out);
    for (const name of names) expect(name).not.toContain(token);
    const written = names.filter(name => /\.(csv|json)$/.test(name)).map(name => readFileSync(join(out, name), 'utf8')).join('\n');
    expect(written.match(MARKERS)).toBeNull();
    // The allowed values do flow, so the check above is not vacuous.
    expect(written).toContain('T01,160000,160000,0,matched');
  });
  it('refuses a bad map cell with its position only, before writing anything', () => {
    const out = join(temp, 'out-map');
    expect(run(inputs('in-map', { map: [['feedback', cx('other'), `${cx('code')} ${cx('name')}`]] }), out)).toEqual({ status: 1, out: [], err: ['error r19_input_invalid row 4 column 3'] });
    expect(walk(out)).toEqual([]);
  });
  it('refuses a bad rules value with its position only, before writing anything', () => {
    const out = join(temp, 'out-rules');
    expect(run(inputs('in-rules', { rules: [['course', cx('other'), cx('value'), 'yes']] }), out)).toEqual({ status: 1, out: [], err: ['error r19_input_invalid row 5 column 3'] });
    expect(walk(out)).toEqual([]);
  });
  it('writes a blocked run (unmapped label, unreadable amount, duplicate code) with positions and codes only', () => {
    const out = join(temp, 'out-blocked');
    const result = run(inputs('in-blocked', {
      map: [['reference', cx('oldtwo'), 'T01']],
      reference: [[cx('unmapped'), '2026-09-01', '2026-09-30', cx('amount')], [cx('oldtwo'), '2026-09-01', '2026-09-30', '1']],
    }), out);
    expect(result.status).toBe(0);
    expect(result.out).toEqual(expect.arrayContaining(['r19.teacher_map_missing 1', 'r19.amount_unavailable 1', 'r19.duplicate_record 1', 'r19.blocked 1', 'r19.case_pass 0']));
    const names = walk(out);
    for (const name of names) expect(name).not.toContain(token);
    const read = (file: string) => readFileSync(join(out, names.find(name => name.endsWith(file))!), 'utf8');
    expect(read('problems.csv')).toBe('file,row,code\r\nreference,3,teacher-map-missing\r\nreference,3,amount-unavailable\r\nreference,4,duplicate-record\r\n');
    expect([read('problems.csv'), read('teachers.csv'), read('manifest.json')].join('\n').match(MARKERS)).toBeNull();
  });
  it('refuses a feedback file that is not UTF-8 before writing anything', () => {
    const out = join(temp, 'out-bytes');
    expect(run(inputs('in-bytes', { mutate: text => Buffer.concat([Buffer.from(text, 'utf8'), Buffer.from([0xa1, 0xff])]) }), out)).toEqual({ status: 1, out: [], err: ['error file_not_utf8'] });
    expect(walk(out)).toEqual([]);
  });
});
