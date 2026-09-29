import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { createRefKeyCommand, projectCommand, refKeyPath } from './commands.ts';
import { mapError } from './errors.ts';
import { LAYOUT, type Role } from './layout.ts';
import { project, type Inputs } from './project.ts';
import { isWeakRefKey, parseRefKey } from './refs.ts';

// Tests for the fixes from Relief's 29 Sep skeptic review of R4 and Claude's 22:28 review (P3 #8).
const key = parseRefKey('0123456789abcdef'.repeat(4));
const options = { goLive: '2026-10-06', asOf: '2026-10-04', driftFrom: '2026-08-01', key };
function records(role: Role, rows: Record<number, string>[]) {
  const { width, headers } = LAYOUT[role];
  return [Array.from({ length: width }, (_, index) => headers[index] ?? `Synthetic column ${index}`),
    ...rows.map(values => Array.from({ length: width }, (_, index) => values[index] ?? ''))];
}
const klass = (f: Record<string, string>) => ({ 5: f.teacher ?? 'ครูซินเท', 6: 'Python Start', 7: f.start ?? '15Sep26', 8: f.code ?? '', 11: f.days ?? 'Sat',
  17: f.room ?? 'Room 1', 18: f.time ?? '10.00-11.30', 19: f.branch ?? 'Branch A', 21: f.roster ?? '', 25: f.end ?? '', 42: f.phone ?? '0844444444' });
const base = (classes: Record<number, string>[], registrations: Record<number, string>[] = []): Inputs => ({
  classdb: records('classdb', classes), registrations: records('registrations', registrations),
  applications: records('applications', [{ 6: 'APP-5', 2: 'teacher.e@example.test', 3: '0844444444' }]), feedback: records('feedback', []),
});
const rowOf = (result: ReturnType<typeof project>, tab: string, id: string) => result.tabs.find(t => t.name === tab)!.rows.find(r => r.row_id === id);

describe('R4 review fixes', () => {
  it('flags an unreadable or implausible date instead of dropping it, and shows the class', () => {
    const result = project(base([klass({ code: 'ab12', end: '30/09/2026' }), klass({ code: 'cd34', start: '15/09/2026', days: 'Sun' }), klass({ code: 'ef56', start: '10Aug69', days: 'Mon' })]), options);
    expect(rowOf(result, '07-schedule', 'cls:ab12')!.problems).toContain('end_date_suspect');
    expect(result.plan.classes.find(c => c.row_id === 'cls:ab12')).toMatchObject({ ends_on: null, end_suspect: true, suggested: true });
    for (const id of ['cls:cd34', 'cls:ef56']) expect(rowOf(result, '07-schedule', id)!.problems, id).toContain('start_date_suspect');
    expect(rowOf(result, '01-running-classes', 'cls:cd34')!.starts_on).toBe('15/09/2026');
  });
  it('withholds a teacher label that holds a phone, link or email, and flags it', () => {
    const result = project(base([klass({ code: 'ab12', teacher: 'ครูเอ 081-111-1111' })]), options);
    const running = rowOf(result, '01-running-classes', 'cls:ab12')!;
    expect(running.teacher).toBe('');
    expect(running.problems).toContain('name_review');
    expect(JSON.stringify(result.plan) + JSON.stringify(result.tabs)).not.toContain('111-1111');
  });
  it('keys rooms by branch, so one label at two branches is two rooms and no clash', () => {
    const result = project(base([klass({ code: 'ab12', branch: 'Branch A' }), klass({ code: 'cd34', branch: 'Branch B', phone: '0855555555' })]), options);
    expect(result.tabs.find(t => t.name === '04-rooms')!.rows).toHaveLength(2);
    expect(result.tabs.find(t => t.name === '08-clashes')!.rows).toEqual([]);
  });
  it('keeps a length outside 15-480 minutes out of the weekly pattern (K4) and flags it', () => {
    const result = project(base([klass({ code: 'ab12', time: '09.00-18.00' }), klass({ code: 'cd34', time: '17.00-17.10', days: 'Sun' })]), options);
    for (const id of ['cls:ab12', 'cls:cd34']) {
      expect(result.plan.classes.find(c => c.row_id === id)!.pattern, id).toEqual([]);
      expect(rowOf(result, '07-schedule', id)!.problems, id).toContain('pattern_missing');
    }
  });
  it('skips a student ID that cannot be a ref, counts it, and goes on', () => {
    const result = project(base([klass({ code: 'ab12', roster: `P001 ${'P'.repeat(250)} P002` })], [{ 1: 'P001', 2: 'x', 7: 'สมหญิง' }]), options);
    expect(result.plan.pupils).toHaveLength(2);
    expect(result.counts.lines()).toContain('pupils.skipped 1');
  });
  it('pre-fills load only for teachers and pupils of a suggested running class', () => {
    const result = project(base([klass({ code: 'ab12', end: '30Sep26', roster: 'P001', start: '01Aug26' })], [{ 1: 'P001', 2: 'x', 7: 'สมหญิง' }]), { ...options, driftFrom: '2026-07-01' });
    const teacher = result.tabs.find(t => t.name === '03-teachers')!.rows[0], pupil = result.tabs.find(t => t.name === '09-roster')!.rows[0];
    expect(rowOf(result, '01-running-classes', 'cls:ab12')).toMatchObject({ suggested: 'no', decision: 'skip' });
    expect([teacher.decision, pupil.decision]).toEqual(['', '']);
  });
  it('sends an odd-shaped unique code to the codes tab, and never lets it steal a report', () => {
    const inputs = base([klass({ code: 'ab12', start: '01Jul26' }), klass({ code: 'python', start: '01Jan24' })]);
    const feedback = records('feedback', [{ 4: '26/9/2026 20:00:00', 6: 'AB12 Python class', 8: '26/9/2026 10:00:00' }]);
    const result = project({ ...inputs, feedback }, options);
    expect(rowOf(result, '01-running-classes', 'cls:ab12')!.last_report).toBe('2026-09-26');
    expect(result.tabs.find(t => t.name === '01-running-classes')!.rows.map(r => r.row_id)).toEqual(['cls:ab12']);
  });
});

