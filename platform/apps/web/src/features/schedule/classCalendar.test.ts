import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { familyEn } from '../../i18n/family.en';
import { familyTh } from '../../i18n/family.th';
import { studentEn } from '../../i18n/student.en';
import { studentTh } from '../../i18n/student.th';
import { en } from '../../i18n/en';
import { th } from '../../i18n/th';
import { denseCalendarEn } from '../../i18n/denseCalendar.en';
import { denseCalendarTh } from '../../i18n/denseCalendar.th';
import { weekCalendarEn } from '../../i18n/week-calendar.en';
import { weekCalendarTh } from '../../i18n/week-calendar.th';
import { FamilyCalendar } from '../family/FamilyCalendar';
import { contrast } from '../shell/themeColors';
import type { ClassCalendarCopy } from './copy';
import { scheduleClasses, StudentSchedule } from './StudentSchedule';

// The parent's class calendar and the learner's My schedule (Owner 5-6 Oct): the staff Week's look on both, black for a
// cancelled class, nothing of the staff's controls, and no child's name in a calendar (data rule 27). Synthetic values
// only. "Now" is Wednesday 7 October 2026, 10:00 in Bangkok; that week runs from Sunday the 4th to Saturday the 10th.
const state = vi.hoisted(() => ({
  locale: 'en' as 'en' | 'th', mode: 'ready' as 'ready' | 'loading' | 'error', child: 'CHILD_CANARY Nong Synthetic',
  sessions: [] as Record<string, unknown>[], rooms: [] as Record<string, unknown>[], classes: [] as { id: string; name: string; branch?: string }[],
  queries: [] as { queryKey: unknown[]; queryFn: () => Promise<unknown>; enabled?: boolean }[], client: {} as unknown,
}));
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale: state.locale, session: { user: { id: 'viewer' } },
  profile: { id: 'viewer', display_name: state.child }, student: { display_name: state.child, world_name: state.child } }) }));
vi.mock('../../lib/backend-client', () => ({ getSupabaseClient: async () => state.client }));
vi.mock('@tanstack/react-query', async original => ({ ...await original<typeof import('@tanstack/react-query')>(),
  useQuery: (options: { queryKey: unknown[]; queryFn: () => Promise<unknown>; enabled?: boolean }) => {
    state.queries.push(options);
    const idle = { data: undefined, isPending: false, isLoading: false, isError: false, refetch: () => undefined };
    if (options.queryKey[0] === 'student-schedule-classes') return { ...idle, data: state.classes };
    // As the real hook: a query that is not enabled stays pending and never loads.
    if (options.enabled === false) return { ...idle, isPending: true };
    if (state.mode === 'loading') return { ...idle, isPending: true, isLoading: true };
    if (state.mode === 'error') return { ...idle, isError: true };
    return { ...idle, data: { sessions: state.sessions, rooms: state.rooms } };
  } }));

const at = (day: string, time: string) => `2026-10-${day}T${time}:00+07:00`;
const names: Record<string, string> = { c1: 'Demo Class A', c2: 'Demo Class B' };
const rooms = [{ id: 'room-sy', name: 'SY1', branch: 'Samyan' }, { id: 'room-on', name: 'Online 1', branch: 'Online' }];
const sessions = [
  { id: 's-mon-a', class_id: 'c1', starts_at: at('05', '17:00'), ends_at: at('05', '18:30'), status: 'scheduled', kind: 'weekly', room_id: 'room-sy' },
  { id: 's-mon-b', class_id: 'c2', starts_at: at('05', '18:00'), ends_at: at('05', '19:00'), status: 'scheduled', kind: 'group', room_id: 'room-on' },
  { id: 's-wed-x', class_id: 'c1', starts_at: at('07', '17:00'), ends_at: at('07', '18:30'), status: 'cancelled', kind: 'weekly', room_id: 'room-sy' },
  { id: 's-fri', class_id: 'c2', starts_at: at('09', '10:00'), ends_at: at('09', '10:20'), status: 'scheduled', kind: 'makeup', room_id: null },
];
const parent = (view?: 'week' | 'month') => renderToStaticMarkup(createElement(FamilyCalendar, { classIds: ['c1', 'c2'], className: (id: string) => names[id] ?? 'Class', defaultView: view }));
const student = () => renderToStaticMarkup(createElement(StudentSchedule));
/** Every calendar block (a class in the grid, in a month cell or in a list), whole. */
const blocks = (html: string) => [...html.matchAll(/<button\b[^>]*data-calendar-block[^>]*>.*?<\/button>/g)].map(match => match[0]);
const attribute = (block: string, name: string) => new RegExp(`^<button[^>]* ${name}="([^"]*)"`).exec(block)?.[1];
const locales = [['en', familyEn, studentEn.schedule] as const, ['th', familyTh, studentTh.schedule] as const];
const views: [string, (copy: { family: ClassCalendarCopy; learner: ClassCalendarCopy }) => ClassCalendarCopy, () => string][] = [
  ['parent, Week', copy => copy.family, () => parent('week')], ['parent, Month', copy => copy.family, () => parent('month')],
  ['learner, Week', copy => copy.learner, student],
];

