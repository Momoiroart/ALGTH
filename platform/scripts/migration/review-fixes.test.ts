import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { createRefKeyCommand, projectCommand, refKeyPath } from './commands.ts';
import { mapError } from './errors.ts';
import { LAYOUT, type Role } from './layout.ts';
import { project, type Inputs } from './project.ts';
import { displayName } from './parse.ts';
import { privacyCounts, teacherFullName, teacherLabelHoldsContact } from './privacy.ts';
import { contactReason, holdsAddress, holdsContact, oneWordReason } from './screen.ts';
import { isWeakRefKey, parseRefKey } from './refs.ts';
import { decide } from './workbook.ts';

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
    // The workbook shows only the date read from the cell, or '?' (Claude P3 #4).
    expect(rowOf(result, '01-running-classes', 'cls:cd34')!.starts_on).toBe('?');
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
  it('records no header fingerprint when the first real run has a wrong layout (review P3)', async () => {
    const files = exportsAt('narrow');
    const narrow = records('classdb', [klass({ code: 'ab12' })]).map(row => row.slice(0, -1));
    writeFileSync(files.classdb, narrow.map(row => row.map(value => `"${value}"`).join(',')).join('\r\n') + '\r\n');
    expect(await caught(() => projectCommand(io, args(files, refKeyPath(places)), places))).toEqual({ code: 'layout_mismatch', row: 1, column: 54 });
    expect(existsSync(join(places.realData, 'migration', 'header-fingerprint.json'))).toBe(false);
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
  }, 60_000);   // four real projections in a row: allow for a loaded PC (Claude 01:06 P3)
});

describe('D4 branches (Owner, 29 Sep)', () => {
  it('pre-fills the canonical branch when a label points at exactly one of the four, and flags the rest', () => {
    const labels = ['SY', 'Pinklao', 'สาขาเอกมัย', 'Online (Zoom)', 'Eakamai', 'Siam', 'SY / PK'];
    const result = project(base(labels.map((branch, index) => klass({ code: `ab${10 + index}`, branch }))), options);
    const rows = result.tabs.find(t => t.name === '05-branches')!.rows;
    // 'Online (Zoom)' is withheld (rule 12: a meeting word) but still suggests Online.
    expect(rows.map(row => [row.label, row.branch ?? '', row.problems])).toEqual([
      ['SY', 'Samyan', ''], ['Pinklao', 'Pinklao', ''], ['สาขาเอกมัย', 'Ekkamai', ''], ['', 'Online', 'name_review'], ['Eakamai', 'Ekkamai', ''],
      ['Siam', '', 'branch_unmapped'], ['SY / PK', '', 'branch_unmapped'],
    ]);
  });
});

describe("Claude's 23:49 review of R4: rule 12 and privacy", () => {
  const tab = (result: ReturnType<typeof project>, name: string) => result.tabs.find(t => t.name === name)!.rows;
  it('withholds and flags a room label that may hold a meeting link, ID or passcode, everywhere it would show (P2 #3)', () => {
    const result = project(base([klass({ code: 'ab12', room: 'Zoom 812 345 6789 pass 1234' }), klass({ code: 'cd34', room: 'Room 2', days: 'Sun' })]), options);
    expect(tab(result, '04-rooms').map(row => [row.label, row.problems])).toEqual([['', 'room_unmapped name_review'], ['Room 2', 'room_unmapped']]);
    expect(rowOf(result, '01-running-classes', 'cls:ab12')!.room).toBe('');
    expect(JSON.stringify(result.tabs)).not.toContain('6789');
  });
  it('withholds a teacher label with a LINE ID, and flags one that may be a full name', () => {
    const result = project(base([klass({ code: 'ab12', teacher: 'ครูแอน LINE anniekru' }), klass({ code: 'cd34', teacher: 'ครู Ann Smith', days: 'Sun' }),
      klass({ code: 'ef56', teacher: 'ครูแอน', days: 'Mon' })]), options);
    expect(['cls:ab12', 'cls:cd34', 'cls:ef56'].map(id => [rowOf(result, '01-running-classes', id)!.teacher, rowOf(result, '01-running-classes', id)!.problems]))
      .toEqual([['', 'name_review'], ['ครู Ann Smith', 'name_review'], ['ครูแอน', '']]);
    expect(JSON.stringify(result)).not.toContain('anniekru');
  });
  it('shows a written date only when it looks like a date', () => {
    const result = project(base([klass({ code: 'ab12', start: '15Sep26' }), klass({ code: 'cd34', start: 'SEE NOTE 12', days: 'Sun' })]), options);
    expect(rowOf(result, '01-running-classes', 'cls:ab12')!.starts_on).toBe('2026-09-15');
    expect(JSON.stringify(result.tabs)).not.toContain('SEE NOTE');
  });
  it('gives a codes-tab class a schedule row, keeps readable schedule parts and counts one member per student ID', () => {
    const result = project(base([klass({ code: '', time: '', days: 'Sat', start: '28Sep26', roster: 'P001 p001' })],
      [{ 1: 'P001', 2: 'x', 7: 'มิ้นท์' }]), options);
    const [codesRow] = tab(result, '02-codes');
    expect(tab(result, '07-schedule').map(row => row.row_id)).toContain(codesRow.row_id);
    const planClass = result.plan.classes.find(row => row.row_id === codesRow.row_id)!;
    expect(planClass.parts).toEqual({ days: [6], start: null, minutes: null });
    expect(planClass.members).toHaveLength(1);
  });
  it('splits a display name on zero-width joiners and reviews a joined name', () => {
    expect(displayName('สมชาย\u200Bใจดี', '')).toEqual({ name: 'สมชาย', review: true });
    expect(displayName('somchai.jaidee', '')).toEqual({ name: 'somchai.jaidee', review: true });
    expect(displayName('มิ้นท์', '')).toEqual({ name: 'มิ้นท์', review: false });
  });
  it('counts any shown name that may hold a contact (section 10)', () => {
    const counts = privacyCounts({ names: ['ab12 · Python Start · Sat 10:00', 'Online Zoom 81234567'], displayNames: [], teacherLabels: [],
      roomNames: ['Room 1', 'meet.google.com/abc-defg-hij'], registrations: [] });
    expect(counts).toMatchObject({ names_with_contact: 1, rooms_with_links: 1 });
  });
});

