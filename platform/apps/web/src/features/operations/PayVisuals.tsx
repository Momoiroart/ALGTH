import { CalendarClock, ChevronLeft, ChevronRight, CircleAlert, CircleCheck, Clock, PartyPopper } from 'lucide-react';
import { Link } from 'react-router';
import type { ReportsCopy } from '../../i18n/reports.en';
import type { payPageEn } from './admin-v2/pay-imports.i18n';
import { payPeriodChoices, type MeetingCounts, type MeetingState, type PeriodMeeting } from './adminPayScope';
import { bangkokDay } from './calendarModel';
import { periodTimeline, shares, statusCounts } from './payModel';
import type { Row } from './useOps';
import './payVisuals.css';

type Locale = 'en' | 'th';
type Period = { start: string; end: string; payday: string };
type PayPage = typeof payPageEn;
const noon = (day: string) => new Date(`${day}T12:00:00+07:00`);
export const shortDate = (day: string, locale: Locale) => new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'Asia/Bangkok' }).format(noon(day));
/** "16–31 Oct", or both dates in full when a filtered range crosses months. */
export const periodText = (start: string, end: string, locale: Locale) => start.slice(0, 7) === end.slice(0, 7)
  ? `${Number(start.slice(8))}–${Number(end.slice(8))} ${new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'Asia/Bangkok' }).format(noon(end))}`
  : `${shortDate(start, locale)} – ${shortDate(end, locale)}`;

/** "6 meetings · 1 waiting · 2 not written" for a teacher row or the total. */
export function meetingLine(c: MeetingCounts, v: PayPage) {
  if (!c.total) return v.noMeetings;
  const parts = c.confirmed === c.total ? [v.allApproved]
    : [c.confirmed && v.confirmedN(c.confirmed), c.waiting && v.waitingN(c.waiting), c.unwritten && v.notWrittenN(c.unwritten), c.coming && v.notDueN(c.coming)];
  return [v.meetings(c.total), ...parts.filter(Boolean)].join(' · ');
}

/** Earlier, the two halves of the shown month, later. */
export function PayPeriodButtons({ start, end, today, locale, v, onPick }: { start: string; end: string; today: string; locale: Locale; v: PayPage; onPick: (period: Period) => void }) {
  const choices = payPeriodChoices(start, today);
  return (
    <div className="pay-periods" role="group" aria-label={v.periodGroup}>
      <button type="button" aria-label={v.earlier} onClick={() => onPick(choices.earlier)}><ChevronLeft size={20} aria-hidden="true" /></button>
      {choices.halves.map(p => <button type="button" key={p.start} aria-pressed={p.start === start && p.end === end} onClick={() => onPick(p)}>{periodText(p.start, p.end, locale)}</button>)}
      <button type="button" aria-label={v.later} onClick={() => onPick(choices.later)}><ChevronRight size={20} aria-hidden="true" /></button>
    </div>
  );
}

/**
 * The period at a glance for a teacher or the admin (Owner 21:50: admin gets the teacher visuals too): the total with the
 * estimate-until-locked label, Confirmed / Waiting / Not yet written in meetings and money, and the days to payday.
 * `waiting` is null when its amount is not known yet (the admin's view: pay is set when a report is approved).
 */
