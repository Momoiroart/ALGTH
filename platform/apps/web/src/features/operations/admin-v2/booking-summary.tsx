import { bookingSummaryEn, bookingSummaryTh } from '../../../i18n/admin-booking-summary';
import './booking-summary.css';

export function BookingSummary({ locale, days, setupReady, checked, hasIssues, uncertain, saved, busy, stages, workflowTitle }: {
  locale: string;
  days: string[];
  setupReady: boolean;
  checked: boolean;
  hasIssues: boolean;
  uncertain: boolean;
  saved: number;
  busy: 'check' | 'book' | null;
  stages: [string, string, string];
  workflowTitle: string;
}) {
  const copy = locale === 'en' ? bookingSummaryEn : bookingSummaryTh;
  const stage = checked || uncertain || saved > 0 || busy ? 2 : setupReady ? 1 : 0;
  const status = saved > 0 ? copy.saved(saved) : busy === 'book' ? copy.booking : busy === 'check' ? copy.checking
    : uncertain ? copy.uncertain : hasIssues ? copy.issues : checked ? copy.checked : copy.draft;
  const format = (day: string) => new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'Asia/Bangkok' })
    .format(new Date(`${day}T12:00:00+07:00`));
  const first = days[0], last = days.at(-1);
  return <section className="admin-booking-summary" aria-label={workflowTitle}>
    <ol className="admin-booking-stages">
      {stages.map((label, index) => <li key={index} aria-current={!saved && index === stage ? 'step' : undefined}>
        <span aria-hidden="true">{index + 1}</span>{label}
      </li>)}
    </ol>
    <div className="admin-booking-facts">
      <p><strong>{copy.selected(days.length)}</strong><span>{first && last
        ? first === last ? format(first) : copy.range(format(first), format(last))
        : copy.noDates}</span></p>
      <p className="admin-booking-status">{status}</p>
    </div>
  </section>;
}
