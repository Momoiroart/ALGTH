import { describe, expect, it } from 'vitest';
import { setupBookingPlan } from './chosenDateBooking';

const meeting = { day: '2026-10-24', time: '08:30', minutes: 120, teacher: 't-a', room: 'ek3' };
const state = (meetings: unknown[], classId = 'class-1') => ({ setupPlan: { classId, meetings } });

describe('setup booking plan', () => {
  it('turns a matching plan into booking drafts with known fields only', () => {
    expect(setupBookingPlan(state([{ ...meeting, extra: 1 }, { ...meeting, day: '2026-10-31', room: '' }]), 'class-1', ['t-a'], ['ek3']))
      .toEqual([meeting, { ...meeting, day: '2026-10-31', room: '' }]);
  });
  it.each([
    ['another class', state([meeting], 'class-2')],
    ['no state', null],
    ['empty', state([])],
    ['too many', state(Array.from({ length: 61 }, (_, i) => ({ ...meeting, day: `2027-01-${String(i % 28 + 1).padStart(2, '0')}` })))],
    ['duplicate day', state([meeting, meeting])],
    ['bad time', state([{ ...meeting, time: '25:00' }])],
    ['short meeting', state([{ ...meeting, minutes: 10 }])],
    ['unknown teacher', state([{ ...meeting, teacher: 't-b' }])],
    ['inactive room', state([{ ...meeting, room: 'gone' }])],
  ])('rejects %s', (_label, value) => {
    expect(setupBookingPlan(value, 'class-1', ['t-a'], ['ek3'])).toBeNull();
  });
});