describe('real runs: the one ref key and the header fingerprint', () => {
  const temp = mkdtempSync(join(tmpdir(), 'migration-test-'));
  afterAll(() => rmSync(temp, { recursive: true, force: true }));
  // Stand-ins: "real" means outside the synthetic root, which here is a sub-folder the inputs are not in.
  const places = { originals: join(temp, 'repo', 'data'), realData: join(temp, 'real-data'), repo: join(temp, 'repo'), synthetic: [join(temp, 'synthetic')] };
  for (const dir of [places.originals, places.realData, places.synthetic[0], join(temp, 'exports')]) mkdirSync(dir, { recursive: true });
  const io = { lines: [] as string[], out(line: string) { this.lines.push(line); } };
  const csv = (role: Role, rename?: number) => {
    const rows = records(role, role === 'classdb' ? [klass({ code: 'ab12' })] : []);
    if (rename !== undefined) rows[0][rename] = 'Synthetic renamed';
    return rows.map(row => row.map(value => `"${value}"`).join(',')).join('\r\n') + '\r\n\r\n';   // with a trailing blank line
  };
  const exportsAt = (folder: string, rename?: number) => {
    mkdirSync(join(temp, 'exports', folder), { recursive: true });
    return Object.fromEntries((['classdb', 'registrations', 'applications', 'feedback'] as Role[]).map(role => {
      const path = join(temp, 'exports', folder, `${role}.csv`);
      writeFileSync(path, csv(role, role === 'classdb' ? rename : undefined));
      return [role, path];
    })) as Record<Role, string>;
  };
  const args = (files: Record<Role, string>, keyFile: string) => ['--classdb', files.classdb, '--registrations', files.registrations,
    '--applications', files.applications, '--feedback', files.feedback, '--key', keyFile, '--root', places.realData, '--go-live', '2026-10-06', '--as-of', '2026-10-04'];
  const caught = async (work: () => Promise<unknown>) => { try { await work(); } catch (error) { return mapError(error); } return null; };

  it('creates the ref key once, strong, under the real-data root', async () => {
    await createRefKeyCommand(io, [], places);
    const key = parseRefKey(readFileSync(refKeyPath(places), 'utf8'));
    expect(isWeakRefKey(key)).toBe(false);
    expect(await caught(() => createRefKeyCommand(io, [], places))).toEqual({ code: 'file_exists' });
    expect(isWeakRefKey(parseRefKey('ab'.repeat(32)))).toBe(true);
  });
  it('refuses a real run with another key file or a weak key', async () => {
    const files = exportsAt('one');
    writeFileSync(join(temp, 'other-key.txt'), '0123456789abcdef'.repeat(4));
    expect(await caught(() => projectCommand(io, args(files, join(temp, 'other-key.txt')), places))).toEqual({ code: 'root_not_allowed' });
  });
  it('records the header fingerprint at the first real run and stops a later run whose header changed', async () => {
    const first = await caught(() => projectCommand(io, args(exportsAt('two'), refKeyPath(places)), places));
    expect(first).toBeNull();
    expect(io.lines).toContain('headers.recorded 1');
    const recorded = readFileSync(join(places.realData, 'migration', 'header-fingerprint.json'), 'utf8');
    expect(recorded).not.toContain('9cid');
    expect(await caught(() => projectCommand(io, args(exportsAt('three'), refKeyPath(places)), places))).toBeNull();
    expect(io.lines).toContain('headers.checked 1');
    expect(await caught(() => projectCommand(io, args(exportsAt('four', 5), refKeyPath(places)), places))).toEqual({ code: 'layout_mismatch', row: 1, column: 6 });
    expect(readdirSync(join(places.realData, 'migration')).filter(name => /^\d{8}-/.test(name))).toHaveLength(2);
  });
});

describe('D4 branches (Owner, 29 Sep)', () => {
  it('pre-fills the canonical branch when a label points at exactly one of the four, and flags the rest', () => {
    const labels = ['SY', 'Pinklao', 'สาขาเอกมัย', 'Online (Zoom)', 'Eakamai', 'Siam', 'SY / PK'];
    const result = project(base(labels.map((branch, index) => klass({ code: `ab${10 + index}`, branch }))), options);
    const rows = result.tabs.find(t => t.name === '05-branches')!.rows;
    expect(Object.fromEntries(rows.map(row => [row.label, [row.branch ?? '', row.problems]]))).toEqual({
      'SY': ['Samyan', ''], 'Pinklao': ['Pinklao', ''], 'สาขาเอกมัย': ['Ekkamai', ''], 'Online (Zoom)': ['Online', ''], 'Eakamai': ['Ekkamai', ''],
      'Siam': ['', 'branch_unmapped'], 'SY / PK': ['', 'branch_unmapped'],
    });
  });
});