describe("Claude's 23:49 review of R4: correctness", () => {
  const reportOn = (code: string, date: string, time: string) => {
    const [y, m, d] = date.split('-').map(Number);
    return { 4: `${d}/${m}/${y} 20:00:00`, 6: `${code.toUpperCase()} class`, 8: `${d}/${m}/${y} ${time}:00` };
  };
  it('does not count a report dated after tomorrow as the latest', () => {
    const inputs = base([klass({ code: 'ab12', start: '01Jan26' })]);
    const feedback = records('feedback', [reportOn('ab12', '2026-09-26', '10:00'), reportOn('ab12', '2026-11-30', '10:00')]);
    const result = project({ ...inputs, feedback }, options);
    expect(rowOf(result, '01-running-classes', 'cls:ab12')!.last_report).toBe('2026-09-26');
    expect(result.counts.lines()).toContain('reports.skipped 1');
  });
  it('suggests a drifted slot within 30 minutes and keeps both days of a class that moved to two days', () => {
    // Recorded Sat 10:00; reported Mon and Wed around 17:00 (16:50, 17:00, 17:10, 17:05).
    const inputs = base([klass({ code: 'ab12', start: '01Aug26', days: 'Sat', time: '10.00-11.30' })]);
    const feedback = records('feedback', [reportOn('ab12', '2026-09-07', '16:50'), reportOn('ab12', '2026-09-09', '17:00'),
      reportOn('ab12', '2026-09-14', '17:10'), reportOn('ab12', '2026-09-16', '17:05')]);
    const row = rowOf(project({ ...inputs, feedback }, options), '07-schedule', 'cls:ab12')!;
    expect(row).toMatchObject({ problems: 'slot_drift', drift_days: 'Mon+Wed', drift_share: '4 of 4' });
    expect(['16:50', '17:00', '17:05', '17:10']).toContain(row.drift_start);
  });
  it('keeps Room 3.1 and Room 31 apart', () => {
    const result = project(base([klass({ code: 'ab12', room: 'Room 3.1' }), klass({ code: 'cd34', room: 'Room 31', days: 'Sun' })]), options);
    expect(result.tabs.find(t => t.name === '04-rooms')!.rows.map(r => r.label)).toEqual(['Room 3.1', 'Room 31']);
  });
});

describe("Claude's 01:06 verification of R4", () => {
  const tab = (result: ReturnType<typeof project>, name: string) => result.tabs.find(t => t.name === name)!.rows;
  it('screens host-with-path links on any domain, folded text, joined digits and the missing words (P2, #1, #2)', () => {
    for (const bad of ['lin.ee/abc123', 'meet.jit.si/room', 'forms.gle/x1', 'discord.gg/abc', 'shorturl.at/xyz', 'rb.gy/abc', 'gather.town/app/x',
      'zoom.us', 'ｚｏｏｍ ｐａｓｓ', 'zo\u200Bom', '081–234–5678', '081·234·5678', '81,234,567', '812😀345', '12345', 'pw 1234', 'p/w: abc',
      'code abc123', 'ซูม', 'พาส 1234', 'ลิงค์', 'ลิ้ง', 'มีท', 'ทีมส์', 'abc.defg.hij', 'meet abc defg hij', 'ID 5', 'pin: 9'])
      expect(holdsContact(bad), bad).toBe(true);
    for (const fine of ['Room 101-102', 'เทอม 1/2568', 'Game Design 2025-2026', 'Room Pin', 'Room ID A', 'Code Combat', 'Room 1234', 'Pinklao Room 2',
      'Python Start', 'Online', 'ห้อง 301', 'Samyan'])
      expect(holdsContact(fine), fine).toBe(false);
  });
  it('withholds a contact-like label on every tab, a contact-like odd code included (#3, #8)', () => {
    const result = project(base([klass({ code: 'lin.ee/x1', start: '28Sep26' }), klass({ code: 'ab12', days: 'Sun' })]), options);
    const [codesRow] = tab(result, '02-codes');
    expect(codesRow.code).toBe('');
    expect(String(codesRow.problems)).toContain('name_review');
    expect(JSON.stringify(result.tabs)).not.toContain('lin.ee');
  });
  it('shows only a date read from the cell, never the written text (#4)', () => {
    const result = project(base([klass({ code: 'ab12', start: '123456' }), klass({ code: 'cd34', start: '12 Passcode 2025', days: 'Sun' }),
      klass({ code: 'ef56', start: '21234567', days: 'Mon' })]), options);
    for (const id of ['cls:ab12', 'cls:cd34', 'cls:ef56']) expect(rowOf(result, '01-running-classes', id)!.starts_on, id).toBe('?');
    expect(JSON.stringify(result.tabs)).not.toMatch(/123456|Passcode|21234567/);
  });
  it('keys label row IDs with the ref key, so a withheld label cannot be found by hashing guesses (#5)', () => {
    const inputs = base([klass({ code: 'ab12', room: 'Zoom 812 345 6789' })]);
    const one = tab(project(inputs, options), '04-rooms')[0].row_id;
    const other = tab(project(inputs, { ...options, key: parseRefKey('fedcba9876543210'.repeat(4)) }), '04-rooms')[0].row_id;
    expect(one).toMatch(/^room:[0-9a-f]{12}$/);
    expect(one).not.toBe(other);
    expect(tab(project(inputs, options), '04-rooms')[0].row_id).toBe(one);
  });
  it('counts and flags a teacher label written as one joined name, and splits words on format characters (#6)', () => {
    expect(teacherFullName('ครู Somchai.Jaidee')).toBe(true);
    expect(teacherFullName('ครูสมชายใจดีมากมายหลายคำ')).toBe(true);
    expect(teacherFullName('ครูแอน')).toBe(false);
    expect(teacherFullName('Kru Ann\u200BSmith')).toBe(true);
    expect(privacyCounts({ names: [], displayNames: [], teacherLabels: ['Teacher Mint.Kaew', 'ครูแอน'], roomNames: [], registrations: [] }).teacher_full_names).toBe(1);
    const result = project(base([klass({ code: 'ab12', teacher: 'ครู Somchai.Jaidee' })]), options);
    expect(rowOf(result, '01-running-classes', 'cls:ab12')!.problems).toContain('name_review');
  });
  it('drops a report dated two days after as-of, and keeps one dated tomorrow (#8, future cutoff)', () => {
    const inputs = base([klass({ code: 'ab12', start: '01Jan26' })]);
    const on = (date: string) => { const [y, m, d] = date.split('-').map(Number); return { 4: `${d}/${m}/${y} 20:00:00`, 6: 'AB12 class', 8: `${d}/${m}/${y} 10:00:00` }; };
    const tomorrow = project({ ...inputs, feedback: records('feedback', [on('2026-10-05')]) }, options);
    expect(rowOf(tomorrow, '01-running-classes', 'cls:ab12')!.last_report).toBe('2026-10-05');
    const later = project({ ...inputs, feedback: records('feedback', [on('2026-10-06')]) }, options);
    expect(rowOf(later, '01-running-classes', 'cls:ab12')?.last_report ?? '').not.toBe('2026-10-06');
    expect(later.counts.lines()).toContain('reports.skipped 1');
  });
  it('splits a display name on a zero-width space inside a short name (#8, Cf split)', () => {
    expect(displayName('มิ้นท์\u200Bแก้ว', '')).toEqual({ name: 'มิ้นท์', review: true });
  });
});

