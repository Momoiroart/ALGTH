import { dom, find, elementsIn, reactProps, settle, resetDom, removeDom, type PageElement } from '../payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterAll, afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ClassWizard } from './ClassWizard';
import { classWizardEn as t } from '../../../i18n/class-wizard.en';
import { classWizardTh } from '../../../i18n/class-wizard.th';
import type { OpsData } from '../useOps';
import { defaultWizardDraft, type WizardDraft } from './classWizardModel';

const auth = vi.hoisted(() => ({ locale: 'en', roles: ['admin'], session: { user: { id: 'admin-synthetic' } } }));
vi.mock('../../auth/AuthProvider', () => ({ useAuth: () => auth }));
const create = vi.hoisted(() => ({ calls: [] as unknown[], result: { state: 'created', classId: 'class-new', sessionIds: ['s1'], count: 4, warnings: [] } as unknown }));
vi.mock('./classWizardCreate', async original => ({
  ...(await original<typeof import('./classWizardCreate')>()),
  createWizardClass: async (_rpc: unknown, args: unknown) => { create.calls.push(args); return create.result; },
}));
// The data hook is replaced by the real rules over fixed synthetic rows: one free teacher, a clear timetable, a known rate.
const seen = vi.hoisted(() => ({ drafts: [] as WizardDraft[] }));
// Per test: the teachers on offer, and a clash that shows up only on Pay & confirm (another admin booked meanwhile).
const fixture = vi.hoisted(() => ({
  teachers: [] as { id: string; name: string; busy: number | null; admin?: true }[],
  clashOnConfirm: false,
  // P4·C: a lesson course with no course behind it (no pay or teachers yet) also shows on step 1.
  notReady: false,
  // P4·C review 6: a school with no campus on record yet.
  noCampus: false,
}));
vi.mock('./useClassWizardData', async () => {
  const model = await vi.importActual<typeof import('./classWizardModel')>('./classWizardModel');
  const courses = [{ id: 'course-a', org_id: 'org', name: 'Synthetic Python', kind: 'local', status: 'active', restrict_teachers: false, revision: 1 }];
  return {
    useClassWizardData: (_data: unknown, draft: WizardDraft) => {
      seen.drafts.push(draft);
      const meetings = model.wizardMeetings(draft.schedule);
      const course = courses.find(c => c.id === draft.courseId);
      // P4·C step 1 cards are lesson courses; the sold course (pay, teachers) sits behind each one.
      const lessonCourses = [{ id: 'lesson-a', slug: 'hkico-python', title: 'Synthetic Python', lessonCount: 12, sold: courses[0],
        rate: { amount: 500, per_minutes: 90 }, teacherCount: 2 },
        ...(fixture.notReady ? [{ id: 'lesson-b', slug: 'robotics', title: 'Synthetic Robotics', lessonCount: 3, sold: undefined, rate: undefined, teacherCount: 0 }] : [])];
      const lessonCourse = lessonCourses.find(c => !!course && c.sold?.id === course.id);
      const clashes = fixture.clashOnConfirm && draft.step === 3 && meetings.length
        ? [{ day: meetings[0].day, time: meetings[0].time, teacher: true, room: false }] : [];
      return {
        loading: false, catalogFailed: false, catalogReady: true, retryCatalog: () => {}, retryTimetable: () => {}, timetableReady: true, timetableFailed: false,
        defaults: (today: string) => ({ draft: model.defaultWizardDraft(today, fixture.noCampus ? [] : ['Synthetic Campus']), from: { campus: fixture.noCampus ? 'none' : 'mostUsed', count: 'standard', teacher: 'free' }, pastRounds: 0 }),
        campuses: fixture.noCampus ? [] : ['Synthetic Campus', 'Online'], activeBranches: fixture.noCampus ? [] : ['Synthetic Campus'], courses, course, lessonCourses, lessonCourse, meetings,
        teachers: fixture.teachers, rooms: [{ id: 'room-a', name: 'Room 1', busy: false }],
        clash: { state: clashes.length ? 'clash' : 'clear', clashes },
        pay: course ? { state: 'ready', count: meetings.length, total: 500 * meetings.length, lines: [{ each: 500, minutes: 90, count: meetings.length }], rateFrom: '2026-01-01' }
          : { state: 'noCourse', count: 0, total: null, lines: [], rateFrom: '' },
        problems: (step: WizardDraft['step']) => model.stepProblems(draft, step, { allowedTeachers: null, clashCount: clashes.length, checked: true }),
      };
    },
  };
});

