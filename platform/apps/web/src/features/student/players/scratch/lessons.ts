// lessons.json from the Engineer2 Mars pack (base d12869a2); words live in the i18n files (mars.*).
import type { MarsLesson } from './rules';

/** lessons.content_version of both Mars lessons (migration 20261204130000). */
export const MARS_VERSION = 'mars-m1-2026-12-v1';

export const marsLessons: Record<MarsLesson['slug'], MarsLesson> = {
  'mars-m1l1': { id: 'M1L1', slug: 'mars-m1l1', start: [-120, 0], target: [-40, 0], marker: 'dock', showAxes: false,
    blocks: ['greenFlag', 'changeX', 'say'], starter: [{ block: 'greenFlag' }] },
  'mars-m1l2': { id: 'M1L2', slug: 'mars-m1l2', start: [0, 0], target: [-80, 50], marker: 'beacon', showAxes: true,
    blocks: ['greenFlag', 'goTo', 'changeX', 'changeY', 'say'], starter: [{ block: 'greenFlag' }] },
};
export const isMarsSlug = (slug: string): slug is MarsLesson['slug'] => Object.hasOwn(marsLessons, slug);
