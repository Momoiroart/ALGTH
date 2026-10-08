// Dev-only preview (week-rooms-demo.html): the staff Week calendar on an invented crowded week, with no sign-in
// and no database. Every class, room and teacher here is fictional. It also draws the two cases the database
// refuses to store (a room booked twice, a teacher in two places) so their look can be reviewed.
import React, { useState } from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource/nunito/latin-400.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-800.css';
import '@fontsource/noto-sans-thai/thai-400.css';
import '@fontsource/noto-sans-thai/thai-700.css';
import '@algorithmics/ui/tokens.css';
import '../app.css';
import '../features/operations/operations.css';
import { WeekCalendar, type CalendarView } from '../features/operations/WeekCalendar';
import type { WeekFilters } from '../features/operations/weekCalendarModel';

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const week = ['2027-03-07', '2027-03-08', '2027-03-09', '2027-03-10', '2027-03-11', '2027-03-12', '2027-03-13'];
const roomList: [string, string][] = [['SY1', 'Samyan'], ['SY2', 'Samyan'], ['SY3', 'Samyan'], ['SY4', 'Samyan'],
  ['PK1', 'Pinklao'], ['PK2', 'Pinklao'], ['PK3', 'Pinklao'], ['PK4', 'Pinklao'], ['EK1', 'Eakamai'], ['EK2', 'Eakamai'], ['EK3', 'Eakamai'],
  ['Z1', 'Online'], ['Z2', 'Online'], ['Z3', 'Online'], ['Z4', 'Online']];
const rooms = roomList.map(([name, branch], i) => ({ id: uuid(300 + i), name, branch, active: true, allow_shared: false }));
const roomId = (name: string) => rooms.find(room => room.name === name)!.id;

type Row = { day: number; room: string | null; from: string; to: string; teacher?: number; branch?: string; shared?: boolean; cancelled?: boolean };
const rows: Row[] = [
  // Quiet weekdays: these keep the plain layout.
  { day: 1, room: 'SY3', from: '13:00', to: '16:00' }, { day: 1, room: null, from: '13:00', to: '16:00', branch: 'Online' },
  { day: 2, room: 'EK3', from: '13:00', to: '15:00' }, { day: 3, room: 'PK2', from: '10:00', to: '11:30' },
  { day: 4, room: 'SY1', from: '13:00', to: '14:30' }, { day: 5, room: 'PK2', from: '09:00', to: '12:00' },
  { day: 5, room: 'Z2', from: '17:00', to: '18:30' },
];
// Saturday: every physical room busy through the morning, like a real weekend.
const blocks: [string, string][] = [['09:00', '10:30'], ['10:30', '12:00'], ['13:00', '14:30'], ['14:30', '16:00']];
for (const [name, branch] of roomList) {
  if (branch === 'Online') continue;
  blocks.forEach(([from, to], n) => { if (!(name === 'EK3' && n > 1) && !(name === 'PK4' && n === 3)) rows.push({ day: 6, room: name, from, to }); });
}
rows.push(
  { day: 6, room: 'Z1', from: '09:00', to: '10:30' }, { day: 6, room: 'Z2', from: '09:00', to: '10:30' }, { day: 6, room: 'Z3', from: '10:30', to: '12:00' },
  { day: 6, room: 'Z1', from: '13:00', to: '14:30' }, { day: 6, room: 'Z4', from: '16:00', to: '17:30' },
  // No room yet: an online class, and a Samyan class that has nowhere to go at 10:30 (Samyan reads "over").
  { day: 6, room: null, from: '09:00', to: '10:30', branch: 'Online' }, { day: 6, room: null, from: '10:30', to: '12:00', branch: 'Samyan' },
  { day: 6, room: null, from: '13:00', to: '14:30' },
  // A room booked twice (the database refuses this; shown so the warning can be reviewed).
  { day: 6, room: 'PK4', from: '15:00', to: '16:30' }, { day: 6, room: 'PK4', from: '15:30', to: '17:00' },
  // One teacher in two rooms at once.
  { day: 6, room: 'EK3', from: '13:00', to: '14:30', teacher: 990 }, { day: 6, room: 'SY1', from: '16:00', to: '17:30', teacher: 991 },
  { day: 6, room: 'SY2', from: '16:30', to: '18:00', teacher: 991 },
  // Two classes sharing one room on purpose.
  { day: 6, room: 'EK1', from: '16:00', to: '17:30', shared: true }, { day: 6, room: 'EK1', from: '16:00', to: '17:30', shared: true },
  { day: 6, room: 'SY3', from: '16:00', to: '17:00', cancelled: true },
);
const sessions = rows.map((row, n) => ({ id: uuid(1 + n), class_id: uuid(1000 + n), teacher_id: uuid(row.teacher ?? 2000 + n), room_id: row.room ? roomId(row.room) : null,
  starts_at: `${week[row.day]}T${row.from}:00+07:00`, ends_at: `${week[row.day]}T${row.to}:00+07:00`, status: row.cancelled ? 'cancelled' : 'scheduled',
  room_shared: row.shared === true, mixed_group_id: null }));