beforeAll(() => { vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-10-07T03:00:00Z') }); });
afterAll(() => { vi.useRealTimers(); });
beforeEach(() => { Object.assign(state, { locale: 'en', mode: 'ready', sessions, rooms, classes: [{ id: 'c1', name: names.c1 }, { id: 'c2', name: names.c2 }], queries: [] }); });

describe.each(locales)('the calendar in %s', (locale, family, learner) => {
  beforeEach(() => { state.locale = locale; });
  it.each(views)('%s: the legend, and every class is a block with its branch colour', (_name, copy, render) => {
    const html = render(); const t = copy({ family, learner });
    expect(html).toContain('calendar-palette');
    // The page's own legend: the staff legend's classes, data attributes and branch names, in the page's words (Relief
    // P3-b): "Other", never the staff's "Other / unassigned", and the page's word for a class in its name.
    const legend = /<ul class="calendar-legend" aria-label="([^"]*)">(.*?)<\/ul>/.exec(html)!;
    expect(legend[1]).toBe(t.legend);
    const branches = (locale === 'en' ? denseCalendarEn : denseCalendarTh).branchNames as Record<string, string>;
    expect([...legend[2].matchAll(/<li (data-[a-z]+)="([a-z]+)"><i aria-hidden="true"><\/i>(<svg[^>]*aria-hidden="true"[^>]*>.*?<\/svg>)?([^<]*)<\/li>/g)].map(match => [match[1], match[2], !!match[3], match[4]])).toEqual([
      ['data-branch', 'samyan', false, branches['branch:samyan']], ['data-branch', 'pinklao', false, branches['branch:pinklao']], ['data-branch', 'eakamai', false, branches['branch:eakamai']],
      ['data-branch', 'online', false, branches['branch:online']], ['data-branch', 'other', false, t.legendOther], ['data-cancelled', 'true', true, t.statusCancelled]]);
    for (const staff of [weekCalendarEn, weekCalendarTh]) { expect(html).not.toContain(staff.other); expect(html).not.toContain(staff.colourLegend); }
    expect([family.legend, learner.legend, family.legendOther, learner.legendOther]).toEqual(locale === 'en'
      ? ['Branch colours and cancelled classes', 'Branch colours and cancelled classes', 'Other', 'Other'] : ['สีสาขาและชั้นเรียนที่ยกเลิก', 'สีสาขาและชั้นเรียนที่ยกเลิก', 'อื่น ๆ', 'อื่น ๆ']);
    // Each class twice: in the grid and in the list of large buttons under it.
    expect(blocks(html)).toHaveLength(8);
    expect(blocks(html).filter(block => block.includes('Demo Class A')).map(block => attribute(block, 'data-branch'))).toEqual(Array(4).fill('samyan'));
    // Demo Class B: once in an Online room, once with no room (the "other" colour).
    expect(blocks(html).filter(block => block.includes('Demo Class B')).map(block => attribute(block, 'data-branch')).sort()).toEqual(['online', 'online', 'other', 'other']);
  });
  it.each(views)('%s: a cancelled class is marked for the black, with the word and an icon; no other class is', (_name, copy, render) => {
    const t = copy({ family, learner });
    const cancelled = blocks(render()).filter(block => attribute(block, 'data-cancelled') === 'true');
    expect(cancelled).toHaveLength(2);
    for (const block of cancelled) {
      expect(block).toContain(`<span class="sched-flag"><svg`);
      expect(block).toContain(`${t.statusCancelled}</span>`);
      expect(block).toContain('aria-hidden="true"');
      expect(block).toContain('Demo Class A');
    }
    expect(blocks(render()).filter(block => attribute(block, 'data-cancelled') === 'false').every(block => !block.includes(t.statusCancelled))).toBe(true);
    expect([familyEn.statusCancelled, familyTh.statusCancelled, studentEn.schedule.statusCancelled, studentTh.schedule.statusCancelled]).toEqual(['Cancelled', 'ยกเลิกแล้ว', 'Cancelled', 'ยกเลิกแล้ว']);
    // The legend's word for a cancelled class is the staff legend's own.
    expect([familyEn.statusCancelled, familyTh.statusCancelled]).toEqual([weekCalendarEn.cancelled, weekCalendarTh.cancelled]);
  });
  it.each(views)('%s: none of the staff calendar’s words or controls', (_name, _copy, render) => {
    const html = render();
    for (const staff of [weekCalendarEn, weekCalendarTh]) for (const key of ['teacherConflict', 'roomConflict', 'shared', 'exportWeek', 'exportDay', 'status', 'allRooms', 'noMatches', 'review', 'declined', 'openDay', 'scope', 'help', 'dayOverview'] as const)
      expect(html, key).not.toContain(staff[key]);
    expect(html).not.toMatch(/conflict|export|filter|overlap|clash|ชนกัน|ส่งออก|ตัวกรอง/i);
    for (const control of ['<select', '<input', 'type="search"', 'calendar-class-status', 'week-status', 'data-warning', 'week-filters', '<form']) expect(html, control).not.toContain(control);
  });
  it.each(views)('%s: class names only, never the child’s name (data rule 27)', (_name, _copy, render) => {
    const html = render();
    for (const block of blocks(html)) expect(block).not.toContain(state.child);
    expect(html).not.toContain('CHILD_CANARY');
    expect(blocks(html).every(block => block.includes('Demo Class A') || block.includes('Demo Class B'))).toBe(true);
  });
  it('the Week / Month switch: a labelled group of two buttons, the shown view pressed', () => {
    const group = (html: string) => /<div class="sched-view" role="group" aria-label="([^"]*)">(.*?)<\/div>/.exec(html)!;
    const pressed = (html: string) => [...group(html)[2].matchAll(/<button type="button" aria-pressed="(true|false)">([^<]*)<\/button>/g)].map(match => [match[2], match[1]]);
    // The parent's calendar still opens on Month, as before; My schedule opens on this week.
    expect(group(parent())[1]).toBe(family.calendarView);
    expect(pressed(parent())).toEqual([[family.viewWeek, 'false'], [family.viewMonth, 'true']]);
    expect(pressed(parent('week'))).toEqual([[family.viewWeek, 'true'], [family.viewMonth, 'false']]);
    expect(group(student())[1]).toBe(learner.calendarView);
    expect(pressed(student())).toEqual([[learner.viewWeek, 'true'], [learner.viewMonth, 'false']]);
    expect(parent()).toContain('fam-calendar-grid'); expect(parent()).not.toContain('sched-grid');
    expect(parent('week')).toContain('sched-grid'); expect(parent('week')).not.toContain('fam-calendar-grid');
  });
  it('Week: previous, next and Today; the grid is named; today is said in words', () => {
    for (const [html, t] of [[parent('week'), family], [student(), learner]] as const) {
      expect(html).toContain(`aria-label="${t.prevWeek}"`); expect(html).toContain(`aria-label="${t.nextWeek}"`);
      expect(html).toContain(`<button type="button" class="fam-calendar-today">${t.today}</button>`);
      expect(html).toContain('<div class="sched-grid" aria-hidden="true">');
      expect(html.match(/class="sched-day-head"/g)).toHaveLength(7);
      expect(html.match(/class="sched-day-head" data-today="true"/g)).toHaveLength(1);
      expect(html).toContain(`<small>${t.todayBadge}</small>`); expect(html).toContain(`<span class="sched-today">${t.todayBadge}</span>`);
      expect(html).toContain(`<h3 class="fam-calendar-list-title sched-list-title">${t.weekList}</h3>`);
      expect(html).toContain(`<p class="sched-note">${t.weekNote}</p>`);
    }
    if (locale === 'en') expect(parent('week')).toContain('<strong aria-live="polite">4 Oct – 10 Oct 2026</strong>');
  });
  it('Week: nothing to show says so kindly; loading and a failure with a way to try again', () => {
    state.sessions = [];
    expect(parent('week')).toContain(`<p class="fam-calendar-empty sched-empty">${family.noSessionsWeek}</p>`);
    expect(student()).toContain(`<p class="fam-calendar-empty sched-empty">${learner.noSessionsWeek}</p>`);
    expect(student()).not.toContain('sched-grid');
    // A learner in no class yet: the same kind line, never an endless "loading".
    state.classes = []; state.mode = 'ready';
    expect(student()).toContain(`<p class="fam-calendar-empty sched-empty">${learner.noSessionsWeek}</p>`);
    expect(student()).not.toContain(learner.calendarLoading);
    expect(state.queries.at(-1)).toMatchObject({ enabled: false });
    state.classes = [{ id: 'c1', name: names.c1 }]; state.mode = 'loading';
    expect(student()).toContain(`<p class="sched-state" role="status">${learner.calendarLoading}</p>`);
    state.mode = 'error';
    for (const [html, t] of [[parent('week'), family], [parent('month'), family], [student(), learner]] as const) {
      expect(html).toContain(`<div class="sched-state" role="alert"><p>${t.calendarUnavailable}</p><button type="button">${t.tryAgain}</button></div>`);
      expect(html).not.toContain('sched-grid'); expect(html).not.toContain('fam-calendar-grid');
    }
  });
  it('My schedule: its title, and the words are the learner’s own', () => {
    const html = student();
    expect(html).toContain(`${learner.title}</h1><p>${learner.intro}</p>`);
    expect(html).toContain(`${learner.calendar}</h2>`);
    expect(html).not.toContain(family.calendar);
  });
});

