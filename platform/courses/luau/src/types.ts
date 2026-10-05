export type Language = 'en' | 'th';
export type Copy = { en: string; th: string };
export type PartId = 'Platform' | 'Platform2' | 'Gate';
export type Part = { Transparency: number; CanCollide: boolean; Color: string };
export type SceneState = Record<PartId, Part>;
// line: the line of the learner's code that made the change, when the runtime knows it (never a line of the scene's own code).
export type Change = { object: PartId; property: keyof Part; value: number | boolean | string; line?: number };
export type RunResult = { ok: boolean; scene: SceneState; changes: Change[]; output: string[]; error: string | null; metrics?: Record<string, number>; concepts: { variable: boolean; function: boolean } };
export type Recap = { did: Copy; changed: Copy; bigIdea: Copy; tryAtHome: Copy };
// An optional "adapt" stage: change a working solution to reach a new goal.
export type Adapt = { goal: Copy; hint: Copy; success: Copy; starter?: string; check: (r: RunResult) => boolean };
export type Lesson = {
  module?: number; id: string; title: Copy; short: Copy; stage: Copy; time: number;
  description: Copy; concept: Copy; docs: Copy[]; recap: Recap; starter: string; solution: string;
  hints: Copy[]; initial: SceneState;
  checks: { label: Copy; test: (r: RunResult) => boolean }[];
  adapt?: Adapt;
  source: string;
};
// completed = solved (possibly with the worked answer). mastered = solved without ever
// opening the worked answer for this lesson (independent mastery). predicted/adapted are
// soft, device-local progression signals; only mastered is shared with teachers.
export type LessonProgress = { code: string; completed: boolean; mastered: boolean; revealed: boolean; predicted: boolean; adapted: boolean; attempts: number; hints: number; updatedAt: string };
export type Progress = Record<string, LessonProgress>;
