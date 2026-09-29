// The lesson-complete banner. The praise (Thai "ทำได้แล้ว {learner}!") always goes through LearnerText, so the
// slot becomes the learner's display name, or goes away without one. learnerCopy.test.ts renders this banner.
// The sentence stays in ONE inline span: the banner is a flex row, and a bare name span would become its own
// flex item (gap on both sides of the name, the space before the XP trimmed).
import { Link } from 'react-router';
import { CheckCircle2 } from 'lucide-react';
import type { StudentCopy } from '../../i18n/student.en';
import { LearnerText } from './LearnerText';

export type Award = { completed: boolean; alreadyCompleted: boolean; xpAwarded: number; totalXp: number; level: number };

export function LessonCelebration({ award, t, name }: { award: Award; t: StudentCopy; name?: string | null }) {
  return <div className="lesson-celebration" role="status"><CheckCircle2 size={21}/><span className="lesson-celebration-text"><LearnerText text={t.didIt} name={name}/> {award.xpAwarded>0?`+${award.xpAwarded} XP`:t.alreadyInStory} · {t.level} {award.level}</span><Link to="/learn/world">{t.visitWorld} →</Link></div>;
}
