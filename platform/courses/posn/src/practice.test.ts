// The practice scorecard's facts (lesson idea 5, Owner 5 Oct) in the light catalog: each value is checked against the
// real lessons, so the shell's copy cannot drift from them.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { lessonSlugs, practicePapers, practiceQuestions } from './catalog.ts';
import { traceLessons } from './lessons.ts';
import { pyStepLessons } from './pysteps/lessons.ts';
import { pyCodeLessons } from './pycode/index.ts';

describe('the practice catalog', () => {
  it('has an entry for every shipped lesson, and only for those', () => {
    // The scorecard counts paper questions; a Python step lesson (fastx phase 1) is in the catalog but is no paper question.
    expect(Object.keys(practiceQuestions).sort()).toEqual([...lessonSlugs].filter(slug => ![...pyStepLessons, ...pyCodeLessons].some(lesson => lesson.id === slug)).sort());
    expect(Object.keys(practiceQuestions).sort()).toEqual(traceLessons.map(lesson => lesson.id).sort());
  });
  it('gives each lesson its own paper, question number and points', () => {
    for (const lesson of traceLessons) {
      expect(practiceQuestions[lesson.id], lesson.id).toEqual({ paper: lesson.paper.id, number: lesson.number, points: lesson.points });
    }
  });
  it('lists every paper a lesson comes from, once, with its year and both names, and no other paper', () => {
    const real = new Map(traceLessons.map(lesson => [lesson.paper.id, lesson.paper]));
    expect(practicePapers.map(paper => paper.id).sort()).toEqual([...real.keys()].sort());
    expect(new Set(practicePapers.map(paper => paper.id)).size).toBe(practicePapers.length);
    for (const paper of practicePapers) {
      const source = real.get(paper.id)!;
      expect({ year: paper.year, name: paper.name }, paper.id).toEqual({ year: source.year, name: { en: source.name.en, th: source.name.th } });
    }
  });
  it('the short name is how every lesson title of that paper starts, in both languages', () => {
    const papers = new Map(practicePapers.map(paper => [paper.id, paper]));
    for (const lesson of traceLessons) {
      const { short } = papers.get(lesson.paper.id)!;
      expect(lesson.title.en.startsWith(`${short.en} · Question ${lesson.number}: `), `${lesson.id}: ${lesson.title.en}`).toBe(true);
      expect(lesson.title.th.startsWith(`${short.th} ข้อ ${lesson.number}: `), `${lesson.id}: ${lesson.title.th}`).toBe(true);
    }
  });
  it('one question number per paper (no two lessons claim the same question)', () => {
    const keys = Object.values(practiceQuestions).map(entry => `${entry.paper}#${entry.number}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
  it('stays light: the catalog imports nothing (no lesson text, traces or React)', () => {
    expect(readFileSync(new URL('./catalog.ts', import.meta.url), 'utf8')).not.toMatch(/^\s*import /m);
  });
});
