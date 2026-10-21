import type { DenseDayInput } from '../features/operations/denseDayModel';
import { buildPeriodBoard, type PeriodDay } from '../features/operations/admin-v2/periodBoardModel';

// Invented operational scenario, independent of ClassDB and its class-status semantics.
export const syntheticCoverage = { from: '2027-03-07T00:00:00+07:00', to: '2027-03-14T00:00:00+07:00' };
export const syntheticStartDate = '2027-03-11';
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const rows: { day: number; hour: number; room: number; teacher: number | null; cancelled?: boolean }[] = [
  { day: 8, hour: 9, room: 0, teacher: 0 },
  ...Array.from({ length: 4 }, (_, i) => ({ day: 9, hour: 9 + i, room: 0, teacher: 0 })),
  ...Array.from({ length: 8 }, (_, i) => ({ day: 10, hour: 9 + i, room: i % 2, teacher: i % 2 })),
  { day: 11, hour: 10, room: 0, teacher: 0 },
  { day: 11, hour: 10, room: 2, teacher: 0 }, // Cross-branch overlap survives branch filtering.
  { day: 12, hour: 13, room: 1, teacher: null },
  { day: 13, hour: 9, room: 0, teacher: null, cancelled: true },
];
export function syntheticCalendarInput(selectedDate = syntheticStartDate, locale: 'en' | 'th' = 'en'): DenseDayInput {
  return {
    selectedDate, locale,
    rooms: [0, 1, 2, 3].map(n => ({ id: id(100 + n), name: `${locale === 'th' ? 'ห้องสมมติ' : 'Demo room'} ${n + 1}`, branch: n < 2 ? 'Samyan' : 'Pinklao', active: true, allow_shared: false })),
    profiles: [0, 1].map(n => ({ id: id(200 + n), display_name: `${locale === 'th' ? 'ครูสมมติ' : 'Demo teacher'} ${n + 1}` })),
    classes: rows.map((_, n) => ({ id: id(300 + n), code: `DEMO-${n + 1}`, course_name: n % 2 ? 'Python' : 'Robotics' })),
    sessions: rows.map((row, n) => ({ id: id(400 + n), class_id: id(300 + n), room_id: id(100 + row.room), teacher_id: row.teacher === null ? null : id(200 + row.teacher),
      starts_at: `2027-03-${String(row.day).padStart(2, '0')}T${String(row.hour).padStart(2, '0')}:00:00+07:00`,
      ends_at: `2027-03-${String(row.day).padStart(2, '0')}T${String(row.hour + 1).padStart(2, '0')}:00:00+07:00`,
      status: row.cancelled ? 'cancelled' : 'scheduled', room_shared: false, mixed_group_id: null })),
  };
}

/** Demo thresholds count scheduled meetings per day, not occupancy or teacher eligibility. */
export function syntheticWorkload(day: PeriodDay) {
  if (!day.available) return { level: 'unknown' as const, scheduled: null, cancelled: null, overlap: null, missingTeacher: null };
  const scheduled = day.agenda.filter(entry => entry.session.status === 'scheduled').length;
  return { level: scheduled === 0 ? 'free' as const : scheduled <= 2 ? 'quiet' as const : scheduled <= 5 ? 'busy' as const : 'veryBusy' as const,
    scheduled, cancelled: day.counts!.cancelled, overlap: day.counts!.overlap, missingTeacher: day.counts!.cover };
}

export function syntheticSelectedDay(input: DenseDayInput, branchKey = '') {
  return buildPeriodBoard(input, { view: 'week', allSessions: input.sessions, coverage: syntheticCoverage, branchKey }).days.find(day => day.date === input.selectedDate)!;
}