const classes = rows.map((row, n) => ({ id: uuid(1000 + n), code: `QA-${String(n + 1).padStart(2, '0')}`, status: 'active', branch: row.branch ?? '',
  course_name: ['Python', 'Roblox', 'Visual Programming', 'Mars'][n % 4] }));
const profiles = sessions.map((session, n) => ({ id: session.teacher_id, display_name: `Demo Teacher ${String(n % 30 + 1).padStart(2, '0')}` }));

function Demo() {
  const [locale, setLocale] = useState<'en' | 'th'>('en');
  const [admin, setAdmin] = useState(true);
  const [view, setView] = useState<CalendarView>('week');
  const [date, setDate] = useState(week[6]);
  const [filters, setFilters] = useState<WeekFilters>({});
  const [picked, setPicked] = useState('');
  const en = locale === 'en';
  return <main className="ops-page" style={{ padding: 16, maxWidth: 1500, margin: '0 auto' }} lang={locale}>
    <h1 style={{ fontSize: '1.4rem' }}>{en ? 'Week timetable: fictional crowded week' : 'ตารางสัปดาห์: สัปดาห์สมมติที่คาบแน่น'}</h1>
    <p className="ops-muted">{en ? 'Invented classes, rooms and teachers. Nothing here is saved. Saturday 13 March 2027 has every room busy; weekdays are quiet.'
      : 'ห้องเรียน ห้อง และครูสมมติทั้งหมด ไม่มีการบันทึก วันเสาร์ 13 มี.ค. 2027 ห้องเต็มเกือบทั้งวัน วันธรรมดามีคาบน้อย'}</p>
    <div className="calendar-view-options">
      <button type="button" aria-pressed={en} onClick={() => setLocale('en')}>English</button>
      <button type="button" aria-pressed={!en} onClick={() => setLocale('th')}>ไทย</button>
      <button type="button" aria-pressed={view === 'week'} onClick={() => setView('week')}>{en ? 'Week' : 'สัปดาห์'}</button>
      <button type="button" aria-pressed={view === 'day'} onClick={() => setView('day')}>{en ? 'Day (selected)' : 'วัน (ที่เลือก)'}</button>
      <button type="button" aria-pressed={admin} onClick={() => setAdmin(!admin)}>{en ? 'Rooms-used numbers (admin)' : 'ตัวเลขห้องที่ใช้ (ผู้ดูแล)'}</button>
    </div>
    <p role="status" className="ops-muted">{picked ? `${en ? 'Opened' : 'เปิด'}: ${picked}` : en ? 'Click a card: in the app this opens the meeting details.' : 'คลิกการ์ด: ในแอปจะเปิดรายละเอียดคาบเรียน'}</p>
    <WeekCalendar dayOnly={view === 'day'} roomUse={admin} sessions={sessions} classes={classes} rooms={rooms} profiles={profiles} selectedDate={date} locale={locale}
      filters={filters} onFilters={setFilters} onDate={setDate} onOpenDay={day => { setDate(day); setView('day'); }}
      onSelect={session => setPicked(classes.find(row => row.id === session.class_id)?.code ?? '')} />
  </main>;
}

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><Demo /></React.StrictMode>);
