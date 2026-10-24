// Dev-only preview (week-rooms-demo.html): the staff Week calendar on an invented crowded week, with no sign-in
// and no database. Every class, room and teacher here is fictional. It also draws the two cases the database
// refuses to store (a room booked twice, a teacher in two places) so their look can be reviewed.
import React, { useEffect, useRef, useState } from 'react';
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
  const en = locale === 'en';
  const [picked, setPicked] = useState<(typeof sessions)[number] | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (picked && !dialog.current?.open) dialog.current?.showModal(); }, [picked]);
  const clock = (value: string) => value.slice(11, 16);
  const overlaps = (a: (typeof sessions)[number], b: (typeof sessions)[number]) => a.id !== b.id && a.status === 'scheduled' && b.status === 'scheduled'
    && Date.parse(a.starts_at) < Date.parse(b.ends_at) && Date.parse(b.starts_at) < Date.parse(a.ends_at);
  const code = (session: (typeof sessions)[number]) => classes.find(row => row.id === session.class_id)?.code ?? '';
  const detail = picked && (() => {
    const room = rooms.find(row => row.id === picked.room_id), klass = classes.find(row => row.id === picked.class_id)!;
    const sameRoom = sessions.filter(other => picked.room_id && other.room_id === picked.room_id && overlaps(picked, other));
    const sameTeacher = sessions.filter(other => other.teacher_id === picked.teacher_id && overlaps(picked, other));
    const minutes = (Date.parse(picked.ends_at) - Date.parse(picked.starts_at)) / 60000;
    return [
      [en ? 'Class' : 'ชั้นเรียน', klass.code], [en ? 'Course' : 'คอร์ส', klass.course_name],
      [en ? 'Date' : 'วันที่', new Intl.DateTimeFormat(en ? 'en-GB' : 'th-TH', { dateStyle: 'full', timeZone: 'Asia/Bangkok' }).format(new Date(picked.starts_at))],
      [en ? 'Time' : 'เวลา', `${clock(picked.starts_at)}–${clock(picked.ends_at)} (${minutes} ${en ? 'minutes' : 'นาที'})`],
      [en ? 'Room' : 'ห้อง', room ? room.name : en ? 'No room set yet' : 'ยังไม่ได้กำหนดห้อง'],
      [en ? 'Branch' : 'สาขา', room?.branch || klass.branch || (en ? 'Unassigned' : 'ยังไม่ระบุ')],
      [en ? 'Teacher' : 'ครู', profiles.find(row => row.id === picked.teacher_id)?.display_name ?? ''],
      [en ? 'Meeting status' : 'สถานะคาบ', picked.status === 'cancelled' ? (en ? 'Cancelled' : 'ยกเลิกแล้ว') : en ? 'Scheduled' : 'ตามตาราง'],
      [en ? 'Same room at this time' : 'ห้องเดียวกันในเวลานี้', sameRoom.length ? `${sameRoom.map(code).join(', ')}${picked.room_shared ? (en ? ' (shared on purpose)' : ' (ตั้งใจใช้ร่วม)') : (en ? ' (room overlap)' : ' (ห้องชนกัน)')}` : en ? 'None' : 'ไม่มี'],
      [en ? 'Same teacher at this time' : 'ครูคนเดียวกันในเวลานี้', sameTeacher.length ? `${sameTeacher.map(code).join(', ')} ${en ? '(teacher overlap)' : '(ครูสอนชนกัน)'}` : en ? 'None' : 'ไม่มี'],
    ] as [string, string][];
  })();
  return <main className="ops-page" style={{ padding: 16, maxWidth: 1500, margin: '0 auto' }} lang={locale}>
    <h1 style={{ fontSize: '1.4rem' }}>{en ? 'Week timetable: fictional crowded week' : 'ตารางสัปดาห์: สัปดาห์สมมติที่คาบแน่น'}</h1>
    <p className="ops-muted">{en ? 'Invented classes, rooms and teachers. Nothing here is saved. Saturday 13 March 2027 has every room busy; weekdays are quiet.'
      : 'ชั้นเรียน ห้อง และครูสมมติทั้งหมด ไม่มีการบันทึก วันเสาร์ 13 มี.ค. 2027 ห้องเต็มเกือบทั้งวัน วันธรรมดามีคาบน้อย'}</p>
    <div className="calendar-view-options">
      <button type="button" aria-pressed={en} onClick={() => setLocale('en')}>English</button>
      <button type="button" aria-pressed={!en} onClick={() => setLocale('th')}>ไทย</button>
      <button type="button" aria-pressed={view === 'week'} onClick={() => setView('week')}>{en ? 'Week' : 'สัปดาห์'}</button>
      <button type="button" aria-pressed={view === 'day'} onClick={() => setView('day')}>{en ? 'Day (selected)' : 'วัน (ที่เลือก)'}</button>
      <button type="button" aria-pressed={admin} onClick={() => setAdmin(!admin)}>{en ? 'Rooms-used numbers (admin)' : 'ตัวเลขห้องที่ใช้ (ผู้ดูแล)'}</button>
    </div>
    <p className="ops-muted">{en ? 'Click any card to open its details. In the app the same click opens the full meeting details with the edit tools.' : 'คลิกการ์ดเพื่อเปิดรายละเอียด ในแอป การคลิกแบบเดียวกันจะเปิดรายละเอียดคาบเรียนเต็มพร้อมเครื่องมือแก้ไข'}</p>
    <dialog ref={dialog} onClose={() => setPicked(null)} aria-labelledby="demo-detail-title" style={{ border: '1px solid var(--color-border)', borderRadius: 16, padding: 24, maxWidth: 'min(520px, 92vw)', width: '100%' }}>
      {detail && <>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'start' }}>
          <div><p className="ops-muted" style={{ margin: 0 }}>{en ? 'Session details (preview)' : 'รายละเอียดคาบเรียน (ตัวอย่าง)'}</p><h2 id="demo-detail-title" style={{ margin: '4px 0 16px', fontSize: '1.4rem' }}>{detail[0][1]}</h2></div>
          <button type="button" autoFocus style={{ minHeight: 44 }} onClick={() => dialog.current?.close()}>{en ? 'Close details' : 'ปิดรายละเอียด'}</button>
        </div>
        <dl style={{ display: 'grid', gridTemplateColumns: 'minmax(9rem, auto) 1fr', gap: '10px 16px', margin: 0 }}>
          {detail.map(([label, value]) => <React.Fragment key={label}><dt className="ops-muted">{label}</dt><dd style={{ margin: 0, fontWeight: 700 }}>{value}</dd></React.Fragment>)}
        </dl>
      </>}
    </dialog>
    <WeekCalendar dayOnly={view === 'day'} roomUse={admin} sessions={sessions} classes={classes} rooms={rooms} profiles={profiles} selectedDate={date} locale={locale}
      filters={filters} onFilters={setFilters} onDate={setDate} onOpenDay={day => { setDate(day); setView('day'); }}
      onSelect={session => setPicked(sessions.find(row => row.id === session.id) ?? null)} />
  </main>;
}

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><Demo /></React.StrictMode>);
