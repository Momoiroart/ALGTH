// Student v2 P1: when a module counts as finished, and what the lesson and module celebrations show.
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { studentEn } from '../../../i18n/student.en';
import { studentTh } from '../../../i18n/student.th';
import { moduleFinish, type MapLesson } from '../courseMapModel';
import { LessonBurst, ModuleBurst } from './Bursts';

const lesson = (id: string, state: MapLesson['state'], moduleId = 'm1'): MapLesson => ({ id, slug: id, title: { en: id, th: id }, courseId: 'c1', moduleId, sortOrder: 1, state });
const html = (node: ReactElement) => renderToStaticMarkup(createElement(MemoryRouter, null, node));

describe('moduleFinish', () => {
  it('is the module, its lesson count and stars once every lesson of it is done; other modules do not count', () => {
    expect(moduleFinish([lesson('a', 'mastered'), lesson('b', 'completed'), lesson('c', 'ready', 'm2')], 'b')).toEqual({ moduleId: 'm1', total: 2, stars: 1 });
  });
  it('is null while a lesson of the module is still open or locked, or the lesson is not in the map', () => {
    expect(moduleFinish([lesson('a', 'completed'), lesson('b', 'ready')], 'a')).toBeNull();
    expect(moduleFinish([lesson('a', 'completed'), lesson('b', 'locked')], 'a')).toBeNull();
    expect(moduleFinish([lesson('a', 'completed')], 'x')).toBeNull();
  });
});

describe('the celebrations', () => {
  it('the lesson size is one skip button over the page with petals hidden from assistive technology', () => {
    const out = html(createElement(LessonBurst, { t: studentEn }));
    expect(out).toContain('class="v2-burst"');
    expect(out).toContain(studentEn.burstSkip);
    expect(out).toContain('class="v2-petals" aria-hidden="true"');
  });
  it('the module size is a labelled dialog with the module line, the world and the next lesson as the filled button', () => {
    const out = html(createElement(ModuleBurst, { t: studentEn, title: 'Loops', total: 6, stars: 4, next: '/learn/lesson/x', onClose: () => undefined }));
    expect(out).toContain('role="dialog" aria-modal="true" aria-labelledby="v2-module-title"');
    expect(out).toContain(studentEn.moduleDone);
    expect(out).toContain('Loops · 6 of 6 lessons · 4 stars');
    expect(out).toContain('href="/learn/world"');
    expect(out).toMatch(/<a (?=[^>]*class="v2-module-next")(?=[^>]*href="\/learn\/lesson\/x")/);
  });
  it('with no next lesson the filled button keeps the learner here', () => {
    const out = html(createElement(ModuleBurst, { t: studentTh, title: 'ลูป', total: 1, stars: 1, onClose: () => undefined }));
    expect(out).toContain('ลูป · ครบ 1 บท · 1 ดาว');
    expect(out).toContain(`<button type="button" class="v2-module-next">${studentTh.moduleStay}</button>`);
  });
  it('the new Thai words use no pronouns', () => {
    for (const text of [studentTh.burstSkip, studentTh.moduleDone, studentTh.moduleWorld, studentTh.moduleStay, studentTh.lessonMore, studentTh.moduleLine('x', 2, 1)])
      expect(text).not.toMatch(/ฉัน|ผม|หนู|เธอ|คุณ|เรา/);
  });
});
