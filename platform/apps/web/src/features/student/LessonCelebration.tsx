// The lesson-complete banner. The praise (Thai "ทำได้แล้ว {learner}!") always goes through LearnerText, so the
// slot becomes the learner's display name, or goes away without one. learnerCopy.test.ts renders this banner.
// The sentence stays in ONE inline span: the banner is a flex row, and a bare name span would become its own
// flex item (gap on both sides of the name, the space before the XP trimmed).
// The next step (the Owner's finding on the preview, 2 Oct): "Next lesson →" opens the next open lesson of the same
// course (finishNext); with none open, a line saying more lessons of this course are coming (one is still locked) or
// that every open lesson of this course is finished, and "Back to my lessons". Either is the primary action; the world
// link stays the secondary one. The next step arrives after the praise, so the live region is not atomic: the new
// action is read out on its own, the praise is not read again.
import { Link } from 'react-router';
import { CheckCircle2, Star } from 'lucide-react';
import type { StudentCopy } from '../../i18n/student.en';
import { lessonLink, mapLink, type FinishNext } from './courseMapModel';
import { LearnerText } from './LearnerText';

export type Award = { completed: boolean; alreadyCompleted: boolean; xpAwarded: number; totalXp: number; level: number };
type Next = { next?: FinishNext; classId?: string };

/**
 * The next step's line and actions. The row of actions keeps its place from the start and stays empty while the map
 * loads ('pending'), then fills all at once, so nothing moves under a finger (Relief 11:47 P3 #5). When the map cannot
 * be loaded ('unknown'), it holds the world link alone, as before the next step existed.
 */
function NextStep({ t, next = { kind: 'unknown' }, classId = '' }: Next & { t: StudentCopy }) {
  const end = next.kind === 'waiting' || next.kind === 'courseDone';
  return <>
    {end && <span className="lesson-celebration-note">{next.kind === 'waiting' ? t.nextWaiting : t.courseDone}</span>}
    <span className="lesson-celebration-actions">{next.kind !== 'pending' && <>
      {next.kind === 'next' && <Link className="lesson-next" to={lessonLink(next.lesson.id, classId)}>{t.nextLesson} →</Link>}
      {end && <Link className="lesson-next" to={mapLink(classId)}>{t.backToLessons}</Link>}
      <Link to="/learn/world">{t.visitWorld} →</Link>
    </>}</span>
  </>;
}

/**
 * The same next step where the learner ends up after passing: the players show it under their result (finishSlot),
 * because POSN scrolls its result into view and a tall sheet leaves the banner above the screen (Relief 11:47 P1).
 * The banner's live region already reads the step out, so this copy is not a live region.
 */
export function LessonNextStep({ t, next, classId }: { t: StudentCopy } & Next) {
  return <div className="lesson-next-step"><NextStep t={t} next={next} classId={classId}/></div>;
}

export function LessonCelebration({ award, t, name, next, classId }: { award: Award; t: StudentCopy; name?: string | null } & Next) {
  return <div className="lesson-celebration" role="status" aria-atomic="false"><CheckCircle2 size={21}/><span className="lesson-celebration-text"><LearnerText text={t.didIt} name={name}/> {award.xpAwarded>0?`+${award.xpAwarded} XP`:t.alreadyInStory} · {t.level} {award.level}</span><NextStep t={t} next={next} classId={classId}/></div>;
}

/** A lesson finished on an earlier visit, opened again: its state and the same next step, without a new celebration. */
export function LessonFinished({ state, t, next, classId }: { state: 'mastered' | 'completed'; t: StudentCopy } & Next) {
  return <div className="lesson-celebration" data-kind="finished">{state === 'mastered' ? <Star size={21} fill="currentColor"/> : <CheckCircle2 size={21}/>}<span className="lesson-celebration-text">{state === 'mastered' ? t.stateMastered : t.stateCompleted}</span><NextStep t={t} next={next} classId={classId}/></div>;
}
