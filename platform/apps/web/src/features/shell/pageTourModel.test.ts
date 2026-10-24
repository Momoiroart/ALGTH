import { describe, expect, it } from 'vitest';
import { LESSON_TOUR, tourMemory, tourPlacement, tourPageKind } from './pageTourModel';
import { pageTourCopy } from './pageTourCopy';

describe('tour seen bits, isolated per learner and module', () => {
  it('persists only a seen bit and never treats another learner/module as seen', () => {
    const values = new Map<string, string>();
    const store = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); } };
    const first = tourMemory(store); first.mark('learner:a', 'loops');
    expect([...values]).toEqual([['algth.tour.v1:learner%3Aa:loops', '1']]);
    const next = tourMemory(store);
    expect(next.seen('learner:a', 'loops')).toBe(true);
    expect(next.seen('learner:b', 'loops')).toBe(false);
    expect(next.seen('learner:a', 'nested')).toBe(false);
  });
  it('uses session fallback when either read or write is blocked', () => {
    const store = { getItem() { throw Error('blocked'); }, setItem() { throw Error('blocked'); } };
    const memory = tourMemory(store);
    expect(memory.seen('a', 'loops')).toBe(false); memory.mark('a', 'loops');
    expect(memory.seen('a', 'loops')).toBe(true); expect(memory.seen('b', 'loops')).toBe(false);
    expect(tourMemory(null).seen('a', 'loops')).toBe(false);
  });
});

describe('tour card geometry, no animation dependency', () => {
  const rect = { top: 100, bottom: 200, left: 100, right: 400, width: 300, height: 100 };
  it('chooses below when it fits and above when only above fits', () => {
    expect(tourPlacement(rect, { width: 1440, height: 900 }, 230).top).toBe(212);
    expect(tourPlacement({ ...rect, top: 600, bottom: 800 }, { width: 834, height: 900 }, 230).top).toBe(358);
  });
  it.each([[390, 844, 0], [280, 300, 0], [390, 280, 120], [834, 600, 0]])('keeps the card inside %sx%s with viewport offset %s', (width, height, top) => {
    const card = tourPlacement({ ...rect, top: -100, bottom: 1000, left: -20 }, { width, height, top }, 700);
    expect(card.left).toBeGreaterThanOrEqual(12); expect(card.left + card.width).toBeLessThanOrEqual(width - 12);
    expect(card.top).toBeGreaterThanOrEqual(top + 12); expect(card.top + Math.min(700, card.maxHeight)).toBeLessThanOrEqual(top + height - 12);
  });
  it('uses all five owned anchors and offers every step in both languages without answers', () => {
    expect(LESSON_TOUR.map(step => step.key)).toEqual(['game', 'code', 'table', 'tools', 'answer']);
    for (const copy of Object.values(pageTourCopy)) for (const step of LESSON_TOUR) {
      expect(copy.steps[step.key][0].length).toBeGreaterThan(0);
      expect(copy.steps[step.key][1]).not.toMatch(/\d|\b(?:1419|61|output|correct answer)\b/i);
    }
  });
  it.each([['/admin/classes/any-id', 'classes'], ['/teach/calendar', 'calendar'], ['/learn/schedule', 'calendar'], ['/admin/pay', 'pay'], ['/admin/logs', 'logs'], ['/family', 'family'], ['/learn/me', 'me'], ['/learn/world', 'world'], ['/learn', 'home'], ['/admin/courses', 'courses']])('offers contextual help for %s', (path, kind) => {
    expect(tourPageKind(path)).toBe(kind);
    for (const copy of Object.values(pageTourCopy)) expect(copy.pages[tourPageKind(path)][1].length).toBeGreaterThan(30);
  });
});