// The fake page has no querySelector; the wizard's focus-the-first-problem step only needs it to exist.
Object.assign(dom.FakeElement.prototype, { querySelector: () => null });
let root: Root | null = null;
let client: QueryClient | null = null;
// The fake window has no storage; tests that keep or bring back a setup get an in-memory one.
const kept = new Map<string, string>();
const memoryStorage = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, String(v)); }, removeItem: (k: string) => { kept.delete(k); } };
const win = () => (globalThis as unknown as { window: Record<string, unknown> }).window;
beforeEach(() => { fixture.teachers = [{ id: 'teacher-a', name: 'Synthetic Teacher', busy: 0 }]; fixture.clashOnConfirm = false; fixture.notReady = false; fixture.noCampus = false; });
afterEach(async () => {
  await act(async () => root?.unmount()); root = null; client?.clear(); client = null;
  resetDom(); create.calls = []; seen.drafts = []; auth.locale = 'en';
  kept.clear(); Reflect.deleteProperty(win(), 'localStorage'); vi.useRealTimers();
});
afterAll(async () => { await settle(); removeDom(); });
const data = { classes: [{ id: 'c0', branch: 'Synthetic Campus', status: 'active' }], rooms: [], sessions: [], class_operational_courses: [] } as unknown as OpsData;
const opened: [string, string | undefined][] = [];
let shownLocale: 'en' | 'th' = 'en';
async function show(active: boolean) {
  await act(async () => {
    root!.render(createElement(QueryClientProvider, { client: client! }, createElement(ClassWizard, {
      data, locale: shownLocale, headingId: 'wizard-head', active, onOpenClass: (id: string, hash?: string) => { opened.push([id, hash]); }, onCreated: () => {},
    })));
    await settle();
  });
}
async function mount(locale: 'en' | 'th' = 'en') {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  root = createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
  shownLocale = locale;
  await show(true);
}
/** Only the clock's date moves; timers stay real so the page can settle. */
function clockAt(iso: string) { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(iso)); }
const button = (text: string) => find(el => el.tagName === 'BUTTON' && el.textContent === text);
const radioIn = (text: string) => find(el => el.tagName === 'LABEL' && (el.textContent ?? '').includes(text))
  ?.childNodes.find(n => (n as PageElement).tagName === 'INPUT') as PageElement | undefined;
async function press(el: PageElement | null | undefined) { expect(el).toBeTruthy(); await act(async () => { reactProps(el!).onClick(); await settle(); }); }
// The kit's choices read event.currentTarget (a real change event has both).
async function pick(el: PageElement | null | undefined) { expect(el).toBeTruthy(); await act(async () => { reactProps(el!).onChange({ target: { checked: true }, currentTarget: { checked: true } }); await settle(); }); }
const rail = () => elementsIn(dom.document.body).filter(el => el.tagName === 'LI' && el.getAttribute('data-state'));
/** A kit chip by its group name and value (meetings a day, length...). */
const chip = (group: string, value: string) => find(el => el.tagName === 'INPUT' && String(reactProps(el).name ?? '').endsWith(`-${group}`) && reactProps(el).value === value);
/** The kit DateField's shown box (data-pick) and the browser date input behind it, in page order: the first day, then the day off. */
// React sets name, value and type as properties; the synthetic page keeps them in the props, so read them there.
const dateBoxes = () => elementsIn(dom.document.body).filter(el => el.tagName === 'INPUT' && reactProps(el)['data-pick'] !== undefined);
const datePickers = () => elementsIn(dom.document.body).filter(el => el.tagName === 'INPUT' && reactProps(el).type === 'date');
const last = () => seen.drafts[seen.drafts.length - 1];

it('shows one connected 4-step rail, the current step marked, and never a drop-down for course or campus', async () => {
  await mount();
  expect(rail().map(li => li.getAttribute('data-state'))).toEqual(['now', 'ahead', 'ahead', 'ahead']);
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
  expect(rail().map(li => li.getAttribute('data-state'))).toEqual(['done', 'now', 'ahead', 'ahead']);
  await press(button(t.next(t.steps[2].title)));
  expect(last().teacherId).toBe('teacher-a');
  await press(button(t.next(t.steps[3].title)));
  // Before Create: the plain summary, the clash check and the pay preview are all on screen.
  const text = dom.document.body.textContent ?? '';
  for (const words of [t.summary, t.clash.clear, t.pay.title, t.pay.total, 'Synthetic Teacher']) expect(text).toContain(words);
  // The rate date says its year, as one unbroken piece (P4 round 2 fix 7; gate b8e9dcd0 code 10).
  expect(text).toContain(t.pay.rateFrom('1 Jan 2026'));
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
  // Meetings a day are chips, never a drop-down (P4 finish: kit ChoiceGroup).
  await pick(chip('perday', '2'));
  expect(last().schedule.perDay).toBe(2);
  expect(dom.document.body.textContent).toContain(t.planCount(10));
  await pick(radioIn(t.modes.oneDay.title));
  expect(dom.document.body.textContent).toContain(t.planCount(1));
});

