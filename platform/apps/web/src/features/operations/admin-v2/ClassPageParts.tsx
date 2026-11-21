import { CalendarDays, CircleCheck, Clock, FileClock, Minus, Plus, RotateCcw, type LucideIcon } from 'lucide-react';
import { useId, useState } from 'react';
import { Link } from 'react-router';
import { NumberField } from '@algorithmics/ui';
import { reportsEn } from '../../../i18n/reports.en';
import { reportsTh } from '../../../i18n/reports.th';
import type { OpsCopy } from '../../../i18n/ops.en';
import { monitorState, type MonitorState } from '../classMonitorModel';
import { localized, type Row } from '../useOps';
import { classPageEn, classPageTh } from './class-page.i18n';
import { meetingWhen } from './ClassRowParts';

/** Card a4-classpage: the class page's Meetings tab, one-Save lesson list and usual-slot hint. */
type Locale = 'en' | 'th';
export type Slot = { day: number; start: string; minutes: number; room_id?: string; at: string };
type AccessState = 'hidden' | 'locked' | 'open';
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const bangkokSlot = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Bangkok', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const ICONS: Record<MonitorState, LucideIcon> = { none: Minus, draft: FileClock, submitted: Clock, rejected: RotateCcw, approved: CircleCheck, upcoming: CalendarDays };

/** The weekly slot most of the class's meetings use (Bangkok day, start and length), with its most used room; null without one. */
export function usualSlot(sessions: readonly Row[]): Slot | null {
  const slots = new Map<string, { slot: Slot; n: number; rooms: Map<string, number> }>();
  for (const s of sessions) {
    if (s.status === 'cancelled') continue;
    const minutes = Math.round((Date.parse(s.ends_at) - Date.parse(s.starts_at)) / 60_000);
    // weekly_pattern's own limits (valid_weekly_pattern); NaN fails too.
    if (!(minutes >= 15 && minutes <= 480)) continue;
    const parts = bangkokSlot.formatToParts(new Date(s.starts_at)), part = (type: string) => parts.find(p => p.type === type)?.value ?? '';
    const day = DAYS.indexOf(part('weekday')) + 1, start = `${part('hour')}:${part('minute')}`, key = `${day} ${start} ${minutes}`;
    const entry = slots.get(key) ?? { slot: { day, start, minutes, at: s.starts_at }, n: 0, rooms: new Map() };
    entry.n += 1;
    if (s.room_id) entry.rooms.set(s.room_id, (entry.rooms.get(s.room_id) ?? 0) + 1);
    slots.set(key, entry);
  }
  const best = [...slots.entries()].sort((a, b) => b[1].n - a[1].n || a[0].localeCompare(b[0]))[0]?.[1];
  if (!best || best.slot.day < 1) return null;
  const room = [...best.rooms.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0];
  return room ? { ...best.slot, room_id: room } : best.slot;
}

/** "Sat 10:30 · PK3": the slot as the hint and its button say it. */
export const slotText = (slot: Slot, rooms: readonly Row[], locale: Locale) => {
  const day = new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'th-TH', { timeZone: 'Asia/Bangkok', weekday: 'short' }).format(new Date(slot.at));
  const room = slot.room_id && rooms.find(r => r.id === slot.room_id)?.name;
  return `${day} ${slot.start}${room ? ` · ${room}` : ''}`;
};

/** The lessons whose chosen state differs from the saved one (no saved row means locked, as the page shows it). */
export const changedAccess = (draft: ReadonlyMap<string, AccessState>, saved: (lessonId: string) => AccessState) =>
  [...draft].filter(([id, state]) => state !== saved(id)).map(([id]) => id);

/**
 * Coming meetings and the past three months, each with its report state (the Classes monitor's states) and one tap to
 * the report. Cancelled meetings are left out, as on the teacher's report picker. A teacher sees only their own.
 */
export function MeetingsList({ data, classId, admin, teacherId, locale, now = Date.now() }:
  { data: { sessions: Row[]; teaching_logs: Row[]; rooms: Row[]; profiles: Row[] }; classId: string; admin: boolean; teacherId?: string; locale: Locale; now?: number }) {
  const pc = locale === 'en' ? classPageEn : classPageTh, rc = locale === 'en' ? reportsEn : reportsTh, id = useId();
  const from = new Date(now - 92 * 86_400_000).toISOString();
  const rows = data.sessions.filter(s => s.class_id === classId && s.status !== 'cancelled' && s.starts_at >= from && (admin || s.teacher_id === teacherId))
    .map(s => {
      const log = data.teaching_logs.find(l => l.session_id === s.id && l.author_id === s.teacher_id) ?? data.teaching_logs.find(l => l.session_id === s.id);
      return { s, log, state: monitorState(s, log, now) };
    });
  const coming = rows.filter(r => r.state === 'upcoming').sort((a, b) => a.s.starts_at.localeCompare(b.s.starts_at));
  const past = rows.filter(r => r.state !== 'upcoming').sort((a, b) => b.s.starts_at.localeCompare(a.s.starts_at));
  const item = ({ s, log, state }: (typeof rows)[number]) => {
    const Icon = ICONS[state], when = meetingWhen(s.starts_at, locale);
    const room = data.rooms.find(r => r.id === s.room_id)?.name, teacher = admin && data.profiles.find(p => p.id === s.teacher_id)?.display_name;
    // Admins open the report itself; a teacher writes one still owed. Coming meetings have nothing to open yet.
    const link = admin ? log && [`/admin/logs?report=${encodeURIComponent(log.id)}`, pc.openReport]
      : ['none', 'draft', 'rejected'].includes(state) && [`/teach/logs?class=${encodeURIComponent(classId)}`, pc.writeReport];
    return <li key={s.id}>
      <strong>{when}</strong>
      {room && <span>{room}</span>}
      {teacher && <span>{teacher}</span>}
      <span className="admin-meeting-state" data-state={state}><Icon size={16} aria-hidden="true" />{rc.monitorStates[state]}</span>
      {link && <Link to={link[0]}>{link[1]}<span className="school-today-sr-only">: {when}</span></Link>}
    </li>;
  };
  return <div className="admin-class-meetings">
    {([[`${id}-coming`, pc.coming, coming, pc.noComing], [`${id}-past`, pc.past, past, pc.noPast]] as const).map(([key, title, list, empty]) =>
      <section key={key} aria-labelledby={key}>
        <h3 id={key}>{title}</h3>
        {list.length ? <ul>{list.map(item)}</ul> : <p className="ops-muted">{empty}</p>}
      </section>)}
  </div>;
}

