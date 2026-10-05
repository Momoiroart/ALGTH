// The POSN practice scorecard (the Owner's idea 5, 5 Oct): per paper, how many of its questions on the learner's course
// map are passed and the practice points they earned. The Owner's rule: a question passed without the answer shown (the
// map's 'mastered') earns its full practice points; one passed after "Show one answer" ('completed') earns half, "not
// 0 gave them half"; any other state earns nothing yet. Totals count only our own lessons of that paper that the map
// shows the learner, locked ones included (they are on the map, not yet passed), never the official Paper.points.
// The paper facts come from the POSN package's light catalog (no lesson text), so the lessons page stays light.
import { practicePapers, practiceQuestions, type PracticePaper } from '@algorithmics/posn/catalog';
import type { LessonState, MapLesson } from './courseMapModel';

export type PaperScore = {
  paper: PracticePaper;
  /** Questions of this paper on the map, and how many of them are passed (mastered or completed). */
  questions: number; passed: number;
  /** Practice points: earned (halves kept, e.g. 4.5 or 1.75) of possible (the points of every question on the map). */
  earned: number; possible: number;
  /** Every question of this paper on the map is passed. */
  complete: boolean;
};

/** The share of a question's points a state earns. */
export const practiceShare: Record<LessonState, number> = { mastered: 1, completed: 0.5, current: 0, ready: 0, locked: 0 };

/**
 * One score per paper with at least one question on the map, ordered by year, then by the paper's English name (so the
 * order is the same in both languages). A lesson the catalog does not know (Luau, another version) is left out; a slug
 * listed twice counts once, at its best state.
 */
export function practiceScorecard(lessons: readonly Pick<MapLesson, 'slug' | 'state'>[]): PaperScore[] {
  const best = new Map<string, LessonState>();
  for (const lesson of lessons) {
    if (!Object.hasOwn(practiceQuestions, lesson.slug)) continue;
    const seen = best.get(lesson.slug);
    if (!seen || practiceShare[lesson.state] > practiceShare[seen]) best.set(lesson.slug, lesson.state);
  }
  const scores = new Map<string, PaperScore>();
  for (const [slug, state] of best) {
    const question = practiceQuestions[slug]!;
    const paper = practicePapers.find(item => item.id === question.paper);
    if (!paper) continue;
    const score = scores.get(paper.id) ?? { paper, questions: 0, passed: 0, earned: 0, possible: 0, complete: false };
    score.questions += 1;
    score.possible += question.points;
    if (practiceShare[state] > 0) { score.passed += 1; score.earned += question.points * practiceShare[state]; }
    scores.set(paper.id, score);
  }
  return [...scores.values()]
    .map(score => ({ ...score, complete: score.passed === score.questions }))
    .sort((a, b) => a.paper.year - b.paper.year || a.paper.name.en.localeCompare(b.paper.name.en));
}

/** Points as written: whole numbers plain, halves and quarters as decimals ("4.5", "1.75"), never rounded away. */
export const practicePoints = (points: number) => String(Math.round(points * 100) / 100);