it('the schedule step names its plan in the footer, and a plan past midnight shows its problem before Next (P4 critique A)', async () => {
  await mount();
  await pick(radioIn('Synthetic Python'));
  await press(button(t.next(t.steps[1].title)));
  const plan = last();
  const text = () => dom.document.body.textContent ?? '';
  // Weekly default: 4 meetings; the footer says so on laptops and up (CSS shows .cw-ready-plan), and keeps the short
  // words for phones (.cw-ready-short) so the phone footer does not grow.
  const span = (cls: string) => find(el => el.tagName === 'SPAN' && reactProps(el).className === cls);
  expect(span('cw-ready-plan')?.textContent).toMatch(/^All set: 4 meetings from /);
  expect(span('cw-ready-short')?.textContent).toBe(t.stepReady);
  await pick(radioIn(t.modes.intensive.title));
  await pick(chip('perday', '2'));
  await type(byId('SELECT', '-time'), '22:00');
  expect(last().schedule).toMatchObject({ mode: 'intensive', perDay: 2, time: '22:00' });
  // Nothing pressed yet: the reason, the marked time box and the footer count are already there.
  expect(last().step).toBe(1);
  expect(text()).toContain(t.scheduleLate);
  expect(text()).toContain(t.stepFix(1));
  expect(byId('SELECT', '-time')?.getAttribute('aria-invalid')).toBe('true');
  expect(plan.step).toBe(1);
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

// The kit P4-j fields make their own ids; the wizard names them ("…-time", "…-count"), so a box is found by either.
const byId = (tag: string, end: string) => find(el => el.tagName === tag
  && ((el.getAttribute('id') ?? '').endsWith(end) || String(reactProps(el).name ?? '').endsWith(end)));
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
  expect(datePickers()).toHaveLength(2);
  await type(datePickers()[1], '2026-12-28');
  await press(button(t.addDayOff));
  expect(last().schedule.skipDates).toEqual(['2026-12-28']);
  await pick(radioIn(t.modes.oneDay.title));
  expect(dateBoxes()).toHaveLength(1);
  expect(dom.document.body.textContent).not.toContain(t.daysOff);
  expect(last().schedule.skipDates).toEqual(['2026-12-28']);
  await pick(radioIn(t.modes.weekly.title));
  expect(dateBoxes()).toHaveLength(2);
  expect(last().schedule.skipDates).toEqual(['2026-12-28']);
});

it('more than 60 meetings says the 60-meeting limit, not "no meetings" (gate 2dbc910e A)', async () => {
  await mount();
  await pick(radioIn('Synthetic Python'));
  await press(button(t.next(t.steps[1].title)));
  await pick(radioIn(t.modes.intensive.title));
  await pick(chip('perday', '4'));
  await type(byId('INPUT', '-count'), '16');
  expect(dom.document.body.textContent).toContain(t.scheduleCap);
  await press(button(t.next(t.steps[2].title)));
  expect(last().step).toBe(1);
  expect(byId('INPUT', '-count')?.getAttribute('aria-invalid')).toBe('true');
});

it('a first day nobody chose that has passed moves to today when the wizard opens again (gate 2dbc910e E)', async () => {
  clockAt('2026-11-10T03:00:00Z');
  await mount();
  expect(last().schedule.startDate).toBe('2026-11-16');
  await show(false);
  vi.setSystemTime(new Date('2026-11-18T03:00:00Z'));
  await show(true);
  expect(last().schedule.startDate).toBe('2026-11-18');
});

const savedSetup = (startDate: string): WizardDraft => ({ ...defaultWizardDraft('2026-01-01', ['Synthetic Campus']), step: 1, courseId: 'course-a', name: 'Synthetic Python · Mon 10:00',
  teacherId: 'teacher-a', schedule: { ...defaultWizardDraft('2026-01-01', []).schedule, startDate } });
