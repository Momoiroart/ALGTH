import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  OWN_PASSWORD_MEMORY_MS, forgetOwnPasswordMemory, forgetReloadMarker, readReloadMarker, readUnconfirmed, rememberUnconfirmed,
} from './own-password-memory';

// C4 (K20), review of 31f699e: the unconfirmed form (both passwords) lives in memory for at most 55 minutes and goes at
// sign-out or with another person's session; after a reload only a marker (ID, time, mode) is left. Synthetic values.
const form = { current: 'SYNTHCARD234', password: 'garden-river-lamp' };
const mine = { userId: 'synthetic-teacher-a', form };

function fakeStorage() {
  const items = new Map<string, string>();
  return { items, sessionStorage: { getItem: (key: string) => items.get(key) ?? null, setItem: (key: string, value: string) => { items.set(key, value); }, removeItem: (key: string) => { items.delete(key); } } };
}

describe('the staff page memory of an unconfirmed change', () => {
  let storage: ReturnType<typeof fakeStorage>;
  beforeEach(() => {
    storage = fakeStorage(); vi.stubGlobal('window', { sessionStorage: storage.sessionStorage });
    forgetOwnPasswordMemory(mine.userId); // AuthProvider loaded this person
  });
  afterEach(() => { rememberUnconfirmed(null, false); vi.unstubAllGlobals(); });

  it('keeps the form in memory only, and a marker with the ID, the time and the mode (never a password)', () => {
    rememberUnconfirmed(mine, true, 1000);
    expect(readUnconfirmed(1000)).toEqual(mine);
    expect(readReloadMarker(1000)).toEqual({ userId: mine.userId, forced: true });
    const stored = [...storage.items.values()].join(' ');
    expect(stored).not.toContain(form.current);
    expect(stored).not.toContain(form.password);
    rememberUnconfirmed(mine, false, 1000);
    expect(readReloadMarker(1000)).toEqual({ userId: mine.userId, forced: false });
  });
  it('drops both after 55 minutes, before the server closes a lost change after its hour (Relief\'s 09:18 P2 (a))', () => {
    rememberUnconfirmed(mine, true, 1000);
    expect(readUnconfirmed(1000 + OWN_PASSWORD_MEMORY_MS - 1)).toEqual(mine);
    expect(readReloadMarker(1000 + OWN_PASSWORD_MEMORY_MS - 1)?.userId).toBe(mine.userId);
    expect(readReloadMarker(1000 + OWN_PASSWORD_MEMORY_MS)).toBeNull();
    expect(readUnconfirmed(1000 + OWN_PASSWORD_MEMORY_MS)).toBeNull();
    expect(readUnconfirmed(1000), 'an expired form is gone, not only hidden').toBeNull();
    expect(OWN_PASSWORD_MEMORY_MS).toBe(55 * 60_000);
    expect(OWN_PASSWORD_MEMORY_MS, 'under the server\'s hour, with room for a Save\'s own steps (5 x 20 s)').toBeLessThanOrEqual(3600_000 - 5 * 20_000);
  });
  it('forgets both at sign-out and when another person signs in; keeps them for the same person (a reload, a new sign-in)', () => {
    const now = Date.now();
    rememberUnconfirmed(mine, true, now);
    forgetOwnPasswordMemory(mine.userId);
    expect(readUnconfirmed(now)).toEqual(mine);
    expect(readReloadMarker(now)?.userId).toBe(mine.userId);
    forgetOwnPasswordMemory('synthetic-teacher-b');
    expect([readUnconfirmed(now), readReloadMarker(now)]).toEqual([null, null]);
    forgetOwnPasswordMemory(mine.userId); // this person signs in again
    rememberUnconfirmed(mine, true, now);
    expect(readUnconfirmed(now)).toEqual(mine);
    forgetOwnPasswordMemory(null);
    expect([readUnconfirmed(now), readReloadMarker(now)]).toEqual([null, null]);
  });
  it('the same form kept again keeps its first time, so it still goes 55 minutes after it was first kept (review of 3c59802)', () => {
    const t0 = 1_000_000;
    rememberUnconfirmed(mine, true, t0);
    // Save 2, 50 minutes later, tests that form, still cannot confirm it, and keeps it again.
    rememberUnconfirmed({ userId: mine.userId, form: { ...form } }, true, t0 + 50 * 60_000);
    expect(readUnconfirmed(t0 + OWN_PASSWORD_MEMORY_MS - 1)).toEqual(mine);
    expect(readReloadMarker(t0 + OWN_PASSWORD_MEMORY_MS - 1)?.userId).toBe(mine.userId);
    expect(readReloadMarker(t0 + OWN_PASSWORD_MEMORY_MS), 'the marker keeps the first time too').toBeNull();
    expect(readUnconfirmed(t0 + OWN_PASSWORD_MEMORY_MS)).toBeNull();
    // A different form (or the same one after the first expired) starts its own 55 minutes.
    rememberUnconfirmed(mine, true, t0);
    const other = { userId: mine.userId, form: { current: form.current, password: 'window-cloud-tree' } };
    rememberUnconfirmed(other, true, t0 + 50 * 60_000);
    expect(readUnconfirmed(t0 + 100 * 60_000)).toEqual(other);
    rememberUnconfirmed(mine, true, t0 + 200 * 60_000);
    expect(readUnconfirmed(t0 + 200 * 60_000 + OWN_PASSWORD_MEMORY_MS - 1)).toEqual(mine);
  });
  it('a Save that tested the kept form before minute 55 and ends after it keeps the first time, so the form goes at once (Relief\'s 11:23 P3 #4)', () => {
    const t0 = 1_000_000;
    rememberUnconfirmed(mine, true, t0);
    // Save 2 starts at minute 54 (the page reads the kept form as the earlier one), and ends at minute 56, still unconfirmed.
    expect(readUnconfirmed(t0 + 54 * 60_000)).toEqual(mine);
    rememberUnconfirmed({ userId: mine.userId, form: { ...form } }, true, t0 + 56 * 60_000);
    expect(readReloadMarker(t0 + 56 * 60_000), 'no new 55 minutes for the marker').toBeNull();
    expect(readUnconfirmed(t0 + 56 * 60_000), 'no new 55 minutes for the form').toBeNull();
    expect(storage.items.size, 'nothing left in storage').toBe(0);
    // A new form at that moment starts its own time; so does the same form once the old entry was dropped by a read.
    rememberUnconfirmed(mine, true, t0);
    const other = { userId: mine.userId, form: { current: form.current, password: 'window-cloud-tree' } };
    rememberUnconfirmed(other, true, t0 + 56 * 60_000);
    expect(readUnconfirmed(t0 + 60 * 60_000)).toEqual(other);
    rememberUnconfirmed(mine, true, t0);
    expect(readUnconfirmed(t0 + 55 * 60_000)).toBeNull();
    rememberUnconfirmed(mine, true, t0 + 56 * 60_000);
    expect(readUnconfirmed(t0 + 60 * 60_000), 'a Save that started after the old form was gone is a new change').toEqual(mine);
  });
  it('keeps nothing for anyone but the person signed in now: a Save that ends after a sign-out or another person\'s sign-in (review of 3c59802)', () => {
    for (const now of [null, 'synthetic-teacher-b']) {
      forgetOwnPasswordMemory(now);
      rememberUnconfirmed(mine, true, 1000);
      expect([readUnconfirmed(1000), readReloadMarker(1000)], `${now}`).toEqual([null, null]);
      expect(storage.items.size).toBe(0);
    }
    forgetOwnPasswordMemory(mine.userId);
    rememberUnconfirmed(mine, true, 1000);
    expect(readUnconfirmed(1000)).toEqual(mine);
  });
  it('a known outcome forgets both; the marker can go alone (a reload that showed its success)', () => {
    rememberUnconfirmed(mine, true, 1000);
    forgetReloadMarker();
    expect([readUnconfirmed(1000), readReloadMarker(1000)]).toEqual([mine, null]);
    rememberUnconfirmed(null, true, 1000);
    expect(readUnconfirmed(1000)).toBeNull();
    expect(storage.items.size).toBe(0);
  });
  it('reads a malformed or foreign marker as none', () => {
    for (const value of ['not json', '{"userId":42,"at":1000}', '{"userId":"","at":1000}', '{"userId":"u","at":"1000"}', 'null']) {
      storage.items.set('c4.staffPasswordUnconfirmed', value);
      expect(readReloadMarker(1000), value).toBeNull();
    }
  });
  it('works in memory when storage is missing or throws', () => {
    vi.stubGlobal('window', { get sessionStorage(): Storage { throw new Error('blocked'); } });
    rememberUnconfirmed(mine, true, 1000);
    expect(readUnconfirmed(1000)).toEqual(mine);
    expect(readReloadMarker(1000)).toBeNull();
    forgetOwnPasswordMemory(null);
    expect(readUnconfirmed(1000)).toBeNull();
  });

  // Relief's 18:36 P3 #3: a "too many tries" form's new password already signed in, so its age cannot make it wrong.
  // Under the 55-minute rule a forced teacher who waited out the tries past minute 55 lost it, and was then told the
  // card does not match (and sent to an admin for a new card) instead of earlierIsCurrent.
  const works = { ...mine, knownWorks: true };
  it('a "too many tries" form (knownWorks) is kept until the next Save, however long the wait (Relief 18:36 P3 #3)', () => {
    rememberUnconfirmed(works, true, 1000);
    expect(readUnconfirmed(1000 + OWN_PASSWORD_MEMORY_MS), 'past minute 55').toEqual(works);
    expect(readUnconfirmed(1000 + 6 * OWN_PASSWORD_MEMORY_MS), 'hours later').toEqual(works);
    // The marker still follows the server's hour: after a reload the form is gone anyway (never stored).
    expect(readReloadMarker(1000 + OWN_PASSWORD_MEMORY_MS)).toBeNull();
  });
  it('a knownWorks form still goes at sign-out, with another person\'s session, and when a Save settles it', () => {
    rememberUnconfirmed(works, true, 1000);
    forgetOwnPasswordMemory(null);
    expect(readUnconfirmed(1000 + OWN_PASSWORD_MEMORY_MS), 'sign-out').toBeNull();
    forgetOwnPasswordMemory(mine.userId);
    rememberUnconfirmed(works, true, 1000);
    forgetOwnPasswordMemory('synthetic-teacher-b');
    expect(readUnconfirmed(1000), 'another person').toBeNull();
    forgetOwnPasswordMemory(mine.userId);
    rememberUnconfirmed(works, true, 1000);
    rememberUnconfirmed(null, true, 2000); // a Save that settled it (success, earlierIsCurrent, a known refusal)
    expect(readUnconfirmed(2000), 'settled').toBeNull();
  });
  it('the marks follow the kept form object: equal boxes typed anew start without marks, under the 55-minute rule (Relief 00:44 P3 #4)', () => {
    rememberUnconfirmed({ ...works, unrecorded: true }, true, 1000);
    // The same Save may just have shown the kept form stale (its new password no longer signs in), then the boxes,
    // typed equal to it, went out as a new change: a new object, so no inherited mark.
    const typedAgain = { userId: mine.userId, form: { current: form.current, password: form.password } };
    rememberUnconfirmed(typedAgain, true, 2000);
    expect(readUnconfirmed(2000), 'no knownWorks, no unrecorded').toEqual(typedAgain);
    expect(readUnconfirmed(1000 + OWN_PASSWORD_MEMORY_MS), 'equal values keep the first time, so it goes at minute 55').toBeNull();
    // The kept object itself, kept again: knownWorks carries over; unrecorded only when the error states it again (an
    // inherited one could bring back a mark that a resend had settled; Relief 02:46 P3 #2).
    rememberUnconfirmed({ ...works, unrecorded: true }, true, 3000);
    const kept = readUnconfirmed(3000)!;
    rememberUnconfirmed({ userId: kept.userId, form: kept.form }, true, 4000);
    expect(readUnconfirmed(4000), 'kept again without the mark: knownWorks only').toEqual(works);
    // Stated again on the same object, the mark keeps its first time (minute 0 of this test's clock: 3000), so it lapses
    // 55 minutes after it was first set, not after the re-keep (Relief 02:46 P3 #3).
    rememberUnconfirmed({ ...works, unrecorded: true }, true, 3000);
    const again = readUnconfirmed(3000)!;
    rememberUnconfirmed({ userId: again.userId, form: again.form, knownWorks: true, unrecorded: true }, true, 3000 + 50 * 60_000);
    expect(readUnconfirmed(3000 + 54 * 60_000), 'within the hour of the first mark').toEqual({ ...works, unrecorded: true });
    expect(readUnconfirmed(3000 + OWN_PASSWORD_MEMORY_MS), 'after it: the form, without unrecorded (Relief 01:35 P3 #2)').toEqual(works);
    expect(readUnconfirmed(4000 + 2 * OWN_PASSWORD_MEMORY_MS)).toEqual(works);
  });
  it('the unrecorded mark has its own clock: a new mark on equal boxes is not aged by the older form (Relief 02:09 P3 #2)', () => {
    // A too-many-tries form kept at 1000; 50 minutes later equal boxes (a new object) come back too-many-tries and
    // unrecorded. They keep the form's first time, but the mark starts at minute 50, so it is still there at minute 56.
    rememberUnconfirmed(works, true, 1000);
    const later = 1000 + 50 * 60_000;
    const again = { userId: mine.userId, form: { current: form.current, password: form.password }, knownWorks: true, unrecorded: true };
    rememberUnconfirmed(again, true, later);
    expect(readUnconfirmed(1000 + 56 * 60_000), 'the mark is 6 minutes old').toEqual(again);
    expect(readUnconfirmed(later + OWN_PASSWORD_MEMORY_MS), 'and lapses 55 minutes after it was set').toEqual({ userId: mine.userId, form: again.form, knownWorks: true });
    // The same object states its mark again at minute 60 (a later Save tested it, and its resend again answered
    // changed_not_recorded): the mark keeps its own time, minute 50, not the form's minute 0 (Relief 15:54 P3 #2).
    rememberUnconfirmed({ ...again }, true, later + 10 * 60_000);
    expect(readUnconfirmed(later + 54 * 60_000), 'restated: still its own 54 minutes, not the form\'s 104').toEqual(again);
    expect(readUnconfirmed(later + OWN_PASSWORD_MEMORY_MS), 'and it lapses at its own minute 55').toEqual({ userId: mine.userId, form: again.form, knownWorks: true });
  });
  it('a mark first stated by equal boxes typed anew counts from when THEY were kept, not from the older form (Relief 15:54 P3 #1)', () => {
    // A form kept at minute 0. At minute 40 equal boxes typed anew (a new object, so a new change, sent then) fail to
    // confirm and are kept without a mark; they inherit the form's minute 0. At minute 50 a Save tests that object and its
    // resend answers changed_not_recorded: the mark's hour runs from minute 40, when that change was sent.
    rememberUnconfirmed(works, true, 1000);
    const typedAnew = { userId: mine.userId, form: { current: form.current, password: form.password }, knownWorks: true };
    rememberUnconfirmed(typedAnew, true, 1000 + 40 * 60_000);
    rememberUnconfirmed({ ...typedAnew, unrecorded: true }, true, 1000 + 50 * 60_000);
    expect(readUnconfirmed(1000 + 56 * 60_000), 'past the form\'s minute 55, the mark stays: its change is 16 minutes old').toEqual({ ...typedAnew, unrecorded: true });
    expect(readUnconfirmed(1000 + 94 * 60_000), 'still within its own hour').toEqual({ ...typedAnew, unrecorded: true });
    expect(readUnconfirmed(1000 + 95 * 60_000), 'gone 55 minutes after those boxes were kept').toEqual(typedAnew);
  });
  it('a marked form in ANOTHER object starts its own mark clock, even with equal boxes and the kept form marked too (Relief 03:31 P3 #3, 12:15 P3 #5)', () => {
    // Only the same kept object stating its mark keeps the old clock; equal boxes typed anew are a new change. The values
    // are equal on purpose: comparing by value instead of by object would take the first form's clock and fail here.
    rememberUnconfirmed({ ...works, unrecorded: true }, true, 1000);
    const other = { userId: mine.userId, form: { current: form.current, password: form.password }, knownWorks: true, unrecorded: true };
    rememberUnconfirmed(other, true, 1000 + 50 * 60_000);
    expect(readUnconfirmed(1000 + 56 * 60_000), 'its own 6 minutes, not the first form\'s 56').toEqual(other);
  });
  it('a mark the same kept object states for the first time is dated from when the form was kept, not now (Relief 12:15 P3 #3)', () => {
    // A knownWorks form kept at 1000 without the mark; at minute 50 a Save tests that same object and its resend answers
    // changed_not_recorded. The change it may have left in Auth was sent when the form was kept, so the server's hour runs
    // from then: the mark lapses at the form's minute 55, while the knownWorks form itself stays.
    rememberUnconfirmed(works, true, 1000);
    const kept = readUnconfirmed(1000)!;
    rememberUnconfirmed({ userId: kept.userId, form: kept.form, knownWorks: true, unrecorded: true }, true, 1000 + 50 * 60_000);
    expect(readUnconfirmed(1000 + 54 * 60_000), 'marked within the form\'s first hour').toEqual({ ...works, unrecorded: true });
    expect(readUnconfirmed(1000 + OWN_PASSWORD_MEMORY_MS), 'gone 55 minutes after the form was kept, not after the mark').toEqual(works);
  });
  it('an expired reload marker naming one person goes when another person loads; a malformed one goes too (Relief 00:44 P3 #4)', () => {
    rememberUnconfirmed(mine, true, 1000);
    expect(readReloadMarker(1000 + OWN_PASSWORD_MEMORY_MS), 'expired for reading').toBeNull();
    expect(storage.items.size, 'but still stored').toBe(1);
    forgetOwnPasswordMemory('synthetic-teacher-b');
    expect(storage.items.size, 'gone once another person loads').toBe(0);
    forgetOwnPasswordMemory(mine.userId);
    storage.sessionStorage.setItem('c4.staffPasswordUnconfirmed', 'not json');
    forgetOwnPasswordMemory(mine.userId);
    expect(storage.items.size, 'a malformed marker goes').toBe(0);
    // The signed-in person's own marker stays, as before.
    rememberUnconfirmed(mine, true, Date.now());
    forgetOwnPasswordMemory(mine.userId);
    expect(storage.items.size).toBe(1);
  });
  it('the same form kept again after a Save that could not reach the server keeps its mark; a different form starts fresh', () => {
    rememberUnconfirmed(works, true, 1000);
    const later = 1000 + 2 * OWN_PASSWORD_MEMORY_MS;
    rememberUnconfirmed(mine, true, later); // "not confirmed" on the same form, without the mark
    expect(readUnconfirmed(later + OWN_PASSWORD_MEMORY_MS), 'still known to work').toEqual(works);
    const other = { userId: mine.userId, form: { current: 'garden-river-lamp', password: 'meadow-stone-kite' } };
    rememberUnconfirmed(other, true, later);
    expect(readUnconfirmed(later + OWN_PASSWORD_MEMORY_MS - 1), 'a plain form').toEqual(other);
    expect(readUnconfirmed(later + OWN_PASSWORD_MEMORY_MS), 'under the 55-minute rule').toBeNull();
  });
});
