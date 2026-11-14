// Phase 0 establishes package boundaries, not the lesson/runtime contract.
// Runtime permissions, cancellation and bilingual lesson schemas are reviewed
// before migrating the existing course engines in their roadmap phases.
export const courseIds = ["luau", "robotics", "posn"] as const;
export type CourseId = (typeof courseIds)[number];

export interface PlannedCourse {
  id: CourseId;
  state: "planned";
}

export type Locale = 'th' | 'en';
export type LocalizedText = Record<Locale, string>;
export interface LessonMetadata { id: string; courseId: CourseId; module: number; order: number; title: LocalizedText; minutes: number; contentVersion: string }
export interface CheckEvidence { id: string; label: LocalizedText; passed: boolean }
export interface LessonExecution<Result> { result: Result; checks: CheckEvidence[]; passed: boolean; contentVersion: string }
/** Course execution is evidence, not permission to award rewards. The host persists it. */
export interface LessonRuntime<Result> { run(code: string, signal?: AbortSignal): Promise<LessonExecution<Result>>; dispose(): void }
export interface LearningEvidence<Result> extends LessonExecution<Result> { lessonId: string; code: string; attempts: number; hintsUsed: number; answerRevealed: boolean; prediction: 'pass' | 'more' | 'unsure' | null }
export { LEARNER_SLOT, NAME_MAX, cleanName, withoutLearner, learnerPieces, fillLearner, type LearnerPiece } from './learner.ts';
export { CUE_EVENT, cue, isCalm, loadMotion, motionTokens, reactionOf, type Cue, type CueOptions, type CueSignal, type Reaction, type VerdictKind } from './feedback.ts';
