import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { traceLessons } from './lessons.ts';
import { deriveRounds, lessonLines } from './trace-core.ts';
import { columnPatterns } from './patternStrips.ts';
import { PATTERN_MIN_PASSES } from './patterns.ts';
import type { CompiledTrace } from './types.ts';

// Which real lessons get strips (more than 10 passes) and what their columns show once fully played.
const load = (id: string) => JSON.parse(readFileSync(new URL(`./traces/${id}.trace.json`, import.meta.url), 'utf8')) as CompiledTrace;

describe('pattern strips on the real POSN lessons', () => {
  const long = traceLessons.flatMap(lesson => {
    try {
      const trace = load(lesson.id);
      const rounds = deriveRounds(trace, lesson.table, lessonLines(lesson));
      return rounds.rows.length >= PATTERN_MIN_PASSES ? [{ lesson, trace, rounds }] : [];
    } catch { return []; }
  });
  it('several lessons have long loops, and most of their columns show a named rule when played to the end', () => {
    const report = long.map(({ lesson, trace, rounds }) => {
      const found = columnPatterns(lesson, trace, rounds, trace.steps.length);
      return `${lesson.id} ${rounds.rows.length} passes: ${found.map(c => `${c.label}=${c.pattern ? c.pattern.kind : '-'}`).join(', ')}`;
    });
    // 23 lessons on 8 Oct; at least half of their columns get a named rule once the loop has played out.
    expect(long.length, report.join('\n')).toBeGreaterThanOrEqual(20);
    const strips = long.flatMap(({ lesson, trace, rounds }) => columnPatterns(lesson, trace, rounds, trace.steps.length));
    expect(strips.filter(strip => strip.pattern).length / strips.length, report.join('\n')).toBeGreaterThanOrEqual(0.5);
  });
});
