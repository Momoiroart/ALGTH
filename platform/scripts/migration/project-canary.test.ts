import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { LAYOUT, type Role } from './layout.ts';
import { isSafeLine } from './output.ts';

// R4 canary (MIGRATION_PLAN 7.8): the real CLI runs in its own process over four synthetic exports. Every column
// outside the allow-list holds a "cx" marker; allowed free-text fields hold "ok" markers. Nothing may reach stdout,
// stderr or a file or folder name; no cx marker, phone or raw ID may reach the workbook or the load plan; and the
// load plan may only have its allow-listed fields.
const cli = fileURLToPath(new URL('./cli.ts', import.meta.url));
const temp = mkdtempSync(join(tmpdir(), 'migration-test-'));
afterAll(() => rmSync(temp, { recursive: true, force: true }));
const letters = () => Array.from(randomBytes(10), byte => String.fromCharCode(97 + byte % 26)).join('');
const token = letters();
const cx = (label: string) => `cx${label}${token}`;
const ok = (label: string) => `ok${label}${token}`;
const PHONE = '0811111111';

function file(role: Role, name: string, rows: Record<number, string>[], mutate?: (text: string) => Buffer) {
  const { width, headers } = LAYOUT[role];
  const header = Array.from({ length: width }, (_, index) => headers[index] ?? `Synthetic column ${index}`);
  const body = rows.map(values => Array.from({ length: width }, (_, index) => values[index] ?? cx(`${role}c${index}x`)));
  const text = [header, ...body].map(row => row.map(value => `"${value.replaceAll('"', '""')}"`).join(',')).join('\r\n') + '\r\n';
  const path = join(temp, name);
  writeFileSync(path, mutate ? mutate(text) : text);
  return path;
}
const exportsFor = (folder: string, mutate?: Partial<Record<Role, (text: string) => Buffer>>) => {
  mkdirSync(join(temp, folder), { recursive: true });
  return {
    classdb: file('classdb', join(folder, 'classdb.csv'), [{
      2: `${cx('status')} open`, 5: ok('label'), 6: `${ok('course')} Python Start`, 7: '10Aug26', 8: 'ab12', 11: 'Sat', 17: ok('room'),
      18: '10.00-11.30', 19: ok('branch'), 20: ok('coursetwo'), 21: 'P001', 25: '', 29: '', 42: `'${PHONE}`,
    }], mutate?.classdb),
    registrations: file('registrations', join(folder, 'registrations.csv'), [{ 1: 'P001', 7: `ด.ช. ${ok('first')} ${cx('surname')}`, 13: `${cx('engfirst')} ${cx('englast')}` }], mutate?.registrations),
    applications: file('applications', join(folder, 'applications.csv'), [{ 2: `${ok('mail')}@example.test`, 3: PHONE, 6: cx('appkey'), 42: `${cx('mailtwo')}@example.test` }], mutate?.applications),
    feedback: file('feedback', join(folder, 'feedback.csv'), [{ 4: '26/9/2026 20:00:00', 6: `AB12 ${cx('classlabel')}`, 8: '26/9/2026 10:00:00' }], mutate?.feedback),
  };
};
const keyFile = join(temp, 'ref-key.txt');
writeFileSync(keyFile, 'ab'.repeat(32));

function run(inputs: Record<Role, string>, out: string) {
  mkdirSync(out, { recursive: true });
  const args = [cli, 'project', '--classdb', inputs.classdb, '--registrations', inputs.registrations, '--applications', inputs.applications,
    '--feedback', inputs.feedback, '--key', keyFile, '--root', out, '--go-live', '2026-10-06', '--as-of', '2026-10-04'];
  const result = spawnSync(process.execPath, args, { encoding: 'utf8', env: { ...process.env, NODE_OPTIONS: '' }, timeout: 60_000 });
  const lines = (text: string) => text.split('\n').filter(Boolean);
  expect(result.stdout + result.stderr).not.toContain(token);
  expect(result.stdout + result.stderr).not.toContain(PHONE);
  for (const line of [...lines(result.stdout), ...lines(result.stderr)]) expect(isSafeLine(line), line).toBe(true);
  return { status: result.status, out: lines(result.stdout), err: lines(result.stderr) };
}
const walk = (folder: string) => readdirSync(folder, { recursive: true, encoding: 'utf8' });

