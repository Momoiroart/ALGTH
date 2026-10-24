import { afterEach, describe, expect, it, vi } from 'vitest';
import { trackVisitSaves, visitSavesSettled } from './pending-saves';

const later = () => { let done!: () => void, fail!: (error: Error) => void; const promise = new Promise<void>((resolve, reject) => { done = resolve; fail = reject; }); return { promise, done, fail }; };
const state = async (promise: Promise<unknown>) => { let settled = false; void promise.then(() => { settled = true; }); await vi.advanceTimersByTimeAsync(0); return settled; };

describe('a lesson visit waits for the saves the last visit sent (learning :114)', () => {
  afterEach(() => { vi.useRealTimers(); });
  it('waits for the note sent on leaving, then reads', async () => {
    vi.useFakeTimers();
    const save = later(); trackVisitSaves('u:a', save.promise);
    const read = visitSavesSettled('u:a');
    expect(await state(read)).toBe(false);
    save.done();
    expect(await state(read)).toBe(true);
  });
  it('a failed save does not block the read', async () => {
    const save = later(); trackVisitSaves('u:b', save.promise);
    save.fail(new Error('save'));
    await expect(visitSavesSettled('u:b')).resolves.toBeUndefined();
  });
  it('another lesson, or none sent, reads at once', async () => {
    vi.useFakeTimers();
    trackVisitSaves('u:c', new Promise(() => {}));
    expect(await state(visitSavesSettled('u:d'))).toBe(true);
  });
  it('a hung save stops blocking after the wait', async () => {
    vi.useFakeTimers();
    trackVisitSaves('u:e', new Promise(() => {}));
    const read = visitSavesSettled('u:e', 5000);
    expect(await state(read)).toBe(false);
    await vi.advanceTimersByTimeAsync(5000);
    expect(await state(read)).toBe(true);
  });
});
