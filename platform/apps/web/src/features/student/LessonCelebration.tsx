// The lesson-complete banner. The praise (Thai "ทำได้แล้ว {learner}!") always goes through LearnerText, so the
// slot becomes the learner's display name, or goes away without one. learnerCopy.test.ts renders this banner.
import { Link } from 'react-router';
import { CheckCircle2 } from 'lucide-react';
import type { StudentCopy } from '../../i18n/student.en';
import { LearnerText } from './LearnerText';

export type Award = { completed: boolean; alreadyCompleted: boolean; xpAwarded: number; totalXp: number; level: number };

export function LessonCelebration({ award, t, name }: { award: Award; t: StudentCopy; name?: string | null }) {
  return <div className="lesson-celebration" role="status"><CheckCircle2 size={21}/><LearnerText text={t.didIt} name={name}/> {award.xpAwarded>0?`+${award.xpAwarded} XP`:t.alreadyInStory} · {t.level} {award.level}<Link to="/learn/world">{t.visitWorld} →</Link></div>;
}
