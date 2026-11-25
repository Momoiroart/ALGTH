import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { expeditionLesson, PONG_PORTRAIT } from './expedition';
import { lessonSlugs } from './catalog';
import { pyStepLessons } from './pysteps/lessons.ts';

const hkico = [...lessonSlugs].filter(slug => slug.startsWith('hkico-'));

describe('the HKICO expedition, lesson by lesson', () => {
  it('gives every HKICO lesson a game name in English and Thai', () => {
    expect(hkico.length).toBeGreaterThanOrEqual(37);
    for (const slug of hkico) {
      const lesson = expeditionLesson(slug);
      expect(lesson, slug).toBeDefined();
      expect(lesson!.title.en.length, slug).toBeGreaterThan(3); expect(lesson!.title.th.length, slug).toBeGreaterThan(3);
    }
  });
  it('marks each place\'s exam day as an exam, and only those', () => {
    for (const slug of hkico) expect(expeditionLesson(slug)!.game === 'exam', slug).toBe(slug.endsWith('-final'));
    expect(expeditionLesson('hkico-py1-final')).toMatchObject({ game: 'exam', place: 'camp' });
  });
  it('walks the trail in the Python and Blockly lessons, and puts Pong on a block stage in Scratch', () => {
    expect(expeditionLesson('hkico-py2-l3')).toMatchObject({ game: 'trail', place: 'tent' });
    expect(expeditionLesson('hkico-bl1-l1')).toMatchObject({ game: 'trail', place: 'oasis' });
    expect(expeditionLesson('hkico-sc1-l2')).toMatchObject({ game: 'stage', place: undefined });
  });
  it('puts Nana beside Pong in her workshop only', () => {
    for (const slug of hkico) expect(expeditionLesson(slug)!.cast, slug).toBe(slug.startsWith('hkico-py4-') ? 'pong-nana' : 'pong');
  });
  it('P9: counts each lesson\'s real HKICO paper questions exactly as its steps hold them', () => {
    for (const slug of hkico) {
      const lesson = pyStepLessons.find(item => item.id === slug);
      expect(lesson, slug).toBeDefined();
      expect(expeditionLesson(slug)!.paper, slug).toBe(lesson!.steps.filter(step => step.source).length);
    }
    expect(expeditionLesson('hkico-py3-final')!.paper).toBe(5);
    expect(expeditionLesson('hkico-sc1-l1')!.paper).toBe(0);
  });
  it('knows nothing of other courses', () => {
    expect(expeditionLesson('posn-py1-l1')).toBeUndefined(); expect(expeditionLesson('nope')).toBeUndefined();
  });
  it('points at Pong\'s own portrait and stays a light entry: no player, no 3D', () => {
    expect(PONG_PORTRAIT).toMatch(/pong-cute-trail\.webp/);
    const source = readFileSync(new URL('./expedition.ts', import.meta.url), 'utf8');
    expect(source).not.toMatch(/from 'three'|PyStepsPlayer|from 'react'/);
  });
});
