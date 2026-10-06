import { test, expect, type Locator, type Page, type TestInfo } from '@playwright/test';
import { demoOrg, fixtureId, runLocalSql, seedPassword } from '../support/local-db';
import { capture } from './support';
import { opsEn } from '../../apps/web/src/i18n/ops.en';
import { opsTh } from '../../apps/web/src/i18n/ops.th';
import { weekCalendarEn } from '../../apps/web/src/i18n/week-calendar.en';
import { weekCalendarTh } from '../../apps/web/src/i18n/week-calendar.th';
import { denseCalendarEn } from '../../apps/web/src/i18n/denseCalendar.en';
import { denseCalendarTh } from '../../apps/web/src/i18n/denseCalendar.th';
import { dayLanesEn } from '../../apps/web/src/i18n/day-lanes.en';
import { dayLanesTh } from '../../apps/web/src/i18n/day-lanes.th';
import { calendarEn } from '../../apps/web/src/i18n/calendar.en';
import { calendarTh } from '../../apps/web/src/i18n/calendar.th';

// Calendar review helpers adapted from the accepted Week deck. Fixtures use six
// distinct near-future weeks (2-12 weeks ahead) and exact-ID cleanup. No original
// demo record is changed. The report spec adds memberships only to fixture classes.
type Locale = 'en' | 'th';
const teacherA = '00000000-0000-4000-8000-000000000002';
const teacherOther = '00000000-0000-4000-8000-000000000003';
const adminA = '00000000-0000-4000-8000-000000000001';
const evidence = 'Evidence scope: local demo backend, synthetic data.';
// Not serial: each test seeds and removes its own far-future week, so one failure must not skip the rest (Relief).

const text = (l: Locale) => ({
  ops: l === 'en' ? opsEn : opsTh, week: l === 'en' ? weekCalendarEn : weekCalendarTh,
  dense: l === 'en' ? denseCalendarEn : denseCalendarTh, lanes: l === 'en' ? dayLanesEn : dayLanesTh,
  cal: l === 'en' ? calendarEn : calendarTh,
});
type Copy = ReturnType<typeof text>;
const lang = (l: Locale) => (l === 'en' ? 'English' : 'ไทย');
const slotOf = (info: TestInfo, l: Locale) => ['desktop', 'tablet', 'phone'].indexOf(info.project.name) + (l === 'en' ? 0 : 3);
const escapeRe = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** The Bangkok calendar day `offset` days from today, as YYYY-MM-DD. */
const bangkokDay = (offset: number) => new Date(Date.now() + 7 * 3600_000 + offset * 86400_000).toISOString().slice(0, 10);
/** English weekday + date, for the check text only (the pictures show the app's own TH/EN formatting). */
const named = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const settle = async (page: Page) => {
  // Bounded: a background read can keep the network busy for minutes under load (Relief, 5 Oct).
  await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => undefined);
  await page.evaluate(() => Promise.all(document.getAnimations().filter(a => a.effect?.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => undefined))));
};

async function signIn(page: Page, locale: Locale, user: string) {
  await page.goto('/login');
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('.auth-kind button').nth(user.includes('@') ? 1 : 0).click();
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await page.waitForURL(/\/(teach|admin|family|learn)$/);
}

type Key = { loc: Locator; label: string };
/** Viewport-only capture, the ops-workflow deck's helper: key items sorted by page position and grouped greedily into
 * screens (ids -a, -b, ... when one screen is not enough); every key item is asserted in the viewport before capture.
 * Blocks inside the Week grid's own scroll box must be brought into that box first (revealInGrid). */
