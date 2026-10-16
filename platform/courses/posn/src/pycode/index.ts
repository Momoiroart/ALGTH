// @algorithmics/posn/pycode: the Python coding player (B2). Imported only by the app's pycode player module, so the
// editor (CodeMirror) and the Pyodide runtime stay in their own lazy chunk, never in a written-test lesson's.
export { PyCodePlayer, type PyCaseOutput, type PyCodePlayerProps } from './PyCodePlayer.tsx';
export type { PyCaseInput, PyCaseResult, PyCheckResult, PyCodeLesson, PyVisibleCase } from './types.ts';

import type { PyCodeLesson } from './types.ts';
/** The shipped coding lessons (none until B4). */
export const pyCodeLessons: readonly PyCodeLesson[] = [];
