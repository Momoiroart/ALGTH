import { describe, expect, it } from 'vitest';
import { LAYOUT, type Role } from './layout.ts';
import { project, tabHashes, type Inputs } from './project.ts';
import { parseRefKey, keyedRef } from './refs.ts';
import { tabText } from './workbook.ts';

// Synthetic exports in the real layouts (widths and checked headers only; every value is invented).
const key = parseRefKey('ab'.repeat(32));
const options = { goLive: '2026-10-06', asOf: '2026-10-04', driftFrom: '2026-08-01', key };
function records(role: Role, rows: Record<number, string>[]) {
  const { width, headers } = LAYOUT[role];
  const header = Array.from({ length: width }, (_, index) => headers[index] ?? `Synthetic column ${index}`);
  return [header, ...rows.map(values => Array.from({ length: width }, (_, index) => values[index] ?? ''))];
}
type ClassFields = { status?: string; teacher?: string; course?: string; start?: string; code?: string; days?: string; room?: string; time?: string; roster?: string; end?: string; startTime?: string; phone?: string };
const klass = (f: ClassFields) => ({
  2: f.status ?? '', 5: f.teacher ?? 'ครูซินเท', 6: f.course ?? 'Python Start', 7: f.start ?? '', 8: f.code ?? '', 11: f.days ?? '',
  17: f.room ?? 'Room 1', 18: f.time ?? '', 19: 'Synthetic Branch', 21: f.roster ?? '', 25: f.end ?? '', 29: f.startTime ?? '', 42: f.phone ?? '0844444444',
  // Columns outside the allow-list hold values that must never reach any output.
  4: 'SECRET-FEE', 9: 'SECRET-CALENDAR-NAME', 16: 'SECRET-CONTACT 0899990000', 26: 'SECRET-TEXT', 43: 'https://line.example/secret',
});
const report = (code: string, date: string, time: string) => {
  const [y, m, d] = date.split('-').map(Number);
  return { 4: `${d}/${m}/${y} 20:00:00`, 5: 'SECRET-TEACHER-LABEL', 6: `${code.toUpperCase()} Synthetic class`, 8: `${d}/${m}/${y} ${time}:00`, 12: 'SECRET-NOTE', 13: 'SECRET-PUPIL', 15: 'SECRET-COMMENT' };
};
const inputs: Inputs = {
  classdb: records('classdb', [
    klass({ code: 'ab12', start: '10Aug26', days: 'Saturday', time: '10.00-11.30', phone: "'0811111111", roster: 'P001 P002', status: 'SECRET-STATUS open', teacher: 'ครูเอ' }),
    klass({ code: 'cd34', start: '01Jul26', days: 'Tue', time: '17.00-18.30', phone: '0822222222', roster: 'P003', room: 'Room 2' }),
    klass({ code: 'ef56', start: '01Jun26', end: '30Sep26', days: 'Mon', time: '13.00-14.00', phone: "'0811111111", room: 'Room 3', teacher: 'ครูเอ' }),
    klass({ code: 'gh78', start: '15Sep26', status: 'Closed', days: 'Wed', time: '15.00-16.30', room: 'Room 4' }),
    klass({ code: 'zz99', start: '20Sep26', days: 'Fri', time: '10.00-11.30' }),
    klass({ code: 'zz99', start: '01Jan25' }),
    klass({ code: 'ZZ99', start: '01Jan25' }),
    klass({ code: 'dd11', start: '25Sep26', days: 'Sun', time: '09.00-10.30' }),
    klass({ code: 'dd11', start: '01Jan24' }),
    klass({ code: '', start: '28Sep26', days: 'Sun', time: '11.00-12.30' }),
    klass({ code: 'ij90', start: '07Oct26', startTime: '1730h', phone: '0899999999', room: 'Room 5' }),
    klass({ code: 'kl12', start: '10Sep26', days: 'Mon/Wed', time: '9.00-12.15', phone: '0833333333', room: 'Room 6', course: 'Mars Academy' }),
    klass({ code: 'mn34', start: '05Aug26', end: '01Jan00', days: 'Tue', time: '16.00-17.30', room: 'Room 7' }),
    klass({ code: 'op56', start: '12Aug26', days: 'Sat', time: '10.30-12.00', phone: '081 111 1111', roster: 'P004 P005', room: 'room 1', teacher: 'ครูเอ' }),
    klass({ code: 'qr78', start: '01Jan24', days: 'Fri', time: '10.00-11.00' }),
    klass({ code: 'st 90', start: '28Sep26', days: 'Thu', time: '18.00-19.30', room: 'Room 8' }),
  ]),
  registrations: records('registrations', [
    { 1: 'P001', 2: 'x', 3: 'SECRET-PARENT', 4: 'secret.parent@example.test', 6: '0899990001', 7: 'ด.ช. สมชาย ใจดี (บอส)', 13: 'Somchai Jaidee' },
    { 1: 'P002', 2: 'x', 7: 'สมหญิง' },
    { 1: 'P002', 20: 'formula only' },
    { 1: 'P003', 2: 'x', 7: 'ด.ญ. มานี มีนา' },
    { 1: 'P004', 2: 'x', 7: 'ปิติ' },
    { 1: 'p004', 2: 'x', 7: 'ปิติ' },
  ]),
  applications: records('applications', [
    { 6: 'APP-1', 2: 'Teacher.A@example.test', 3: "'081-111-1111", 1: 'SECRET-NICK', 17: 'SECRET-FULL-NAME', 51: 'SECRET-BANK' },
    { 6: 'APP-2', 2: 'teacher.b1@example.test', 25: '66822222222' },
    { 6: 'APP-3', 42: 'teacher.b2@example.test', 49: '822222222' },
    { 6: 'APP-4', 3: '0833333333' },
    { 6: 'APP-5', 2: 'teacher.e@example.test', 3: '0844444444' },
  ]),
  feedback: records('feedback', [
    ...['2026-09-05', '2026-09-12', '2026-09-19', '2026-09-26'].map(date => report('ab12', date, '10:00')),
    ...['2026-09-03', '2026-09-10', '2026-09-17', '2026-09-24'].map(date => report('cd34', date, '17:00')),
    report('ef56', '2026-09-28', '13:00'), report('mn34', '2026-09-22', '16:00'), report('op56', '2026-09-26', '10:30'),
    report('ab12 cd34', '2026-09-26', '10:00'), report('zz99', '2026-09-26', '10:00'),
  ]),
};

