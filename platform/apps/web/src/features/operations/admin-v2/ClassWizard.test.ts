import { dom, find, elementsIn, reactProps, settle, resetDom, removeDom, type PageElement } from '../payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterAll, afterEach, expect, it, vi } from 'vitest';
import { ClassWizard } from './ClassWizard';
import { classWizardEn as t } from '../../../i18n/class-wizard.en';
import { classWizardTh } from '../../../i18n/class-wizard.th';
import type { OpsData } from '../useOps';
import type { WizardDraft } from './classWizardModel';

const auth = vi.hoisted(() => ({ locale: 'en', roles: ['admin'], session: { user: { id: 'admin-synthetic' } } }));
vi.mock('../../auth/AuthProvider', () => ({ useAuth: () => auth }));
const create = vi.hoisted(() => ({ calls: [] as unknown[], result: { state: 'created', classId: 'class-new', sessionIds: ['s1'], count: 4, warnings: [] } as unknown }));
vi.mock('./classWizardCreate', async original => ({
  ...(await original<typeof import('./classWizardCreate')>()),
  createWizardClass: async (_rpc: unknown, args: unknown) => { create.calls.push(args); return create.result; },
}));
// The data hook is replaced by the real rules over fixed synthetic rows: one free teacher, a clear timetable, a known rate.
const seen = vi.hoisted(() => ({ drafts: [] as WizardDraft[] }));
vi.mock('./useClassWizardData', async () => {
  const model = await vi.importActual<typeof import('./classWizardModel')>('./classWizardModel');
  const courses = [{ id: 'course-a', org_id: 'org', name: 'Synthetic Python', kind: 'local', status: 'active', restrict_teachers: false, revision: 1 }];
  return {
    useClassWizardData: (_data: unknown, draft: WizardDraft) => {
      seen.drafts.push(draft);
      const meetings = model.wizardMeetings(draft.schedule);
      const course = courses.find(c => c.id === draft.courseId);
      return {
        loading: false, catalogFailed: false, catalogReady: true, retryCatalog: () => {}, retryTimetable: () => {}, timetableReady: true, timetableFailed: false,
        defaults: (today: string) => ({ draft: model.defaultWizardDraft(today, ['Synthetic Campus']), from: { campus: 'mostUsed', count: 'standard', teacher: 'free' }, pastRounds: 0 }),
        campuses: ['Synthetic Campus', 'Online'], activeBranches: ['Synthetic Campus'], courses, course, meetings,
        teachers: [{ id: 'teacher-a', name: 'Synthetic Teacher', busy: 0 }], rooms: [{ id: 'room-a', name: 'Room 1', busy: false }],
        clash: { state: 'clear', clashes: [] },
        pay: course ? { state: 'ready', count: meetings.length, total: 500 * meetings.length, lines: [{ each: 500, minutes: 90, count: meetings.length }], rateFrom: '2026-01-01' }
          : { state: 'noCourse', count: 0, total: null, lines: [], rateFrom: '' },
        problems: (step: WizardDraft['step']) => model.stepProblems(draft, step, { allowedTeachers: null, clashCount: 0, checked: true }),
      };
    },
  };
});

// The fake page has no querySelector; the wizard's focus-the-first-problem step only needs it to exist.
Object.assign(dom.FakeElement.prototype, { querySelector: () => null });
let root: Root | null = null;
let client: QueryClient | null = null;
afterEach(async () => {
  await act(async () => root?.unmount()); root = null; client?.clear(); client = null;
  resetDom(); create.calls = []; seen.drafts = []; auth.locale = 'en';
});
afterAll(async () => { await settle(); removeDom(); });
const data = { classes: [{ id: 'c0', branch: 'Synthetic Campus', status: 'active' }], rooms: [], sessions: [], class_operational_courses: [] } as unknown as OpsData;
const opened: [string, string | undefined][] = [];
async function mount(locale: 'en' | 'th' = 'en') {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  root = createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
  await act(async () => {
    root!.render(createElement(QueryClientProvider, { client: client! }, createElement(ClassWizard, {
      data, locale, headingId: 'wizard-head', onOpenClass: (id: string, hash?: string) => { opened.push([id, hash]); }, onCreated: () => {},
    })));
    await settle();
  });
}
const button = (text: string) => find(el => el.tagName === 'BUTTON' && el.textContent === text);
const radioIn = (text: string) => find(el => el.tagName === 'LABEL' && (el.textContent ?? '').includes(text))
  ?.childNodes.find(n => (n as PageElement).tagName === 'INPUT') as PageElement | undefined;
async function press(el: PageElement | null | undefined) { expect(el).toBeTruthy(); await act(async () => { reactProps(el!).onClick(); await settle(); }); }
async function pick(el: PageElement | null | undefined) { expect(el).toBeTruthy(); await act(async () => { reactProps(el!).onChange({ target: { checked: true } }); await settle(); }); }
const rail = () => elementsIn(dom.document.body).filter(el => el.tagName === 'LI' && el.getAttribute('data-state'));
const last = () => seen.drafts[seen.drafts.length - 1];

it('shows one connected 4-step rail, the current step marked, and never a drop-down for course or campus', async () => {
  await mount();
  expect(rail().map(li => li.getAttribute('data-state'))).toEqual(['now', 'next', 'next', 'next']);
  expect(rail()[0].getAttribute('aria-current')).toBe('step');
  expect(elementsIn(dom.document.body).filter(el => el.tagName === 'SELECT')).toHaveLength(0);
  expect(reactProps(radioIn('Synthetic Campus') ?? null).type).toBe('radio');
  expect(reactProps(radioIn('Synthetic Python') ?? null).type).toBe('radio');
  // Filled-in defaults: this campus, next Monday, weekly, 90 minutes.
  expect(last()).toMatchObject({ campus: 'Synthetic Campus', schedule: { mode: 'weekly', weekdays: [1], minutes: 90 } });
});

