import { CircleSlash } from 'lucide-react';
import { denseCalendarEn } from '../../i18n/denseCalendar.en';
import { denseCalendarTh } from '../../i18n/denseCalendar.th';
import type { ClassCalendarCopy } from './copy';

/**
 * The colour key of a parent's or a learner's calendar: the staff legend's look (.calendar-legend, the same
 * .calendar-palette tokens, data-branch and data-cancelled) and the same branch names, in the page's own words: "Other"
 * rather than the staff's "Other / unassigned", and the page's word for a class. Each colour is named in words, and a
 * cancelled class keeps its icon and word, so colour is never the only cue.
 */
export function ScheduleLegend({ locale, t }: { locale: 'en' | 'th'; t: ClassCalendarCopy }) {
  const branchNames = (locale === 'en' ? denseCalendarEn : denseCalendarTh).branchNames as Record<string, string>;
  return <ul className="calendar-legend" aria-label={t.legend}>
    {['samyan', 'pinklao', 'eakamai', 'online'].map(tone => <li key={tone} data-branch={tone}><i aria-hidden="true"/>{branchNames[`branch:${tone}`]}</li>)}
    <li data-branch="other"><i aria-hidden="true"/>{t.legendOther}</li>
    <li data-cancelled="true"><i aria-hidden="true"/><CircleSlash size={14} aria-hidden="true"/>{t.statusCancelled}</li>
  </ul>;
}
