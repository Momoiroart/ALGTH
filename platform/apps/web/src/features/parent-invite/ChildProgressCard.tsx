// P3 piece (GPT, own feature folder per OWNER APPROVAL 12:22): one linked child, after sign-in only. The first letter
// stands in for a photo; the facts are the three a parent asks first: how much is done, what was last, when is next.
import { BookOpenCheck, CalendarClock, Sparkles } from 'lucide-react';
import type { ParentInviteCopy } from '../../i18n/parent-invite.en';
import { classTime, type ChildSummary } from './childSummary';

export interface ChildProgressCardProps {
  child: ChildSummary;
  copy: ParentInviteCopy['child'];
  locale: 'th' | 'en';
}

export function ChildProgressCard({ child, copy, locale }: ChildProgressCardProps) {
  const next = child.nextClass;
  const nextText = next ? [next.className, classTime(next.startsAt, locale)].filter(Boolean).join(' · ') : copy.noNextClass;
  return <article className="pi-child" aria-labelledby={`pi-child-${child.id}`}>
    <div className="pi-child-head">
      <span className="pi-child-initial" aria-hidden="true">{child.initial}</span>
      <h3 className="pi-child-name" id={`pi-child-${child.id}`}>{child.name || copy.title}</h3>
    </div>
    <p className="pi-child-done"><BookOpenCheck size={20} strokeWidth={2.25} aria-hidden="true"/>{copy.lessonsDone(child.lessonsDone)}</p>
    <dl className="pi-child-facts">
      {child.latestLesson && <div className="pi-child-fact">
        <dt><Sparkles size={18} strokeWidth={2.25} aria-hidden="true"/>{copy.latest}</dt>
        <dd>{child.latestLesson}</dd>
      </div>}
      <div className="pi-child-fact">
        <dt><CalendarClock size={18} strokeWidth={2.25} aria-hidden="true"/>{copy.nextClass}</dt>
        <dd>{nextText}</dd>
      </div>
    </dl>
  </article>;
}
