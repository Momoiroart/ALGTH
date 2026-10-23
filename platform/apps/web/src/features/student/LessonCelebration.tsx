// The "You did it" card after a lesson is finished (the Owner's idea 1, 5 Oct; before it, a one-line banner). The praise
// (Thai "ทำได้แล้ว {learner}!") always goes through LearnerText, so the slot becomes the learner's display name, or goes
// away without one; English keeps "you" (the Owner's 28 Sep decision, learnerCopy.test.ts). The sentence stays in ONE
// inline element, so a bare name span never becomes its own flex item.
// The card shows, from complete_lesson's answer alone (celebration.ts): the XP split into its labelled parts, the level
// bar filling from the total before to the total now (CSS, about 600 ms; under reduced motion the still final state),
// the level line, a star when the lesson is mastered (finished without the answer shown, as the course map counts it)
// and, when the award reached a new level or opened a place in My world, a card that says so; it links to My world only
// when a place opened (Relief's 12:23 P3 7: places open at 100, 200 and 400 XP, not every level). A repeat finish (no
// XP) is the quiet card: the praise, "already in your learning story" and the level line, nothing that moves.
// The compact card (above Luau's one-screen layout) is one live region, polite and not atomic: every word is final from
// the first render (only the bar's paint moves, and it is hidden from assistive technology), so the card is read out
// once; the next step, arriving later, is read out on its own without the praise again. The full card inside POSN's
// result is no live region (Relief's 12:23 P3 5): Practise again takes the result away and a later hand-in brings it
// back filled, which a live region would read out again ("+60 XP"); there the result's heading takes focus, and the first
// award is said once by a hidden status of LessonPage that never remounts (awardSpoken, the 12:23 re-review).
// The next step (the Owner's finding on the preview, 2 Oct): "Next lesson →" opens the next open lesson of the same
// course (finishNext); with none open, a line saying more lessons of this course are coming (one is still locked) or
// that every open lesson of this course is finished, and "Back to my lessons". Either is the primary action; the world
// link stays the secondary one (inside the level-up card when there is one).
import { useEffect, type CSSProperties } from 'react';
import { Link } from 'react-router';
import { CheckCircle2, Lamp, PartyPopper, Star } from 'lucide-react';
import { fillLearner } from '@algorithmics/course-sdk';
import type { StudentCopy } from '../../i18n/student.en';
import { levelProgress, placeOpened, xpSplit, type XpPart } from './celebration';
import { lessonLink, mapLink, type FinishNext, type MapLesson } from './courseMapModel';
import { LearnerText } from './LearnerText';
import { playCue } from '../../lib/sound';
import { useAwardMotion } from './rewardMotion';
import './meMotion.css';

/** Awards already cheered (a remount, or React's development double run, never plays the cue twice). */
const cheered = new WeakSet<object>();
const won = new WeakSet<object>();

/** complete_lesson's answer. cleanRetry (a repeat pass only, 20261005140000): the pass was a clean retry; no XP with it. */
export type Award = { completed: boolean; alreadyCompleted: boolean; xpAwarded: number; totalXp: number; level: number; cleanRetry?: boolean };
/** topic: the finished lesson's row (its course and topic), for "All lessons in this topic"; locale names the next lesson. */
type Next = { next?: FinishNext; classId?: string; topic?: Pick<MapLesson, 'courseId' | 'moduleId'>; locale?: 'en' | 'th' };

/**
 * The next step's line and actions. The row of actions keeps its place from the start and stays empty while the map
 * loads ('pending'), then fills all at once, so nothing moves under a finger (Relief 11:47 P3 #5). When the map cannot
 * be loaded ('unknown'), it holds the world link alone, as before the next step existed. `world` false leaves the
 * world link out, for a card that already links to My world.
 */
function NextStep({ t, next = { kind: 'unknown' }, classId = '', topic, locale, world = true }: Next & { t: StudentCopy; world?: boolean }) {
  const end = next.kind === 'waiting' || next.kind === 'courseDone';
  if (next.kind === 'unknown' && !world) return null; // nothing to offer: no empty 44 px row
  return <>
    {end && <span className="lesson-celebration-note">{next.kind === 'waiting' ? t.nextWaiting : t.courseDone}</span>}
    <span className="lesson-celebration-actions">{next.kind !== 'pending' && <>
      {next.kind === 'next' && <Link className="lesson-next" data-cue="select" to={lessonLink(next.lesson.id, classId, next.lesson)}>{locale ? t.nextLessonNamed.replace('{title}', () => next.lesson.title[locale]) : t.nextLesson} →</Link>}
      {/* Every finish path ends on the topic's lesson list, never the course choice (Owner 20 Oct 21:46). */}
      {end && <Link className="lesson-next" to={topic ? mapLink(classId, topic.moduleId, topic.courseId) : mapLink(classId)}>{t.backToLessons}</Link>}
      {topic && next.kind === 'next' && <Link to={mapLink(classId, topic.moduleId, topic.courseId)}>{t.topicLessons}</Link>}
      {world && <Link to="/learn/world">{t.visitWorld} →</Link>}
    </>}</span>
  </>;
}

const partLabel = (t: StudentCopy, part: XpPart['part']) => ({ lesson: t.xpLesson, noHints: t.xpNoHints, prediction: t.xpPrediction })[part];