describe("Claude's 02:18 verification of R4", () => {
  const tab = (result: ReturnType<typeof project>, name: string) => result.tabs.find(t => t.name === name)!.rows;
  it('refuses a benign shape inside a longer number (P2), and the fold, word and Meet code gaps (P3 #1, #2, #6)', () => {
    for (const bad of ['Room 812-3456-7890', 'ห้อง 845-123-4567', 'Room 081-234-5678', 'Python Room 081-234-5678', 'ครูเอ 08-2512-2034',
      '251-2034-2012', 'room 812-3456-7890', 'Platform 0812-3456', 'Online 08-2512-2034',
      'zo͏om', 'zo️om', 'lin。ee/abc', 'lin｡ee/abc', '081  -  234  -  5678', 'Passcode4821', 'pw4821', 'pwd4821', 'Password9x7k',
      'pin ๔๘๒๑', 'id ๕', 'code ๑๒๓', 'abc–defg–hij', 'abc_defg_hij', 'abc defg hij', 't.me', 'bit.ly',
      '081 · 234 · 5678'])
      expect(holdsContact(bad), bad).toBe(true);
    for (const fine of ['Room 101-102, Samyan', 'rm 12-14', 'Term 2/2026', 'Room 12-13 Floor 2', 'Art Club Two', 'Room 101-102', 'เทอม 1/2568',
      'Game Design 2025-2026', 'Passage Club', 'Compass Room', 'Pinklao Room 2', 'Room Pin', 'Code Combat'])
      expect(holdsContact(fine), fine).toBe(false);
  });
  it('screens a 50,000-character cell in well under a second (P3 #3)', () => {
    for (const cell of ['a.'.repeat(25_000), 'a-'.repeat(25_000), 'code'.repeat(12_500), '1 '.repeat(25_000), 'x'.repeat(50_000), 'room 1-'.repeat(7_000)]) {
      const started = performance.now();
      holdsContact(cell);
      expect(performance.now() - started, cell.slice(0, 12)).toBeLessThan(500);
    }
  });
  it('screens the parts of a class name separately (P3 #4)', () => {
    const count = (names: string[]) => privacyCounts({ names, displayNames: [], teacherLabels: [], roomNames: [], registrations: [] }).names_with_contact;
    expect(count(['a12 · 360 Video · Sat 10:00'])).toBe(0);
    expect(count(['a12 · Zoom 360 · Sat 10:00', 'b34 · Python Start · Sun 812 3456'])).toBe(2);
  });
  it('never shows a contact-like or numbered pupil name, and refuses such a nickname (P3 #5)', () => {
    for (const cell of ['ด.ช. ทดลอง ดีใจ (t.me)', 'Som¹²³⁴⁵⁶⁷⁸⁹', '(abc-defg-hij)', '(lin.ee)', 'Mint²'])
      expect(displayName(cell, '').name, cell).toBeNull();
    expect(displayName('ด.ญ. ทดลอง ดีใจ (มะลิ)', '').name).toBe('มะลิ');
    for (const bad of ['t.me', 'lin.ee', 'abc-defg-hij']) expect(decide.nickname(bad), bad).toBeNull();
    expect(decide.nickname('Mint')).toBe('Mint');
  });
  it('keys code-problem and clash row IDs with the ref key (P3 #6)', () => {
    const inputs = base([klass({ code: 'ab12' }), klass({ code: 'ab12', start: '01Jan25' }), klass({ code: 'ef56' }), klass({ code: 'gh78' })]);
    const ids = (ref: Uint8Array) => { const result = project(inputs, { ...options, key: ref }); return [...tab(result, '02-codes'), ...tab(result, '08-clashes')].map(row => String(row.row_id)); };
    const first = ids(key), second = ids(parseRefKey('fedcba9876543210'.repeat(4)));
    expect(first.filter(id => id.startsWith('row:')).length).toBeGreaterThan(0);
    expect(first.filter(id => id.startsWith('clash:')).length).toBeGreaterThan(0);
    expect(first.some(id => second.includes(id))).toBe(false);
    expect(first.join(' ')).not.toMatch(/ab12|ef56|gh78/);
  });
  it('withholds a contact-like code on the schedule tab (P3 #6)', () => {
    const result = project(base([klass({ code: 'zoom 8123456789', days: '', time: '' })]), options);
    const rows = tab(result, '07-schedule');
    expect(rows).toHaveLength(1);
    expect(rows[0].code).toBe('');
    expect(JSON.stringify(result.tabs)).not.toMatch(/zoom|8123456789/i);
  });
  it('splits the privacy words on format characters (P3 #6)', () => {
    const found = privacyCounts({ names: [], displayNames: ['ใจดี'], teacherLabels: [], roomNames: [],
      registrations: [{ childName: 'สมชาย​ใจดี', englishName: '' }] });
    expect(found.display_names_with_surname).toBe(1);
  });
});

