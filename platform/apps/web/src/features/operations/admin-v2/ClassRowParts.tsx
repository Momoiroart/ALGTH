import { AlertTriangle, Archive, CheckCircle2, Clock } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { bangkokDay } from '../calendarModel';
import { dateRange } from '../classFacts';
import { classLife, type ClassLife } from '../classRegister';
import { bahtFormatter } from '../domain';
import { courseNameFor } from '../operationalCourses';
import type { Row } from '../useOps';
import { classPay, type AttentionData, type MeetingDates } from './classAttention';
import { coursePageEn, coursePageTh } from './catalog-pages.i18n';
import { classPageEn, classPageTh } from './class-page.i18n';

/** The fuller class row (card a3-classes) shared by the Classes list and the class register. */
type Locale = 'en' | 'th';
const tag = (locale: Locale) => locale === 'en' ? 'en-GB' : 'th-TH';

/** "Sat 31 Oct · 10:30", Bangkok time. */
export const meetingWhen = (iso: string, locale: Locale) => {
  const at = new Date(iso);
  return `${new Intl.DateTimeFormat(tag(locale), { timeZone: 'Asia/Bangkok', weekday: 'short', day: 'numeric', month: 'short' }).format(at)} · ${
    new Intl.DateTimeFormat(tag(locale), { timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(at)}`;
};

/** The next-meeting line; '' while the dates are not loaded, so nothing false shows. */
export function nextMeetingText(dates: MeetingDates | undefined, meetings: ReadonlyMap<string, MeetingDates> | undefined, locale: Locale) {
  const pc = locale === 'en' ? classPageEn : classPageTh;
  if (!meetings) return '';
  return dates?.next_at ? pc.next(meetingWhen(dates.next_at, locale)) : dates ? pc.noMore : pc.noMeetings;
}

/** "5 Sep 2026 – 19 Dec 2026" from the first and last scheduled meeting; '' without any. */
export const meetingSpanText = (dates: MeetingDates | undefined, locale: Locale) =>
  dates?.first_at ? dateRange(bangkokDay(dates.first_at), bangkokDay(dates.last_at ?? dates.first_at), locale, '') : '';

/** A labelled sideways-scroll box that is a Tab stop only while its content is wider than the box, so keyboard users
 *  can scroll it then and skip it otherwise (gate classes-640 L1). */
export function ScrollRegion({ className, label, children }: { className: string; label: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [scrolls, setScrolls] = useState(false);
  useEffect(() => {
    const node = box.current;
    if (!node || typeof ResizeObserver === 'undefined') return;
    const check = () => setScrolls(node.scrollWidth > node.clientWidth + 1);
    const watch = new ResizeObserver(check);
    watch.observe(node);
    if (node.firstElementChild) watch.observe(node.firstElementChild);
    check();
    return () => watch.disconnect();
  }, []);
  return <div ref={box} className={className} role="region" aria-label={label} tabIndex={scrolls ? 0 : undefined}>{children}</div>;
}

/** Running (active) classes per teacher, for the count beside each teacher's name. */
export function runningCounts(classes: readonly Row[], today: string) {
  const counts = new Map<string, number>();
  for (const row of classes) if (row.teacher_id && classLife(row, today) === 'active') counts.set(row.teacher_id, (counts.get(row.teacher_id) ?? 0) + 1);
  return counts;
}

export function TeacherLoad({ count, locale }: { count: number; locale: Locale }) {
  const pc = locale === 'en' ? classPageEn : classPageTh;
  return count ? <b className="admin-class-load"><span aria-hidden="true">{count}</span><span className="visually-hidden">{pc.running(count)}</span></b> : null;
}

/** The teacher with their running classes, or the warning chip when the class has none (`name` null). */
export function TeacherChip({ name, count, locale, empty }: { name: string | null; count: number; locale: Locale; empty: string }) {
  return name === null ? <span className="admin-course-warn"><AlertTriangle size={16} aria-hidden="true" />{empty}</span>
    : <span className="admin-course-chip">{name}<TeacherLoad count={count} locale={locale} /></span>;
}

/** The course name with its pay rate today, or the warning chip when the course cannot be paid. */
export function CourseChip({ data, classId, today, locale, empty }: { data: AttentionData; classId: string; today: string; locale: Locale; empty: string }) {
  const cp = locale === 'en' ? coursePageEn : coursePageTh;
  const name = courseNameFor(data, classId, locale);
  if (!name) return <small>{empty}</small>;
  const pay = classPay(data, classId, today);
  if (pay?.rate) return <span className="admin-course-chip">{name}{cp.payRate(bahtFormatter(locale).format(Number(pay.rate.amount)), Number(pay.rate.per_minutes))}</span>;
  if (pay) return <span className="admin-course-warn"><AlertTriangle size={16} aria-hidden="true" />{name} · {cp.noRate}</span>;
  return <span>{name}</span>;
}

const LIFE_ICON: Partial<Record<ClassLife, typeof Clock>> = { active: CheckCircle2, planned: Clock, ended: Archive, discontinued: Archive };
export const LifeIcon = ({ life }: { life: ClassLife }) => {
  const Icon = LIFE_ICON[life];
  return Icon ? <Icon size={16} aria-hidden="true" /> : null;
};