describe('the Week grid: blocks as long as the class', () => {
  it('places each block by its real time (1.5px a minute from 09:00), side by side when two overlap', () => {
    const grid = blocks(parent('week')).filter(block => block.includes('class="sched-block"'));
    // In day order: Monday's two classes, Wednesday's cancelled one, Friday's.
    const style = (index: number) => /style="([^"]*)"/.exec(grid[index])?.[1];
    expect(grid).toHaveLength(4);
    expect(style(0)).toBe('top:720px;height:135px;left:0%;width:50%');
    expect(style(1)).toBe('top:810px;height:90px;left:50%;width:50%');
    expect(style(2)).toBe('top:720px;height:135px;left:0%;width:100%');
    // Twenty minutes is 30px: no minimum height stretches a short class.
    expect(style(3)).toBe('top:90px;height:30px;left:0%;width:100%');
  });
  it('reads a block aloud with its class, day and hours; a cancelled one says so', () => {
    const html = parent('week');
    const long = (day: string) => new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`2026-10-${day}T00:00:00Z`));
    expect(long('05')).toMatch(/^Monday,? 5 October$/);
    expect(html).toContain(`aria-label="Demo Class A, ${long('05')} 17:00–18:30: show details"`);
    expect(html).toContain(`aria-label="Demo Class A (Cancelled), ${long('07')} 17:00–18:30: show details"`);
    state.locale = 'th';
    expect(student()).toContain(`aria-label="Demo Class A (ยกเลิกแล้ว) เวลา `);
  });
  it('the list under it: the hours, the kind of class and the room, and what has happened', () => {
    const list = blocks(parent('week')).filter(block => !block.includes('class="sched-block"'));
    expect(list).toHaveLength(4);
    expect(list[0]).toContain('<span class="sched-list-time">17:00–18:30</span>');
    expect(list[0]).toContain(`<strong>Demo Class A</strong><small>${familyEn.kinds.weekly} · SY1</small>`);
    expect(list[0]).toContain(`<span class="sched-list-status">${familyEn.statusDone}</span>`);
    expect(list[3]).toContain(`<small>${familyEn.kinds.makeup}</small>`);
    expect(list[3]).toContain(`<span class="sched-list-status">${familyEn.statusScheduled}</span>`);
  });
});

