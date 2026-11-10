import { ChevronLeft, ChevronRight } from 'lucide-react';
import { payPeriodFor } from '../../../../../../packages/pay/src/index';
import { shiftPeriod, type ReportFilter } from './reportGroupsModel';
import { logPageEn, logPageTh } from './log-audit.i18n';

type Period = { start: string; end: string };
const half = (day: string): Period => { const p = payPeriodFor(day); return { start: p.start, end: p.end }; };
/** "1–15 Oct" / "16–31 Oct", from the period's own date strings. */
const periodLabel = (p: Period, locale: 'en' | 'th') =>
  `${Number(p.start.slice(8))}–${Number(p.end.slice(8))} ${new Intl.DateTimeFormat(locale === 'th' ? 'th-TH' : 'en-GB', { month: 'short', timeZone: 'UTC' }).format(new Date(`${p.start}T00:00:00Z`))}`;

/** Step 1 (Owner deck a1): the pay-period halves and teacher buttons, one piece so Reports and later pages share it. */
export function ReportFilterButtons({ filter, onChange, teachers, today, locale }: {
  filter: ReportFilter; onChange: (next: ReportFilter) => void; teachers: { id: string; name: string; count: number }[];
  today: string; locale: 'en' | 'th';
}) {
  const lp = locale === 'en' ? logPageEn : logPageTh;
  const shown = filter.period ?? half(today);
  const halves = [half(`${shown.start.slice(0, 7)}-01`), half(`${shown.start.slice(0, 7)}-16`)];
  // Review fix F2: new dates start from all teachers, so a teacher with nothing in them is never kept hidden.
  const pick = (period: Period | undefined) => onChange({ period });
  return <div className="admin-report-filters">
    <div className="admin-segments admin-report-dates" role="group" aria-label={lp.dates}>
      <button type="button" aria-pressed={!filter.period} onClick={() => pick(undefined)}>{lp.allDates}</button>
      <button type="button" aria-label={lp.earlier} onClick={() => pick(shiftPeriod(shown, -1))}><ChevronLeft size={18} aria-hidden="true" /></button>
      {halves.map(p => <button key={p.start} type="button" aria-pressed={filter.period?.start === p.start} onClick={() => pick(p)}>{periodLabel(p, locale)}</button>)}
      <button type="button" aria-label={lp.later} onClick={() => pick(shiftPeriod(shown, 1))}><ChevronRight size={18} aria-hidden="true" /></button>
    </div>
    {(teachers.length > 0 || filter.teacherId) && <div className="admin-segments" role="group" aria-label={lp.teachers}>
      <button type="button" aria-pressed={!filter.teacherId} onClick={() => onChange({ ...filter, teacherId: undefined })}>{lp.allTeachers}</button>
      {teachers.map(t => <button key={t.id} type="button" aria-pressed={filter.teacherId === t.id} onClick={() => onChange({ ...filter, teacherId: t.id })}>
        {t.name}<span>{t.count}</span></button>)}
    </div>}
  </div>;
}
