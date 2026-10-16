// A POSN Python coding lesson (B2, the Owner's separate Python course): fix the bug or write your own program. This file
// is bundled, so it carries no hidden case: a hidden case's input and expected output stay on the server (B3), which judges
// the child's outputs at Check time; only a visible case's expected lines may ship (D2).
import type { Copy, Hint } from '../types.ts';
import type { TrapCard } from '../trapCard.ts';

/** A case the child may see: its input lines and (D2) what the screen should show, line by line. The build checks that
 * `expected` is the reference's CPython output (normalised like the server); a hidden case never ships in the bundle. */
export interface PyVisibleCase { id: string; input: readonly string[]; expected?: readonly string[] }

export interface PyCodeLesson {
  format: 'py-code';
  id: string;
  module: string;
  order: number;
  time: number;
  language: 'python';
  /** fix: the starter is a buggy program to repair · write: the starter is a skeleton to complete. */
  mode: 'fix' | 'write';
  title: Copy;
  /** Wun's job for the lesson (the story line under the title). */
  story: Copy;
  prompt: Copy;
  starter: string;
  /** Run uses the first case's input. */
  visibleCases: readonly PyVisibleCase[];
  /** Hint 1 the idea, hint 2 the full working (the POSN hint rule). */
  hints: readonly [Hint, Hint];
  recap: Copy;
  notePrompt: Copy;
  /** line null: a program the learner writes has no fixed lines, so the card names none. */
  trap?: Omit<TrapCard, 'line'> & { line: number | null };
  /** "Show me how" (the Owner 16 Oct): the full model program in a lesson that brings a new idea (the default); 'partial'
   * in one that practises known ideas: a plan and the key lines only, still half points (pycode-build.ts). */
  showHow?: 'partial';
  /** An answer-type demo id (pycode/intros.ts); default AT-8 for fix, AT-7 for write. */
  intro?: string;
}

/** The server's verdict on one Check (B3). Hidden cases say only passed; a visible one may name the first wrong line. */
export interface PyCaseResult { id: string; passed: boolean; visible: boolean; rescue?: { line?: number; lines?: number } }
export interface PyCheckResult { correct: boolean; awarded: number; cases: readonly PyCaseResult[] }
/** A case the server hands over for Check: its id and input lines (hidden cases too, never their expected output). */
export interface PyCaseInput { id: string; input: readonly string[] }
