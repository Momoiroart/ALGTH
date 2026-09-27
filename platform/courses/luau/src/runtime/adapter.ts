import type { LessonExecution, LessonRuntime } from '@algorithmics/course-sdk';
import type { Lesson, RunResult } from '../types';
import { runCode } from './client';
import { CONTENT_VERSION } from '../catalog';
export { CONTENT_VERSION };
export function createLuauRuntime(lesson: Lesson): LessonRuntime<RunResult> {
  let active: ReturnType<typeof runCode> | null = null;
  let disposed = false;
  return {
    async run(code, signal): Promise<LessonExecution<RunResult>> {
      if (disposed) throw new Error('Runtime disposed');
      active?.stop();
      const job = runCode(code, structuredClone(lesson.initial)); active = job;
      const abort = () => job.stop();
      if (signal?.aborted) abort(); else signal?.addEventListener('abort', abort, { once: true });
      try {
        const result = await job.promise;
        const checks = lesson.checks.map((check, index) => { let passed = false; try { passed = result.ok && check.test(result); } catch { /* Failed checks cannot grant completion. */ } return { id: `${lesson.id}:${index}`, label: check.label, passed }; });
        return { result, checks, passed: result.ok && checks.length > 0 && checks.every(check => check.passed), contentVersion: CONTENT_VERSION };
      } finally { signal?.removeEventListener('abort', abort); if (active === job) active = null; }
    },
    dispose() { disposed = true; active?.stop(); active = null; },
  };
}
