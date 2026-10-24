// Crowded day on phones (Owner, 9 Oct 05:54: "for view the class related and connection for easy view on how class
// behave on the day"). Under each meeting card, a "Linked meetings" panel names the other classes it clashes with
// (room, teacher, branch travel), is mixed with and how it is paid, shares a room with, or runs at the same time as.
// It shows only below 768 px (day-relations.css); wider screens keep their lanes and grid unchanged.
// Partners come only from rows the calendar already loaded (dayRelations), so a teacher sees only what the server lets
// them read. Classes are named by their code (rule 27), rooms and teachers by their names.
import { CheckCheck, Merge, Route, TriangleAlert, Users } from 'lucide-react';
import { irregularBookingEn } from '../../i18n/irregular-booking.en';
import { irregularBookingTh } from '../../i18n/irregular-booking.th';
import type { ReactNode } from 'react';
import { dayLanesEn } from '../../i18n/day-lanes.en';
import { dayLanesTh } from '../../i18n/day-lanes.th';
import { denseCalendarEn } from '../../i18n/denseCalendar.en';
import { denseCalendarTh } from '../../i18n/denseCalendar.th';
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

/**
 * Bring a meeting's card into view and focus it, with a short outline so the eye finds it. Returns false when the card
 * is not on the page. Smooth scrolling only when the reader has not asked for reduced motion.
 */
export function goToMeeting(root: { querySelector?: (selector: string) => any } | null, id: string, reduced = false): boolean {
  // Only a card that carries Linked meetings (data-link-card): Day view's small timeline above the list has the same ids.
  const card = root?.querySelector?.(`[data-link-card][data-session-id="${id}"]`);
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
  const se = locale === 'th' ? sessionEditTh : sessionEditEn;
  const branch = (key: string) => (dc.branchNames as Record<string, string>)[key] ?? key.replace(/^branch:/, '');
  // Role scope (CalendarTab role tests; reviews of 9bddeb3d and 79d9b4e2): a row outside it was loaded only so a clash
  // can be flagged. It may appear only where a flag on this card already shows it (room overlap, teacher overlap, shared
  // room), and then as ONE row per kind, "Other meetings not in this calendar", whatever their number or time.
  // Everywhere else it is left out. Classes that merely run at the same time are the Same time view's, not the panel's.
  const visible = (id: string) => !context.scope || context.scope.has(id);
  const partner = (id: string, extra: string, key: string) => {
    const other = context.byId.get(id);
    if (!other) return null;
    const code = other.classCode || dc.missingClass;
    const time = `${other.startTime}–${other.endTime}${extra ? ` · ${extra}` : ''}`;
    const row = `${code} · ${time}`;
    if (context.shown.has(id)) {
      return <li key={key}><button type="button" className="day-relations-partner" aria-label={`${t.goTo(code)} · ${time}`} onClick={() => context.onGoTo(id)}>{row}</button></li>;
    }
    const note = <em><span aria-hidden="true"> · </span>{t.hiddenByFilters}</em>;
    if (context.openable?.has(id)) {
      return <li key={key}><button type="button" className="day-relations-partner" aria-label={`${t.openPartner(code)} · ${time} · ${t.hiddenByFilters}`} onClick={() => context.onOpen(other.session)}>{row}{note}</button></li>;
    }
    return <li key={key}><span className="day-relations-partner" data-static="true">{row}{note}</span></li>;
  };
  const kinds: { key: string; kind: string; icon: ReactNode; label: string; rows: ReactNode[] }[] = [];
  const add = (kind: string, icon: ReactNode, label: string, rows: (ReactNode | null)[], hidden = false) => {
    const live = rows.filter(Boolean);
    if (hidden) live.push(<li key={`${kind}-hidden`}><span className="day-relations-partner" data-static="true">{t.otherMeeting}</span></li>);
    if (live.length) kinds.push({ key: `${kind}-${kinds.length}`, kind, icon, label, rows: live });
  };
  const flagged = (kind: string, icon: ReactNode, label: string, ids: string[], extra: (id: string) => string) =>
    add(kind, icon, label, ids.filter(visible).map(id => partner(id, extra(id), `${kind}-${id}`)), ids.some(id => !visible(id)));
  const facts = (id: string) => context.byId.get(id)!;
  flagged('room', <TriangleAlert size={16} aria-hidden="true" />, t.roomWith(entry.roomName), r.room, id => facts(id).teacherName);
  flagged('teacher', <TriangleAlert size={16} aria-hidden="true" />, t.teacherWith(entry.teacherName || dc.missingTeacher), r.teacher, id => facts(id).roomName);
  flagged('approved', <CheckCheck size={16} aria-hidden="true" />, (locale === 'en' ? irregularBookingEn : irregularBookingTh).overlapBadge, r.approved, id => facts(id).roomName);
  // Branch travel: one short heading per branch pair and gap, naming the teacher (not the booking dialog's instruction).
  const trips = new Map<string, { label: string; ids: string[] }>();
  for (const { id, minutes } of r.travel.filter(trip => visible(trip.id))) {
    const o = context.byId.get(id)!;
    const label = t.travelWith(entry.teacherName || dc.missingTeacher, branch(entry.branchKey), branch(o.branchKey), minutes);
    const trip = trips.get(label) ?? { label, ids: [] }; trip.ids.push(id); trips.set(label, trip);
  }
  for (const trip of trips.values()) add('travel', <Route size={16} aria-hidden="true" />, trip.label, trip.ids.map(id => partner(id, context.byId.get(id)!.roomName, `travel-${id}`)));
  const badge = entry.session.mixed_pay_mode === 'highest' ? se.highestBadge : se.separateBadge;
  add('mixed', <Merge size={16} aria-hidden="true" />, t.mixedWith(badge), r.mixed.filter(visible).map(id => partner(id, context.byId.get(id)!.roomName, `mixed-${id}`)));
  flagged('shared', <Users size={16} aria-hidden="true" />, t.sharedWith(entry.roomName), r.shared, id => facts(id).teacherName);
  if (!kinds.length) return null;
  const id = `rel-${entry.session.id}`;
  return (
    <div className="day-relations">
      <p className="day-relations-title"><span className="day-lane-sr">{t.relatedFor(entry.classCode || dc.missingClass)}</span><span aria-hidden="true">{t.related}</span></p>
      {kinds.map(group => (
        <div key={group.key} className="day-relations-kind" data-kind={group.kind}>
          <p id={`${id}-${group.key}`}>{group.icon}<span>{group.label}</span></p>
          <ul aria-labelledby={`${id}-${group.key}`}>{group.rows}</ul>
        </div>
      ))}
    </div>
  );
}