/**
 * Every lesson in one list with one Save that says how many changed. "Open up to lesson" opens the chosen lesson and
 * every lesson before it. Only the changed rows are written; each keeps its saved open date. Key it by class.
 */
export function LessonAccessList({ lessons, access, locale, copy, title, save }: {
  lessons: readonly Row[]; access: readonly Row[]; locale: Locale; copy: OpsCopy; title: string;
  save: (rows: { lesson: Row; state: AccessState; open_at: string | null }[]) => Promise<boolean>;
}) {
  const pc = locale === 'en' ? classPageEn : classPageTh, id = useId();
  const [draft, setDraft] = useState<ReadonlyMap<string, AccessState>>(new Map()), [busy, setBusy] = useState(false);
  const [upto, setUpto] = useState<number | null>(() => Math.min(lessons.length, Math.max(1, access.filter(a => a.state === 'open').length || 1)));
  const row = (lessonId: string) => access.find(a => a.lesson_id === lessonId);
  const saved = (lessonId: string): AccessState => row(lessonId)?.state ?? 'locked';
  const shown = (lessonId: string) => draft.get(lessonId) ?? saved(lessonId);
  const changed = changedAccess(draft, saved);
  const set = (entries: [string, AccessState][]) => setDraft(old => new Map([...old, ...entries]));
  // G9: a class with no course lessons said nothing (an empty picker, an empty list and a dead Save); say so instead.
  if (!lessons.length) return <p className="ops-muted admin-lesson-empty">{pc.noLessons}</p>;
  return <div className="admin-lesson-list">
    {/* P4·C review 2 (Relief 10:52): labelled controls, never drop-downs. The kit NumberField lets the admin pick how
        many lessons to open, and the labelled button opens lessons 1 to N in the draft; Save writes them. */}
    <div className="admin-lesson-bulk">
      <div className="admin-lesson-stepper">
        <NumberField label={pc.openUpTo} value={upto} onChange={v => setUpto(v === null ? null : Math.max(1, Math.min(lessons.length, v)))}
          min={1} max={lessons.length} unit={pc.lessonUnit(lessons.length)}
          less={{ label: pc.lessLessons, icon: <Minus size={16} strokeWidth={2.25} aria-hidden="true" /> }}
          more={{ label: pc.moreLessons, icon: <Plus size={16} strokeWidth={2.25} aria-hidden="true" /> }} />
        <button type="button" className="kit-wz-btn" data-variant="outline" disabled={upto === null} onClick={() => {
          if (upto !== null) set(lessons.slice(0, upto).map(x => [x.id, 'open']));
        }}>{pc.openFirst(upto ?? 1)}</button>
      </div>
      <button type="button" className="primary admin-lesson-save" aria-disabled={busy || !changed.length || undefined} onClick={() => {
        if (busy || !changed.length) return;
        setBusy(true);
        void save(lessons.filter(l => changed.includes(l.id)).map(l => ({ lesson: l, state: shown(l.id), open_at: row(l.id)?.open_at ?? null })))
          .then(ok => { if (ok) setDraft(new Map()); }).finally(() => setBusy(false));
      }}>{pc.save(changed.length)}</button>
    </div>
    <ul aria-label={title}>
      {lessons.map((l, n) => {
        const name = `${pc.lessonN(n + 1)} · ${localized(l.title, locale)}`;
        return <li key={l.id}>
          <span className="admin-lesson-name" id={`${id}-${l.id}`}>{name}</span>
          {changed.includes(l.id) && <span className="admin-lesson-changed">{pc.changed}</span>}
          {/* Hidden / Locked / Open as three labelled buttons; the shown state is pressed (and not by colour alone). */}
          <div className="admin-lesson-states" role="group" aria-labelledby={`${id}-${l.id}`}>
            {(['hidden', 'locked', 'open'] as const).map(s => <button type="button" key={s} aria-pressed={shown(l.id) === s} data-s={s}
              onClick={() => set([[l.id, s]])}>{copy.accessStates[s]}</button>)}
          </div>
        </li>;
      })}
    </ul>
  </div>;
}
