import { dom, elementsIn, find, reactProps, removeDom, resetDom, settle, type PageElement } from '../operations/payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { FamilyCalendar } from '../family/FamilyCalendar';
import { StudentSchedule } from './StudentSchedule';

// Using the Week / Month switch, the week's Previous, Next and Today, and opening a class (Owner 5-6 Oct), on the
// staff tests' synthetic page: it proves the state and the handlers, not a browser's layout or focus. Synthetic values
// only. "Now" is Wednesday 7 October 2026, 10:00 in Bangkok.
const state = vi.hoisted(() => ({ keys: [] as unknown[][], sessions: [] as Record<string, unknown>[] }));
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en', session: { user: { id: 'viewer' } } }) }));
vi.mock('../../lib/backend-client', () => ({ getSupabaseClient: async () => ({}) }));
vi.mock('@tanstack/react-query', async original => ({ ...await original<typeof import('@tanstack/react-query')>(),
  useQuery: (options: { queryKey: unknown[] }) => { state.keys.push(options.queryKey);
    // My schedule's class list: one class, read with its branch.
    if (options.queryKey[0] === 'student-schedule-classes') return { data: [{ id: 'c1', name: 'Demo Class A', branch: 'Samyan' }], isPending: false, isLoading: false, isError: false, refetch: () => undefined };
    return { data: { sessions: state.sessions, rooms: [{ id: 'room-sy', name: 'SY1', branch: 'Samyan' }] }, isPending: false, isLoading: false, isError: false, refetch: () => undefined }; } }));

let root: Root | undefined;
beforeAll(() => { vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-10-07T03:00:00Z') }); });
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; resetDom(); state.keys = []; });
afterAll(() => { vi.useRealTimers(); removeDom(); });

const text = (element: PageElement | null): string => element ? element.childNodes.map(child => child.nodeType === 3 ? child.nodeValue ?? '' : text(child as PageElement)).join('') : '';
const button = (name: string) => find(element => element.tagName === 'BUTTON' && (text(element) === name || reactProps(element)['aria-label'] === name));
const press = (name: string) => act(async () => { reactProps(button(name)).onClick(); await settle(); });
const pressed = () => ['Week', 'Month'].map(name => reactProps(button(name))['aria-pressed']);
const shown = () => text(find(element => element.tagName === 'STRONG' && reactProps(element)['aria-live'] === 'polite'));
// The mount node itself is no React element: only elements that carry React's props are asked.
const has = (className: string) => elementsIn(dom.document.body).some(element => Object.keys(element).some(key => key.startsWith('__reactProps$')) && String(reactProps(element).className ?? '').split(' ').includes(className));
async function mount(defaultView?: 'week' | 'month', page: 'parent' | 'learner' = 'parent') {
  const node = dom.document.createElement('div'); dom.document.body.appendChild(node); root = createRoot(node as unknown as HTMLElement);
  await act(async () => { root!.render(page === 'learner' ? createElement(StudentSchedule) : createElement(FamilyCalendar, { classIds: ['c1'], className: () => 'Demo Class A', defaultView })); await settle(); });
}