describe("Claude's 04:22 verification of R4", () => {
  const tab = (result: ReturnType<typeof project>, name: string) => result.tabs.find(t => t.name === name)!.rows;
  it('shows and accepts a one-word nickname that is also a meeting word, and still refuses an address or Meet code (P2)', () => {
    for (const nick of ['Pass', 'พาส', 'Zoom', 'ซูม', 'Meet', 'มีท', 'Line', 'ไลน์', 'พาสต้า', 'Teams']) {
      expect(displayName(`ด.ช. ทดลอง ดีใจ (${nick})`, '').name, nick).toBe(nick);
      expect(decide.nickname(nick), nick).toBe(nick);
    }
    expect(displayName('(มีท)', '').name).toBe('มีท');
    for (const bad of ['t.me', 'lin.ee', 'abc-defg-hij']) {
      expect(displayName(`(${bad})`, '').name, bad).toBeNull();
      expect(decide.nickname(bad), bad).toBeNull();
      expect(holdsAddress(bad), bad).toBe(true);
    }
  });
  it('passes the ordinary Online, room, term and year shapes, and still refuses the contact-like ones (P3 #1, #2, #3, #5, #6)', () => {
    for (const fine of ['ออนไลน์ 1', 'Algorithmics ออนไลน์', 'Online Room 2', 'On-line', 'ออฟไลน์ Room 3', 'Floor 2 Room 201-202', 'ชั้น 2 ห้อง 201-202',
      'ป.4 เทอม 1/2568', 'Room 101-102, 2F', 'Game Design 2025-2026 (2)', 'ห้องเรียน 3-4', 'Classroom 12-14', 'Rooms 1-2', 'ภาคเรียนที่ 2/2568',
      'Semester 1/2026', 'ห้อง ๑๒-๑๓', 'Year 2025-26', 'ปี 2568/69', 'Room 101-102, Samyan', 'rm 12-14', 'Term 2/2026', 'Art Club Two'])
      expect(holdsContact(fine), fine).toBe(false);
    for (const bad of ['ทักไลน์', 'line @abc', 'LINE ID abc', 'on-line 0812345678', 'Room 812-3456 ext 7890', 'Room 812-3456 -- 7890', 'Room 0812-3456',
      'ชั้นrm 0812-3456', 'Room 812-345 - 6789', '8 - 2512-2034', '08-2512-2034', 'meet_abc-defg-hij', 'Room_abc-defg-hij', 'abc-defg-hij1', 'abc defg hij.'])
      expect(holdsContact(bad), bad).toBe(true);
  });
  it('never withholds a code of the observed shape, so pw12 and id101 stay codes (P3 #4)', () => {
    const result = project(base([klass({ code: 'pw12', days: '', time: '' }), klass({ code: 'id101', days: 'Sun' })]), options);
    expect(tab(result, '07-schedule').map(row => row.code)).toContain('pw12');
    expect(JSON.stringify(result.tabs)).not.toContain('"code":""');
    const counts = privacyCounts({ names: ['pw12 \u00B7 Python Start \u00B7 Sat 10:00', 'id101 \u00B7 Game Design \u00B7 Sun 10:00'], displayNames: [], teacherLabels: [], roomNames: [], registrations: [] });
    expect(counts.names_with_contact).toBe(0);
  });
});