async function shot(page: Page, info: TestInfo, locale: Locale, id: string, title: string, check: string, keys: Key[]) {
  for (const key of keys) await expect(key.loc).toBeVisible();
  await page.mouse.move(0, 0);
  await settle(page);
  const handles = await Promise.all(keys.map(key => key.loc.elementHandle()));
  const order = await page.evaluate(els => els.map((el, index) => {
    const box = el!.getBoundingClientRect(), dialog = el!.closest('dialog[open]');
    return { index, top: dialog ? box.top - dialog.getBoundingClientRect().top + dialog.scrollTop : box.top + scrollY };
  }).sort((a, b) => a.top - b.top).map(item => item.index), handles);
  const sorted = order.map(index => ({ ...keys[index], handle: handles[index]! }));
  const frame = (el: Element, mode: string) => {
    const dialog = el.closest('dialog[open]');
    const side = el.closest<HTMLElement>('.family-side');
    if (!dialog && side && getComputedStyle(side).overflowY === 'auto') {
      if(mode !== 'check') { el.scrollIntoView({block:'center',behavior:'instant'}); return true; }
      const item=el.getBoundingClientRect(), box=side.getBoundingClientRect();
      return item.top>=Math.max(0,box.top)+2 && item.bottom<=Math.min(innerHeight,box.bottom)-2;
    }
    let top = 0, bottom = innerHeight;
    if (dialog) { const d = dialog.getBoundingClientRect(); top = d.top + 8; bottom = d.bottom - 8; }
    else for (const node of document.querySelectorAll('body *')) {
      const style = getComputedStyle(node);
      if (style.position !== 'fixed' && style.position !== 'sticky') continue;
      if (node.matches('.skip-link') || node.closest('dialog') || node.closest('.week-time-grid') || style.visibility === 'hidden' || style.display === 'none') continue;
      const r = node.getBoundingClientRect();
      if (!r.height || r.height > innerHeight * 0.4 || r.width < innerWidth * 0.5) continue;
      if (r.top <= 1 && r.bottom > 0) top = Math.max(top, r.bottom);
      if (r.bottom >= innerHeight - 1 && r.top < innerHeight) bottom = Math.min(bottom, r.top);
    }
    const box = el.getBoundingClientRect();
    if (mode === 'check') return box.top >= top - 1 && box.bottom <= bottom + 1;
    const delta = box.top - top - 12;
    if (dialog) dialog.scrollTop += delta; else scrollBy({ top: delta, behavior: 'instant' });
    return true;
  };
  const groups: (typeof sorted)[] = [];
  for (let i = 0; i < sorted.length;) {
    await sorted[i].handle.evaluate(frame, 'scroll');
    let j = i + 1;
    while (j < sorted.length && await sorted[j].handle.evaluate(frame, 'check')) j++;
    groups.push(sorted.slice(i, j)); i = j;
  }
  for (const [n, group] of groups.entries()) {
    await group[0].handle.evaluate(frame, 'scroll');
    await page.evaluate(() => { const active = document.activeElement; if (active instanceof HTMLElement && active.matches('.skip-link')) active.blur(); });
    await settle(page);
    for (const key of group) await expect(key.loc).toBeInViewport();
    const many = groups.length > 1, part = many ? `-${String.fromCharCode(97 + n)}` : '';
    const shows = `${many ? `Screen ${n + 1} of ${groups.length}` : 'This screen'} shows: ${group.map(key => key.label).join('; ')}.`;
    await capture(page, info, { id: `${id}${part}-${locale}`, title: `${title}${many ? ` (${n + 1} of ${groups.length})` : ''} (${lang(locale)})`, check: `${check} ${shows}`, fullPage: false });
  }
}
/** Scroll the Week grid's own box so the earliest of these blocks sits just under the sticky day headings. */
const revealInGrid = async (blocks: Locator[]) => {
  const tops = await Promise.all(blocks.map(async loc => ({ loc, top: (await loc.boundingBox())?.y ?? Infinity })));
  tops.sort((a, b) => a.top - b.top);
  await tops[0].loc.evaluate(el => {
    const grid = el.closest<HTMLElement>('.week-time-grid');
    if (!grid || getComputedStyle(grid).display === 'none') return;
    const head = grid.querySelector<HTMLElement>('.week-grid-head');
    grid.scrollTop += el.getBoundingClientRect().top - grid.getBoundingClientRect().top - (head?.offsetHeight ?? 0) - 24;
  });
};
const noHorizontalScroll = async (page: Page, what: string) =>
  expect.soft(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${what}: no sideways page scroll`).toBe(true);
// ---- The synthetic week ---------------------------------------------------------------------------------------------
type RoomKey = 'sy1' | 'sy2' | 'syShared' | 'pk1' | 'pk2' | 'ek1' | 'ek2';
type ClassKey = 'a' | 'b' | 'c' | 'd' | 'e' | 'f';
type Meeting = { key: string; day: number; cls: ClassKey; teacher: string; room: RoomKey | null; from: string; to: string; toDay?: number };
/** Days 0-6 are Sunday-Saturday of the fixture week; day 7 is the following Sunday (the next week). */
const plan: Meeting[] = [
  // Monday: true durations side by side (60, 90, 120 minutes) and a later isolated meeting at full width.
  { key: 'm60', day: 1, cls: 'a', teacher: teacherA, room: 'sy1', from: '09:00', to: '10:00' },
  { key: 'm90', day: 1, cls: 'b', teacher: teacherOther, room: 'pk1', from: '09:30', to: '11:00' },
  { key: 'm120', day: 1, cls: 'c', teacher: adminA, room: 'ek1', from: '09:00', to: '11:00' },
  { key: 'iso', day: 1, cls: 'a', teacher: teacherA, room: 'sy1', from: '12:00', to: '13:00' },
  // Tuesday: X and Y clash on teacher AND room (Y is moved in the browser's copy only, see adminPatches).
  { key: 'X', day: 2, cls: 'a', teacher: teacherA, room: 'sy2', from: '10:00', to: '11:30' },
  { key: 'Y', day: 2, cls: 'c', teacher: adminA, room: 'sy1', from: '10:30', to: '12:00' },
  // Wednesday: a room-only clash (P/Q), an allowed shared room (Sh1/Sh2), a teacher-only clash (R/S).
  { key: 'P', day: 3, cls: 'b', teacher: teacherOther, room: 'pk1', from: '09:00', to: '10:00' },
  { key: 'Q', day: 3, cls: 'e', teacher: adminA, room: 'pk2', from: '09:30', to: '11:00' },
  { key: 'Sh1', day: 3, cls: 'a', teacher: teacherA, room: 'syShared', from: '11:00', to: '12:30' },
  { key: 'Sh2', day: 3, cls: 'c', teacher: adminA, room: 'syShared', from: '11:30', to: '13:00' },
  { key: 'R', day: 3, cls: 'c', teacher: teacherOther, room: 'ek1', from: '13:00', to: '14:30' },
  { key: 'S', day: 3, cls: 'a', teacher: teacherA, room: 'ek2', from: '14:00', to: '15:00' },
  // Thursday: an Online class with no room, and one Pinklao meeting in the other room.
  { key: 'On', day: 4, cls: 'd', teacher: teacherA, room: null, from: '10:00', to: '11:30' },
  { key: 'PK2', day: 4, cls: 'b', teacher: teacherOther, room: 'pk2', from: '13:00', to: '14:00' },
  // Friday: Demo Teacher A's own meeting and another teacher's meeting in a class Demo Teacher A teaches (scene 13).
  { key: 'TW', day: 5, cls: 'a', teacher: teacherA, room: 'sy2', from: '15:00', to: '16:30' },
  { key: 'TZ', day: 5, cls: 'f', teacher: teacherOther, room: 'sy1', from: '15:30', to: '17:00' },
  // Saturday 23:00 to the next Sunday 00:30: crosses midnight and the week edge.
  { key: 'night', day: 6, cls: 'a', teacher: teacherA, room: 'sy1', from: '23:00', toDay: 7, to: '00:30' },
  // The next Sunday (next week).
  { key: 'sun', day: 7, cls: 'b', teacher: teacherOther, room: 'pk1', from: '10:00', to: '11:00' },
];
const weekKeys = plan.filter(m => m.day <= 6).map(m => m.key);

function weekFixture(info: TestInfo, locale: Locale) {
  const slot = slotOf(info, locale), n = slot + 1, suffix = 930 + slot;
  // One future week (and the Sunday after it) per project and language; no two runs share a week.
  const anchor = Date.parse(`${bangkokDay(14 + slot * 14)}T00:00:00Z`);
  const sunday = anchor - new Date(anchor).getUTCDay() * 86400_000;
  const days = Array.from({ length: 8 }, (_, i) => new Date(sunday + i * 86400_000).toISOString().slice(0, 10));
  const room = (i: number, label: string, branch: string, shared: boolean) => ({ id: fixtureId(`b0e7000${i}`, suffix), name: `Review Week ${label} ${n}`, branch, shared });
  const rooms: Record<RoomKey, ReturnType<typeof room>> = {
    sy1: room(1, 'SY-1', 'Samyan', false), sy2: room(2, 'SY-2', 'Samyan', false), syShared: room(3, 'SY-shared', 'Samyan', true),
    pk1: room(4, 'PK-1', 'Pinklao', false), pk2: room(5, 'PK-2', 'Pinklao', false), ek1: room(6, 'EK-1', 'Eakamai', false), ek2: room(7, 'EK-2', 'Eakamai', false),
  };
  const cls = (i: number, x: ClassKey, teacher: string, branch: string, status: string, review = false) =>
    ({ id: fixtureId(`ca0e700${i}`, suffix), code: `rvwk-${x}-${n}`, name: `Review Week class ${x.toUpperCase()} ${n}`, teacher, branch, status, review });
  const classes: Record<ClassKey, ReturnType<typeof cls>> = {
    a: cls(1, 'a', teacherA, 'Samyan', 'active'), b: cls(2, 'b', teacherOther, 'Pinklao', 'active', true),
    c: cls(3, 'c', adminA, 'Eakamai', 'paused'), d: cls(4, 'd', teacherA, 'Online', 'active'),
    e: cls(5, 'e', teacherOther, 'Pinklao', 'archived'), f: cls(6, 'f', teacherA, 'Samyan', 'active'),
  };
  const ids = Object.fromEntries(plan.map((m, i) => [m.key, fixtureId(`5e0e70${String(i + 1).padStart(2, '0')}`, suffix)])) as Record<string, string>;
  const id = (key: string) => ids[key];
  const meeting = (key: string) => plan.find(m => m.key === key)!;
  const at = (day: number, hhmm: string) => `${days[day]}T${hhmm}:00+07:00`;
  const quoted = (values: string[]) => values.map(value => `'${value}'`).join(',');
  const sessionIds = quoted(Object.values(ids)), classIds = quoted(Object.values(classes).map(c => c.id)), roomIds = quoted(Object.values(rooms).map(r => r.id));
  const cleanup = () => runLocalSql(`delete from public.teaching_logs where session_id in (select id from public.sessions where id in (${sessionIds}) or class_id in (${classIds}));
    delete from public.sessions where id in (${sessionIds}) or class_id in (${classIds});
    delete from public.classes where id in (${classIds});
    delete from public.rooms where id in (${roomIds});`);
  const create = () => runLocalSql(`insert into public.rooms(id,org_id,name,branch,capacity,active,allow_shared) values
    ${Object.values(rooms).map(r => `('${r.id}','${demoOrg}','${r.name}','${r.branch}',12,true,${r.shared})`).join(',\n')};
    insert into public.classes(id,org_id,name,code,teacher_id,branch,status,needs_admin_review) values
    ${Object.values(classes).map(c => `('${c.id}','${demoOrg}','${c.name}','${c.code}','${c.teacher}','${c.branch}','${c.status}',${c.review})`).join(',\n')};
    insert into public.sessions(id,org_id,class_id,teacher_id,room_id,starts_at,ends_at) values
    ${plan.map(m => `('${id(m.key)}','${demoOrg}','${classes[m.cls].id}','${m.teacher}',${m.room ? `'${rooms[m.room].id}'` : 'null'},'${at(m.day, m.from)}','${at(m.toDay ?? m.day, m.to)}')`).join(',\n')};`);
  /** Browser-copy-only clashes for the admin pictures (the database refuses to store them). */
  const adminPatches: Record<string, Record<string, unknown>> = {
    [id('Y')]: { teacher_id: teacherA, room_id: rooms.sy2.id, room_shared: false },
    [id('Q')]: { room_id: rooms.pk1.id, room_shared: false },
    [id('S')]: { teacher_id: teacherOther },
  };
  /** Browser-copy-only clash for the teacher picture: another teacher's meeting moved into Demo Teacher A's room. */
  const teacherPatches: Record<string, Record<string, unknown>> = { [id('TZ')]: { room_id: rooms.sy2.id, room_shared: false } };
  const adminNote = `The database refuses teacher and private-room overlaps (sessions_teacher_free, sessions_room_free), so for these pictures only the browser's copy of the calendar read moves three saved meetings: ${named(days[2])} 10:30–12:00 ${classes.c.code} to Demo Teacher A in ${rooms.sy2.name}; ${named(days[3])} 09:30–11:00 ${classes.e.code} into ${rooms.pk1.name}; ${named(days[3])} 14:00–15:00 ${classes.a.code} to Demo Teacher Other. Nothing is written.`;
  const rowsNote = `Temporary rows: 7 rooms "Review Week … ${n}" (Samyan SY-1, SY-2, SY-shared (sharing allowed); Pinklao PK-1, PK-2; Eakamai EK-1, EK-2), 6 classes ${Object.values(classes).map(c => c.code).join(', ')} (${classes.b.code} awaiting review, ${classes.c.code} paused, ${classes.e.code} archived, ${classes.d.code} Online without a room) and 18 meetings for Demo Teacher A, Demo Teacher Other and Demo Admin A in the week of ${named(days[0])}, removed after the test.`;
  return { slot, n, days, rooms, classes, id, meeting, cleanup, create, adminPatches, teacherPatches, adminNote, rowsNote };
}
type Fixture = ReturnType<typeof weekFixture>;