it('a setup brought back keeps its own passed first day and flags it, never moves it (gate b8e9dcd0 code 2, P4 fix 7)', async () => {
  clockAt('2026-11-10T03:00:00Z');
  win().localStorage = memoryStorage;
  kept.set('class-wizard-draft:admin-synthetic', JSON.stringify({ v: 1, savedAt: Date.now(), draft: savedSetup('2026-11-02') }));
  await mount();
  expect(dom.document.body.textContent).toContain(t.restored);
  expect(last()).toMatchObject({ step: 1, schedule: { startDate: '2026-11-02' } });
  expect(button(t.saved)).toBeTruthy();
  await press(button(t.next(t.steps[2].title)));
  expect(last().step).toBe(1);
  expect(last().schedule.startDate).toBe('2026-11-02');
  expect(dom.document.body.textContent).toContain(t.pastDate);
});

it('a meeting today at a time that has passed is flagged (gate b8e9dcd0 code 2)', async () => {
  clockAt('2026-11-16T05:00:00Z'); // Monday 12:00 in Bangkok
  await mount();
  await pick(radioIn('Synthetic Python'));
  await press(button(t.next(t.steps[1].title)));
  await pick(radioIn(t.modes.oneDay.title));
  await type(datePickers()[0], '2026-11-16');
  await press(button(t.next(t.steps[2].title)));
  expect(last().step).toBe(1);
  expect(dom.document.body.textContent).toContain(t.pastTime);
  // The red outline sits on the time that passed, not on the first day (gate 5755dbf1 L3).
  expect(byId('SELECT', '-time')?.getAttribute('aria-invalid')).toBe('true');
  expect(dateBoxes()[0]?.getAttribute('aria-invalid')).not.toBe('true');
  await type(byId('SELECT', '-time'), '15:00');
  await press(button(t.next(t.steps[2].title)));
  expect(last().step).toBe(2);
});

it('Next reads the clock when pressed: a time that passed while the page stayed open is flagged (gate 5755dbf1 L1)', async () => {
  clockAt('2026-11-16T02:00:00Z'); // Monday 09:00 in Bangkok
  await mount();
  await pick(radioIn('Synthetic Python'));
  await press(button(t.next(t.steps[1].title)));
  await pick(radioIn(t.modes.oneDay.title));
  await type(datePickers()[0], '2026-11-16');
  expect(last().schedule).toMatchObject({ startDate: '2026-11-16', time: '10:00' });
  vi.setSystemTime(new Date('2026-11-16T03:30:00Z')); // 10:30 in Bangkok, no new render
  await press(button(t.next(t.steps[2].title)));
  expect(last().step).toBe(1);
  expect(dom.document.body.textContent).toContain(t.pastTime);
});

it('when only an admin-teacher is free, it says so and leaves the pick to the admin (gate b8e9dcd0 code 3)', async () => {
  fixture.teachers = [{ id: 't-admin', name: 'Synthetic Admin Teacher', busy: 0, admin: true }, { id: 't-busy', name: 'Synthetic Busy Teacher', busy: 2 }];
  await mount();
  await pick(radioIn('Synthetic Python'));
  await press(button(t.next(t.steps[1].title)));
  await press(button(t.next(t.steps[2].title)));
  expect(last().teacherId).toBe('');
  expect(dom.document.body.textContent).toContain(t.from.teacher.adminFree);
  expect(dom.document.body.textContent).not.toContain(t.from.teacher.noneFree);
  await pick(radioIn('Synthetic Admin Teacher'));
  expect(last().teacherId).toBe('t-admin');
  expect(dom.document.body.textContent).toContain(t.teacherHelp);
});

it('Create with a clash says why and offers the way back to the teacher (gate 2dbc910e M)', async () => {
  fixture.clashOnConfirm = true;
  await mount();
  await pick(radioIn('Synthetic Python'));
  await press(button(t.next(t.steps[1].title)));
  await press(button(t.next(t.steps[2].title)));
  await press(button(t.next(t.steps[3].title)));
  await press(button(t.create));
  expect(create.calls).toHaveLength(0);
  expect(dom.document.body.textContent).toContain(t.problem.teacherClash);
  const back = find(el => el.tagName === 'BUTTON' && (el.textContent ?? '').includes(t.clash.changeTeacher));
  expect(back?.getAttribute('data-problem-focus')).toBe('true');
  await press(back);
  expect(last().step).toBe(2);
});

it('Save for later keeps the setup and says Saved until something changes (gate b8e9dcd0 V3)', async () => {
  win().localStorage = memoryStorage;
  await mount();
  await pick(radioIn('Synthetic Python'));
  await press(button(t.save));
  expect(button(t.saved)).toBeTruthy();
  expect(dom.document.body.textContent).toContain(t.savedNote);
  expect(JSON.parse(kept.get('class-wizard-draft:admin-synthetic') ?? '{}').draft).toMatchObject({ courseId: 'course-a' });
  await press(button(t.next(t.steps[1].title)));
  expect(button(t.save)).toBeTruthy();
});