it('switches between Month and Week, keeps the place, and reads each view’s own rows', async () => {
  state.sessions = [];
  await mount();
  expect([pressed(), has('fam-calendar-grid'), shown()]).toEqual([[false, true], true, 'October 2026']);
  expect(state.keys.at(-1)).toHaveLength(4);
  await press('Week');
  expect([pressed(), has('fam-calendar-grid'), shown()]).toEqual([[true, false], false, '4 Oct – 10 Oct 2026']);
  expect(state.keys.at(-1)).toEqual(['family-calendar', 'viewer', 'c1', '2026-10-02T17:00:00.000Z', 'week']);
  // Pressing the view already shown changes nothing.
  await press('Week');
  expect([pressed(), shown()]).toEqual([[true, false], '4 Oct – 10 Oct 2026']);
  await press('Next week');
  expect(shown()).toBe('11 Oct – 17 Oct 2026');
  expect(state.keys.at(-1)).toEqual(['family-calendar', 'viewer', 'c1', '2026-10-09T17:00:00.000Z', 'week']);
  for (let step = 0; step < 3; step++) await press('Next week');
  expect(shown()).toBe('1 Nov – 7 Nov 2026');
  await press('Previous week'); await press('Next week');
  expect(shown()).toBe('1 Nov – 7 Nov 2026');
  // Month opens on the week's month; back to Week, the week is the one that was left (not the month's first week).
  await press('Next week');
  expect(shown()).toBe('8 Nov – 14 Nov 2026');
  await press('Month');
  expect([pressed(), has('fam-calendar-grid'), shown()]).toEqual([[false, true], true, 'November 2026']);
  await press('Week');
  expect(shown()).toBe('8 Nov – 14 Nov 2026');
  // From another month, Week opens on that month's first day (Tuesday 1 December 2026).
  await press('Month'); await press('Next month'); await press('Week');
  expect(shown()).toBe('29 Nov – 5 Dec 2026');
  await press('Today');
  expect(shown()).toBe('4 Oct – 10 Oct 2026');
  // From this month, Week opens on today's week.
  await press('Month'); await press('Week');
  expect(shown()).toBe('4 Oct – 10 Oct 2026');
});

it('a block and its list item open the same details, with the cancellation and its category', async () => {
  state.sessions = [{ id: 's-wed-x', class_id: 'c1', starts_at: '2026-10-07T17:00:00+07:00', ends_at: '2026-10-07T18:30:00+07:00', status: 'cancelled', kind: 'weekly', cancel_category: 'holiday', room_id: 'room-sy' }];
  await mount('week');
  const dialog = find(element => element.tagName === 'DIALOG')!;
  const opened = elementsIn(dom.document.body).filter(element => element.tagName === 'BUTTON' && reactProps(element)['data-calendar-block']);
  expect(opened.map(element => [reactProps(element).className ?? 'list', reactProps(element)['data-branch'], reactProps(element)['data-cancelled']])).toEqual([['sched-block', 'samyan', true], ['list', 'samyan', true]]);
  expect(dialog.showCalls).toBe(0);
  for (const [index, element] of opened.entries()) {
    await act(async () => { reactProps(element).onClick(); await settle(); });
    expect(dialog.showCalls).toBe(index + 1);
    // The date's punctuation is the runtime's (en-GB); every other word is pinned.
    expect(text(dialog)).toMatch(/^Demo Class AWhenWednesday,? 7 October(?: at|,)? 17:00Length90 minutesRoomSY1TypeWeekly classStatusCancelledReasonHoliday or school closed$/);
    await press('Close');
    expect(text(dialog)).toBe('');
  }
});

// Relief's review of aa926678: the learner's words in the details, no staff cancel reason for learners, and a class in
// progress said as such.
const cancelledRow = { id: 's-wed-x', class_id: 'c1', starts_at: '2026-10-07T17:00:00+07:00', ends_at: '2026-10-07T18:30:00+07:00', status: 'cancelled', kind: 'weekly', cancel_category: 'holiday', room_id: 'room-sy' };
async function openFirst() {
  const dialog = find(element => element.tagName === 'DIALOG')!;
  const first = elementsIn(dom.document.body).find(element => element.tagName === 'BUTTON' && reactProps(element)['data-calendar-block'])!;
  await act(async () => { reactProps(first).onClick(); await settle(); });
  return text(dialog);
}

it('on My schedule the details are in the learner’s words, without the staff’s cancel reason', async () => {
  // Even were a row to carry a category, the learner's page does not print it.
  state.sessions = [cancelledRow];
  await mount(undefined, 'learner');
  expect(pressed()).toEqual([true, false]);
  expect(await openFirst()).toMatch(/^Demo Class AWhenWednesday,? 7 October(?: at|,)? 17:00How long90 minutesRoomSY1TypeWeekly classStatusCancelled$/);
});

it('a class in progress reads “Happening now” in the details', async () => {
  state.sessions = [{ ...cancelledRow, id: 's-now', status: 'scheduled', cancel_category: null, starts_at: '2026-10-07T09:30:00+07:00', ends_at: '2026-10-07T11:00:00+07:00' }];
  await mount('week');
  expect(await openFirst()).toMatch(/StatusHappening now$/);
});
