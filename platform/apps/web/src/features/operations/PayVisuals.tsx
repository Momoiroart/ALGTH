import { CircleCheck, PartyPopper } from 'lucide-react';
import type { ReportsCopy } from '../../i18n/reports.en';
import { bangkokDay } from './calendarModel';
import { periodTimeline, shares, statusCounts } from './payModel';
import './payVisuals.css';

type Summary = { start: string; end: string; payday: string; estimated: number; confirmed: number; taught: number; scheduled: number };
const shortDate = (day: string, locale: 'en' | 'th') => new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'Asia/Bangkok' }).format(new Date(`${day}T12:00:00+07:00`));

/** Teacher pay at a glance: confirmed amount with a confirmed/waiting bar, a classes ring and a payday timeline. */
export function TeacherPayVisual({ summary, locale, copy, money }: { summary: Summary; locale: 'en' | 'th'; copy: ReportsCopy; money: Intl.NumberFormat }) {
  const [confirmedPct, waitingPct] = shares([summary.confirmed, summary.estimated]);
  const { progress, daysToPayday } = periodTimeline(summary.start, summary.end, summary.payday, bangkokDay(Date.now()));
  const ratio = summary.scheduled > 0 ? Math.min(summary.taught / summary.scheduled, 1) : 0;
  const ring = 2 * Math.PI * 42;
  return (
    <section className="pay-visual" aria-live="polite" aria-label={copy.payNow}>
      <article className="pay-hero">
        <span className="pay-kicker">{copy.payNow} · {shortDate(summary.start, locale)} – {shortDate(summary.end, locale)}</span>
        <strong className="pay-amount">{money.format(summary.confirmed)}</strong>
        <span className="pay-sub">{copy.confirmedPay}</span>
        <div className="pay-bar" role="img" aria-label={`${copy.payBarLabel}: ${copy.confirmedLegend} ${money.format(summary.confirmed)}, ${copy.estimatedLegend} ${money.format(summary.estimated)}`}>
          <i data-kind="confirmed" style={{ width: `${confirmedPct}%` }} />
          <i data-kind="waiting" style={{ width: `${waitingPct}%` }} />
        </div>
        <ul className="pay-legend">
          <li><b data-kind="confirmed" aria-hidden="true" />{copy.confirmedLegend}<strong>{money.format(summary.confirmed)}</strong></li>
          <li><b data-kind="waiting" aria-hidden="true" />{copy.estimatedLegend}<strong>{money.format(summary.estimated)}</strong></li>
        </ul>
      </article>
      <article className="pay-ring-card">
        <svg viewBox="0 0 100 100" className="pay-ring" role="img" aria-label={`${summary.taught} ${copy.ofScheduled} ${summary.scheduled} ${copy.classesReported}`}>
          <circle cx="50" cy="50" r="42" className="pay-ring-track" />
          <circle cx="50" cy="50" r="42" className="pay-ring-fill" strokeDasharray={`${ring * ratio} ${ring}`} transform="rotate(-90 50 50)" />
          <text x="50" y="50" textAnchor="middle" dominantBaseline="central">{summary.taught}/{summary.scheduled}</text>
        </svg>
        <span className="pay-sub">{copy.classesReported}</span>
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
