// Crowded day on phones (Owner, 9 Oct 05:54: "for view the class related and connection for easy view on how class
// behave on the day"). Under each meeting card, a "Linked meetings" panel names the other classes it clashes with
// (room, teacher, branch travel), is mixed with and how it is paid, shares a room with, or runs at the same time as.
// It shows only below 768 px (day-relations.css); wider screens keep their lanes and grid unchanged.
// Partners come only from rows the calendar already loaded (dayRelations), so a teacher sees only what the server lets
// them read. Classes are named by their code (rule 27), rooms and teachers by their names.
import { Clock3, Merge, Route, TriangleAlert, Users } from 'lucide-react';
import type { ReactNode } from 'react';
import { dayLanesEn } from '../../i18n/day-lanes.en';
import { dayLanesTh } from '../../i18n/day-lanes.th';
import { denseCalendarEn } from '../../i18n/denseCalendar.en';
import { denseCalendarTh } from '../../i18n/denseCalendar.th';
import { irregularBookingEn } from '../../i18n/irregular-booking.en';
import { irregularBookingTh } from '../../i18n/irregular-booking.th';
import { sessionEditEn } from '../../i18n/session-edit.en';
import { sessionEditTh } from '../../i18n/session-edit.th';
import type { DayRelations } from './dayLanesModel';
import type { DenseDayEntry } from './denseDayModel';
import './day-relations.css';

export interface DayRelationContext {
  relations: Map<string, DayRelations>;
  byId: Map<string, DenseDayEntry>;
  /** Meetings drawn on this screen: a partner among them is a button that jumps to its card. */
  shown: ReadonlySet<string>;
  /** Meetings the meeting dialog can open: a partner hidden by filters among them is a button that opens it. */
  openable?: ReadonlySet<string>;
  /** The role-visible meetings. Rows outside it are loaded only so conflicts can be flagged (another teacher's meeting
   * in a shared room): such a partner is never named, only counted as another meeting (CalendarTab role tests). */
  scope?: ReadonlySet<string>;
  onGoTo: (id: string) => void;
  onOpen: (session: Record<string, any>) => void;
}

/** At most this many "same time" partners are listed; the rest are counted (Day view, Same time shows them all). */
export const SAME_TIME_ROWS = 3;

/**
 * Bring a meeting's card into view and focus it, with a short outline so the eye finds it. Returns false when the card
 * is not on the page. Smooth scrolling only when the reader has not asked for reduced motion.
 */
export function goToMeeting(root: { querySelector?: (selector: string) => any } | null, id: string, reduced = false): boolean {
  const card = root?.querySelector?.(`[data-session-id="${id}"]`);
  if (!card) return false;
  card.scrollIntoView?.({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
  card.focus?.({ preventScroll: true });
  if (card.dataset) { card.dataset.linkTarget = 'true'; setTimeout(() => { delete card.dataset.linkTarget; }, 1500); }
  return true;
}
export const prefersReducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function DayRelationList({ entry, context, locale }: { entry: DenseDayEntry; context?: DayRelationContext; locale: 'en' | 'th' }) {
  if (!context || entry.session.status !== 'scheduled') return null;
  const r = context.relations.get(entry.session.id);
  if (!r) return null;
  const t = locale === 'th' ? dayLanesTh : dayLanesEn;
  const dc = locale === 'th' ? denseCalendarTh : denseCalendarEn;
  const ib = locale === 'th' ? irregularBookingTh : irregularBookingEn;
  const se = locale === 'th' ? sessionEditTh : sessionEditEn;
  const branch = (key: string) => (dc.branchNames as Record<string, string>)[key] ?? key.replace(/^branch:/, '');
  const partner = (id: string, extra: string, key: string) => {
    const other = context.byId.get(id);
    if (!other) return null;
    if (context.scope && !context.scope.has(id)) return <span key={key} className="day-relations-partner" data-static="true">{t.otherMeeting}</span>;
    const code = other.classCode || dc.missingClass;
    const row = `${code} · ${other.startTime}–${other.endTime}${extra ? ` · ${extra}` : ''}`;
    if (context.shown.has(id)) {
      return <button key={key} type="button" className="day-relations-partner" aria-label={`${t.goTo(code)} · ${row}`} onClick={() => context.onGoTo(id)}>{row}</button>;
    }
    if (context.openable?.has(id)) {
      return <button key={key} type="button" className="day-relations-partner" aria-label={`${t.openPartner(code)} · ${row} · ${t.hiddenByFilters}`} onClick={() => context.onOpen(other.session)}>{row}<em>{t.hiddenByFilters}</em></button>;
    }
    return <span key={key} className="day-relations-partner" data-static="true">{row}<em>{t.hiddenByFilters}</em></span>;
  };
  const kinds: { kind: string; icon: ReactNode; label: string; rows: ReactNode[] }[] = [];
  const add = (kind: string, icon: ReactNode, label: string, rows: (ReactNode | null)[]) => { const live = rows.filter(Boolean); if (live.length) kinds.push({ kind, icon, label, rows: live }); };
  // Extra facts (teacher, room, branch) only for a role-visible partner; an outside one is anonymous.
  const other = (id: string) => (!context.scope || context.scope.has(id) ? context.byId.get(id) : undefined);
  add('room', <TriangleAlert size={16} aria-hidden="true" />, t.roomWith(entry.roomName), r.room.map(id => partner(id, other(id)?.teacherName ?? '', `room-${id}`)));
  add('teacher', <TriangleAlert size={16} aria-hidden="true" />, t.teacherWith(entry.teacherName || dc.missingTeacher), r.teacher.map(id => partner(id, other(id)?.roomName ?? '', `teacher-${id}`)));
  for (const { id, minutes } of r.travel) {
    // A travel partner outside the role scope is not named, not even by its branch.
    const o = other(id);
    if (o) add('travel', <Route size={16} aria-hidden="true" />, ib.travelWarning(branch(entry.branchKey), branch(o.branchKey), minutes), [partner(id, o.roomName, `travel-${id}`)]);
  }
  const badge = entry.session.mixed_pay_mode === 'highest' ? se.highestBadge : se.separateBadge;
  add('mixed', <Merge size={16} aria-hidden="true" />, t.mixedWith(badge), r.mixed.map(id => partner(id, other(id)?.roomName ?? '', `mixed-${id}`)));
  add('shared', <Users size={16} aria-hidden="true" />, t.sharedWith(entry.roomName), r.shared.map(id => partner(id, other(id)?.teacherName ?? '', `shared-${id}`)));
  const same = r.overlap.slice(0, SAME_TIME_ROWS).map(id => { const o = other(id); return partner(id, o ? `${branch(o.branchKey)} · ${o.roomName}` : '', `same-${id}`); });
  if (r.overlap.length > SAME_TIME_ROWS) same.push(<span key="more" className="day-relations-more">{t.moreSameTime(r.overlap.length - SAME_TIME_ROWS)}</span>);
  add('same', <Clock3 size={16} aria-hidden="true" />, t.sameTime, same);
  if (!kinds.length) return null;
  return (
    <div className="day-relations">
      <p className="day-relations-title"><span className="day-lane-sr">{t.relatedFor(entry.classCode || dc.missingClass)}</span><span aria-hidden="true">{t.related}</span></p>
      {kinds.map(group => (
        <div key={`${group.kind}-${group.label}`} className="day-relations-kind" data-kind={group.kind}>
          <p>{group.icon}<span>{group.label}</span></p>
          {group.rows}
        </div>
      ))}
    </div>
  );
}
