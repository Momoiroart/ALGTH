// @algorithmics/posn/pycode: the Python coding player (B2). Imported only by the app's pycode player module, so the
// editor (CodeMirror) and the Pyodide runtime stay in their own lazy chunk, never in a written-test lesson's.
export { PyCodePlayer, type PyCaseOutput, type PyCodePlayerProps } from './PyCodePlayer.tsx';
export type { PyCaseInput, PyCaseResult, PyCheckResult, PyCodeLesson, PyVisibleCase } from './types.ts';

import { posnPyc1Challenge } from './lessons/posn-pyc1-challenge.ts';
import { posnPyc1Fix1 } from './lessons/posn-pyc1-fix1.ts';
import { posnPyc1Write1 } from './lessons/posn-pyc1-write1.ts';
import type { PyCodeLesson } from './types.ts';
/** The shipped coding lessons (POSN Python course, B4), in course order. Their slugs are in catalog.ts lessonSlugs too. */
export const pyCodeLessons: readonly PyCodeLesson[] = [posnPyc1Fix1, posnPyc1Write1, posnPyc1Challenge];