it('Save for later never says Saved when this computer could not keep it (gate 5755dbf1 L4)', async () => {
  await mount(); // no storage in this window
  await pick(radioIn('Synthetic Python'));
  await press(button(t.save));
  expect(button(t.saved)).toBeFalsy();
  expect(button(t.save)).toBeTruthy();
  expect(dom.document.body.textContent).toContain(t.saveFailed);
  expect(dom.document.body.textContent).not.toContain(t.savedNote);
});

it('says Thai dates the Thai way, with the Buddhist year and the Western year beside it (gate b8e9dcd0 V4)', async () => {
  clockAt('2026-11-10T03:00:00Z');
  auth.locale = 'th';
  await mount('th');
  await pick(radioIn('Synthetic Python'));
  await press(button(classWizardTh.next(classWizardTh.steps[1].title)));
  const text = dom.document.body.textContent ?? '';
  expect(text).toContain('2569');
  expect(text).toContain('(ค.ศ. 2026)');
  // The step name in Next is one piece, so a narrow Thai button never breaks inside it (round 4 F-b).
  const nextStep = find(el => el.tagName === 'SPAN' && el.getAttribute('class') === 'cw-next-step');
  expect(nextStep?.textContent).toBe(classWizardTh.steps[2].title);
  // The date box itself shows the Thai date, never the browser's mm/dd/yyyy; times say "น." (gate 5755dbf1 L6).
  const startShown = String(reactProps(dateBoxes()[0]).value ?? '');
  expect(startShown).toContain('พ.ย.');
  expect(startShown).toContain('2569');
  expect(byId('SELECT', '-time')?.textContent).toContain('10:00 น.');
  const plan = find(el => el.tagName === 'TABLE' && el.getAttribute('class') === 'kit-wz-meet-table');
  expect(plan?.textContent).toContain('10:00 น.');
  // A long Thai name may break only at its marked word gap: "ค่าสอน | และยืนยัน", each piece whole (teacher-th-375 round 4).
  await press(button(classWizardTh.next(classWizardTh.steps[2].title)));
  const pieces = elementsIn(dom.document.body).filter(el => el.tagName === 'SPAN' && el.getAttribute('class') === 'cw-next-piece').map(el => el.textContent);
  expect(pieces).toEqual(['ค่าสอน', 'และยืนยัน']);
});

it('speaks Thai on the Thai screen', async () => {
  auth.locale = 'th';
  await mount('th');
  const text = dom.document.body.textContent ?? '';
  expect(text).toContain(classWizardTh.title);
  expect(text).toContain(classWizardTh.steps[0].title);
  expect(text).not.toContain(t.title);
});

it('P4·C step 1: one CourseCard per lesson course; one with no pay or teachers cannot be picked and holds its Set up button', async () => {
  fixture.notReady = true;
  await mount();
  const labelOf = (text: string) => find(el => el.tagName === 'LABEL' && (el.textContent ?? '').includes(text));
  expect(reactProps(radioIn('Synthetic Robotics') ?? null).disabled).toBe(true);
  expect(labelOf('Synthetic Robotics')!.textContent).toContain(t.courseNotReady);
  expect(find(el => el.tagName === 'A' && el.textContent === t.courseSetUp)?.getAttribute('href')).toBe('/admin/courses#lesson-setup');
  // The ready card shows its lesson count, pay and teachers, and picks the sold course behind it.
  expect(labelOf('Synthetic Python')!.textContent).toContain(t.courseLessons(12));
  expect(labelOf('Synthetic Python')!.textContent).toContain('500');
  await pick(radioIn('Synthetic Python'));
  expect(last().courseId).toBe('course-a');
});

// P4·C review 6 (Relief 10:52): 'We filled in the usual answers' showed on step 1 with no campus picked. Step 1 holds
// only the campus and the course, so the line shows only when the campus was filled in for the admin.
it('step 1 says it filled in the usual answers only when it filled in the campus', async () => {
  await mount();
  expect(dom.document.body.textContent).toContain(t.from.changeAny);
  await act(async () => root?.unmount()); root = null;
  // No campus on record: no classes to take one from, and none offered.
  fixture.noCampus = true;
  const classes = data.classes; (data as { classes: unknown[] }).classes = [];
  try {
    await mount();
    expect(last().campus).toBe('');
    expect(dom.document.body.textContent).not.toContain(t.from.changeAny);
  } finally { (data as { classes: unknown[] }).classes = classes; }
});
