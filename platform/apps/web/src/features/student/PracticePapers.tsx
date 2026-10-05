// The POSN practice scorecard (the Owner's idea 5, 5 Oct) on the learner's lessons page: one card per paper with
// questions on the map, saying how many are passed and the practice points earned, with a "Practice paper complete"
// stamp once every one is passed. The rule is said once above the cards. The words carry every fact; the bar is
// decoration (aria-hidden) and the stamp has its words beside the icon, never colour alone.
import type { CSSProperties } from 'react';
import { BadgeCheck, Info } from 'lucide-react';
import type { StudentCopy } from '../../i18n/student.en';
import type { MapLesson } from './courseMapModel';
import { practicePoints, practiceScorecard } from './practiceScorecard';

export function PracticePapers({ lessons, t, locale }: { lessons: readonly Pick<MapLesson, 'slug' | 'state'>[]; t: StudentCopy; locale: 'en' | 'th' }) {
  const scores = practiceScorecard(lessons);
  if (!scores.length) return null;
  return <section className="practice-papers" aria-labelledby="practice-papers-title">
    <header><h2 id="practice-papers-title">{t.practiceTitle}</h2><p className="practice-note"><Info size={18} aria-hidden="true"/><span>{t.practiceNote}</span></p></header>
    <ul>{scores.map(score => <li key={score.paper.id} className="practice-paper" data-complete={score.complete || undefined}>
      <h3>{score.paper.short[locale]}</h3>
      <p className="practice-paper-name">{score.paper.name[locale]}</p>
      <p className="practice-paper-count">{t.practicePassed(score.passed, score.questions)}</p>
      <p className="practice-paper-points">{t.practiceScore(practicePoints(score.earned), practicePoints(score.possible))}</p>
      <span className="practice-paper-bar" aria-hidden="true"><span style={{ '--progress': String(score.possible ? score.earned / score.possible : 0) } as CSSProperties}/></span>
      {score.complete && <p className="practice-paper-stamp"><BadgeCheck size={20} aria-hidden="true"/>{t.practiceComplete}</p>}
    </li>)}</ul>
  </section>;
}
