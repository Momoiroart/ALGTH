import { describe, expect, it } from 'vitest';
import { roadTour, roadTourSteps, ROAD_TOUR_STEPS } from './roadCutscene';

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
    expect(ROAD_TOUR_STEPS.map(step => step.key)).toEqual(['welcome', 'special', 'review']);
    expect(ROAD_TOUR_STEPS.every(step => step.copy.en && step.copy.th)).toBe(true);
    expect(roadTourSteps('th')[1]!.copy).toContain('SET 6');
    expect(roadTourSteps('en')[1]!.copy).toContain('SET 6');
    expect(ROAD_TOUR_STEPS.every(step => step.selector.startsWith('[data-road='))).toBe(true);
  });
});