describe('what the calendar reads', () => {
  const calls: unknown[][] = [];
  const table = (name: string, rows: unknown[]) => {
    const query: Record<string, unknown> = { then: (resolve: (value: unknown) => void) => resolve({ data: rows, error: null }) };
    for (const step of ['select', 'in', 'gte', 'lt', 'order']) query[step] = (...args: unknown[]) => { calls.push([name, step, ...args]); return query; };
    return query;
  };
  beforeEach(() => { calls.length = 0; state.client = { from: (name: string) => table(name, name === 'sessions' ? sessions : name === 'rooms' ? rooms : []) }; });
  it('Month keeps its query and its cache key; a week is cached apart', async () => {
    parent();
    expect(state.queries[0].queryKey).toEqual(['family-calendar', 'viewer', 'c1,c2', '2026-09-27T17:00:00.000Z']);
    expect(await state.queries[0].queryFn()).toEqual({ sessions, rooms });
    expect(calls).toEqual([
      ['sessions', 'select', 'id,class_id,starts_at,ends_at,status,kind,room_id'], ['sessions', 'in', 'class_id', ['c1', 'c2']],
      ['sessions', 'gte', 'starts_at', '2026-09-27T17:00:00.000Z'], ['sessions', 'lt', 'starts_at', '2026-11-01T17:00:00.000Z'], ['sessions', 'order', 'starts_at'],
      ['rooms', 'select', 'id,name,branch'], ['rooms', 'in', 'id', ['room-sy', 'room-on']],
    ]);
    parent('week');
    expect(state.queries[1].queryKey).toEqual(['family-calendar', 'viewer', 'c1,c2', '2026-10-02T17:00:00.000Z', 'week']);
  });
  it('Week asks for the same two tables, by the given class ids only, one day before Sunday to the end of Saturday', async () => {
    student();
    const query = state.queries.find(item => item.queryKey[0] === 'student-schedule')!;
    expect(query.queryKey).toEqual(['student-schedule', 'viewer', 'c1,c2', '2026-10-02T17:00:00.000Z', 'week']);
    calls.length = 0; await query.queryFn();
    expect(calls.map(call => call.slice(0, 2).join('.'))).toEqual(['sessions.select', 'sessions.in', 'sessions.gte', 'sessions.lt', 'sessions.order', 'rooms.select', 'rooms.in']);
    expect(calls[1]).toEqual(['sessions', 'in', 'class_id', ['c1', 'c2']]);
    expect([calls[2][3], calls[3][3]]).toEqual(['2026-10-02T17:00:00.000Z', '2026-10-10T17:00:00.000Z']);
  });
  it('neither the learner’s nor the parent’s page reads the staff’s cancel reason (Owner, 8 Oct)', async () => {
    student();
    calls.length = 0; await state.queries.find(item => item.queryKey[0] === 'student-schedule')!.queryFn();
    expect(calls[0]).toEqual(['sessions', 'select', 'id,class_id,starts_at,ends_at,status,kind,room_id']);
    parent('week');
    calls.length = 0; await state.queries.find(item => item.queryKey[0] === 'family-calendar')!.queryFn();
    expect(calls[0]).toEqual(['sessions', 'select', 'id,class_id,starts_at,ends_at,status,kind,room_id']);
    // Nor does its page print one, whatever a row carries.
    expect(student()).not.toMatch(/Synthetic reason|>Why<|เหตุผล/);
  });
  it('the learner’s classes come from the course map’s own source, with the classes that learn elsewhere', async () => {
    const asked: unknown[][] = [];
    const client = { from: (name: string) => ({ select: (columns: string) => ({ in: async (column: string, values: string[]) => { asked.push([name, columns, column, values]);
      return { data: [{ id: 'c1', name: 'Demo Class A', learning_platform: 'ours' }, { id: 'c2', name: 'Demo Class B', learning_platform: 'algonova' }], error: null }; } }) }) };
    expect(await scheduleClasses(client as never)).toEqual([{ id: 'c1', name: 'Demo Class A' }, { id: 'c2', name: 'Demo Class B' }]);
    expect(asked).toEqual([['classes', 'id,name,learning_platform,branch', 'status', ['active', 'paused']]]);
    const failing = { from: () => ({ select: () => ({ in: async () => ({ data: null, error: { code: 'XX000' } }) }) }) };
    await expect(scheduleClasses(failing as never)).rejects.toEqual({ code: 'XX000' });
    const source = readFileSync(new URL('./StudentSchedule.tsx', import.meta.url), 'utf8');
    expect(source).not.toMatch(/\.from\(|\.rpc\(|profiles|class_members|display_name/);
  });
});

// Relief's review of aa926678 (6 Oct): class-branch colour, no cancel reason for learners, an empty Month, wording.
describe('review fixes', () => {
  const calendar = (props: Record<string, unknown>) => renderToStaticMarkup(createElement(FamilyCalendar, { classIds: ['c1', 'c2'], className: (id: string) => names[id] ?? 'Class', ...props }));
  const tones = (html: string) => blocks(html).map(block => [/<strong>(Demo Class [AB])<\/strong>|>(Demo Class [AB])<\/span>/.exec(block)?.slice(1).find(Boolean), attribute(block, 'data-branch')]);
  it('a meeting with no room takes its class’s own branch, as the staff calendar does; a room’s branch still wins', () => {
    // Class A meets in a Samyan room but is a Pinklao class: the room wins. Class B's Friday meeting has no room and
    // B is an Online class: online, not "other".
    const classBranch = (id: string) => ({ c1: 'Pinklao', c2: 'online' } as Record<string, string>)[id];
    for (const view of ['week', 'month'] as const) {
      const html = calendar({ classBranch, defaultView: view });
      expect(blocks(html).filter(block => block.includes('Demo Class A')).every(block => attribute(block, 'data-branch') === 'samyan'), view).toBe(true);
      expect(blocks(html).filter(block => block.includes('Demo Class B')).map(block => attribute(block, 'data-branch')), view).toEqual(Array(4).fill('online'));
    }
    // The learner's page reads the branch with its classes.
    state.classes = [{ id: 'c1', name: names.c1, branch: 'Pinklao' }, { id: 'c2', name: names.c2, branch: 'Online' }];
    expect(tones(student()).filter(([name]) => name === 'Demo Class B').map(([, tone]) => tone)).toEqual(Array(4).fill('online'));
    expect(tones(student()).filter(([name]) => name === 'Demo Class A').map(([, tone]) => tone)).toEqual(Array(4).fill('samyan'));
    // The parent's page passes its classes' branch on.
    expect(readFileSync(new URL('../family/FamilyPage.tsx', import.meta.url), 'utf8')).toContain('<FamilyCalendar classIds={data.classIds} className={className} classBranch={classBranch} studentId={childId}/>');
  });
  it('a Month with no class to show says so, even when there is no class at all (the query never runs)', () => {
    for (const copy of [familyEn, studentEn.schedule]) {
      const html = calendar({ classIds: [], copy, defaultView: 'month' });
      expect(state.queries.at(-1)).toMatchObject({ enabled: false });
      expect(html).toContain(`<p class="fam-calendar-empty">${copy.noSessionsMonth}</p>`);
    }
    state.mode = 'loading';
    expect(calendar({ defaultView: 'month' })).not.toContain(familyEn.noSessionsMonth);
  });
  it('a class in progress is happening now, not coming up, in the week list and the month list', () => {
    // Both started before 10:00; only the one whose end has passed is finished.
    state.sessions = [{ id: 's-done', class_id: 'c2', starts_at: at('07', '08:00'), ends_at: at('07', '09:59'), status: 'scheduled', kind: 'weekly', room_id: 'room-sy' },
      { id: 's-now', class_id: 'c1', starts_at: at('07', '09:30'), ends_at: at('07', '11:00'), status: 'scheduled', kind: 'weekly', room_id: 'room-sy' }];
    expect(blocks(calendar({ defaultView: 'week' })).filter(block => block.includes('sched-list-status')).map(block => /<span class="sched-list-status">([^<]*)</.exec(block)?.[1]))
      .toEqual([familyEn.statusDone, familyEn.statusNow]);
    expect(blocks(calendar({ defaultView: 'month' })).filter(block => block.includes('fam-calendar-list-status')).map(block => /<span class="fam-calendar-list-status">([^<]*)</.exec(block)?.[1]))
      .toEqual([familyEn.statusDone, familyEn.statusNow]);
    expect(student()).toContain(`<span class="sched-list-status">${studentEn.schedule.statusNow}</span>`);
    expect([familyEn.statusNow, familyTh.statusNow, studentEn.schedule.statusNow, studentTh.schedule.statusNow]).toEqual(['Happening now', 'กำลังเรียนอยู่', 'Happening now', 'กำลังเรียนอยู่']);
  });
  it('a Month block says in words that it is cancelled', () => {
    const cancelled = blocks(parent('month')).filter(block => block.includes('class="fam-calendar-class"') && attribute(block, 'data-cancelled') === 'true');
    expect(cancelled.map(block => /aria-label="([^"]*)"/.exec(block)?.[1])).toEqual(['Demo Class A (Cancelled), 17:00: show details']);
    state.locale = 'th';
    expect(blocks(parent('month')).filter(block => block.includes('class="fam-calendar-class"') && attribute(block, 'data-cancelled') === 'true').map(block => /aria-label="([^"]*)"/.exec(block)?.[1]))
      .toEqual(['Demo Class A (ยกเลิกแล้ว) เวลา 17:00: ดูรายละเอียด']);
  });
  it('a class across midnight: "ends the next day" on its first day, "started the day before" on its second', () => {
    state.sessions = [{ id: 's-night', class_id: 'c1', starts_at: at('06', '23:00'), ends_at: at('07', '01:00'), status: 'scheduled', kind: 'weekly', room_id: 'room-sy' }];
    const html = parent('week');
    const days = [...html.matchAll(/<div class="sched-list-day"><h4>([^<]*)<.*?<span class="sched-list-time">([^<]*)<small>([^<]*)<\/small>/g)].map(match => [match[1], match[2], match[3]]);
    expect(days.map(([day]) => day.replace(/,/g, ''))).toEqual(['Tuesday 6 October', 'Wednesday 7 October']);
    expect(days.map(([, hours, across]) => [hours, across])).toEqual([['23:00–01:00', familyEn.endsAfter], ['23:00–01:00', familyEn.startedBefore]]);
    const grid = blocks(html).filter(block => block.includes('class="sched-block"'));
    expect(grid.map(block => /aria-label="([^"]*)"/.exec(block)?.[1]?.split(' · ')[1])).toEqual([familyEn.endsAfter, familyEn.startedBefore]);
  });
  it('each class is one tab stop and read once: the list; the grid is hidden from assistive technology', () => {
    const html = parent('week');
    const grid = blocks(html).filter(block => block.includes('class="sched-block"')); const list = blocks(html).filter(block => !block.includes('class="sched-block"'));
    expect(grid).toHaveLength(4); expect(list).toHaveLength(4);
    for (const block of grid) {
      expect(attribute(block, 'tabindex')).toBe('-1');
      // The words inside a block are hidden too (its label carries them), on that very element.
      expect(block).toMatch(/^<button[^>]*><span class="sched-block-text" aria-hidden="true">/);
    }
    for (const block of list) expect(attribute(block, 'tabindex')).toBeUndefined();
    expect(/<div class="sched-grid"[^>]*>/.exec(html)![0]).toBe('<div class="sched-grid" aria-hidden="true">');
  });
  it('Previous week is off at the calendar’s first week, Next week at its last', () => {
    try {
      vi.setSystemTime(new Date('1970-01-01T05:00:00Z'));
      expect(parent('week')).toContain(`<button type="button" class="fam-calendar-nav" disabled="" aria-label="${familyEn.prevWeek}">`);
      expect(parent('week')).toContain(`<button type="button" class="fam-calendar-nav" aria-label="${familyEn.nextWeek}">`);
      vi.setSystemTime(new Date('2100-12-30T05:00:00Z'));
      expect(parent('week')).toContain(`<button type="button" class="fam-calendar-nav" disabled="" aria-label="${familyEn.nextWeek}">`);
      expect(parent('week')).toContain(`<button type="button" class="fam-calendar-nav" aria-label="${familyEn.prevWeek}">`);
    } finally { vi.setSystemTime(new Date('2026-10-07T03:00:00Z')); }
    expect(parent('week')).not.toContain('disabled=""');
  });
});

describe('the learner’s route and menu', () => {
  const app = readFileSync(new URL('../../PlatformApp.tsx', import.meta.url), 'utf8');
  it('/learn/schedule is for students only', () => {
    expect(app).toContain(`<Route path="/learn/schedule" element={<RoleGate roles={['student']}><StudentSchedule/></RoleGate>}/>`);
    expect(app).toContain(`import { StudentSchedule } from './features/schedule/StudentSchedule';`);
  });
  it('the menu item sits between Learn and World, with the calendar icon', () => {
    // Student v2 P0: the new look (opt-in per device) has its own list; the old look's list is unchanged.
    const [, v2, menu] = /activeRole === 'student' \? prefs\.look \? \[([\s\S]*?)\] : \[([\s\S]*?)\] : activeRole === 'parent'/.exec(app)!;
    const items = (list: string) => [...list!.matchAll(/to: ['`]([^'`]+)['`], label: t\.nav\.(\w+), icon: (\w+)/g)].map(match => match.slice(1, 4));
    expect(items(menu!)).toEqual([
      ['/learn${classQuery}', 'home', 'Home'], ['/learn/courses${classQuery}', 'learn', 'BookOpen'], ['/learn/schedule', 'schedule', 'CalendarDays'], ['/learn/world', 'world', 'Globe2'], ['/learn/me', 'me', 'Palette'],
    ]);
    expect(items(v2!)).toEqual([
      ['/learn${classQuery}', 'home', 'Home'], ['/learn/courses${classQuery}', 'map', 'MapIcon'], ['/learn/world', 'worldShort', 'Globe2'], ['/learn/schedule', 'schedule', 'CalendarDays'], ['/learn/me', 'profile', 'UserRound'],
    ]);
    // A short word in the menu (five items share a phone's width); the page itself is titled in full.
    expect([en.nav.schedule, th.nav.schedule, studentEn.schedule.title, studentTh.schedule.title]).toEqual(['Schedule', 'ตารางเรียน', 'My schedule', 'ตารางเรียนของฉัน']);
    expect([studentEn.schedule.noSessionsWeek, studentTh.schedule.noSessionsWeek]).toEqual(['No classes this week.', 'สัปดาห์นี้ไม่มีเรียน']);
  });
});

describe('the stylesheet', () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const css = read('./schedule.css');
  const rules = [...css.matchAll(/([^{}@;]+)\{([^{}]*)\}/g)].map(match => ({ selector: match[1].trim(), body: match[2] }));
  const value = (selector: string, property: string) => rules.filter(rule => rule.selector === selector).flatMap(rule => rule.body.split(';')).map(part => part.split(':'))
    .filter(([name]) => name.trim() === property).at(-1)?.slice(1).join(':').trim() ?? '';
  it('writes no colour of its own: theme tokens and the shared calendar palette only', () => {
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(|\bcolor-mix\(|:\s*(?:white|black|red|gr[ae]y)\b/i);
    expect([...new Set([...css.matchAll(/var\((--[\w-]+)/g)].map(match => match[1]))].sort()).toEqual(['--calendar-cancelled-bg', '--calendar-cancelled-ink', '--color-border', '--color-ink',
      '--color-muted', '--color-on-primary', '--color-primary', '--color-primary-soft', '--color-surface', '--week-accent', '--week-tint']);
  });
  it('keeps motion off and gives the scrollable Month canvas a keyboard focus ring', () => {
    expect(css).not.toMatch(/animation|transition|@keyframes|transform:(?!none)/);
    expect(css).toContain('.fam-month-viewport:focus-visible');
    // The ring is drawn outside a block: neither the grid nor a day column may clip it.
    for (const box of ['.sched-grid', '.sched-body', '.sched-hours,.sched-column', '.sched-column']) expect(value(box, 'overflow'), box).toBe('');
  });
  it('touch targets: list items 56px, every other control the family page’s 44px; a block’s box is only its time', () => {
    expect(parseFloat(value('.family-page .sched-list button', 'min-height'))).toBeGreaterThanOrEqual(44);
    expect(read('../family/family.css')).toContain('.family-page button,.family-page select,.family-page input,.family-page summary{min-height:44px}');
    expect(['min-height', 'padding', 'border', 'margin', 'position'].map(property => value('.family-page .sched-block', property))).toEqual(['0', '0', '0', '0', 'absolute']);
    for (const rule of rules.filter(item => /sched-(view|state|list)/.test(item.selector))) expect(rule.body, rule.selector).not.toMatch(/min-height:(?:[0-3]?\d|4[0-3])px/);
  });
  it('a calendar narrower than 620px (not the window: the parent’s side column too) shows the day-by-day list only, which is never hidden; nothing can widen the page', () => {
    expect(value('.family-calendar', 'container-type')).toBe('inline-size');
    expect(css).toContain('@container (max-width:619px){.sched-grid{display:none}');
    expect(css).not.toMatch(/@media[^{]*\{\.sched-grid/);
    expect(rules.filter(rule => /display:\s*none/.test(rule.body)).map(rule => rule.selector)).toEqual(['.sched-grid', '.fam-month-viewport .fam-calendar-dots']);
    expect(value('.sched-head,.sched-body', 'grid-template-columns')).toBe('44px repeat(7,minmax(0,1fr))');
    expect(css).toMatch(/\.fam-month-viewport\s*\{[^}]*overflow-x:auto/);
    expect(css).toContain('text-overflow:ellipsis');
  });
  it('the parent’s side column stays in view and scrolls on its own on a wide screen, so a tall Week is never cut off', () => {
    const family = read('../family/family.css');
    const side = [...family.matchAll(/(?:^|[}\s])\.family-side\{([^{}]*)\}/g)].map(match => match[1]);
    expect(side).toEqual(['grid-area:side;position:sticky;top:16px;display:grid;gap:12px;max-height:calc(100dvh - 32px);overflow-y:auto;overscroll-behavior:contain',
      'position:static;max-height:none;overflow-y:visible']);
    expect(family).toContain('@media(max-width:1180px){.family-layout{grid-template-columns:minmax(0,1fr);grid-template-areas:"status" "tiles" "week" "reports" "side" "courses" "more"}.family-side{position:static;max-height:none;overflow-y:visible}}');
    // The calendar panel inside keeps 20px or more between a focused control's 6px ring and the scrolled edge.
    expect(family).toContain('.family-panel{min-width:0;background:var(--color-surface);border:1px solid var(--color-border);border-radius:22px;padding:20px 22px}');
    expect(family).toContain('.family-page :is(button,input,select,summary):focus-visible{outline:3px solid var(--color-primary);outline-offset:3px}');
  });
  it('the Month view takes the palette too, whichever sheet loads first', () => {
    expect(value('.family-page .calendar-palette .fam-calendar-class', 'background')).toBe('var(--week-tint)');
    expect(value('.family-page .calendar-palette .fam-calendar-class', 'color')).toBe('var(--color-ink)');
    expect(['background', 'color', 'text-decoration'].map(property => value('.family-page .calendar-palette .fam-calendar-class[data-cancelled=true]', property)))
      .toEqual(['var(--calendar-cancelled-bg)', 'var(--calendar-cancelled-ink)', 'none']);
    expect(value('.calendar-palette .fam-calendar-dots i[data-cancelled=true]', 'background')).toBe('var(--calendar-cancelled-bg)');
  });
  it('text on every branch tint and on the black keeps 4.5:1 or more, light and dark', () => {
    const palette = read('../operations/calendar-appearance.css');
    // The browser found muted identity labels at 4.16:1 on Samyan's tint.
    // They now inherit the same tested ink as their containing block.
    expect(palette).toContain('.calendar-palette [data-calendar-block] .dense-day-identity { color:inherit; }');
    const tints = (line: string) => [...line.matchAll(/--week-(samyan|pinklao|eakamai|online|other)-bg:(#[0-9a-f]{6})/g)].map(match => match[2]);
    const [light, dark] = [palette.split('\n')[0], palette.split('\n')[1]].map(tints);
    expect([light.length, dark.length]).toEqual([5, 5]);
    const ink = { light: /--color-ink:\s*(#[0-9a-f]{6})/.exec(read('../../../../../packages/ui/src/tokens.css'))![1], dark: /data-theme=dark\]\{[^}]*--color-ink:(#[0-9a-f]{6})/.exec(read('../shell/platform-shell.css'))![1] };
    for (const tint of light) expect(contrast(ink.light, tint), `light ${tint}`).toBeGreaterThanOrEqual(4.5);
    for (const tint of dark) expect(contrast(ink.dark, tint), `dark ${tint}`).toBeGreaterThanOrEqual(4.5);
    expect(/--calendar-cancelled-bg:(#[0-9a-f]{6}); --calendar-cancelled-ink:(#[0-9a-f]{6})/.exec(palette)!.slice(1, 3)).toEqual(['#000000', '#ffffff']);
    expect(contrast('#ffffff', '#000000')).toBeCloseTo(21, 5);
  });
});
