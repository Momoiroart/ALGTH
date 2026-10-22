import type { DenseDayInput } from '../features/operations/denseDayModel';
import { buildPeriodBoard, type PeriodDay } from '../features/operations/admin-v2/periodBoardModel';

// Invented operational scenario, independent of ClassDB and its class-status semantics.
export const syntheticCoverage = { from: '2027-03-07T00:00:00+07:00', to: '2027-03-14T00:00:00+07:00' };
export const syntheticStartDate = '2027-03-11';
const id = (prefix: number, n: number) => `00000000-0000-4000-8000-${String(prefix).padStart(4, '0')}${String(n).padStart(8, '0')}`;

export const ROOM_SPECS = [
  { name: 'EK1', branch: 'Ekkamai', colour: '#B4DFBD' },
  { name: 'EK2', branch: 'Ekkamai', colour: '#B7E4E1' },
  { name: 'EK3', branch: 'Ekkamai', colour: '#DDEAA5' },
  { name: 'Z1', branch: 'Online', colour: '#C5C2EE' },
  { name: 'Z2', branch: 'Online', colour: '#E2BDEA' },
  { name: 'Z3', branch: 'Online', colour: '#D1C9ED' },
  { name: 'Z4', branch: 'Online', colour: '#D5B4E9' },
  { name: 'Z5', branch: 'Online', colour: '#E7D4ED' },
  { name: 'Z6', branch: 'Online', colour: '#EDB6DD' },
  { name: 'Z7', branch: 'Online', colour: '#F0C3E1' },
  { name: 'Z8', branch: 'Online', colour: '#E9C8D9' },
  { name: 'PK1', branch: 'Pinklao', colour: '#EBE7AC' },
  { name: 'PK2', branch: 'Pinklao', colour: '#D6E8AD' },
  { name: 'PK3', branch: 'Pinklao', colour: '#BCE2BD' },
  { name: 'PK4', branch: 'Pinklao', colour: '#AEDCC1' },
  { name: 'SY1', branch: 'Samyan', colour: '#E5C1AF' },
  { name: 'SY2', branch: 'Samyan', colour: '#ECD7A9' },
  { name: 'SY3', branch: 'Samyan', colour: '#EBE6BB' },
] as const;

export const COURSES = [
  { code: 'ROB-101', en: 'Roblox Luau', th: 'สร้างเกมด้วย Roblox Luau' },
  { code: 'PY-201', en: 'Python Pro', th: 'เขียนโปรแกรม Python Pro' },
  { code: 'WEB-102', en: 'Web Design', th: 'ออกแบบเว็บไซต์' },
  { code: 'SCR-101', en: 'Scratch Games', th: 'สร้างเกมด้วย Scratch' },
  { code: 'POSN-301', en: 'POSN Preparation', th: 'เตรียมสอบ สอวน. คอมพิวเตอร์' },
] as const;

export const TEACHER_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W'] as const;

interface RawEntry {
  day: number;
  startMinutes: number;
  endMinutes: number;
  roomIndex: number;
  courseIndex: number;
  teacherIndex: number | null;
  status: 'scheduled' | 'cancelled';
  room_shared?: boolean;
}