describe("Claude's 04:22 verification of R4: teachers, label rows and test gaps (P3 #7-#10)", () => {
  const tab = (result: ReturnType<typeof project>, name: string) => result.tabs.find(t => t.name === name)!.rows;
  it('reads honorifics as a prefix, and one bracketed word or a number after the name as a note (P3 #7)', () => {
    for (const label of ['อ.สมชาย', 'อ. สมชาย', 'อาจารย์สมชาย', 'อาจารย์ สมชาย', 'Khun Ann', 'คุณแอน', 'คุณ แอน', 'Miss Ann', 'Mr. Tee', 'Mr Tee',
      'Ms Ann', 'Mrs. Ann', 'พี่แอน', 'พี่ แอน', 'ครู อ.สมชาย', 'T.Anna (Samyan)', 'ครูแอน (สามย่าน)', 'T.Anna 2', 'ครูแอน ๒', 'Teacher Ann [PK]'])
      expect(teacherFullName(label), label).toBe(false);
    for (const label of ['อ.สมชาย ใจดี', 'Khun Ann Smith', 'Miss Ann Smith', 'T.Ann (Ann Smith)', 'พี่แอน ใจดี', 'Mr. Somchai.Jaidee', 'ครูแอน 2 Smith'])
      expect(teacherFullName(label), label).toBe(true);
    const result = project(base([klass({ code: 'ab12', teacher: 'อ. สมชาย' }), klass({ code: 'cd34', teacher: 'T.Anna (Samyan)', days: 'Sun' })]), options);
    for (const id of ['cls:ab12', 'cls:cd34']) expect(rowOf(result, '01-running-classes', id)!.problems, id).not.toContain('name_review');
  });
  it('screens a one-word teacher name after the prefix as a nickname is screened, and anything else in full (P3 #8)', () => {
    for (const label of ['ครูพาส', 'T.Zoom', 'T.To', 'T.Me', 'ครู ซูม', 'Kru Line', 'อ.มีท', 'Teams'])
      expect(teacherLabelHoldsContact(label), label).toBe(false);
    for (const label of ['ครูแอน LINE anniekru', 'T.abc-defg-hij', 'ครู lin.ee/abc', 'T.0812345678', 'ครูแอน zoom 812 345 6789', 'Teacher t.me/abc',
      'lin.ee', 'ครู แอน@example.test'])
      expect(teacherLabelHoldsContact(label), label).toBe(true);
    const result = project(base([klass({ code: 'ab12', teacher: 'ครูพาส' }), klass({ code: 'cd34', teacher: 'T.Zoom', days: 'Sun' })]), options);
    expect(['cls:ab12', 'cls:cd34'].map(id => rowOf(result, '01-running-classes', id)!.teacher)).toEqual(['ครูพาส', 'T.Zoom']);
  });
  it('lists the class codes on the rooms, branches and courses rows, so withheld labels can be told apart (P3 #9)', () => {
    const result = project(base([klass({ code: 'ab12', room: 'Zoom 1 pass 1234' }), klass({ code: 'cd34', room: 'Zoom 2 pass 5678', days: 'Sun' }),
      klass({ code: 'ef56', room: 'Zoom 2 pass 5678', days: 'Mon' })]), options);
    expect(tab(result, '04-rooms').map(row => [row.label, row.codes])).toEqual([['', 'ab12'], ['', 'cd34 ef56']]);
    expect(tab(result, '05-branches').map(row => row.codes)).toEqual(['ab12 cd34 ef56']);
    expect(tab(result, '06-courses').map(row => row.codes)).toEqual(['ab12 cd34 ef56']);
    const many = project(base(['a16', 'a10', 'a11', 'a12', 'a13', 'a14', 'a15'].map(code => klass({ code }))), options);
    expect(tab(many, '05-branches')[0].codes).toBe('a10 a11 a12 a13 a14 +2');
  });
  it('counts a room range as ordinary only after a whole room word (P3 #10)', () => {
    for (const bad of ['Mushroom 101-102', 'Farm 812-345']) expect(holdsContact(bad), bad).toBe(true);
    for (const fine of ['Room 101-102', 'rm 812-345', 'Classroom 101-102']) expect(holdsContact(fine), fine).toBe(false);
  });
  it("screens 100,000 characters of 'code-' in well under a second (P3 #10)", () => {
    const started = performance.now();
    holdsContact('code-'.repeat(20_000));
    expect(performance.now() - started).toBeLessThan(500);
  });
  it('keys the codes-tab row IDs of classes whose teacher has no phone (P3 #10)', () => {
    const inputs = base([klass({ code: '', phone: '' }), klass({ code: '', phone: '', days: 'Sun' })]);
    const ids = (ref: Uint8Array) => tab(project(inputs, { ...options, key: ref }), '02-codes').map(row => String(row.row_id));
    const first = ids(key), second = ids(parseRefKey('fedcba9876543210'.repeat(4)));
    expect(first).toHaveLength(2);
    for (const id of first) expect(id).toMatch(/^row:[0-9a-f]{12}$/);
    expect(new Set(first).size).toBe(2);
    expect(first.some(id => second.includes(id))).toBe(false);
    expect(ids(key)).toEqual(first);
  });
});

describe("Claude's 05:17 verification of R4: 'on LINE' contacts (P2) and Online spellings (P3 #4)", () => {
  it("refuses a LINE ID introduced by 'on LINE', and still passes the Online branch in every spelling", () => {
    for (const bad of ['Contact on LINE: somchai99', 'Add on LINE: kru.a', 'Find us on LINE somchai99', 'on line id: abc', 'ON-LINE ID: abc',
      'on-line: kru_a', 'Chat on line kru_a', 'ครูเอ on LINE: kru_a', 'LINE ID abc', 'line@abc', 'ติดต่อ on line kru_a', 'Message me on-line kru_a']) {
      expect(holdsContact(bad), bad).toBe(true);
      expect(decide.canonicalName(bad), bad).toBeNull();
    }
    for (const fine of ['On Line Python', 'On-line 2', 'Python Start (On-line)', 'ออนไลน์ 1', 'ออน ไลน์ 1', 'On–line 2', 'On—line Room 3', 'ออฟ ไลน์ 2',
      'Algorithmics Online', 'Online Room 2'])
      expect(holdsContact(fine), fine).toBe(false);
  });
});

