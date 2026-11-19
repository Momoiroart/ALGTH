import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router';
import type { ClassAttention } from './classAttention';
import { classPageEn, classPageTh } from './class-page.i18n';
import './school-today.css';
import './class-page.css';

const dayText = (date: string, locale: 'en' | 'th') => new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'th-TH', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
  .format(new Date(`${date}T00:00:00Z`));

/** The classes that need the admin, each with the one fix for its first problem (card a3-classes). `onOpen` opens the
 * class with an optional section hash; "Set times" and "Fix course" go to their own pages. */
export function ClassAttentionBand({ items, today, locale, id, onOpen }: {
  items: ClassAttention[]; today: string; locale: 'en' | 'th'; id: string; onOpen: (classId: string, hash: string) => void;
}) {
  const pc = locale === 'en' ? classPageEn : classPageTh;
  const issue = ({ row, problems }: ClassAttention) => {
    const name = String(row.code || row.name), first = problems[0];
    const text = problems.map(p => pc.problems[p]).join(' · ') + (typeof row.starts_on === 'string' && row.starts_on > today ? ` · ${pc.starts(dayText(row.starts_on, locale))}` : '');
    const label = first === 'review' ? pc.review : first === 'teacher' ? pc.assign : first === 'times' ? pc.setTimes : first === 'course' || first === 'pay' ? pc.fixCourse : pc.addPupils;
    const fix = first === 'times' ? <Link to={`/admin/calendar?class=${encodeURIComponent(row.id)}&booking=weekly#weekly-booking`} aria-label={pc.openNamed(label, name)}>{label}</Link>
      : first === 'pay' ? <Link to="/admin/courses" aria-label={pc.openNamed(label, name)}>{label}</Link>
      // The teacher and course pickers have no anchor of their own yet (the class page is step 4), so these open the class.
      : <button type="button" aria-label={pc.openNamed(label, name)} onClick={() => onOpen(row.id, first === 'pupils' ? '#accounts' : '')}>{label}</button>;
    return <li key={row.id} className="school-today-issue" data-kind={first}>
      <strong><AlertTriangle size={18} aria-hidden="true" />{name}</strong><span>{text}</span>{fix}
    </li>;
  };
  return <div className="school-today">
    {items.length ? <section className="school-today-band" data-state="issues" aria-labelledby={`${id}-band`}>
      <h2 id={`${id}-band`}>{pc.needYou(items.length)}</h2><p>{pc.reviewFirst}</p>
      <ul className="school-today-issues class-attention-issues">{items.slice(0, 4).map(issue)}</ul>
      {items.length > 4 && <details><summary>{pc.more(items.length - 4)}</summary><ul className="school-today-issues class-attention-issues">{items.slice(4).map(issue)}</ul></details>}
    </section> : <section className="school-today-band" data-state="clear" aria-labelledby={`${id}-band`}>
      <h2 id={`${id}-band`}><CheckCircle2 size={22} aria-hidden="true" />{pc.allClear}</h2><p>{pc.allClearHint}</p>
    </section>}
  </div>;
}