describe('R4 canary: project', { timeout: 60_000 }, () => {
  it('prints counts only and keeps every value outside the allow-list out of every file', () => {
    const out = join(temp, 'out-ok');
    const result = run(exportsFor('in-ok'), out);
    expect(result.status).toBe(0);
    expect(result.out).toEqual(expect.arrayContaining(['files 4', 'classes.suggested 1', 'pupils 1', 'teachers 1', 'ok']));
    const names = walk(out);
    expect(names.filter(name => name.endsWith('.csv'))).toHaveLength(9);
    for (const name of names) expect(name).not.toContain(token);
    const run1 = join(out, 'migration', readdirSync(join(out, 'migration'))[0]);
    const written = names.filter(name => /\.(csv|json)$/.test(name)).map(name => readFileSync(join(out, name), 'utf8')).join('\n');
    expect(written.match(new RegExp(`cx[a-z0-9]*${token}`, 'g'))).toBeNull();
    for (const secret of [PHONE, PHONE.slice(1), 'P001']) expect(written).not.toContain(secret);
    // Allowed fields do flow, so the check above is not vacuous.
    for (const allowed of [ok('label'), ok('course'), ok('room'), ok('branch'), ok('first'), `${ok('mail')}@example.test`]) expect(written).toContain(allowed);
    const plan = JSON.parse(readFileSync(join(run1, 'load-plan.json'), 'utf8'));
    expect(Object.keys(plan).sort()).toEqual(['as_of', 'branches', 'clashes', 'classes', 'courses', 'drift_from', 'go_live', 'pupils', 'rooms', 'teachers', 'version']);
    expect(Object.keys(plan.classes[0]).sort()).toEqual(['branch_row', 'code', 'course_row', 'end_suspect', 'ends_on', 'hash', 'members', 'parts', 'pattern', 'room_row', 'row_id', 'starts_on', 'suggested', 'teacher_row']);
    expect(Object.keys(plan.classes[0].parts).sort()).toEqual(['days', 'minutes', 'start']);
    expect(Object.keys(plan.teachers[0]).sort()).toEqual(['email', 'hash', 'label', 'ref', 'row_id']);
    expect(Object.keys(plan.pupils[0]).sort()).toEqual(['display_name', 'hash', 'row_id']);
    expect(Object.keys(plan.rooms[0]).sort()).toEqual(['branch_row', 'hash', 'row_id']);
    for (const list of ['branches', 'courses']) expect(Object.keys(plan[list][0]).sort()).toEqual(['hash', 'row_id']);
    const manifest = JSON.parse(readFileSync(join(run1, 'manifest.json'), 'utf8'));
    expect(manifest.ref_key_fingerprint).toMatch(/^[0-9a-f]{16}$/);
    expect(manifest.files.map((f: { role: string; sha256: string }) => [f.role, /^[0-9a-f]{64}$/.test(f.sha256)])).toEqual([['classdb', true], ['registrations', true], ['applications', true], ['feedback', true]]);
  });
  it('keeps every value outside the allow-list out on the other paths too: codes tab, unmatched teacher, odd pupils (review P3)', () => {
    const folder = 'in-paths';
    mkdirSync(join(temp, folder), { recursive: true });
    const OTHER = '0899999999';
    const inputs = {
      classdb: file('classdb', join(folder, 'classdb.csv'), [
        // No code (codes tab), a teacher phone with no application, an unreadable time and a meeting link in the room.
        { 2: cx('status'), 5: `${ok('labeltwo')} LINE ${cx('lineid')}`, 6: 'Python Start', 7: '28Sep26', 8: '', 11: 'Sun', 17: `zoom.us/j/${cx('meeting')}`,
          18: cx('time'), 19: 'SY', 20: '', 21: 'P002 p002', 25: '', 29: '', 42: OTHER },
        // One code on two rows (codes tab, duplicate_code); pupils without a registration or with an English name only.
        { 2: 'open', 5: ok('labelthree'), 6: 'Mars Academy', 7: `${cx('startnote')} 12`, 8: 'cd34', 11: 'Mon/Wed', 17: 'Room 3.1', 18: '17.00-18.30',
          19: 'Pinklao', 20: '', 21: 'P003 P004', 25: '01Jan00', 29: '', 42: `'${PHONE}` },
        { 2: 'open', 5: ok('labelthree'), 6: 'Mars Academy', 7: '01Jul26', 8: 'CD34', 11: 'Tue', 17: 'Room 31', 18: '17.00-18.30',
          19: 'Pinklao', 20: '', 21: 'P005', 25: '', 29: '', 42: `'${PHONE}` },
        // A course and a branch label that hold contacts, on a running class and a codes-tab class.
        { 2: 'open', 5: ok('labelfour'), 6: `Python lin.ee/${cx('courselink')}`, 7: '20Sep26', 8: 'gh78', 11: 'Wed', 17: 'Room 4', 18: '10.00-11.30',
          19: `Samyan ${cx('branchphone')} 081-222-3333`, 20: '', 21: '', 25: '', 29: '', 42: `'${PHONE}` },
      ]),
      registrations: file('registrations', join(folder, 'registrations.csv'), [
        { 1: 'P002', 7: `${ok('dupone')} ${cx('dupsurname')}` }, { 1: 'P002', 7: `${ok('duptwo')}` },
        { 1: 'P004', 7: '', 13: `${ok('engonly')} ${cx('englastonly')}` }, { 1: 'P005', 7: `ok${token.slice(0, 8)}\u200Bcx${token.slice(0, 8)}` },
      ]),
      applications: file('applications', join(folder, 'applications.csv'), [{ 2: `${ok('mailtwo')}@example.test`, 3: PHONE, 6: cx('appkeytwo') }]),
      feedback: file('feedback', join(folder, 'feedback.csv'), [
        { 4: '26/9/2026 20:00:00', 6: `CD34 ${cx('labelfb')}`, 8: '26/9/2026 17:00:00' },
        { 4: '30/10/2026 20:00:00', 6: `CD34 ${cx('future')}`, 8: '30/10/2026 17:00:00' },
      ]),
    };
    const out = join(temp, 'out-paths');
    const result = run(inputs, out);
    expect(result.status).toBe(0);
    const names = walk(out);
    for (const name of names) expect(name).not.toContain(token);
    const written = names.filter(name => /\.(csv|json)$/.test(name)).map(name => readFileSync(join(out, name), 'utf8')).join('\n');
    expect(written.match(new RegExp(`cx[a-z0-9]*${token}`, 'g'))).toBeNull();
    for (const secret of [PHONE, OTHER, OTHER.slice(1), 'P002', 'P003', 'zoom.us', 'lin.ee', '081-222-3333', `cx${token.slice(0, 8)}`]) expect(written).not.toContain(secret);
    expect(written).toContain(`ok${token.slice(0, 8)}`);
    // The allowed fields of these paths do flow, so the check above is not vacuous.
    for (const allowed of [ok('labelthree'), ok('duptwo'), ok('engonly')]) expect(written).toContain(allowed);
  });
  it('refuses a file that is not UTF-8 before writing anything', () => {
    const out = join(temp, 'out-bytes');
    const inputs = exportsFor('in-bytes', { registrations: text => Buffer.concat([Buffer.from(text, 'utf8'), Buffer.from([0xa1, 0xff])]) });
    expect(run(inputs, out)).toEqual({ status: 1, out: [], err: ['error file_not_utf8'] });
    expect(walk(out)).toEqual([]);
  });
  it('refuses a changed layout with the position only', () => {
    const out = join(temp, 'out-layout');
    const inputs = exportsFor('in-layout', { classdb: text => Buffer.from(text.replace('"9cid"', `"${cx('header')}"`), 'utf8') });
    expect(run(inputs, out)).toEqual({ status: 1, out: [], err: ['error layout_mismatch row 1 column 9'] });
    expect(walk(out)).toEqual([]);
  });
});