function buildSyntheticRawEntries(): RawEntry[] {
  const entries: RawEntry[] = [];

  // Day 8 (Mon): 1 booking (Quiet)
  entries.push({ day: 8, startMinutes: 540, endMinutes: 600, roomIndex: 15, courseIndex: 1, teacherIndex: 1, status: 'scheduled' });

  // Day 9 (Tue): 4 bookings (Busy)
  [
    { roomIndex: 15, startMinutes: 540, endMinutes: 600, teacherIndex: 1, courseIndex: 0 },
    { roomIndex: 11, startMinutes: 630, endMinutes: 690, teacherIndex: 2, courseIndex: 1 },
    { roomIndex: 0, startMinutes: 780, endMinutes: 840, teacherIndex: 3, courseIndex: 2 },
    { roomIndex: 3, startMinutes: 900, endMinutes: 960, teacherIndex: 4, courseIndex: 3 },
  ].forEach(b => entries.push({ day: 9, ...b, status: 'scheduled' }));

  // Day 10 (Wed): 8 bookings (Very busy, 0 issues)
  for (let i = 0; i < 8; i++) {
    entries.push({
      day: 10,
      startMinutes: 540 + i * 60,
      endMinutes: 600 + i * 60,
      roomIndex: i % ROOM_SPECS.length,
      courseIndex: i % COURSES.length,
      teacherIndex: 1 + (i % (ROOM_SPECS.length - 1)),
      status: 'scheduled',
    });
  }

  // Day 11 (Thu): The full 95-booking schedule from the approved FigCraft spec
  const day11: RawEntry[] = [];
  for (let r = 0; r < ROOM_SPECS.length; r++) {
    for (let j = 0; j < 5; j++) {
      const startMinutes = 480 + j * 115 + (r % 3) * 10;
      const endMinutes = Math.min(startMinutes + 72 + (r * 17 + j * 11) % 37, 1080);
      day11.push({
        day: 11,
        startMinutes,
        endMinutes,
        roomIndex: r,
        courseIndex: (j + r) % 5,
        teacherIndex: r, // each room has its dedicated primary teacher
        status: 'scheduled',
        room_shared: false,
      });
    }
  }
  for (let r = 0; r < 5; r++) {
    day11.push({
      day: 11,
      startMinutes: 510 + r * 30,
      endMinutes: 570 + r * 30,
      roomIndex: r,
      courseIndex: r,
      teacherIndex: 18 + r, // co-teachers for shared bookings
      status: 'scheduled',
      room_shared: false,
    });
  }

  // Exact FigCraft issues:
  // DATA[0]: EK1, 08:00–10:00 (480–600 min), Teacher A
  day11[0].startMinutes = 480;
  day11[0].endMinutes = 600;
  day11[0].teacherIndex = 0;
  // day11[1]: in EK1, starts at 600 so it seamlessly follows day11[0] with no internal room/teacher clash
  day11[1].startMinutes = 600;
  // DATA[5]: EK2, 08:30–09:30 (510–570 min), Teacher A (double-booked overlap with DATA[0])
  day11[5].startMinutes = 510;
  day11[5].endMinutes = 570;
  day11[5].courseIndex = 4;
  day11[5].teacherIndex = 0;
  // DATA[14]: EK3, 16:30–18:00 (990–1080 min), teacher null (Cover gap)
  day11[14].startMinutes = 990;
  day11[14].endMinutes = 1080;
  day11[14].courseIndex = 4;
  day11[14].teacherIndex = null;

  // 7 cancelled
  for (let n = 80; n < 87; n++) day11[n].status = 'cancelled';
  // 23 approved / shared room bookings
  for (let n = 20; n < 43; n++) day11[n].room_shared = true;

  entries.push(...day11);

  // Day 12 (Fri): 1 booking (Quiet with cover gap)
  entries.push({ day: 12, startMinutes: 780, endMinutes: 840, roomIndex: 15, courseIndex: 4, teacherIndex: null, status: 'scheduled' });

  // Day 13 (Sat): 1 booking (Cancelled only = Free)
  entries.push({ day: 13, startMinutes: 540, endMinutes: 600, roomIndex: 15, courseIndex: 0, teacherIndex: null, status: 'cancelled' });

  return entries;
}

const RAW_ENTRIES = buildSyntheticRawEntries();

export function syntheticCalendarInput(selectedDate = syntheticStartDate, locale: 'en' | 'th' = 'en'): DenseDayInput {
  return {
    selectedDate,
    locale,
    rooms: ROOM_SPECS.map((spec, n) => ({
      id: id(100, n),
      name: spec.name,
      branch: spec.branch,
      colour: spec.colour,
      active: true,
      allow_shared: true,
    })),
    profiles: TEACHER_LETTERS.map((letter, n) => ({
      id: id(200, n),
      display_name: `${locale === 'th' ? 'ครู' : 'Teacher'} ${letter}`,
    })),
    classes: RAW_ENTRIES.map((entry, n) => {
      const course = COURSES[entry.courseIndex];
      return {
        id: id(300, n),
        code: `DEMO-${course.code}`,
        course_name: locale === 'th' ? course.th : course.en,
      };
    }),
    sessions: RAW_ENTRIES.map((entry, n) => {
      const startH = Math.floor(entry.startMinutes / 60);
      const startM = entry.startMinutes % 60;
      const endH = Math.floor(entry.endMinutes / 60);
      const endM = entry.endMinutes % 60;
      const dayStr = String(entry.day).padStart(2, '0');
      const startIso = `2027-03-${dayStr}T${String(startH).padStart(2, '0')}:${String(startM).padStart(2, '0')}:00+07:00`;
      const endIso = `2027-03-${dayStr}T${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}:00+07:00`;
      return {
        id: id(400, n),
        class_id: id(300, n),
        room_id: id(100, entry.roomIndex),
        teacher_id: entry.teacherIndex === null ? null : id(200, entry.teacherIndex),
        starts_at: startIso,
        ends_at: endIso,
        status: entry.status,
        room_shared: entry.room_shared ?? false,
        mixed_group_id: null,
      };
    }),
  };
}

/** Demo thresholds count scheduled meetings per day, not occupancy or teacher eligibility. */
export function syntheticWorkload(day: PeriodDay) {
  if (!day.available) return { level: 'unknown' as const, scheduled: null, cancelled: null, overlap: null, missingTeacher: null };
  const scheduled = day.agenda.filter(entry => entry.session.status === 'scheduled').length;
  return {
    level: scheduled === 0 ? 'free' as const : scheduled <= 2 ? 'quiet' as const : scheduled <= 5 ? 'busy' as const : 'veryBusy' as const,
    scheduled,
    cancelled: day.counts!.cancelled,
    overlap: day.counts!.overlap,
    missingTeacher: day.counts!.cover,
  };
}

export function syntheticSelectedDay(input: DenseDayInput, branchKey: string | readonly string[] = '') {
  return buildPeriodBoard(input, { view: 'week', allSessions: input.sessions, coverage: syntheticCoverage, branchKey }).days.find(day => day.date === input.selectedDate)!;
}
