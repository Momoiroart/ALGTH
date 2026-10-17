// The Python step lessons (fastx phase 1), in course order, with their shown programs and public runner traces. Their
// slugs are in catalog.ts lessonSlugs too. Recorded outputs and right answers stay in ../../pysteps-keys (never bundled).
import { posnPy1L1 } from './posn-py1-l1.ts';
import l1Programs from './posn-py1-l1.programs.json' with { type: 'json' };
import l1Runner from './posn-py1-l1.runner.json' with { type: 'json' };
import { posnPy1L2 } from './posn-py1-l2.ts';
import l2Programs from './posn-py1-l2.programs.json' with { type: 'json' };
import l2Runner from './posn-py1-l2.runner.json' with { type: 'json' };
import { posnPy1L3 } from './posn-py1-l3.ts';
import l3Programs from './posn-py1-l3.programs.json' with { type: 'json' };
import l3Runner from './posn-py1-l3.runner.json' with { type: 'json' };
import { posnPy1L4 } from './posn-py1-l4.ts';
import l4Programs from './posn-py1-l4.programs.json' with { type: 'json' };
import l4Runner from './posn-py1-l4.runner.json' with { type: 'json' };
import { posnPy1L5 } from './posn-py1-l5.ts';
import l5Programs from './posn-py1-l5.programs.json' with { type: 'json' };
import l5Runner from './posn-py1-l5.runner.json' with { type: 'json' };
import { posnPy1Final } from './posn-py1-final.ts';
import finalPrograms from './posn-py1-final.programs.json' with { type: 'json' };
import finalRunner from './posn-py1-final.runner.json' with { type: 'json' };
import type { PyRunnerStep, PyStepsLesson } from './types.ts';

export type PyProgram = { code: string; input?: readonly string[] };
export const pyStepLessons: readonly PyStepsLesson[] = [posnPy1L1, posnPy1L2, posnPy1L3, posnPy1L4, posnPy1L5, posnPy1Final];
export const pyPrograms: Readonly<Record<string, Readonly<Record<string, PyProgram>>>> = { 'posn-py1-l1': l1Programs, 'posn-py1-l2': l2Programs, 'posn-py1-l4': l4Programs, 'posn-py1-l3': l3Programs, 'posn-py1-l5': l5Programs, 'posn-py1-final': finalPrograms };
export const pyRunners: Readonly<Record<string, Readonly<Record<string, readonly PyRunnerStep[]>>>> = { 'posn-py1-l1': l1Runner as Record<string, PyRunnerStep[]>, 'posn-py1-l2': l2Runner as Record<string, PyRunnerStep[]>, 'posn-py1-l4': l4Runner as Record<string, PyRunnerStep[]>, 'posn-py1-l3': l3Runner as Record<string, PyRunnerStep[]>, 'posn-py1-l5': l5Runner as Record<string, PyRunnerStep[]>, 'posn-py1-final': finalRunner as Record<string, PyRunnerStep[]> };
