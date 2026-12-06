// A Python step lesson (fastx phase 1, the Owner 16 Oct: Predict → Learn → Practise → Challenge → Done, Python's own
// interactions instead of the C table). This file is bundled, so it never says which answer is right: the right answers
// live in pysteps-keys/ (outside src) and reach the database as hashes; the server checks every step.
import type { Copy, Hint } from '../types.ts';
import type { TrapCard } from '../trapCard.ts';
import type { PyVisibleCase } from '../pycode/types.ts';

/** The phases in lesson order (the Owner 16 Oct: lesson shape 1-6 + challenge). A step id never names another phase. */
export type PyPhase = 'predict' | 'learn' | 'practise' | 'fix' | 'write' | 'challenge';

/** A source image, not executable code. Description conveys the depicted input without solving the question. */
export interface PyMedia { src: string; width: number; height: number; alt: Copy; description: Copy }

/** One choice. Every option has a note (shown after it is judged), so the notes do not single out the right one. */
export interface PyOption { id: string; text?: Copy; code?: string; media?: PyMedia; description?: Copy; note: Copy }

export type PyAsk =
  /** output: pick what it prints · true: tick every true statement · program: pick the program · tile: fill the blank. */
  | { kind: 'choice'; mode: 'output' | 'true' | 'program' | 'tile'; many?: boolean; options: readonly PyOption[]; /** many: how many are true (said to the child). */ count?: number }
  /** Type every printed line, spaces included; checked line by line on the server. */
  | { kind: 'console' }
  /** Fix the starter or write the program in the editor (pycode/CodeTask.tsx). The browser runs it on every case the server
   * hands over and the server judges the outputs (check_code_cases with this step id); Run uses the first visible case's input.
   * showHow 'partial': Show me how gives a plan and the key lines instead of the whole program. skeleton (D2): hint 2, free
   * from the start: the plan with ___ blanks (the build checks it has a ___, passes no case and is not the model program).
   * skeletonTh: the same plan with Thai comments, shown in Thai (the build checks it the same way, code identical but comments). */
  | { kind: 'code'; mode: 'fix' | 'write'; starter: string; visibleCases: readonly PyVisibleCase[]; showHow?: 'partial'; skeleton: string; skeletonTh?: string };

/** B1 (the 30 Oct lesson plan, section 6): what Look here rings. blocks: the program's blocks (a code step's editor) · cards:
 * the answer cards · next: the line runner's buttons · stage: the stage · say: the stage, where the sprite speaks. */
export type PyLook = 'blocks' | 'cards' | 'next' | 'stage' | 'say';

/** B1: the task card. Short parts in place of the prompt's paragraph; [Run] in a step is a button's name, shown as a chip.
 * Never the learner's name (the Owner 30 Oct Q6: names only in praise) and never the answer. The word limits are in
 * taskCard.test.ts. done is the choice steps' Done when; a code step's is its goal strip (Should show and Got). */
export interface PyTask { chip: Copy; look: PyLook; goal: Copy; steps: readonly Copy[]; done?: Copy; why: Copy }

export interface PyStep {
  id: string;
  phase: PyPhase;
  /** The step's whole task in one text: the fallback without a task card, and the Task tab's full text on a code step. */
  prompt: Copy;
  /** B1: the task card (absent: the prompt is shown as it was). */
  task?: PyTask;
  /** Printed reference only; never fed to a runner or treated as a replay. */
  media?: PyMedia;
  /** Additional printed references (for example the scene beside a script), in source order. */
  additionalMedia?: readonly PyMedia[];
  /** Source/key needs reconciliation. No checking, reveal, completion or points may be sent for this step. */
  assessment?: 'withheld';
  /** The program the step is about (programs.json key), shown as code (a tile step shows its display copy with a gap). */
  program?: string;
  /** Step through this program in the line runner before answering (its trace is public: never a graded answer). */
  runner?: string;
  ask: PyAsk;
  points: number;
  /** After two wrong tries: what to look at (the Owner 10:48: being stuck must not happen). */
  nudge?: Copy;
  /** A code step's note under a pass: where to go next when the pass took a shortcut (Relief 11:25: L5 write accepts a
   * non-recursive answer and should still point to recursion). */
  passNote?: Copy;
  /** This step's own Hint 1 (the idea, never the answer), opened by the rescue after two wrong tries (Relief's clarity list §4);
   * on a code step it is hint 1, free from the start (D2). */
  hint?: Hint;
  /** An introduction shown before the step: an answer-type demo id from pysteps/intros.ts ('AT-1'…'AT-6', shown once per learner)
   * or a concept card id from this lesson's `intros` ('CC-1'…, shown each time, one line once seen). */
  intro?: string;
  /** Where a real paper question comes from (paper, year, question): its code is shown as printed, nothing else copied. */
  source?: Copy;
}

