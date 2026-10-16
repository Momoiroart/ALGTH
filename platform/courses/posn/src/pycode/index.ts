// The POSN Python coding lessons (B4) and their types. The coding step itself is pycode/CodeTask.tsx, loaded lazily by the
// step player (CP-B); this file never imports it, so the editor (CodeMirror) and Pyodide stay in that lazy chunk.
export type { PyCaseInput, PyCaseResult, PyCheckResult, PyCodeLesson, PyVisibleCase } from './types.ts';

import { posnPyc1Challenge } from './lessons/posn-pyc1-challenge.ts';
import { posnPyc1Fix1 } from './lessons/posn-pyc1-fix1.ts';
import { posnPyc1Write1 } from './lessons/posn-pyc1-write1.ts';
import type { PyCodeLesson } from './types.ts';
/** The shipped coding lessons (POSN Python course, B4), in course order. Their slugs are in catalog.ts lessonSlugs too.
 * shortcut: kind 'pycode' has no player since CP-B (LessonPage shows "not open"); CP-C deletes these three lessons. */
export const pyCodeLessons: readonly PyCodeLesson[] = [posnPyc1Fix1, posnPyc1Write1, posnPyc1Challenge];