export function PeriodPayVisual({ period, counts, confirmed, waiting, locked, writeHref, admin = false, locale, copy, v, money }: {
  period: Period; counts: MeetingCounts; confirmed: number; waiting: number | null; locked: boolean; writeHref?: string; admin?: boolean;
  locale: Locale; copy: ReportsCopy; v: PayPage; money: Intl.NumberFormat;
}) {
  const [confirmedPct, waitingPct] = shares([confirmed, waiting ?? 0]);
  const { progress, daysToPayday } = periodTimeline(period.start, period.end, period.payday, bangkokDay(Date.now()));
  const summary = period;
  const waitingText = waiting === null ? '—' : money.format(waiting);
  return (
    <section className="pay-visual pay-visual-period" aria-live="polite" aria-label={copy.payNow}>
      <article className="pay-hero">
        <span className="pay-kicker">{copy.payNow} · {shortDate(period.start, locale)} – {shortDate(period.end, locale)}</span>
        <strong className="pay-amount">{money.format(confirmed + (waiting ?? 0))}</strong>
        <span className="pay-sub">{locked ? v.locked : v.estimate}</span>
        {waiting !== null && <div className="pay-bar" role="img" aria-label={`${copy.payBarLabel}: ${copy.confirmedLegend} ${money.format(confirmed)}, ${copy.estimatedLegend} ${waitingText}`}>
          <i data-kind="confirmed" style={{ width: `${confirmedPct}%` }} />
          <i data-kind="waiting" style={{ width: `${waitingPct}%` }} />
        </div>}
        <ul className="pay-legend">
          <li><b data-kind="confirmed" aria-hidden="true" />{copy.confirmedLegend}<strong>{money.format(confirmed)}</strong></li>
          <li><b data-kind="waiting" aria-hidden="true" />{copy.estimatedLegend}<strong>{waitingText}</strong></li>
        </ul>
      </article>
      <article className="pay-counts">
        <h2>{v.inMeetings}</h2>
        <ul>
          <li data-state="confirmed"><b data-kind="confirmed" aria-hidden="true" /><span>{v.confirmed}</span><em>{v.meetings(counts.confirmed)}</em><strong>{money.format(confirmed)}</strong></li>
          <li data-state="waiting"><b data-kind="waiting" aria-hidden="true" /><span>{admin ? v.waitingYou : v.waitingAdmin}</span><em>{v.meetings(counts.waiting)}</em><strong>{waitingText}</strong></li>
          <li data-state="unwritten"><b data-kind="none" aria-hidden="true" /><span>{v.notYetWritten}</span><em>{v.meetings(counts.unwritten)}</em>
            {writeHref && counts.unwritten > 0 && <Link to={writeHref}>{v.writeIt}</Link>}</li>
        </ul>
      </article>
      <article className="pay-time-card">
        <strong className="pay-days">{daysToPayday > 0 ? daysToPayday : daysToPayday === 0 ? <PartyPopper size={40} aria-hidden="true" /> : <CircleCheck size={40} aria-hidden="true" />}</strong>
        <span className="pay-sub">{daysToPayday > 0 ? copy.daysToPayday : daysToPayday === 0 ? copy.paydayToday : `${copy.paydayPassed} ${shortDate(summary.payday, locale)}`}</span>
        <div className="pay-track" role="img" aria-label={`${copy.periodLabel} ${shortDate(summary.start, locale)} – ${shortDate(summary.end, locale)}, ${copy.paydayLabel} ${shortDate(summary.payday, locale)}`}>
          <i style={{ width: `${progress * 100}%` }} />
        </div>
        <div className="pay-track-labels" aria-hidden="true"><span>{shortDate(summary.start, locale)}</span><span>{copy.paydayLabel} {shortDate(summary.payday, locale)}</span></div>
      </article>
    </section>
  );
}

const stateIcon = { confirmed: CircleCheck, waiting: Clock, unwritten: CircleAlert, coming: CalendarClock };

/** A teacher's meetings in the period with the state of each and its confirmed amount. */
export function PeriodMeetingList({ meetings, classes, locale, v, money }: { meetings: readonly PeriodMeeting[]; classes: readonly Row[]; locale: Locale; v: PayPage; money: Intl.NumberFormat }) {
  const label: Record<MeetingState, string> = { confirmed: v.confirmed, waiting: v.waitingAdmin, unwritten: v.notYetWritten, coming: v.coming };
  const day = new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Bangkok' });
  if (!meetings.length) return <p className="ops-muted">{v.noMeetings}</p>;
  return (
    <ul className="pay-meetings">
      {meetings.map(m => { const Icon = stateIcon[m.state]; return <li key={m.session.id} data-state={m.state}>
        <time dateTime={m.session.starts_at}>{day.format(new Date(m.session.starts_at))}</time>
        <span>{classes.find(c => c.id === m.session.class_id)?.name ?? ''}</span>
        <em><Icon size={16} aria-hidden="true" />{label[m.state]}</em>
        <strong>{m.amount === null ? '—' : money.format(m.amount)}</strong>
      </li>; })}
    </ul>
  );
}

/** Admin: approved pay in large type and every report's status as one segmented bar with counts. */
export function AdminReportVisual({ logs, approvedAmount, copy, statusLabels, money }: { logs: { status?: string }[]; approvedAmount: number; copy: ReportsCopy; statusLabels: Record<string, string>; money: Intl.NumberFormat }) {
  const counts = statusCounts(logs).filter(s => s.count > 0 || s.status !== 'imported');
  const widths = shares(counts.map(s => s.count));
  return (
    <section className="pay-visual pay-visual-admin report-summary" aria-label={copy.reports}>
      <article className="pay-hero">
        <span className="pay-kicker">{copy.approvedAmount}</span>
        <strong className="pay-amount">{money.format(approvedAmount)}</strong>
        <span className="pay-sub">{logs.length} {copy.totalReports}</span>
      </article>
      <article className="pay-mix">
        <span className="pay-kicker">{copy.reportMix}</span>
        <div className="pay-bar pay-bar-mix" role="img" aria-label={counts.map(s => `${statusLabels[s.status] ?? s.status} ${s.count}`).join(', ')}>
          {counts.map((s, i) => <i key={s.status} data-kind={s.status} style={{ width: `${widths[i]}%` }} />)}
        </div>
        <ul className="pay-legend pay-legend-grid">
          {counts.map(s => <li key={s.status}><b data-kind={s.status} aria-hidden="true" />{statusLabels[s.status] ?? s.status}<strong>{s.count}</strong></li>)}
        </ul>
      </article>
    </section>
  );
}