export interface PyStepsLesson {
  format: 'py-steps';
  /** Supplied test: free question navigation; no challenge/star gate or lesson-completion award. */
  navigation?: 'full-test';
  id: string;
  module: string;
  order: number;
  /** Estimated minutes when known; supplied papers have no verified duration. */
  time?: number;
  language: 'python' | 'blockly' | 'scratch';
  title: Copy;
  /** Wun's job for the lesson (the story line under the title). */
  story: Copy;
  steps: readonly PyStep[];
  /** For the challenge: hint 1 the idea, hint 2 the full working with the result (the POSN hint rule). */
  hints: readonly [Hint, Hint];
  /** Existing maths lessons the hints point to (the Owner: link existing maths, no new track). */
  mathLinks?: readonly string[];
  /** The lesson's concept cards (clarity list §3: CC), each a few panels; steps point at them by id. */
  intros?: readonly PyIntro[];
  recap: Copy;
  notePrompt: Copy;
  /** line is null when the paper question has no program (PY7 final, 2568 Q46). */
  trap: Omit<TrapCard, 'line'> & { line: number | null };
}

/** An introduction card (clarity list §3): 2-3 panels, Wun says a line over a static code / boxes / screen mock. Every demo uses
 * its own tiny example, never the step's own values or answer. */
export interface PyIntroPanel { say: Copy; code?: string; boxes?: Readonly<Record<string, string>>; screen?: string; cards?: readonly string[]; pick?: string }
export interface PyIntro { id: string; kind: 'answer' | 'concept'; title: Copy; panels: readonly PyIntroPanel[] }

/** A line runner's recorded state before each line (scripts/py-run-steps.py, public for runner programs only). A child's
 * own Run also says which call runs the line (frame) and how many calls are open (depth); without them the run log treats
 * the program as one call (the recorded lesson programs have no functions); name is the call's code name (f_code.co_name). */
export interface PyRunnerStep { line: number; vars: Readonly<Record<string, string>>; out: string; frame?: number; depth?: number; name?: string }

/** Scored full tests (OWNER APPROVAL 18 Nov 23:12): the server marks each locked choice (check_test_answer). Question n is
 * step n (1-based). The browser only ever learns right or wrong for a choice the server has already locked, never the key. */
/** correct is null on an unmarked question (OWNER APPROVAL 19 Nov 06:41, Set 7 Q8 and Q9): locked like the others, never
 * right or wrong, not in the total. */
export interface TestAnswer { round: number; step: number; choice: string; correct: boolean | null }
export interface TestState {
  /** total = marked questions (the score is out of this); questions = every question the key covers, marked or not;
   * unmarked = the question numbers that lock but are never marked. */
  round: number; finished: boolean; score: number | null; total: number; questions: number; unmarked: readonly number[];
  best: number | null;
  answers: readonly { step: number; choice: string; correct: boolean | null }[];
}
/** Every call rejects with Error('restricted_closed') when the test is no longer open to this student, and with another
 * error when it could not be reached; then the player reloads the state (reload) before anything else. */
export interface TestMarking {
  /** The state on opening (get_test_state). */
  state: TestState;
  /** The state now (get_test_state again), after a failed call. */
  reload(): Promise<TestState>;
  /** Locks the choice for this question in this round; the first locked choice wins (a later one returns the first). */
  check(step: number, choice: string): Promise<TestAnswer>;
  /** Ends the round: unanswered questions count as wrong. */
  finish(): Promise<TestState>;
  /** A new round, clean choices, best kept (only after the last round is finished). */
  restart(): Promise<TestState>;
}