/**
 * The card. LessonPage puts it where the learner is when the lesson is passed: at the top of Luau's one-screen layout,
 * and under the score of POSN's result (the player's finishSlot), because POSN scrolls its result into view and a tall
 * sheet leaves the top of the page above the screen (Relief 11:47 P1).
 * collapsed (the compact card only): after its first view, LessonPage folds it to its one-line head and the next step
 * (Relief's 12:23 P3 8), so Luau's fixed-height columns get their room back. Folding removes parts, which a live region
 * does not read out; the next step and its links stay where they were. When the award opened a place, the place card's
 * "See my world" goes with it, so the next step's own "Visit my world" comes back (the one thing the fold reads out):
 * the learner was just told a place opened, and the world stays one link away.
 */
export function LessonCelebration({ award, t, name, mastered = false, compact = false, collapsed = false, next, classId, topic, locale }: { award: Award; t: StudentCopy; name?: string | null; mastered?: boolean; compact?: boolean; collapsed?: boolean } & Next) {
  const repeat = award.alreadyCompleted || award.xpAwarded <= 0;
  const reveal = useAwardMotion(award, award.completed && !repeat);
  const bar = levelProgress(award.totalXp, repeat ? 0 : award.xpAwarded);
  const parts = repeat ? [] : xpSplit(award.xpAwarded);
  const levelUp = bar.levelUp; // never on a repeat: its bar starts and ends at the same total
  const place = repeat ? null : placeOpened(award.totalXp, award.xpAwarded);
  const fill = { '--from': String(bar.from), '--to': String(bar.to) } as CSSProperties;
  const folded = compact && collapsed;
  // The bright cue when the lesson's practice points are awarded (the Owner, 9 Oct 21:48 option a): once per award.
  useEffect(() => {
    if (repeat || won.has(award)) return;
    if (!cheered.has(award)) { cheered.add(award); playCue('point'); }
    const timer = setTimeout(() => { won.add(award); playCue('win'); }, 400);
    return () => clearTimeout(timer);
  }, [award, repeat]);
  // compact: above Luau's one-screen layout, the same parts on fewer rows (student.css), so the panes move down little.
  return <div className="lesson-celebration" data-reveal={reveal || undefined} data-kind={repeat ? 'repeat' : 'award'} data-compact={compact || undefined} data-collapsed={folded || undefined} role={compact ? 'status' : undefined} aria-atomic={compact ? 'false' : undefined}>
    <p className="lesson-celebration-head"><CheckCircle2 className="lesson-celebration-check" size={repeat ? 21 : compact ? 24 : 40} aria-hidden="true"/><span className="lesson-celebration-text"><LearnerText text={t.didIt} name={name}/> {repeat ? t.alreadyInStory : `+${award.xpAwarded} XP`}</span></p>
    {/* R2 (the Owner 23 Oct, approved): one star for each XP part earned, then the lesson's lantern lit. */}
    {!folded && parts.length > 0 && <ul className="lesson-celebration-xp" aria-label={t.xpEarned}>{parts.map(({ part, xp }) =>
      <li key={part}><Star className="lesson-celebration-part-star" size={18} aria-hidden="true"/><span>{partLabel(t, part)}</span><b>+{xp} XP</b></li>)}</ul>}
    {!folded && !repeat && <p className="lesson-celebration-lantern"><Lamp size={24} aria-hidden="true"/>{t.lanternLit}</p>}
    {!folded && !repeat && mastered && <p className="lesson-celebration-star"><Star size={20} fill="currentColor" aria-hidden="true"/>{t.mastered}</p>}
    {!folded && <div className="lesson-celebration-level">
      {!repeat && <span className="lesson-celebration-bar" aria-hidden="true"><span style={fill} data-level-up={levelUp || undefined}/></span>}
      <span>{t.levelToNext(bar.level, bar.toNext, bar.level + 1)}</span>
    </div>}
    {!folded && (levelUp || place) && <p className="lesson-celebration-levelup"><PartyPopper size={24} aria-hidden="true"/><span>{levelUp && <><strong>{t.levelUp(bar.level)}</strong> {t.levelUpBody}</>}{levelUp && place && ' '}{place && t.placeOpened(place.name)}</span>{place && <Link to="/learn/world">{t.levelUpWorld} →</Link>}</p>}
    <NextStep t={t} next={next} classId={classId} topic={topic} locale={locale} world={!place || folded}/>
  </div>;
}

/**
 * What POSN's page says once about a first award (the 12:23 re-review): the card under POSN's result is no live region
 * (P3 5) and the result's heading has focus by then, so LessonPage's hidden status reads this, once per first award.
 * The praise (the learner's name in the Thai slot, as the card), the XP, and the new level and place when there are
 * any. A repeat finish says nothing: its quiet card has nothing new.
 */
export function awardSpoken(award: Award, t: StudentCopy, name?: string | null) {
  if (award.alreadyCompleted || award.xpAwarded <= 0) return '';
  const bar = levelProgress(award.totalXp, award.xpAwarded); const place = placeOpened(award.totalXp, award.xpAwarded);
  return [`${fillLearner(t.didIt, name)} +${award.xpAwarded} XP`, bar.levelUp ? `${t.levelUp(bar.level)} ${t.levelUpBody}` : '', place ? t.placeOpened(place.name) : '']
    .filter(Boolean).join(' ');
}

/** A lesson finished on an earlier visit, opened again: its state and the same next step, without a new celebration. */
export function LessonFinished({ state, t, next, classId, topic, locale }: { state: 'mastered' | 'completed'; t: StudentCopy } & Next) {
  return <div className="lesson-celebration" data-kind="finished">{state === 'mastered' ? <Star size={21} fill="currentColor"/> : <CheckCircle2 size={21}/>}<span className="lesson-celebration-text">{state === 'mastered' ? t.stateMastered : t.stateCompleted}</span><NextStep t={t} next={next} classId={classId} topic={topic} locale={locale}/></div>;
}
