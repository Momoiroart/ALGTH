import { describe, expect, it } from 'vitest';
import { roadTour, roadTourSteps, ROAD_TOUR_STEPS, ROAD_TOUR_KEYS, ROAD_TOURS, tourFor, tourSteps } from './roadCutscene';

const store = () => {
  const map = new Map<string, string>();
  return { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v) };
};

describe('roadTour (first-time cutscene/tutorial)', () => {
  it('is unseen for a new learner and stays unseen until marked', () => {
    const storage = store();
    expect(roadTour(storage).seen('learner-1')).toBe(false);
    expect(storage.getItem('algth.tour.v1:learner-1:hkico-road')).toBeNull();
  });

  it('marks one seen bit per learner, persisted in storage', () => {
    const storage = store();
    const first = roadTour(storage);
    expect(first.seen('learner-1')).toBe(false);
    first.mark('learner-1');
    expect(first.seen('learner-1')).toBe(true);
    expect(storage.getItem('algth.tour.v1:learner-1:hkico-road')).toBe('1');
    // A new instance (reload) sees the bit, and another learner still gets their own tour.
    expect(roadTour(storage).seen('learner-1')).toBe(true);
    expect(roadTour(storage).seen('learner-2')).toBe(false);
  });

  it('keeps the tour when storage is unavailable (session-only bit)', () => {
    expect(roadTour(null).seen('learner-3')).toBe(false);
    const memory = roadTour(null);
    memory.mark('learner-3');
    expect(memory.seen('learner-3')).toBe(true);
    expect(roadTour(null).seen('learner-3')).toBe(false);
  });

  it('has skipable TH/EN steps bound to road landmarks', () => {
    expect(ROAD_TOUR_STEPS.map(step => step.key)).toEqual(['welcome', 'paths', 'special', 'review']);
    expect(ROAD_TOUR_STEPS.every(step => step.copy.en && step.copy.th)).toBe(true);
    expect(roadTourSteps('th')[2]!.copy).toContain('SET 6');
    expect(roadTourSteps('en')[2]!.copy).toContain('SET 6');
    expect(ROAD_TOUR_STEPS.every(step => step.selector.startsWith('[data-'))).toBe(true);
  });

  it('E4: covers all five first meetings, each with its own seen bit and TH/EN copy', () => {
    expect(Object.keys(ROAD_TOURS)).toEqual(['course', 'sample-lock', 'playground', 'result', 'paused-set']);
    const keys = Object.values(ROAD_TOUR_KEYS);
    expect(new Set(keys).size).toBe(keys.length);
    for (const module of Object.keys(ROAD_TOURS) as (keyof typeof ROAD_TOURS)[]) {
      const steps = tourSteps(module, 'th');
      expect(steps.length).toBeGreaterThan(0);
      expect(steps.every(step => step.copy && ROAD_TOURS[module].steps.every(each => each.copy.en && each.copy.th))).toBe(true);
    }
  });

  it('E4: each module keeps its own bit, so seeing one tutorial never hides another', () => {
    const storage = store();
    tourFor('sample-lock', storage).mark('learner-1');
    expect(tourFor('sample-lock', storage).seen('learner-1')).toBe(true);
    expect(tourFor('playground', storage).seen('learner-1')).toBe(false);
    expect(tourFor('result', storage).seen('learner-1')).toBe(false);
    expect(tourFor('paused-set', storage).seen('learner-1')).toBe(false);
    expect(roadTour(storage).seen('learner-1')).toBe(false);
    expect(storage.getItem('algth.tour.v1:learner-1:hkico-road-sample')).toBe('1');
  });

  it('E4: the sample-lock tutorial speaks of the team sample only, never a real paper', () => {
    const text = ROAD_TOURS['sample-lock'].steps.map(step => `${step.copy.en} ${step.copy.th}`).join(' ');
    expect(text).toContain('sample');
    expect(text).not.toMatch(/SET [0-9]/);
  });
});
