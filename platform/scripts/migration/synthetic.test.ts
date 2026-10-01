import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { ROLES } from './layout.ts';
import { privacyCounts } from './privacy.ts';
import { bangkokParts } from './parse.ts';
import { project } from './project.ts';
import { parseRefKey } from './refs.ts';
import { exportText, FULL_VOLUME, SYNTHETIC_DOMAIN, syntheticDecide, syntheticExports, syntheticExportsCommand } from './synthetic.ts';
import { TABS, VALIDATORS } from './tabs.ts';
import { readDecisions, writeTab } from './workbook.ts';

// R17: the full-volume synthetic exports, the projection they give and the rehearsal admin's decisions.
const temp = mkdtempSync(join(tmpdir(), 'migration-synthetic-'));
afterAll(() => rmSync(temp, { recursive: true, force: true }));
const exports = syntheticExports(FULL_VOLUME);
const options = { goLive: '2026-10-06', asOf: '2026-10-04', driftFrom: '2026-08-01', key: parseRefKey('cd'.repeat(32)) };
const result = project(exports, options);
const count = (key: string) => Number(result.counts.lines().find(line => line.startsWith(`${key} `))?.split(' ')[1] ?? 0);

describe('R17 synthetic exports', () => {
  it('are the same for a seed and differ for another', () => {
    const again = syntheticExports(FULL_VOLUME), other = syntheticExports({ ...FULL_VOLUME, seed: 18 });
    for (const role of ROLES) expect(exportText(again[role])).toBe(exportText(exports[role]));
    expect(exportText(other.classdb)).not.toBe(exportText(exports.classdb));
  });
  it('have the plan section 1 shape once projected', () => {
    expect(count('classes.suggested')).toBeGreaterThanOrEqual(205);
    expect(count('classes.suggested')).toBeLessThanOrEqual(225);
    expect([count('teachers'), count('pupils'), count('branches'), count('rooms')]).toEqual([50, 300, 4, 19]);
    expect(count('memberships')).toBeGreaterThanOrEqual(360);
    // About 3 in 10 off their slot, and about a dozen clashes.
    expect(count('problems.slot_drift')).toBeGreaterThanOrEqual(50);
    expect(count('problems.slot_drift')).toBeLessThanOrEqual(80);
    expect(count('clashes')).toBeGreaterThanOrEqual(8);
    expect(count('clashes')).toBeLessThanOrEqual(16);
  });
  it('exercise every review problem the rehearsal needs', () => {
    for (const problem of ['placeholder_code', 'duplicate_code', 'missing_code', 'pattern_missing', 'weekday_derived', 'unusual_duration',
      'end_date_suspect', 'pupil_unregistered', 'pupil_duplicate_registration', 'teacher_no_login_email', 'teacher_multiple_applications'])
      expect(count(`problems.${problem}`), problem).toBeGreaterThan(0);
  });
  it('hold only invented values: rehearsal emails, 080 phones, and names the section 10 privacy counts pass', () => {
    const text = ROLES.map(role => exportText(exports[role])).join('\n');
    expect([...text.matchAll(/@([a-z0-9.-]+)/gi)].every(match => match[1] === SYNTHETIC_DOMAIN)).toBe(true);
    expect([...text.matchAll(/\d{9,}/g)].every(match => /^(?:080|6680)/.test(match[0]))).toBe(true);
    const labels = (tab: 'rooms' | 'branches' | 'courses') => result.tabs.find(t => t.name === TABS[tab].name)!.rows.map(row => String(row.label));
    const found = privacyCounts({
      names: [...labels('rooms'), ...labels('branches'), ...labels('courses'), ...result.plan.classes.map(plan => plan.code)],
      displayNames: result.plan.pupils.map(pupil => pupil.display_name ?? ''),
      teacherLabels: result.plan.teachers.map(teacher => teacher.label),
      roomNames: labels('rooms'),
      registrations: exports.registrations.slice(1).map(row => ({ childName: row[7], englishName: row[13] })),
    });
    expect(found).toEqual({ names_with_pupil_name: 0, display_names_with_surname: 0, teacher_full_names: 0, rooms_with_links: 0, names_with_contact: 0 });
  });
});

