// Lesson players by lessons.kind. Each kind is its own lazy chunk, so a written-test (trace) lesson never
// downloads the Luau runtime, three.js, CodeMirror or Pyodide. LessonPage keeps all persistence; players only
// report evidence through these props.
import type { ComponentType, ReactNode } from 'react';
import type { LearningEvidence } from '@algorithmics/course-sdk';

export type Prediction = 'pass' | 'more' | 'unsure';
export type Evidence = LearningEvidence<{ error: string | null }>;
export interface PlayerProps {
  slug: string; locale: 'en' | 'th'; initialCode: string; initialHints?: number; initialAnswerRevealed?: boolean;
  /** Restricted content transport context; server independently authorizes the exact tuple. */
  restrictedContext?: { lessonId: string; classId: string; /** The class is still being looked up (course map loading). */ pending?: boolean };
  /** D5 (Relief 18 Nov 11:27): the lesson's Exit address, for a player whose own closed screen offers Back to class. */
  backTo?: string;
  /** D5: a player that loads its content itself says when it is on screen, so the page claims no "Saved" before that. */
  onReady?: (ready: boolean) => void;
  initialAttempts?: number; initialCompleted?: boolean; initialPrediction?: Prediction | null;
  /** profiles.display_name, trimmed by the player; used only where a lesson addresses the learner. */
  learnerName?: string | null;
  /** lessons.xp_reward, the points a pass gives; a player that shows no points ignores it. */
  points?: number;
  note: string; onNoteChange: (value: string) => void;
  onProgress: (value: { code: string; attempts: number }) => void;
  onPredict: (choice: Prediction) => void;
  onHint: (value: { count: number; answerRevealed: boolean }) => void;
  onRun: (evidence: Evidence) => Promise<void>;
  /** Resolves once complete_lesson has answered; cleanRetry: this pass was a clean retry (POSN shows that it was). */
  onComplete: (evidence: Evidence) => Promise<{ cleanRetry: boolean }>;
  /** The clean retry (the Owner, 5 Oct 14:24), for POSN only: lesson_progress.clean_retry_at is set, and Practise again
   * opens a retry (start_lesson_retry). The Luau player gets neither (players/luau.tsx). */
  initialCleanRetry?: boolean;
  /** A retry still open on the server with nothing shown in it (LessonPage's retryOpen): the player carries it on. */
  initialRetry?: boolean;
  /** Practise again opens a retry: resolves false when the server has none to open (a backend without it). */
  onRetry?: () => Promise<boolean>;
  /** The "You did it" card with the next step (LessonCelebration), for a player whose passed result is where the
   * learner ends up: POSN shows it under the score (Relief 2 Oct 11:47 P1, 15:03 P1). Luau leaves it to the top of the
   * page, which its one-screen layout keeps in view (15:03 P3 #2). */
  finishSlot?: ReactNode;
  /** The link to the next lesson once this one is finished, for a player with a verdict tray (POSN): the Owner 30 Oct 20:23. */
  nextLesson?: ReactNode;
  /** A4 (Relief 30 Oct 18:45 #2): the lesson header's place for the step player's stepper, so from 1024 px the app bar,
   * the lesson title and the stepper are one row. Null or absent: the stepper stays at the top of the player. */
  topSlot?: HTMLElement | null;
  /** A Python step lesson's server check (check_lesson_step): right or look again, its practice points, and the
   * recorded run of the child's own pick. LessonPage supplies it; the step player alone uses it. */
  /** "Show me how" (reveal_lesson_step): the step's right answer after 3 wrong tries, half its practice points. */
  onRevealStep?: (step: string) => Promise<{ awarded: number; answer: readonly string[] }>;
  onCheckStep?: (step: string, answer: string) => Promise<{ correct: boolean; awarded: number; tries: number; run?: { out: string; error: string | null } | null }>;
  /** A code step's cases to run (CP-A: code_case_inputs takes the step): ids and input lines, hidden cases too, never an expected output. */
  onCaseInputs?: (step: string) => Promise<readonly { id: string; input: readonly string[] }[]>;
  /** A code step's server check (CP-A: check_code_cases takes the step): the program's output for every case of that step, judged on the server. */
  onCheckCases?: (step: string, code: string, outputs: readonly { id: string; out: string; error: string | null; timedOut: boolean }[]) => Promise<{
    correct: boolean; awarded: number; cases: readonly { id: string; passed: boolean; visible: boolean; rescue?: { line?: number; lines?: number } }[];
  }>;
}
export interface PlayerModule {
  /** The shipped lesson for a slug (title for the page header, starter for a first draft). */
  find(slug: string): { title: Record<'en' | 'th', string>; starter: string } | undefined;
  Player: ComponentType<PlayerProps>;
  /** True for a player that shows finishSlot: LessonPage then puts the "You did it" card there, not at the top. */
  finishInResult?: boolean;
}
export const players: Readonly<Record<string, () => Promise<PlayerModule>>> = {
  luau: () => import('./players/luau').then(module => module.player),
  // POSN written tests and Python step lessons; a Python code step loads CodeMirror and Pyodide lazily from inside it (CP-B).
  // No 'pycode' player: CP-C removed the old kind 'pycode' lessons (their tasks are code steps in the step lessons).
  trace: () => import('./players/trace').then(module => module.player),
  // Robotics in v2 (RB1): the robot frame, the CodeMirror editor and its own Pyodide worker (the web simulator).
  robotics: () => import('./players/robotics').then(module => module.player),
  // Coding Knight (Owner 20 Nov 11:24): a grid of tiles, Pong moves one tile per tap and lights the lanterns.
  grid: () => import('./players/grid').then(module => module.player),
  // Mars Academy (Owner #10114/#10118, #11811): the Rover game on the shared block engine, the Mars stage in 3D.
  mars: () => import('./players/mars/MarsPlayer').then(module => module.player),
};