describe("Claude's 05:17 verification of R4: P3 #1-#3, #5 and #6", () => {
  it('refuses a benign shape inside a longer number, and passes long ordinary ranges after every room and term word (#1)', () => {
    for (const bad of ['Room 812-345 67 89', '2512-2034 56 78', 'term 1/2025 12 34', 'Room 081-234 5 678', 'Lab 0812-345', 'Studio 812-345 67 89',
      'Room 812/3456', 'Room 812,345,678', '2025 6789', '0 2025 6789', '0812 2025'])
      expect(holdsContact(bad), bad).toBe(true);
    for (const fine of ['Classroom 101-102', 'ห้องเรียน 101-102', 'Rooms 101-102', 'ห้อง \u0e51\u0e50\u0e51-\u0e51\u0e50\u0e52', 'Sem 1/2026', 'ภาคเรียน 1/2568',
      'Term 2/2026', 'rm 201-202'])
      expect(holdsContact(fine), fine).toBe(false);
  });
  it('catches a Meet code with any dash and with a digit before it (#2)', () => {
    for (const bad of ['abc\u2212defg\u2212hij', 'abc\u2010defg\u2010hij', 'abc\u2015defg\u2015hij', '1abc-defg-hij', 'Room 1abc-defg-hij'])
      expect(holdsContact(bad), bad).toBe(true);
    expect(holdsContact('Art Club Two')).toBe(false);
  });
  it('reads a typed branch in Thai or another spelling when it points at exactly one branch (#5)', () => {
    const cases: [string, string | null][] = [['สามย่าน', 'Samyan'], ['สาขาเอกมัย', 'Ekkamai'], ['ปิ่นเกล้า', 'Pinklao'], ['On-line', 'Online'], ['On–line', 'Online'],
      ['ออน ไลน์', 'Online'], ['ออนไลน์', 'Online'], ['Samyan Pinklao', null], ['Bangna', null], ['', null]];
    for (const [typed, branch] of cases) expect(decide.branch(typed), typed).toBe(branch);
  });
  it('passes lab and studio rooms, merged rooms and a single year before a batch number (#6)', () => {
    for (const fine of ['Lab 101-102', 'Studio 201-202', 'ห้องแล็บ 101-102', 'ห้องคอม 301-302', 'Room 101/102', 'Room 101 & 102', 'Room 101+102',
      'Room 101, 102', 'Python 2025 #2', 'Game Design 2025 (2)'])
      expect(holdsContact(fine), fine).toBe(false);
  });
});

describe("Claude's 06:21 review of R4: P3 #1-#5", () => {
  const tab = (result: ReturnType<typeof project>, name: string) => result.tabs.find(t => t.name === name)!.rows;
  it('never lets an honorific eat the start of a Meet code, and withholds a LINE ID glued to a word (#1, #2)', () => {
    for (const label of ['msa-bcde-fgh', 'mra-bcde-fgh', 'MSA-BCDE-FGH', 'ครู msa-bcde-fgh', 'Ms msa-bcde-fgh', 'ครู line.kruann', 'T.line-kru.a',
      'T.abc-defg-hij', 'Mr abc–defg–hij'])
      expect(teacherLabelHoldsContact(label), label).toBe(true);
    for (const label of ['T.Zoom', 'ครูพาส', 'T.Ann-Marie', 'Ms Kim-Ly', 'Mr. Tee', 'Miss Ann', 'T.To', 'T.Me', "Kru O'Neil"])
      expect(teacherLabelHoldsContact(label), label).toBe(false);
  });
  it('drops only one bracketed word at the end, and never a bracketed joined name (#4)', () => {
    for (const label of ['Ann (Smith) (Jones)', 'T.Ann (Ann.Smith)', '(Samyan) Ann', 'T.Ann (Smith) 2 (Jones)'])
      expect(teacherFullName(label), label).toBe(true);
    for (const label of ['T.Anna (Samyan)', 'ครูแอน (สามย่าน)', 'Teacher Ann [PK]', 'T.Anna 2'])
      expect(teacherFullName(label), label).toBe(false);
  });
  it('gives a nickname only an address or a long number as its reason, and a name the full reason (#3)', () => {
    expect(oneWordReason('Pass 2')).toBeNull();
    expect(oneWordReason('Zoom')).toBeNull();
    expect(oneWordReason('t.me')).toBe('address');
    expect(oneWordReason('0812345678')).toBe('long_number');
    expect(contactReason('Zoom lin.ee/abc')).toBe('address');
  });
  it('lists at most 5 codes, each once, and never a withheld code (#5)', () => {
    const five = project(base(['a10', 'a11', 'a12', 'a13', 'a14'].map(code => klass({ code }))), options);
    expect(tab(five, '05-branches')[0].codes).toBe('a10 a11 a12 a13 a14');
    const six = project(base(['a10', 'a11', 'a12', 'a13', 'a14', 'a15'].map(code => klass({ code }))), options);
    expect(tab(six, '05-branches')[0].codes).toBe('a10 a11 a12 a13 a14 +1');
    const repeated = project(base([klass({ code: 'ab12' }), klass({ code: 'ab12', days: 'Sun' }), klass({ code: 'zoom 812 345 6789', days: 'Mon' })]), options);
    expect(tab(repeated, '05-branches')[0].codes).toBe('ab12');
  });
});

describe("Claude's 06:53 review of R4: 'on LINE <id>' (P2) and P3 #1, #3, #5", () => {
  it("refuses a LINE ID after 'on LINE', with or without a verb, colon or ID word", () => {
    for (const bad of ['ครูเอ on LINE kru_a', 'Contact Kru A on LINE kru_a', 'Follow us on LINE kru_a', 'Add friend on LINE kru_a', 'เพิ่มเพื่อน on LINE kru_a',
      'Kru A on LINE (kru_a)', 'Room 3 (on LINE kru_a)', 'On LINE somchai99', 'Samyan on LINE kru_a', 'on–line kru_a', 'ครูเอ ออน ไลน์ kru_a',
      'on line somchai99', 'on-line kru.a', 'On LINE krua']) {
      expect(holdsContact(bad), bad).toBe(true);
      expect(decide.canonicalName(bad), bad).toBeNull();
    }
    for (const fine of ['Python Start On-line Sat 10:00', 'ON LINE 2', 'On-line #1', 'On line #2', 'Python Start On-line #2', 'Online Room 2', 'ออนไลน์ 1',
      'On-line 2', 'Python Start (On-line)'])
      expect(holdsContact(fine), fine).toBe(false);
  });
  it('pins each contact verb and object, and each ID mark after line (#3)', () => {
    for (const bad of ['add on line krua', 'contact on line krua', 'chat on line krua', 'message on line krua', 'msg on line krua', 'find on line krua',
      'dm on line krua', 'text on line krua', 'call on line krua', 'ติดต่อ on line krua', 'แอด on line krua', 'ทัก on line krua',
      'add us on line krua', 'add me on line krua', 'add kru on line krua', 'add teacher on line krua', 'แอดครู on line krua',
      'line #krua', 'line =krua', 'line @krua', 'line: krua', 'line id krua'])
      expect(holdsContact(bad), bad).toBe(true);
    for (const bad of ['Room 81-234', 'Room 12-345']) expect(holdsContact(bad), bad).toBe(true);
    expect(holdsContact('เทอม \u0e51/2568')).toBe(false);
  });
  it('never flags a code-shaped code for name review (#3)', () => {
    const result = project(base([klass({ code: 'pw12' }), klass({ code: 'id101', days: 'Sun' })]), options);
    for (const code of ['pw12', 'id101']) expect(String(rowOf(result, '01-running-classes', `cls:${code}`)!.problems), code).not.toContain('name_review');
  });
  it("screens 100,000 characters of 'on line' runs in well under a second", () => {
    for (const cell of ['on line a'.repeat(11_000), 'on-line kru-'.repeat(8_400), 'ออน ไลน์ a'.repeat(10_000), 'on-line-'.repeat(12_500), 'on-line.'.repeat(12_500)]) {
      const started = performance.now();
      holdsContact(cell);
      expect(performance.now() - started, cell.slice(0, 12)).toBeLessThan(500);
    }
  });
  it("reads 'Sam-yan' and 'Pin-klao' as their branches (#5)", () => {
    expect(decide.branch('Sam-yan')).toBe('Samyan');
    expect(decide.branch('Pin-klao')).toBe('Pinklao');
  });
});