/** Page helpers for one test. */
function weekPage(page: Page, t: Copy, f: Fixture) {
  const wide = () => (page.viewportSize()?.width ?? 0) >= 768;
  const viewButton = (name: string) => page.locator('.calendar-view-options').getByRole('button', { name, exact: true });
  const weekDate = page.locator('.week-filters input[type=date]');
  const weekBranch = page.locator('.week-filters select').nth(0), weekRoom = page.locator('.week-filters select').nth(1);
  const block = (key: string) => page.locator(`.week-block[data-session-id="${f.id(key)}"]`);
  const heading = (day: number) => page.locator('.week-grid-head .week-day-heading').nth(day);
  const strip = page.locator('.week-day-strip .week-day-shortcut');
  const list = page.locator('.week-day-list');
  const listHeader = list.locator('> header');
  /** A readable list row, found by its class code and exact time range. */
  const row = (key: string) => {
    const m = f.meeting(key);
    return list.locator('.week-list-meeting').filter({ hasText: f.classes[m.cls].code }).filter({ hasText: `${m.from}–${m.to}` });
  };
  const chooseDate = async (date: string) => { await weekDate.fill(date); await expect(weekDate).toHaveValue(date); };
  const openWeek = async (base: '/admin' | '/teach', date: string, blocks: number) => {
    await page.goto(`${base}/calendar`);
    await viewButton(t.week.week).click();
    await expect(viewButton(t.week.week)).toHaveAttribute('aria-pressed', 'true');
    await chooseDate(date);
    await expect(page.locator('.week-block[data-session-id^="5e0e70"]')).toHaveCount(blocks);
  };
  return { wide, viewButton, weekDate, weekBranch, weekRoom, block, heading, strip, list, listHeader, row, chooseDate, openWeek };
}

export { weekFixture, signIn, shot, text, weekPage, settle, noHorizontalScroll, revealInGrid, bangkokDay, lang };
export type { Locale };