it('weekly class with the defaults: pick a course, then Next, Next, Next, Create; then one big Add pupils', async () => {
  opened.length = 0;
  await mount();
  await pick(radioIn('Synthetic Python'));
  expect(last().name).toContain('Synthetic Python');
  await press(button(t.next(t.steps[1].title)));
  expect(rail().map(li => li.getAttribute('data-state'))).toEqual(['done', 'now', 'next', 'next']);
  await press(button(t.next(t.steps[2].title)));
  expect(last().teacherId).toBe('teacher-a');
  await press(button(t.next(t.steps[3].title)));
  // Before Create: the plain summary, the clash check and the pay preview are all on screen.
  const text = dom.document.body.textContent ?? '';
  for (const words of [t.summary, t.clash.clear, t.pay.title, t.pay.total, 'Synthetic Teacher']) expect(text).toContain(words);
  await press(button(t.create));
  expect(create.calls).toHaveLength(1);
  expect(create.calls[0]).toMatchObject({ p_name: last().name, p_branch: 'Synthetic Campus' });
  expect(rail().every(li => li.getAttribute('data-state') === 'done')).toBe(true);
  await press(button(t.done.addPupils));
  expect(opened).toEqual([['class-new', '#accounts']]);
});

it('Next with nothing picked keeps the step and puts the problem next to its field', async () => {
  await mount();
  await press(button(t.next(t.steps[1].title)));
  expect(last().step).toBe(0);
  const course = radioIn('Synthetic Python');
  expect(course?.getAttribute('aria-invalid')).toBe('true');
  expect(dom.document.body.textContent).toContain(t.problem.pickCourse);
  expect(dom.document.body.textContent).toContain(t.stepFix(2));
  expect(dom.document.body.textContent).toContain(t.problem.nameMissing);
});

it('four schedule modes: one date, a weekly repeat, and an intensive of 2 meetings a day for 5 days', async () => {
  await mount();
  await pick(radioIn('Synthetic Python'));
  await press(button(t.next(t.steps[1].title)));
  for (const mode of ['weekly', 'oneDay', 'intensive', 'flexible'] as const) expect(radioIn(t.modes[mode].title)).toBeTruthy();
  await pick(radioIn(t.modes.intensive.title));
  expect(last().schedule).toMatchObject({ mode: 'intensive', weekdays: [1, 2, 3, 4, 5], count: 5 });
  const perDay = find(el => el.tagName === 'SELECT' && (el.getAttribute('id') ?? '').endsWith('-per-day'));
  await act(async () => { reactProps(perDay).onChange({ target: { value: '2' } }); await settle(); });
  expect(last().schedule.perDay).toBe(2);
  expect(dom.document.body.textContent).toContain(t.planCount(10));
  await pick(radioIn(t.modes.oneDay.title));
  expect(dom.document.body.textContent).toContain(t.planCount(1));
});

it('back to Weekly after trying Intensive and Flexible: the weekly day comes back, not the five intensive days', async () => {
  await mount();
  await pick(radioIn('Synthetic Python'));
  await press(button(t.next(t.steps[1].title)));
  await pick(radioIn(t.modes.intensive.title));
  await pick(radioIn(t.modes.flexible.title));
  await pick(radioIn(t.modes.weekly.title));
  expect(last().schedule).toMatchObject({ mode: 'weekly', weekdays: [1], count: 4 });
});

const byId = (tag: string, end: string) => find(el => el.tagName === tag && (el.getAttribute('id') ?? '').endsWith(end));
async function type(el: PageElement | null | undefined, value: string) { expect(el).toBeTruthy(); await act(async () => { reactProps(el!).onChange({ target: { value } }); await settle(); }); }

it('a typed count stays inside each mode and comes back with its own mode (gate 2dbc910e B)', async () => {
  await mount();
  await pick(radioIn('Synthetic Python'));
  await press(button(t.next(t.steps[1].title)));
  await type(byId('INPUT', '-count'), '40');
  expect(last().schedule.count).toBe(40);
  await pick(radioIn(t.modes.intensive.title));
  expect(last().schedule.count).toBe(30);
  await pick(radioIn(t.modes.flexible.title));
  expect(last().schedule.count).toBe(26);
  await pick(radioIn(t.modes.weekly.title));
  expect(last().schedule.count).toBe(40);
});

it('One day shows no days off, keeps them in the setup, and gives them back to Weekly (gate 2dbc910e C/D)', async () => {
  await mount();
  await pick(radioIn('Synthetic Python'));
  await press(button(t.next(t.steps[1].title)));
  await type(byId('INPUT', '-off'), '2026-12-28');
  await press(button(t.addDayOff));
  expect(last().schedule.skipDates).toEqual(['2026-12-28']);
  await pick(radioIn(t.modes.oneDay.title));
  expect(byId('INPUT', '-off')).toBeFalsy();
  expect(dom.document.body.textContent).not.toContain(t.daysOff);
  expect(last().schedule.skipDates).toEqual(['2026-12-28']);
  await pick(radioIn(t.modes.weekly.title));
  expect(byId('INPUT', '-off')).toBeTruthy();
  expect(last().schedule.skipDates).toEqual(['2026-12-28']);
});

it('speaks Thai on the Thai screen', async () => {
  auth.locale = 'th';
  await mount('th');
  const text = dom.document.body.textContent ?? '';
  expect(text).toContain(classWizardTh.title);
  expect(text).toContain(classWizardTh.steps[0].title);
  expect(text).not.toContain(t.title);
});