describe('R17 synthetic decisions', () => {
  const places = { originals: join(temp, 'repo', 'data'), realData: join(temp, 'real-data'), repo: join(temp, 'repo'), synthetic: [join(temp, 'synthetic')] };
  const runFolder = async (name: string) => {
    const folder = join(temp, 'synthetic', name);
    mkdirSync(join(folder, 'workbook'), { recursive: true });
    for (const tab of result.tabs) await writeTab(join(folder, 'workbook'), tab);
    return folder;
  };
  it('fill the canonical rooms and courses, take the drift suggestions and fix the odd lengths, once', async () => {
    const folder = await runFolder('run-1');
    const first = await syntheticDecide(folder, places);
    expect(first.files).toBe(3);
    expect(first.writes).toBe(count('rooms') + count('courses') + count('problems.slot_drift') + count('problems.unusual_duration'));
    const read = (tab: 'rooms' | 'courses' | 'schedule') => readDecisions(join(folder, 'workbook', `${TABS[tab].name}.csv`), TABS[tab], VALIDATORS[tab]);
    const rooms = await read('rooms'), courses = await read('courses'), schedule = await read('schedule');
    expect([...rooms.values()].every(row => row.room && row.shared === 'no')).toBe(true);
    expect([...courses.values()].every(row => row.course)).toBe(true);
    expect([...schedule.values()].filter(row => row.days_fix && row.start_fix)).toHaveLength(count('problems.slot_drift'));
    expect([...schedule.values()].filter(row => row.minutes_fix === '90')).toHaveLength(count('problems.unusual_duration'));
    expect(await syntheticDecide(folder, places)).toEqual({ files: 0, writes: 0 });
  });
  it('refuse a folder outside the synthetic roots, as a real run folder is', async () => {
    const outside = join(temp, 'real-data', 'migration', 'run-1');
    mkdirSync(join(outside, 'workbook'), { recursive: true });
    await expect(syntheticDecide(outside, places)).rejects.toMatchObject({ code: 'root_not_allowed' });
  });
  it('write the exports and a ref key only into a new synthetic folder, never over a file', async () => {
    const out = join(temp, 'synthetic', 'exports'), lines: string[] = [];
    const io = { out: (line: string) => lines.push(line) } as unknown as Parameters<typeof syntheticExportsCommand>[0];
    await syntheticExportsCommand(io, ['--out', out], places);
    expect(readdirSync(out).sort()).toEqual(['applications.csv', 'classdb.csv', 'feedback.csv', 'ref-key.txt', 'registrations.csv']);
    expect(lines).toEqual([`applications.rows ${exports.applications.length - 1}`, `classdb.rows ${exports.classdb.length - 1}`,
      `feedback.rows ${exports.feedback.length - 1}`, 'files 5', `registrations.rows ${exports.registrations.length - 1}`]);
    expect(readFileSync(join(out, 'classdb.csv'), 'utf8')).toBe(exportText(exports.classdb));
    await expect(syntheticExportsCommand(io, ['--out', out], places)).rejects.toMatchObject({ code: 'EEXIST' });
    await expect(syntheticExportsCommand(io, ['--out', join(temp, 'real-data', 'x')], places)).rejects.toMatchObject({ code: 'root_not_allowed' });
  });
  it('uses the explicit 11 October snapshot in every export while keeping the historical default', async () => {
    const asOf = '2026-10-11', out = join(temp, 'synthetic', 'oct14-exports'), lines: string[] = [];
    const io = { out: (line: string) => lines.push(line) } as unknown as Parameters<typeof syntheticExportsCommand>[0];
    await syntheticExportsCommand(io, ['--out', out, '--as-of', asOf, '--seed', '17'], places);
    const expected = syntheticExports({ ...FULL_VOLUME, asOf });
    for (const role of ROLES) expect(readFileSync(join(out, `${role}.csv`), 'utf8')).toBe(exportText(expected[role]));
    expect(lines).toContain(`feedback.rows ${expected.feedback.length - 1}`);
    expect(expected.feedback).not.toEqual(exports.feedback);
    expect(FULL_VOLUME.asOf).toBe('2026-10-04');
    expect(readdirSync(out)).toHaveLength(5);
  });
  it.each(['2026-02-30', '2026-13-01', '2026-00-11', '2026-10-00', '2026-10-32', '26-10-11', '2026-10-11T18:00:00+07:00', ' 2026-10-11', '1999-10-11', '2100-10-11', ''])
  ('rejects the invalid snapshot %j before making an output directory', async (asOf) => {
    const out = join(temp, 'synthetic', `invalid-${encodeURIComponent(asOf) || 'empty'}`);
    const io = { out: () => { throw new Error('No success counts on refusal'); } } as unknown as Parameters<typeof syntheticExportsCommand>[0];
    await expect(syntheticExportsCommand(io, ['--out', out, '--as-of', asOf], places)).rejects.toMatchObject({ code: 'usage' });
    expect(existsSync(out)).toBe(false);
  });
  it('accepts a real leap-day snapshot', async () => {
    const out = join(temp, 'synthetic', 'leap');
    const io = { out: () => {} } as unknown as Parameters<typeof syntheticExportsCommand>[0];
    await syntheticExportsCommand(io, ['--out', out, '--as-of', '2028-02-29'], places);
    expect(readFileSync(join(out, 'classdb.csv'), 'utf8')).toBe(exportText(syntheticExports({ ...FULL_VOLUME, asOf: '2028-02-29' }).classdb));
  });
});

describe('14 October scenario date boundaries', () => {
  const asOf = '2026-10-11', next = syntheticExports({ ...FULL_VOLUME, asOf });
  it('repeats the same date and seed exactly and changes when the date changes', () => {
    const again = syntheticExports({ ...FULL_VOLUME, asOf });
    for (const role of ROLES) expect(exportText(again[role])).toBe(exportText(next[role]));
    expect(exportText(next.classdb)).not.toBe(exportText(exports.classdb));
  });
  it('keeps both teaching and submission dates strictly before the snapshot', () => {
    const toIso = (text: string) => {
      const [written, time] = text.split(' '), [day, month, year] = written.split('/');
      return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}T${time}+07:00`;
    };
    const dates = next.feedback.slice(1).flatMap(row => [4, 8].map(column => bangkokParts(toIso(row[column]))?.date));
    expect(dates.length).toBeGreaterThan(0);
    expect(dates.every(date => date !== undefined && date < asOf)).toBe(true);
    expect(dates).toContain('2026-10-10');
    expect(dates).not.toContain(asOf);
  });
  it('projects the explicitly paired snapshot and cutover dates', () => {
    const projected = project(next, { ...options, goLive: '2026-10-14', asOf });
    expect(projected.plan.go_live).toBe('2026-10-14');
    expect(projected.plan.as_of).toBe(asOf);
    expect(projected.counts.lines()).toContain('pupils 300');
    expect(projected.counts.lines()).not.toEqual(result.counts.lines());
  });
});
