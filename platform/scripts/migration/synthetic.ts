import { randomBytes } from 'node:crypto';
import { mkdir, readFile, realpath, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { parseCsv } from '../import/csv.ts';
import { MigrationError } from './errors.ts';
import { isInside, PLACES, type Places } from './files.ts';
import type { Io } from './handler.ts';
import { LAYOUT, ROLES, type Role } from './layout.ts';
import { Counts } from './output.ts';
import { addDays, isoWeekday, type IsoDate } from './parse.ts';
import { TABS, VALIDATORS, type TabKey } from './tabs.ts';
import { tabText } from './workbook.ts';

/**
 * R17 synthetic exports (MIGRATION_PLAN 7.9, 12; DATA_RULES rule 24): the four old-system exports at full volume
 * (plan section 1: about 210 running classes, 50 teachers, 300 pupils in about 370 places, 68% at weekends, 3 in 10
 * off their recorded slot, about a dozen teacher clashes), in the real layouts, for the cloud rehearsal and tests.
 * Every value is invented: 'ครูทดสอบNN' teachers at r17-rehearsal.test, P-numbered pupils with made-up names, and
 * 'rh' class codes. A seed always gives the same files. They are written only under a synthetic root (the system
 * temp folder), never under the real-data root, the originals or the repo, so a run made from them stays synthetic.
 */
export type SyntheticOptions = { seed: number; running: number; ended: number; teachers: number; pupils: number; asOf: IsoDate };
export const FULL_VOLUME: SyntheticOptions = { seed: 17, running: 210, ended: 40, teachers: 50, pupils: 300, asOf: '2026-10-04' };
export const SYNTHETIC_DOMAIN = 'r17-rehearsal.test';

/** mulberry32: small and deterministic, so the same seed gives byte-identical exports. */
function generator(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BRANCHES = [
  { label: 'Algorithmics Samyan', rooms: 5 }, { label: 'Algorithmics Pinklao', rooms: 4 },
  { label: 'Algorithmics Ekkamai', rooms: 4 }, { label: 'Algorithmics ออนไลน์', rooms: 6 },
];
const COURSES = ['Python Start', 'Python Start', 'Python Pro', 'Coding Knight', 'Coding Knight', 'Mars Academy', 'Game Design',
  'Game Design', 'Unity Game Design', 'Front-end', 'Robotics Lab'];
const WEEKEND = [9 * 60, 10 * 60 + 45, 13 * 60, 14 * 60 + 45, 16 * 60 + 30];
const WEEKDAY = [16 * 60, 17 * 60 + 45];
const ENGLISH_DAYS = ['Monday', 'Tue', 'Wednesday', 'Thu', 'Friday', 'Saturday', 'Sunday'];
const THAI_DAYS = ['จันทร์', 'อังคาร', 'พุธ', 'พฤหัส', 'ศุกร์', 'เสาร์', 'อาทิตย์'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// Invented names. No word here is a course, room, branch or day word, so the section 10 privacy counts stay 0.
const GIVEN = ['สมมุติ', 'ทดลอง', 'ตัวอย่าง', 'จำลอง', 'สมมติฐาน', 'ทดสอบ'];
const SURNAMES = ['ใจสมมุติ', 'ดีทดลอง', 'งามจำลอง', 'ตัวอย่างดี', 'ศรีทดสอบ', 'สุขจำลอง'];
const NICKNAMES = ['ภูมิ', 'แพรว', 'ต้นกล้า', 'ข้าวหอม', 'ปุณ', 'มายด์', 'ปอนด์', 'ไอซ์', 'ฟ้าใส', 'ใบเตย', 'กัปตัน', 'พีท', 'นนท์', 'มิว',
  'ออม', 'เอิร์น', 'ขนุน', 'ทราย', 'เพลง', 'ภีม'];
const ENGLISH_GIVEN = ['Anon', 'Beam', 'Chayut', 'Darin', 'Ekin', 'Fahsai', 'Gunn', 'Hongyok', 'Itsara', 'Jirat', 'Kanin', 'Lalin'];

type Slot = { branch: number; room: number; day: number; start: number };
type Klass = Slot & { code: string; course: string; minutes: number; teacher: number; start_on: IsoDate; end_on: IsoDate | null;
  status: string; actual: { day: number; start: number }; roster: string[]; reports: boolean; timeText?: string; daysText?: string };

const pad = (value: number, width = 2) => String(value).padStart(width, '0');
const ddMonYy = (date: IsoDate) => `${Number(date.slice(8, 10))}${MONTHS[Number(date.slice(5, 7)) - 1]}${date.slice(2, 4)}`;
const dmy = (date: IsoDate) => `${Number(date.slice(8, 10))}/${Number(date.slice(5, 7))}/${date.slice(0, 4)}`;
const hm = (minutes: number, sep = ':') => `${pad(Math.floor(minutes / 60))}${sep}${pad(minutes % 60)}`;
const busyKey = (who: number | string, day: number, start: number) => `${who}|${day}|${start}`;

/** The four exports as records (header first), in LAYOUT widths; checked headers as the real exports hold them. */
export function syntheticExports(options: SyntheticOptions = FULL_VOLUME): Record<Role, string[][]> {
  const random = generator(options.seed);
  const pick = <T>(list: readonly T[]) => list[Math.floor(random() * list.length)];
  const chance = (p: number) => random() < p;
  const shuffle = <T>(list: T[]) => { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } return list; };
  const dateBetween = (from: IsoDate, days: number) => addDays(from, Math.floor(random() * days));

  // Slots: every room of every branch on the weekend and weekday grids. Starts are at least 105 minutes apart and
  // classes last at most 90, so two classes overlap only when they share a day and a start.
  const slots: Slot[] = [];
  BRANCHES.forEach((branch, b) => {
    for (let room = 0; room < branch.rooms; room++) {
      for (const day of [6, 7]) for (const start of WEEKEND) slots.push({ branch: b, room, day, start });
      for (const day of [1, 2, 3, 4, 5]) for (const start of WEEKDAY) slots.push({ branch: b, room, day, start });
    }
  });
  shuffle(slots);
  const weekend = slots.filter(slot => slot.day >= 6), weekday = slots.filter(slot => slot.day < 6);
  const roomUsed = new Set<string>(), teacherBusy = new Set<string>();
  const roomId = (slot: { branch: number; room: number }) => `${slot.branch}-${slot.room}`;
  const takeSlot = (pool: Slot[]) => {
    const index = pool.findIndex(slot => !roomUsed.has(busyKey(roomId(slot), slot.day, slot.start)));
    if (index < 0) throw new MigrationError('internal_error');
    const [slot] = pool.splice(index, 1);
    roomUsed.add(busyKey(roomId(slot), slot.day, slot.start));
    return slot;
  };
  let nextTeacher = 0;
  const freeTeacher = (day: number, start: number) => {
    for (let tries = 0; tries < options.teachers; tries++) {
      const teacher = nextTeacher++ % options.teachers;
      if (!teacherBusy.has(busyKey(teacher, day, start))) return teacher;
    }
    throw new MigrationError('internal_error');
  };

  // Running classes: 68% at weekends; 5 IL (60 minutes) and 3 CUD; 10 start around go-live with no reports yet.
  const classes: Klass[] = [];
  const weekendCount = Math.round(options.running * 0.68);
  for (let i = 0; i < options.running; i++) {
    const slot = takeSlot(i < weekendCount ? weekend : weekday);
    const teacher = freeTeacher(slot.day, slot.start);
    teacherBusy.add(busyKey(teacher, slot.day, slot.start));
    const course = i % 40 === 7 ? 'Intro Lesson IL' : i % 70 === 11 ? 'Catch-up Day CUD' : pick(COURSES);
    const fresh = i % 21 === 5;
    classes.push({
      ...slot, code: `rh${100 + i}`, course, minutes: course.endsWith('IL') ? 60 : 90, teacher,
      start_on: fresh ? dateBetween(addDays(options.asOf, -10), 24) : dateBetween('2026-01-05', 250), end_on: null, status: '',
      actual: { day: slot.day, start: slot.start }, roster: [], reports: !fresh,
    });
  }
  // About 3 in 10 meet off their recorded slot (slot_drift; the chance is higher since detection needs 3 reports): another day or start in the same room, where the room and the
  // teacher are free, so taking the suggested slot never makes a clash.
  for (const klass of classes) {
    if (!klass.reports || !chance(0.45)) continue;
    const grid = klass.day >= 6 ? [6, 7].flatMap(day => WEEKEND.map(start => ({ day, start }))) : [1, 2, 3, 4, 5].flatMap(day => WEEKDAY.map(start => ({ day, start })));
    const free = shuffle(grid.filter(({ day, start }) => !(day === klass.day && start === klass.start)
      && !roomUsed.has(busyKey(roomId(klass), day, start)) && !teacherBusy.has(busyKey(klass.teacher, day, start))));
    if (!free.length) continue;
    klass.actual = free[0];
    roomUsed.add(busyKey(roomId(klass), free[0].day, free[0].start));
    teacherBusy.add(busyKey(klass.teacher, free[0].day, free[0].start));
  }
  // Eight teacher clashes: a second class at the same day and start gets the first one's teacher.
  let clashes = 0;
  for (const first of classes) {
    if (clashes >= 8) break;
    const second = classes.find(other => other !== first && other.day === first.day && other.start === first.start && other.teacher !== first.teacher
      && other.actual.day === other.day && other.actual.start === other.start && first.actual.day === first.day && first.actual.start === first.start);
    if (!second || !chance(0.5)) continue;
    second.teacher = first.teacher;
    clashes++;
  }

  // Rosters: every pupil once, 70 twice, dealt 1-3 to a class.
  const pids = Array.from({ length: options.pupils }, (_, i) => `P${pad(i + 1, 4)}`);
  const places = shuffle([...pids, ...shuffle([...pids]).slice(0, Math.min(70, options.pupils))]);
  for (const klass of classes) {
    const size = 1 + Math.floor(random() * 3);
    while (klass.roster.length < size && places.length) {
      const index = places.findIndex(pid => !klass.roster.includes(pid));
      if (index < 0) break;
      klass.roster.push(...places.splice(index, 1));
    }
  }
  for (const pid of places) classes.find(klass => !klass.roster.includes(pid))?.roster.push(pid);

  // Rows that exercise the review tabs: ended classes, one duplicate, a placeholder, a missing code, unreadable
  // schedules, an unusual length and a suspect end date.
  const rows: Klass[] = [...classes];
  for (let i = 0; i < options.ended; i++) {
    const slot = pick(slots.length ? slots : [classes[0]]);
    rows.push({ ...slot, code: `rh${400 + i}`, course: pick(COURSES), minutes: 90, teacher: i % options.teachers,
      start_on: dateBetween('2025-01-06', 300), end_on: i % 2 ? dateBetween('2025-06-01', 90) : null, status: i % 2 ? '' : 'Closed',
      actual: { day: slot.day, start: slot.start }, roster: [], reports: false });
  }
  const template = classes[0];
  rows.push({ ...template, code: classes[4].code, status: 'Closed', start_on: '2025-03-03', roster: [], reports: false });
  // Recent starts, so the review tabs show them.
  for (let i = 0; i < 3; i++) rows.push({ ...template, code: 'xx00', start_on: addDays(options.asOf, -7), roster: [], reports: false });
  rows.push({ ...template, code: '', start_on: addDays(options.asOf, -5), roster: [], reports: false });
  classes.slice(20, 23).forEach(klass => { klass.timeText = ''; klass.daysText = ''; });
  classes.slice(30, 32).forEach(klass => { klass.timeText = `${hm(klass.start, '.')}-${hm(klass.start + 150, '.')}`; });

  const teacherPhone = (teacher: number) => `080${pad(1_000_000 + teacher * 7_919, 7)}`;
  const classdb = rows.map((klass, index) => {
    const days = klass.daysText ?? (index % 10 === 3 ? THAI_DAYS[klass.day - 1] : ENGLISH_DAYS[klass.day - 1]);
    const time = klass.timeText ?? `${hm(klass.start, '.')}-${hm(klass.start + klass.minutes, '.')}`;
    return {
      2: klass.status, 5: `ครูทดสอบ${pad(klass.teacher + 1)}`, 6: klass.course, 7: ddMonYy(klass.start_on), 8: klass.code.toUpperCase(),
      11: days, 17: klass.branch === 3 ? `ห้อง ${klass.room + 1}` : `Room ${klass.room + 1}`, 18: time, 19: BRANCHES[klass.branch].label, 21: klass.roster.join(' '),
      25: klass === classes[40] ? '01Jan00' : klass.end_on ? ddMonYy(klass.end_on) : '', 42: index % 3 ? teacherPhone(klass.teacher) : `'${teacherPhone(klass.teacher)}`,
    } as Record<number, string>;
  });

  // Registrations: 95% of pupils, two of them twice; Thai names with the nickname in brackets.
  const registrations: Record<number, string>[] = [];
  pids.forEach((pid, i) => {
    if (i % 20 === 19) return;
    const row = { 1: pid, 2: 'x', 7: `${i % 2 ? 'ด.ช.' : 'ด.ญ.'} ${pick(GIVEN)} ${pick(SURNAMES)} (${pick(NICKNAMES)})`, 13: `${pick(ENGLISH_GIVEN)} Rehearsal` };
    registrations.push(row);
    if (i === 8 || i === 88) registrations.push({ ...row });
  });

  // Applications: one per teacher (phones written three ways), two without an email, one teacher with two.
  const applications: Record<number, string>[] = [];
  for (let teacher = 0; teacher < options.teachers; teacher++) {
    const phone = teacherPhone(teacher);
    const row: Record<number, string> = { 6: `APP-${pad(teacher + 1, 3)}`, 2: teacher % 25 === 24 ? '' : `teacher${pad(teacher + 1)}@${SYNTHETIC_DOMAIN}` };
    if (teacher % 4 === 1) row[3] = `'${phone.slice(0, 3)}-${phone.slice(3, 6)}-${phone.slice(6)}`;
    else if (teacher % 4 === 2) row[25] = `66${phone.slice(1)}`;
    else row[3] = phone;
    applications.push(row);
    if (teacher === 13) applications.push({ ...row, 6: `APP-${pad(teacher + 101, 3)}` });
  }

  // Teaching Feedback since 1 Aug, weekly on the day and start the class really meets, submitted that evening.
  const feedback: Record<number, string>[] = [];
  for (const klass of classes) {
    if (!klass.reports) continue;
    const first = klass.start_on > '2026-08-01' ? klass.start_on : '2026-08-01';
    let date = addDays(first, (klass.actual.day - isoWeekday(first) + 7) % 7);
    for (; date < options.asOf; date = addDays(date, 7)) {
      if (chance(0.08)) continue;
      feedback.push({ 4: `${dmy(date)} 20:00:00`, 6: `${klass.code.toUpperCase()} ${klass.course}`, 8: `${dmy(date)} ${hm(klass.actual.start)}:00` });
    }
  }

  const table = (role: Role, records: Record<number, string>[]) => {
    const { width, headers } = LAYOUT[role];
    const header = Array.from({ length: width }, (_, index) => headers[index] ?? `Synthetic column ${index}`);
    return [header, ...records.map(values => Array.from({ length: width }, (_, index) => values[index] ?? ''))];
  };
  return { classdb: table('classdb', classdb), registrations: table('registrations', registrations),
    applications: table('applications', applications), feedback: table('feedback', feedback) };
}

/** Plain CSV as Google Sheets downloads it: UTF-8 without a BOM, CRLF, quotes only where needed. */
export function exportText(records: readonly (readonly string[])[]): string {
  const quote = (cell: string) => /[",\r\n]/.test(cell) ? `"${cell.replaceAll('"', '""')}"` : cell;
  return records.map(record => record.map(quote).join(',')).join('\r\n') + '\r\n';
}

/** A folder synthetic tools may use: under a synthetic root, and never under the real-data root, the originals or the repo. */
async function syntheticFolder(folder: string, places: Places) {
  const found = await realpath(folder);
  const within = async (root: string) => { try { return isInside(await realpath(root), found); } catch { return false; } };
  const roots = await Promise.all(places.synthetic.map(within));
  if (!roots.some(Boolean) || await within(places.realData) || await within(places.originals) || await within(places.repo))
    throw new MigrationError('root_not_allowed');
  return found;
}

/**
 * The rehearsal's admin (synthetic runs only): fills what `project` leaves to a person. Rooms and courses keep their
 * source label as the canonical name (rooms not shared), a class off its recorded slot takes the suggested one, and an
 * unusual length becomes 90 minutes (the generator's typo). Everything project pre-fills (run, load, the branch and pay level suggestions) stays as it is.
 */
const FILLS: Partial<Record<TabKey, (row: Record<string, string>) => boolean>> = {
  rooms: row => {
    const before = `${row.room}|${row.shared}`;
    if (!row.room && VALIDATORS.rooms.room(row.label)) row.room = row.label;
    if (!row.shared) row.shared = 'no';
    return before !== `${row.room}|${row.shared}`;
  },
  courses: row => {
    if (row.course || !VALIDATORS.courses.course(row.label)) return false;
    row.course = row.label;
    return true;
  },
  schedule: row => {
    let changed = false;
    if (row.drift_days && !row.days_fix && !row.start_fix) { row.days_fix = row.drift_days; row.start_fix = row.drift_start; changed = true; }
    if (row.problems.split(' ').includes('unusual_duration') && !row.minutes_fix) { row.minutes_fix = '90'; changed = true; }
    return changed;
  },
};

export async function syntheticDecide(run: string, places: Places = PLACES) {
  const folder = await syntheticFolder(run, places);
  let files = 0, writes = 0;
  for (const [key, fill] of Object.entries(FILLS) as [TabKey, (row: Record<string, string>) => boolean][]) {
    const spec = TABS[key], path = join(folder, 'workbook', `${spec.name}.csv`);
    const bytes = await readFile(path);
    const records = parseCsv(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    if ((records[0] ?? []).join(',') !== spec.columns.join(',')) throw new MigrationError('workbook_layout_changed', { row: 1 });
    const rows = records.slice(1).filter(cells => cells.some(cell => cell.trim() !== ''))
      .map(cells => Object.fromEntries(spec.columns.map((column, index) => [column, cells[index] ?? ''])));
    const changed = rows.filter(fill).length;
    if (!changed) continue;
    await writeFile(path, tabText({ ...spec, rows }));
    files++;
    writes += changed;
  }
  return { files, writes };
}

/** `synthetic-exports --out FOLDER [--seed N] [--as-of YYYY-MM-DD]`: a date-only snapshot; feedback is strictly before it. */
export async function syntheticExportsCommand(io: Io, args: readonly string[], places: Places = PLACES) {
  const values = options(args, ['out', 'seed', 'as-of']);
  const seed = values.seed === undefined ? FULL_VOLUME.seed : Number(values.seed);
  const asOf = values['as-of'] ?? FULL_VOLUME.asOf;
  // ClassDB writes two-digit years and project parses them as 2000–2099. Refuse bad dates before creating any folder.
  if (!values.out || !Number.isSafeInteger(seed) || seed < 0 || !/^20\d{2}-\d{2}-\d{2}$/.test(asOf) || !isoWeekday(asOf))
    throw new MigrationError('usage');
  await mkdir(resolve(values.out), { recursive: true });
  const folder = await syntheticFolder(values.out, places);
  const exports = syntheticExports({ ...FULL_VOLUME, seed, asOf });
  const counts = new Counts();
  for (const role of ROLES) {
    await writeFile(join(folder, `${role}.csv`), exportText(exports[role]), { flag: 'wx' });
    counts.add(`${role}.rows`, exports[role].length - 1);
    counts.add('files');
  }
  await writeFile(join(folder, 'ref-key.txt'), `${randomBytes(32).toString('hex')}\n`, { flag: 'wx' });
  counts.add('files');
  for (const line of counts.lines()) io.out(line);
}

/** `synthetic-decide --run RUN`: the rehearsal admin's decisions in a synthetic run folder's workbook. */
export async function syntheticDecideCommand(io: Io, args: readonly string[], places: Places = PLACES) {
  const values = options(args, ['run']);
  if (!values.run) throw new MigrationError('usage');
  const { files, writes } = await syntheticDecide(values.run, places);
  io.out(`files ${files}`);
  io.out(`writes ${writes}`);
}

function options(args: readonly string[], names: readonly string[]) {
  try {
    return parseArgs({ args: [...args], strict: true, allowPositionals: false, options: Object.fromEntries(names.map(name => [name, { type: 'string' }])) })
      .values as Record<string, string | undefined>;
  } catch {
    throw new MigrationError('usage');
  }
}
