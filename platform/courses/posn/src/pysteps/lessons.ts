// The Python step lessons (fastx phase 1), in course order, with their shown programs and public runner traces. Their
// slugs are in catalog.ts lessonSlugs too. Recorded outputs and right answers stay in ../../pysteps-keys (never bundled).
import { posnPy1L1 } from './posn-py1-l1.ts';
import l1Programs from './posn-py1-l1.programs.json' with { type: 'json' };
import l1Runner from './posn-py1-l1.runner.json' with { type: 'json' };
import type { PyRunnerStep, PyStepsLesson } from './types.ts';

export type PyProgram = { code: string; input?: readonly string[] };
export const pyStepLessons: readonly PyStepsLesson[] = [posnPy1L1];
export const pyPrograms: Readonly<Record<string, Readonly<Record<string, PyProgram>>>> = { 'posn-py1-l1': l1Programs };
export const pyRunners: Readonly<Record<string, Readonly<Record<string, readonly PyRunnerStep[]>>>> = { 'posn-py1-l1': l1Runner as Record<string, PyRunnerStep[]> };