describe("Claude's 07:37 review of R4: a LINE ID after an 'ID' label (P2), and P3 #1, #2, #3, #5", () => {
  it("refuses a LINE ID after 'ID' or 'ID:', and after up to 6 marks or a '#N' after 'on line'", () => {
    for (const bad of ['ครูเอ ID: kru_a', 'Kru A ID: somchai99', 'Kru A on Line (ID: kru_a)', 'Online ID: kru_a', 'on line - id kru_a',
      'Teacher ID: somchai', 'Kru A (ID kru.a)', 'on line --> kru_a', 'on line ... kru_a', 'ออนไลน์ -> kru_a', 'Online #1 kru_a', 'on line #2 - kru.a']) {
      expect(holdsContact(bad), bad).toBe(true);
      expect(decide.canonicalName(bad), bad).toBeNull();
    }
    for (const fine of ['Room ID A', 'Idea Lab', 'Identity 101', 'Kids Club 2', 'Room ID']) expect(holdsContact(fine), fine).toBe(false);
  });
  it('lets a grade or level token after Online through (P3 #1), and keeps a word with digits glued refused', () => {
    for (const fine of ['Online P.4', 'Coding Knight Online P.4-6', 'Online Gr.2', 'Online Lv.2', 'Online Sat10:00', 'Online P4', 'Online Grade 5', 'Online Python 3'])
      expect(holdsContact(fine), fine).toBe(false);
    for (const bad of ['Online Grade5', 'Online Python3', 'Online kru1a', 'on line ab1cd']) expect(holdsContact(bad), bad).toBe(true);
  });
  it('pins each mark and number case after on line (P3 #3)', () => {
    for (const bad of ['on line: krua', 'on line =krua', 'on line #krua', 'on line (kru_a)', 'On-LINE krua', 'On–LINE krua', 'on line #123 krua', 'On-line #123'])
      expect(holdsContact(bad), bad).toBe(true);
    for (const fine of ['Online 2026', 'Online A1', 'On-line #12', 'On-line #๑', 'On-line # 1']) expect(holdsContact(fine), fine).toBe(false);
  });
  it('gives every known refusal a rewrite that passes (P3 #4), every example the README lists (Claude 08:56 P3 #3, #4)', () => {
    const rewrites: [string, string][] = [['Chat Online', 'Online Chat'], ['Find Teacher Online', 'Online Teachers'], ['Add Teacher Online', 'Online Teachers'],
      ['On-line: Room 1', 'Online Room 1'], ['on LINE', 'Online'], ['Online Grade5', 'Online Grade 5'], ['Online Python3', 'Online Python 3'],
      ['Online AB1', 'Online AB 1'], ['Online-P.4', 'Online P.4'], ['Online.A1', 'Online A1'], ['Online T.Bee', 'Online T. Bee'], ['Online 10am', 'Online 10:00'],
      ['Online 2nd', 'Online No. 2'], ['Room ID: Lab', 'Room Lab'], ['Teacher ID: somchai', 'Teacher'], ['Student ID - P.4', 'Student P.4'], ['IDEA-1', 'Idea 1'],
      ['Zoom Room 3', 'Room 3'], ['Meet 2', 'Room 3'], ['Teams A', 'Room 3'], ['Python Start 1 2568-2569', 'Python Start 1 ปี 2568'],
      ['Python Start 1 2568', 'Python Start 1 ปี 2568'], ['Scratch 2 10:00', 'Scratch 2 at 10:00'], ['Room 99-100', 'Room 99 to 100']];
    for (const [refused, rewrite] of rewrites) {
      expect(holdsContact(refused), refused).toBe(true);
      expect(holdsContact(rewrite), rewrite).toBe(false);
    }
  });
  it('reads a trailing number, and a bracketed Online or grade token, as notes (P3 #5)', () => {
    for (const one of ['ครูแอน (Samyan) 2', 'Kru Ann (P.4)', 'T.Bee (ON-LINE)', 'ครูบี (ป.4-6)', 'Kru Ann 2', 'Kru Ann (Samyan)'])
      expect(teacherFullName(one), one).toBe(false);
    for (const full of ['Ann (Smith) (Jones)', 'T.Ann (Ann.Smith)', 'Kru Ann Smith 2']) expect(teacherFullName(full), full).toBe(true);
  });
  it('screens 100,000 characters of ID and on-line runs in well under a second', () => {
    for (const cell of ['id: a1'.repeat(16_000), 'id-'.repeat(33_000), 'online -> '.repeat(10_000), 'on line # 1 - '.repeat(7_000), 'id kru.'.repeat(14_000)]) {
      const started = performance.now();
      holdsContact(cell);
      expect(performance.now() - started, cell.slice(0, 10)).toBeLessThan(500);
    }
  });
});

