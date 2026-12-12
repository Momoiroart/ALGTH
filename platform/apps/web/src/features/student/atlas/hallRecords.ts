import { restrictedPapers, SUPPLIED_SCRATCH_COURSE, SUPPLIED_SCRATCH_VERSION, type RestrictedPaper } from '@algorithmics/posn/catalog';
import type { CourseMap } from '../courseMapModel';
import { findRestrictedTest } from '../players/restrictedTests';
import type { ExpansionStop } from './expansion';

export type Entry = { paper: RestrictedPaper; classId: string };
export type RecordRow = {
  paper: RestrictedPaper;
  best?: { score: number; total: number };
  sealed: boolean;
  unavailable?: boolean;
};

const specials = restrictedPapers.filter(p => p.contentVersion === SUPPLIED_SCRATCH_VERSION &&
  p.language === 'scratch' && (p.set === 6 || p.set === 7));

// Never infer a class from the official nine or the merged all-classes lesson state.
export function scratchLanterns(map: CourseMap | undefined, picked: string) {
  const course = map?.courses.find(c => c.slug === SUPPLIED_SCRATCH_COURSE);
  return specials.map(paper => {
    const test = findRestrictedTest(paper.slug);
    const classes = map && course && test?.lessonId === paper.lessonId && test.courseVersionId === paper.courseVersionId
      ? map.classes.filter(group => {
        if (!group.id || (picked && group.id !== picked) || !group.courseIds.includes(course.id)) return false;
        const rows = map.byClass.get(group.id)?.filter(row => row.id === paper.lessonId || row.slug === paper.slug);
        const row = rows?.length === 1 && rows[0];
        return row && row.courseId === course.id && row.id === paper.lessonId && row.slug === paper.slug &&
          row.contentVersion === paper.contentVersion && row.state !== 'locked';
      }) : [];
    return { paper, classes };
  });
}

export function hallEntries(stops: ExpansionStop[], lanterns: ReturnType<typeof scratchLanterns>): Entry[] {
  return [
    ...stops.flatMap(({ paper }) => paper ? [{ paper, classId: '' }] : []),
    // Multiple eligible classes require an explicit choice before reading a supplied result.
    ...lanterns.flatMap(({ paper, classes }) => classes.length === 1 ? [{ paper, classId: classes[0].id }] : []),
  ];
}

// Load only on opening the book. The read-only RPC returns private answers too.
// Discard them here and retain only the server best and evidence of a completed set.
export async function readRecord({ paper, classId }: Entry, signal: AbortSignal): Promise<RecordRow> {
  try {
    const { loadTestMarking } = await import('../players/restrictedTestMarking');
    const { state } = await loadTestMarking({ lessonId: paper.lessonId, classId }, signal);
    if (!state.questions || (state.total > 0) !== paper.marked) throw Error('inconsistent paper');
    const best = paper.marked && state.best !== null ? { score: state.best, total: state.total } : undefined;
    // A saved unscored paper never calls finish_test_round. Every choice must be locked.
    return { paper, best, sealed: paper.marked ? !!best : state.answers.length === state.questions };
  } catch {
    return { paper, sealed: false, unavailable: true };
  }
}

// Supplied papers have different denominators. Compare fractions without rounding or regrading.
export function personalBest(rows: RecordRow[]) {
  return rows.reduce<RecordRow | undefined>((winner, row) => {
    if (!row.best) return winner;
    if (!winner?.best || row.best.score * winner.best.total > winner.best.score * row.best.total) return row;
    return winner;
  }, undefined);
}
