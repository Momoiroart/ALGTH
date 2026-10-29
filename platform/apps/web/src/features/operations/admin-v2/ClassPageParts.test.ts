import { describe, expect, it } from 'vitest';
import { changedAccess, slotText, usualSlot } from './ClassPageParts';

// Saturday 31 Oct 2026, 10:30 in Bangkok (UTC+7), and the same slot a week later.
const meeting = (id: string, starts: string, minutes = 90, extra = {}) =>
  ({ id, starts_at: starts, ends_at: new Date(Date.parse(starts) + minutes * 60_000).toISOString(), status: 'scheduled', ...extra });

describe('usualSlot (a4-classpage)', () => {
  it('reads the Bangkok weekday and time and picks the most used room', () => {
    const slot = usualSlot([
      meeting('a', '2026-10-31T03:30:00Z', 90, { room_id: 'pk3' }),
      meeting('b', '2026-11-07T03:30:00Z', 90, { room_id: 'pk3' }),
      meeting('c', '2026-11-14T03:30:00Z', 90, { room_id: 'pk1' }),
    ]);
    expect(slot).toMatchObject({ day: 6, start: '10:30', minutes: 90, room_id: 'pk3' });
    expect(slotText(slot!, [{ id: 'pk3', name: 'PK3' }], 'en')).toBe('Sat 10:30 · PK3');
  });
  it('takes the most common slot and skips cancelled meetings and impossible lengths', () => {
    const slot = usualSlot([
      meeting('a', '2026-10-31T03:30:00Z'),
      meeting('b', '2026-11-02T11:00:00Z', 60),
      meeting('c', '2026-11-09T11:00:00Z', 60),
      meeting('d', '2026-11-16T11:00:00Z', 60, { status: 'cancelled' }),
      meeting('e', '2026-11-16T11:00:00Z', 600),
      meeting('f', '2026-11-16T11:00:00Z', 600),
      meeting('g', '2026-11-16T11:00:00Z', 600),
    ]);
    expect(slot).toMatchObject({ day: 1, start: '18:00', minutes: 60 });
    expect(slot).not.toHaveProperty('room_id');
  });
  it('is null without a usable meeting', () => {
    expect(usualSlot([])).toBeNull();
    expect(usualSlot([meeting('a', '2026-10-31T03:30:00Z', 90, { status: 'cancelled' })])).toBeNull();
  });
});

describe('changedAccess', () => {
  it('lists only lessons whose chosen state differs from the saved one (no row means locked)', () => {
    const saved = (id: string) => (id === 'l1' ? 'open' : 'locked') as 'open' | 'locked';
    expect(changedAccess(new Map([['l1', 'open'], ['l2', 'locked'], ['l3', 'hidden'], ['l4', 'open']]), saved)).toEqual(['l3', 'l4']);
  });
});