const result = project(inputs, options);
const tab = (name: string) => result.tabs.find(t => t.name === name)!;
const row = (name: string, id: string) => tab(name).rows.find(r => r.row_id === id)!;
const everything = [...result.tabs.map(tabText), JSON.stringify(result.plan)].join('\n');

describe('R4 projection', () => {
  it('prints counts and problem codes only', () => {
    const lines = result.counts.lines();
    expect(lines).toEqual(expect.arrayContaining([
      'classdb.rows 16', 'registrations.rows 6', 'applications.rows 5', 'feedback.rows 13', 'feedback.linked 12', 'classes.hidden 3',
      'classes.candidates 12', 'classes.suggested 10', 'tabs 9', 'clashes 2', 'pupils 5', 'memberships 5',
      'problems.slot_drift 1', 'problems.placeholder_code 1', 'problems.duplicate_code 1', 'problems.missing_code 1',
    ]));
    expect(lines.every(line => /^[a-z_.]+ \d+$/.test(line))).toBe(true);
  });
  it('suggests running classes by the plan rule and explains the others', () => {
    const running = tab('01-running-classes');
    expect(running.rows.map(r => [r.row_id, r.suggested, r.decision])).toEqual([
      ['cls:ab12', 'yes', 'run'], ['cls:cd34', 'yes', 'run'], ['cls:ef56', 'no', 'skip'], ['cls:gh78', 'no', 'skip'],
      ['cls:ij90', 'yes', 'run'], ['cls:kl12', 'yes', 'run'], ['cls:mn34', 'yes', 'run'], ['cls:op56', 'yes', 'run'],
    ]);
    expect(row('01-running-classes', 'cls:ef56').problems).toContain('class_ended');
    expect(row('01-running-classes', 'cls:gh78').status_hint).toBe('closed');
    expect(row('01-running-classes', 'cls:ab12')).toMatchObject({ days: 'Sat', start: '10:00', minutes: 90, last_report: '2026-09-26', reports_since: 4, status_hint: 'open' });
  });
  it('sends shared, duplicate and missing codes to the codes tab with content IDs', () => {
    const codes = tab('02-codes').rows;
    expect(codes.map(r => r.problems)).toEqual(['placeholder_code', 'duplicate_code', 'missing_code', 'code_shape']);
    expect(codes.every(r => /^row:[0-9a-f]{12}$/.test(String(r.row_id)) && r.decision === 'skip')).toBe(true);
  });
  it('flags schedule problems and suggests the reported slot for drift', () => {
    expect(row('07-schedule', 'cls:cd34')).toMatchObject({ problems: 'slot_drift', drift_days: 'Thu', drift_start: '17:00', drift_share: '4 of 4' });
    expect(row('07-schedule', 'cls:ij90')).toMatchObject({ problems: 'weekday_derived pattern_missing', days: 'Wed', start: '17:30' });
    expect(row('07-schedule', 'cls:kl12').problems).toBe('multi_day unusual_duration');
    expect(row('07-schedule', 'cls:mn34').problems).toBe('end_date_suspect');
    const mn34 = result.plan.classes.find(c => c.row_id === 'cls:mn34')!;
    expect([mn34.ends_on, mn34.end_suspect]).toEqual(['2000-01-01', true]);
    expect(result.plan.classes.find(c => c.row_id === 'cls:ab12')!.pattern).toEqual([{ day: 6, start: '10:00', minutes: 90 }]);
    expect(result.plan.classes.find(c => c.row_id === 'cls:kl12')!.pattern).toEqual([{ day: 1, start: '09:00', minutes: 195 }, { day: 3, start: '09:00', minutes: 195 }]);
  });
  it('joins teachers by phone in memory and keeps email and label only', () => {
    const a = keyedRef('app', 'APP-1', key), b = keyedRef('app', 'APP-3', key), d = keyedRef('app', 'APP-4', key);
    expect(row('03-teachers', a)).toMatchObject({ label: 'ครูเอ', email: 'teacher.a@example.test', problems: '', decision: 'load' });
    expect(row('03-teachers', b)).toMatchObject({ email: 'teacher.b2@example.test', problems: 'teacher_multiple_applications' });
    expect(row('03-teachers', d)).toMatchObject({ email: '', problems: 'teacher_no_login_email', decision: '' });
    expect(row('03-teachers', keyedRef('tel', '0899999999', key)).problems).toBe('teacher_unmatched');
    expect(result.plan.classes.find(c => c.row_id === 'cls:op56')!.teacher_row).toBe(a);
  });
  it('gives pupils a display name only, keyed by the keyed ref', () => {
    const ref = (pid: string) => keyedRef('reg', pid, key);
    expect(row('09-roster', ref('P001'))).toMatchObject({ display_name: 'บอส', problems: '', decision: 'load', classes: 'ab12' });
    expect(row('09-roster', ref('P002'))).toMatchObject({ display_name: 'สมหญิง', problems: '' });
    expect(row('09-roster', ref('P003'))).toMatchObject({ display_name: 'มานี', problems: 'name_review', decision: '' });
    expect(row('09-roster', ref('P004')).problems).toBe('pupil_duplicate_registration');
    expect(row('09-roster', ref('P005'))).toMatchObject({ display_name: '', problems: 'pupil_unregistered' });
    expect(result.plan.classes.find(c => c.row_id === 'cls:ab12')!.members).toEqual([ref('P001'), ref('P002')]);
  });
  it('lists weekly teacher and room clashes among suggested classes', () => {
    expect(tab('08-clashes').rows.map(r => [r.type, r.code_a, r.code_b, r.day])).toEqual([['teacher', 'ab12', 'op56', 'Sat'], ['room', 'ab12', 'op56', 'Sat']]);
    expect(tab('08-clashes').rows.every(r => /^clash:[0-9a-f]{12}$/.test(String(r.row_id)))).toBe(true);
  });
  it('maps rooms, branches and courses by label for the admin to name', () => {
    expect(tab('04-rooms').rows.find(r => r.label === 'Room 1')).toMatchObject({ classes: 5, problems: 'room_unmapped' });
    expect(tab('06-courses').rows.find(r => r.label === 'Mars Academy')).toMatchObject({ suggested_level: 'mars-academy', pay_level: 'mars-academy', kind: 'regular' });
  });
  it('never writes phones, status text, surnames, contacts or any column outside the allow-list', () => {
    for (const secret of ['0811111111', '811111111', '0822222222', '0844444444', 'APP-5', '0899990000', '0899990001', 'SECRET', 'secret', 'ใจดี', 'มีนา', 'Jaidee', 'APP-1', 'P001', 'line.example']) {
      expect(everything).not.toContain(secret);
    }
  });
  it('marks new, changed and same rows against a previous run and carries decisions for unchanged rows', () => {
    const hashes = new Map([...result.plan.classes, ...result.plan.teachers, ...result.plan.pupils, ...result.plan.rooms].map(r => [r.row_id, r.hash]));
    for (const row of result.plan.classes) Object.entries(tabHashes(row)).forEach(([part, value]) => hashes.set(`${row.row_id}#${part}`, value));
    hashes.set('cls:cd34', 'different');
    hashes.set('cls:cd34#running', 'different');
    hashes.delete('cls:op56');
    const decisions = { running: new Map([['cls:ab12', { decision: 'skip' }], ['cls:cd34', { decision: 'skip' }]]) };
    const again = project(inputs, options, { hashes, decisions });
    const running = again.tabs.find(t => t.name === '01-running-classes')!.rows;
    expect(running.find(r => r.row_id === 'cls:ab12')).toMatchObject({ diff: 'same', decision: 'skip' });
    expect(running.find(r => r.row_id === 'cls:cd34')).toMatchObject({ diff: 'changed', decision: 'run' });
    expect(running.find(r => r.row_id === 'cls:op56')).toMatchObject({ diff: 'new' });
    expect(again.counts.lines()).toEqual(expect.arrayContaining(['carried 1']));
  });
  it('keeps run/skip when only the schedule changed, and schedule fixes when only the class changed (review P3)', () => {
    const hashes = new Map(result.plan.classes.map(r => [r.row_id, r.hash]));
    for (const row of result.plan.classes) Object.entries(tabHashes(row)).forEach(([part, value]) => hashes.set(`${row.row_id}#${part}`, value));
    hashes.set('cls:cd34', 'different');
    hashes.set('cls:cd34#schedule', 'different');
    const decisions = { running: new Map([['cls:cd34', { decision: 'skip' }]]), schedule: new Map([['cls:cd34', { minutes_fix: '60' }]]) };
    const again = project(inputs, options, { hashes, decisions });
    expect(again.tabs.find(t => t.name === '01-running-classes')!.rows.find(r => r.row_id === 'cls:cd34')).toMatchObject({ diff: 'changed', decision: 'skip' });
    expect(again.tabs.find(t => t.name === '07-schedule')!.rows.find(r => r.row_id === 'cls:cd34')?.minutes_fix).toBeUndefined();
    hashes.set('cls:cd34#schedule', tabHashes(result.plan.classes.find(r => r.row_id === 'cls:cd34')!).schedule);
    hashes.set('cls:cd34#running', 'different');
    const third = project(inputs, options, { hashes, decisions });
    expect(third.tabs.find(t => t.name === '01-running-classes')!.rows.find(r => r.row_id === 'cls:cd34')).toMatchObject({ decision: 'run' });
    expect(third.tabs.find(t => t.name === '07-schedule')!.rows.find(r => r.row_id === 'cls:cd34')).toMatchObject({ minutes_fix: '60' });
  });
});