describe("Claude's 08:56 final RD0 check of R4: a short LINE ID after 'online' (P2 #1) and marks after 'ID' (P2 #2)", () => {
  it("refuses short letters and digits after 'online' unless they are a grade, level, room or day token", () => {
    for (const bad of ['Kru Ann online ann99', 'ครูเอ ออนไลน์ kru99', 'on line - joy88', 'On-line tee01', 'Online (kru.1)', 'Online kru99', 'on line ann99', 'Online AB1']) {
      expect(holdsContact(bad), bad).toBe(true);
      expect(decide.canonicalName(bad), bad).toBeNull();
    }
    for (const fine of ['Online P.4', 'Online P.4-6', 'Online Gr.2', 'Online Lv.2', 'Online Sat10:00', 'Online P4', 'Online A1', 'Online AB 1', 'Online K.2', 'Online Sem.1', 'Online Wk.3', 'Online Rm.5', 'Online Sun9'])
      expect(holdsContact(fine), fine).toBe(false);
  });
  it("refuses a LINE ID after 'ID' and up to 3 marks", () => {
    for (const bad of ['ID - kru_a', 'Kru A ID - somchai99', 'ID# kru_a', 'Kru A (ID# kru_a)', 'Kru A (ID - kru_a)', 'ครูเอ ID - kru_a', 'ID (kru_a)', 'ID. kru_a', 'ID → kru_a', 'Student ID - P.4']) {
      expect(holdsContact(bad), bad).toBe(true);
      expect(decide.canonicalName(bad), bad).toBeNull();
    }
    for (const fine of ['Room ID A', 'Room ID', 'Idea Lab', 'Identity 101', 'ID: ab', 'Kids Club 2']) expect(holdsContact(fine), fine).toBe(false);
  });
  it('gives the two newly refused labels a rewrite that passes', () => {
    for (const [refused, rewrite] of [['Online AB1', 'Online AB 1'], ['Student ID - P.4', 'Student P.4']]) {
      expect(holdsContact(refused), refused).toBe(true);
      expect(holdsContact(rewrite), rewrite).toBe(false);
    }
  });
});

describe("Claude's 08:56 R4 P3s: whitespace runs, bracketed notes, and pins for surviving mutants", () => {
  it('reads 100,000 whitespace characters in a teacher label in well under a second (P3 #1)', () => {
    for (const cell of [' '.repeat(100_000), '\t'.repeat(100_000), '　'.repeat(100_000), `Kru${' '.repeat(100_000)}Ann`, `Kru Ann${'　'.repeat(100_000)}x`]) {
      const started = performance.now();
      teacherFullName(cell);
      privacyCounts({ names: [cell], displayNames: [], teacherLabels: [cell], roomNames: [cell], registrations: [] });
      expect(performance.now() - started, JSON.stringify(cell.slice(0, 4))).toBeLessThan(500);
    }
    // Collapsing the whitespace keeps the verdicts.
    expect(teacherFullName(`Kru${' '.repeat(50)}Ann${'\t'.repeat(9)}Smith`)).toBe(true);
    expect(teacherFullName(`Kru Ann${'　'.repeat(9)}(Samyan)${' '.repeat(9)}2`)).toBe(false);
  });
  it('reads a bracketed Online with one space as a note, and a dotted short ID in brackets as no note (P3 #2)', () => {
    for (const one of ['T.Bee (On line)', 'ครูบี (ออน ไลน์)', 'T.Bee (ON–LINE)', 'T.Bee (Gr.2)', 'T.Bee (P.4-6) 2', 'Kru Ann (Lv.3)'])
      expect(teacherFullName(one), one).toBe(false);
    for (const full of ['Kru Ann (kru.1)', 'T.Bee (ab.12)', 'Ann (On line) (Jones)']) expect(teacherFullName(full), full).toBe(true);
  });
  it('pins the mark, number and ID cases that mutants survived (P3 #5)', () => {
    for (const bad of ['ID=somchai', 'ID: abc', 'on line  ---> kru_a', 'On-line #๑ kru_a', 'on line # 12 kru_a', 'on line #12 kru_a'])
      expect(holdsContact(bad), bad).toBe(true);
    for (const fine of ['ID: ab', 'Online #1 P.4', 'Online P.4-6']) expect(holdsContact(fine), fine).toBe(false);
  });
});

describe("Claude's 10:24 R4 P3s (tests only, not for RD0)", () => {
  it("pins every entry of the grade, level, room and day prefix list after 'online': one fine '<prefix>.1' form each", () => {
    // A copy of screen.ts's list, on purpose: an entry dropped there makes its form here a refused ID-shaped token.
    const prefixes = ['p', 'm', 'k', 'g', 'y', 't', 'v', 'r', 'q', 'gr', 'gd', 'lv', 'lvl', 'yr', 'jr', 'no', 'rm', 'ep', 'ch', 'wk', 'pt', 'gp', 'grp',
      'sec', 'sem', 'gen', 'vol', 'ver', 'pri', 'lab', 'age', 'sat', 'sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sa', 'su'];
    expect(new Set(prefixes).size).toBe(40);
    for (const prefix of prefixes) {
      const fine = `Online ${prefix}.1`;
      expect(holdsContact(fine), fine).toBe(false);
      // The same letters with a letter after them are still an ID-shaped token, so the pass comes from the list entry.
      expect(holdsContact(`Online ${prefix}x.1`), `Online ${prefix}x.1`).toBe(true);
    }
  });
});
