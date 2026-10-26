import { openSignIn } from '../support/sign-in';
import { readFileSync } from 'node:fs';
import { test, expect, type Download, type Locator, type Page, type TestInfo } from '@playwright/test';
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
import { pinAdminLook } from '../support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

// Owner review pack for GPT's Week calendar (dd72a6a3 + fixes a46f859c): Admin/Teacher → Calendar → Week.
// Run only this pack, inside Relief's DB window: REVIEW_TOPIC=week-calendar pnpm review week-calendar.review.ts
// Every test writes a temporary synthetic week (rooms "Review Week …", classes rvwk-a … rvwk-f, 18 meetings) in a
// far-future week of its own (one per project and language), and removes it by exact id in finally, pass or fail.
// Append-only audit rows stay. Existing demo rows are never changed. Rule 27 ("no child's name goes in class, room or
// course names, calendars or .ics files"): every label below is an administrative code, a room label or a demo staff name.
// The database refuses teacher and private-room overlaps (sessions_teacher_free, sessions_room_free), so the clash
// pictures move a few saved meetings in the browser's copy of the calendar read only (page.route); nothing is written.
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
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await page.waitForURL(/\/(teach|admin)$/);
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
/** Text/background contrast of the Active and Awaiting review badges in the selected-day list, from computed styles. */
const statusColours = (page: Page) => page.locator('.week-day-list').evaluate(root => {
  const channel = (value: number) => { const s = value / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  const luminance = (color: string) => { const [r, g, b] = (color.match(/[\d.]+/g) ?? ['0', '0', '0']).slice(0, 3).map(Number).map(channel); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a: string, b: string) => { const [lo, hi] = [luminance(a), luminance(b)].sort((x, y) => x - y); return (hi + 0.05) / (lo + 0.05); };
  const read = (status: string) => {
    const el = root.querySelector(`.week-status[data-status="${status}"]`);
    if (!el) return null;
    const style = getComputedStyle(el);
    return { color: style.color, background: style.backgroundColor, ratio: ratio(style.color, style.backgroundColor) };
  };
  return { active: read('active'), review: read('review') };
});
const checkStatusColours = async (page: Page, theme: string) => {
  const colours = await statusColours(page);
  expect.soft(colours.active, `${theme}: an Active badge is in the list`).not.toBeNull();
  expect.soft(colours.review, `${theme}: an Awaiting review badge is in the list`).not.toBeNull();
  if (!colours.active || !colours.review) return colours;
  expect.soft(colours.active.color, `${theme}: Active and Awaiting review text colours differ`).not.toBe(colours.review.color);
  expect.soft(colours.active.background, `${theme}: Active and Awaiting review backgrounds differ`).not.toBe(colours.review.background);
  expect.soft(colours.active.ratio, `${theme}: Active badge contrast`).toBeGreaterThanOrEqual(4.5);
  expect.soft(colours.review.ratio, `${theme}: Awaiting review badge contrast`).toBeGreaterThanOrEqual(4.5);
  return colours;
};
const ratioText = (colours: Awaited<ReturnType<typeof statusColours>>) =>
  colours.active && colours.review ? `measured ${colours.active.ratio.toFixed(2)}:1 (Active) and ${colours.review.ratio.toFixed(2)}:1 (Awaiting review)` : 'a badge was missing';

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
  // One far-future week (and the Sunday after it) per project and language; no two runs share a week.
  const anchor = Date.parse(`${bangkokDay(500 + slot * 14)}T00:00:00Z`);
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

/** Apply the browser-copy-only patches to every calendar read; remember which meeting ids the read returned. */
async function patchCalendarRead(page: Page, patches: Record<string, Record<string, unknown>>, seen: Set<string>) {
  await page.route('**/rest/v1/rpc/get_calendar_sessions**', async route => {
    const response = await route.fetch();
    const rows: unknown = await response.json();
    await route.fulfill({ response, json: Array.isArray(rows) ? rows.map(row => {
      if (!row || typeof row !== 'object' || typeof (row as { id?: unknown }).id !== 'string') return row;
      const id = (row as { id: string }).id;
      seen.add(id);
      return patches[id] ? { ...row, ...patches[id] } : row;
    }) : rows });
  });
}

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
    await expect(page.locator('.week-block')).toHaveCount(blocks);
  };
  return { wide, viewButton, weekDate, weekBranch, weekRoom, block, heading, strip, list, listHeader, row, chooseDate, openWeek };
}

async function readIcs(download: Download) {
  const path = await download.path();
  const body = readFileSync(path, 'utf8');
  const uids = [...body.matchAll(/^UID:(.+)@algorithmics\.invalid\r?$/gm)].map(m => m[1]).sort();
  const summaries = [...body.matchAll(/^SUMMARY:(.*?)\r?$/gm)].map(m => m[1]);
  return { body, uids, summaries };
}
/** Explicitly marked review-only annotation with the downloaded file's checked facts (as in the payroll deck). */
async function annotate(page: Page, locale: Locale, after: string, details: string) {
  const heading = locale === 'en' ? 'Review-only evidence: actual .ics download verified' : 'หลักฐานเฉพาะการตรวจ: ตรวจไฟล์ .ics ที่ดาวน์โหลดจริงแล้ว';
  await page.evaluate(({ heading, details, after }) => {
    document.getElementById('week-review-evidence')?.remove();
    const note = document.createElement('aside');
    note.id = 'week-review-evidence'; note.setAttribute('aria-label', heading);
    note.style.cssText = 'border:2px dashed #64748b;border-radius:12px;padding:16px;margin:16px 0;background:#f8fafc;color:#0f172a;font:14px/1.6 sans-serif;overflow-wrap:anywhere';
    const strong = document.createElement('strong'); strong.textContent = heading;
    const p = document.createElement('p'); p.textContent = details;
    note.append(strong, p);
    document.querySelector(after)!.after(note);
  }, { heading, details, after });
  return page.locator('#week-review-evidence');
}

for (const locale of ['en', 'th'] as const) {
  test(`${locale} admin Week grid: colours, true durations, clashes, shared room, status badges`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'week-calendar', 'Run with REVIEW_TOPIC=week-calendar and only this review file');
    test.setTimeout(300_000);
    const t = text(locale), f = weekFixture(info, locale), d = f.days;
    const w = weekPage(page, t, f), seen = new Set<string>();
    const where = `admin → ${t.ops.tabs.calendar} → "${t.week.week}" → "${t.week.date}"`;
    f.cleanup();
    try {
      f.create();
      await signIn(page, locale, 'demo.admin.a@example.test');
      await patchCalendarRead(page, f.adminPatches, seen);
      await w.openWeek('/admin', d[1], weekKeys.length);
      const wide = w.wide();

      // 01 The seven-day hour grid, branch/Online colours and the legend.
      const legend = page.locator('.week-legend');
      await expect(legend.locator('li')).toHaveCount(5);
      for (const [i, name] of ['samyan', 'pinklao', 'eakamai', 'online'].entries()) await expect(legend.locator('li').nth(i)).toHaveText(t.dense.branchNames[`branch:${name}`]);
      await expect(legend.locator('li').nth(4)).toHaveText(t.week.other);
      const tones: [string, string][] = [['m60', 'samyan'], ['m90', 'pinklao'], ['m120', 'eakamai'], ['On', 'online']];
      for (const [key, tone] of tones) await expect(w.block(key)).toHaveAttribute('data-branch', tone);
      const accents = await Promise.all(tones.map(([key]) => w.block(key).evaluate(el => getComputedStyle(el).getPropertyValue('--week-accent').trim())));
      expect.soft(new Set(accents).size, `four distinct branch accents (${accents.join(', ')})`).toBe(4);
      await noHorizontalScroll(page, '01');
      if (wide) {
        await expect(page.locator('.week-grid-head .week-day-heading')).toHaveCount(7);
        await revealInGrid([w.block('m60')]);
      }
      const legendText = `${['samyan', 'pinklao', 'eakamai', 'online'].map(b => t.dense.branchNames[`branch:${b}`]).join(', ')}, ${t.week.other}`;
      await shot(page, info, locale, '01-week-grid', 'Admin: the Week timetable',
        `Location: ${where} ${d[1]} (${named(d[1])}). Inspect: the toolbar, the legend "${t.week.branchColours}" and the grid. Expected: "${t.week.week}" is pressed; the title "${t.week.title}" with the Sunday–Saturday range (${d[0]} – ${d[6]}) and previous / "${t.week.today}" / next buttons; the legend lists ${legendText}; ${wide ? `seven day columns (Sunday first) on an hour axis; the Monday blocks are coloured by branch: ${f.classes.a.code} Samyan, ${f.classes.b.code} Pinklao, ${f.classes.c.code} Eakamai (four different accents checked, with Online on Thursday)` : `on a phone the grid is replaced by a seven-day strip and the selected day's list (scene 11)`}; no sideways scrolling. ${evidence} ${f.rowsNote}`,
        wide ? [{ loc: page.locator('.week-toolbar'), label: `"${t.week.title}" with the range and navigation` }, { loc: legend, label: `the legend: ${legendText}` },
          { loc: w.heading(1), label: 'the Monday heading' }, { loc: w.block('m60'), label: `${f.classes.a.code} (Samyan)` },
          { loc: w.block('m90'), label: `${f.classes.b.code} (Pinklao)` }, { loc: w.block('m120'), label: `${f.classes.c.code} (Eakamai)` }]
          : [{ loc: page.locator('.week-toolbar'), label: `"${t.week.title}" with the range and navigation` }, { loc: legend, label: `the legend: ${legendText}` },
            { loc: page.locator('.week-day-strip'), label: 'the seven-day strip' }, { loc: w.row('m60'), label: `${f.classes.a.code} 09:00–10:00 (Samyan colour)` }]);

      // 02 Overlaps side by side with their true heights; a later isolated meeting at full width.
      for (const key of ['m60', 'm90', 'm120', 'iso']) await expect(w.row(key)).toHaveCount(1);
      if (wide) {
        const ticks = await page.locator('.week-hour-axis span').evaluateAll(els => els.slice(0, 2).map(el => parseFloat((el as HTMLElement).style.top)));
        const perMinute = (ticks[1] - ticks[0]) / 60;
        expect.soft(perMinute, 'the model scale read from the hour axis (px per minute)').toBeGreaterThan(0);
        const column = (await page.locator('.week-day-column').nth(1).boundingBox())!;
        const box = async (key: string) => (await w.block(key).boundingBox())!;
        const [b60, b90, b120, bIso] = await Promise.all(['m60', 'm90', 'm120', 'iso'].map(box));
        for (const [b, minutes] of [[b60, 60], [b90, 90], [b120, 120], [bIso, 60]] as const)
          expect.soft(Math.abs(b.height - minutes * perMinute), `${minutes}-minute block height ${b.height}px vs ${minutes * perMinute}px`).toBeLessThanOrEqual(2);
        expect.soft(Math.abs(b90.y - b60.y - 30 * perMinute), '09:30 block starts 30 minutes below 09:00').toBeLessThanOrEqual(2);
        for (const b of [b60, b90, b120]) expect.soft(Math.abs(b.width - column.width / 3), 'each of three overlapping blocks takes a third of the day').toBeLessThanOrEqual(2);
        const xs = [b60, b90, b120].sort((a, b) => a.x - b.x);
        for (let i = 0; i < 2; i++) expect.soft(xs[i].x + xs[i].width, 'overlapping blocks sit side by side, not on top of each other').toBeLessThanOrEqual(xs[i + 1].x + 1);
        expect.soft(Math.abs(bIso.width - column.width), 'the isolated 12:00 meeting regains the full width').toBeLessThanOrEqual(2);
        await revealInGrid([w.block('m60')]);
      }
      // Phone: the grid is hidden and the Monday list is already step 01's second screen, so step 02 is PC and tablet only (Relief).
      if (wide) await shot(page, info, locale, '02-true-durations', 'Admin: overlapping meetings side by side',
        `Location: same week, ${named(d[1])}. Inspect: the Monday column${wide ? '' : ' (phone: the day list)'}. Expected: ${wide ? `09:00–10:00 (${f.classes.a.code}), 09:30–11:00 (${f.classes.b.code}) and 09:00–11:00 (${f.classes.c.code}) share the column in three equal side-by-side parts; their heights are 60, 90 and 120 minutes on the hour axis (checked within 2 px from the axis scale; the 09:30 block starts half an hour lower); the isolated 12:00–13:00 meeting below takes the full column width again; no block is stretched to a minimum height` : `the day list shows the same four meetings with their exact times 09:00–10:00, 09:00–11:00, 09:30–11:00 and 12:00–13:00 (the grid is not shown below 768 px)`}. ${evidence}`,
        wide ? [{ loc: w.heading(1), label: 'the Monday heading' }, { loc: w.block('m60'), label: '09:00–10:00, 60 min' }, { loc: w.block('m90'), label: '09:30–11:00, 90 min' },
          { loc: w.block('m120'), label: '09:00–11:00, 120 min' }, { loc: w.block('iso'), label: '12:00–13:00 at full width' }]
          : ['m60', 'm120', 'm90', 'iso'].map(key => ({ loc: w.row(key), label: `${f.meeting(key).from}–${f.meeting(key).to}` })));

      // 03 A block with both clashes; the day's conflict count.
      await w.chooseDate(d[2]);
      for (const key of ['X', 'Y']) {
        await expect(w.block(key)).toHaveAttribute('data-warning', 'true');
        await expect(w.row(key)).toContainText(t.week.teacherConflict);
        await expect(w.row(key)).toContainText(t.week.roomConflict);
        await expect(w.row(key).locator('.week-warning svg')).toBeVisible();
        expect.soft(await w.block(key).getAttribute('aria-label'), `${key} block's spoken name names both clashes`).toEqual(expect.stringContaining(t.week.roomConflict));
      }
      if (wide) {
        for (const key of ['X', 'Y']) await expect(w.block(key).locator('.week-block-warning svg')).toBeVisible();
        await expect(w.heading(2).locator('small.week-warning')).toHaveText(t.week.conflicts(2));
        await revealInGrid([w.block('X')]);
      } else await expect(w.strip.nth(2).locator('.week-warning')).toHaveText((2).toLocaleString(locale));
      await expect(w.list.locator('> p.week-warning')).toHaveText(t.week.conflicts(2));
      await shot(page, info, locale, '03-both-clashes', 'Admin: one meeting with two clashes',
        `Location: same week → "${t.week.date}" ${d[2]} (${named(d[2])}). Inspect: ${wide ? 'the Tuesday heading, the two 10:00 and 10:30 blocks and ' : 'the Tuesday date in the strip and '}the day list. Expected: ${wide ? `the heading says "${t.week.conflicts(2)}"; both blocks have the warning border and a separate warning icon in the top corner; ` : `the Tuesday date shows the warning icon with 2; `}the list says "${t.week.conflicts(2)}", and the ${f.classes.a.code} 10:00–11:30 and ${f.classes.c.code} 10:30–12:00 rows each say "${t.week.teacherConflict} · ${t.week.roomConflict}" with the warning icon (both reasons, not just one). The count is meetings affected, not pairs. ${evidence} ${f.adminNote}`,
        [...(wide ? [{ loc: w.heading(2), label: `the Tuesday heading "${t.week.conflicts(2)}"` }, { loc: w.block('X'), label: '10:00–11:30 with the warning icon' }, { loc: w.block('Y'), label: '10:30–12:00 with the warning icon' }]
          : [{ loc: w.strip.nth(2), label: 'Tuesday in the strip with the warning icon' }]),
          { loc: w.list.locator('> p.week-warning'), label: `"${t.week.conflicts(2)}"` }, { loc: w.row('X'), label: `10:00–11:30 "${t.week.teacherConflict} · ${t.week.roomConflict}"` },
          { loc: w.row('Y'), label: `10:30–12:00 "${t.week.teacherConflict} · ${t.week.roomConflict}"` }]);

      // 04 The allowed shared room stays calm (no warning), next to two real single clashes.
      await w.chooseDate(d[3]);
      for (const key of ['Sh1', 'Sh2']) {
        await expect(w.block(key)).toHaveAttribute('data-warning', 'false');
        await expect(w.block(key).locator('.week-block-warning')).toHaveCount(0);
        await expect(w.row(key).locator('.week-shared')).toHaveText(t.week.shared);
        await expect(w.row(key).locator('.week-warning')).toHaveCount(0);
      }
      await expect(w.row('P').locator('.week-warning')).toHaveText(t.week.roomConflict);
      await expect(w.row('Q').locator('.week-warning')).toHaveText(t.week.roomConflict);
      await expect(w.row('R').locator('.week-warning')).toHaveText(t.week.teacherConflict);
      await expect(w.row('S').locator('.week-warning')).toHaveText(t.week.teacherConflict);
      await expect(w.list.locator('> p.week-warning')).toHaveText(t.week.conflicts(4));
      if (wide) {
        await expect(w.heading(3).locator('small.week-warning')).toHaveText(t.week.conflicts(4));
        await revealInGrid([w.block('Sh1')]);
      }
      await shot(page, info, locale, '04-shared-room', 'Admin: an allowed shared room stays calm',
        `Location: same week → "${t.week.date}" ${d[3]} (${named(d[3])}). Inspect: the 11:00–12:30 (${f.classes.a.code}, Demo Teacher A) and 11:30–13:00 (${f.classes.c.code}, Demo Admin A) meetings in ${f.rooms.syShared.name}. Expected: they overlap in a room that allows sharing, so both keep the calm branch style with "${t.week.shared}" and no warning border or icon; the same day's real clashes are flagged: 09:00 ${f.classes.b.code} and 09:30 ${f.classes.e.code} "${t.week.roomConflict}" only, 13:00 ${f.classes.c.code} and 14:00 ${f.classes.a.code} "${t.week.teacherConflict}" only; the count is "${t.week.conflicts(4)}". ${evidence} ${f.adminNote}`,
        [...(wide ? [{ loc: w.heading(3), label: `the Wednesday heading "${t.week.conflicts(4)}"` }, { loc: w.block('Sh1'), label: '11:00–12:30, calm' }, { loc: w.block('Sh2'), label: '11:30–13:00, calm' }] : []),
          { loc: w.row('Sh1'), label: `11:00–12:30 "${t.week.shared}"` }, { loc: w.row('Sh2'), label: `11:30–13:00 "${t.week.shared}"` },
          { loc: w.row('Q'), label: `09:30–11:00 "${t.week.roomConflict}" only` }, { loc: w.row('S'), label: `14:00–15:00 "${t.week.teacherConflict}" only` }]);

      // 05 Class-status badges: Active vs Awaiting review (and Paused), colours measured from computed styles.
      await w.chooseDate(d[1]);
      await expect(w.row('m60').locator('.week-status')).toHaveText(`${t.week.status}: ${t.cal.classStatuses.active}`);
      await expect(w.row('m90').locator('.week-status')).toHaveText(`${t.week.status}: ${t.week.review}`);
      await expect(w.row('m120').locator('.week-status')).toHaveText(`${t.week.status}: ${t.cal.classStatuses.paused}`);
      const lightColours = await checkStatusColours(page, 'light theme');
      await shot(page, info, locale, '05-status-badges', 'Admin: class status badges',
        `Location: same week → "${t.week.date}" ${d[1]} → the list "${t.week.list}". Inspect: the status badge in each row. Expected: ${f.classes.a.code} "${t.week.status}: ${t.cal.classStatuses.active}" (green on a pale green), ${f.classes.b.code} "${t.week.status}: ${t.week.review}" (amber on a pale amber), ${f.classes.c.code} "${t.week.status}: ${t.cal.classStatuses.paused}" (dashed outline); the badges carry their meaning in words, independent of the branch colour; Active and Awaiting review use different text and background colours, each at least 4.5:1 (computed styles, ${ratioText(lightColours)}). An archived class (${f.classes.e.code}) is on Wednesday. ${evidence}`,
        [{ loc: w.listHeader, label: `"${t.week.list}" for Monday` }, { loc: w.row('m60'), label: `"${t.cal.classStatuses.active}"` },
          { loc: w.row('m90'), label: `"${t.week.review}"` }, { loc: w.row('m120'), label: `"${t.cal.classStatuses.paused}"` }]);

      // 15 Wide screen (desktop project only): 2560 × 1440.
      if (info.project.name === 'desktop') {
        await page.setViewportSize({ width: 2560, height: 1440 });
        try {
          await expect(w.block('m60')).toBeVisible();
          await noHorizontalScroll(page, '15');
          await revealInGrid([w.block('m60')]);
          await shot(page, info, locale, '15-wide-2560', 'Admin: the Week timetable on a 2560 px screen',
            `Location: same week at a 2560 × 1440 viewport (this picture only; the desktop default is 1440 × 900). Inspect: the layout. Expected: the seven columns widen and stay readable, the hour axis and block heights are unchanged (time scale, not width, sets height); no sideways scroll. The wide-screen side column for the day list is deferred by GPT (P3 12), so the list still sits below the grid. ${evidence}`,
            [{ loc: page.locator('.week-toolbar'), label: 'the toolbar' }, { loc: w.heading(1), label: 'the Monday heading' }, { loc: w.block('m60'), label: '09:00–10:00' }, { loc: w.block('iso'), label: '12:00–13:00' }]);
        } finally { await page.setViewportSize({ width: 1440, height: 900 }); }
      }

      // 01b Today: the current week with today marked (retained demo rows only).
      const today = bangkokDay(0);
      await page.locator('.week-toolbar').getByRole('button', { name: t.week.today, exact: true }).click();
      await expect(w.weekDate).toHaveValue(today);
      if (wide) await expect(page.locator('.week-grid-head .week-day-heading[data-today="true"]')).toHaveCount(1);
      else await expect(w.strip.and(page.locator('[aria-pressed="true"]'))).toHaveCount(1);
      const todayIndex = new Date(`${today}T00:00:00Z`).getUTCDay();
      await shot(page, info, locale, '01b-today', 'Admin: Today shows the current week',
        `Location: same view → "${t.week.today}". Inspect: ${wide ? 'the day headings' : 'the seven-day strip'}. Expected: the current week (Sunday first) with today, ${named(today)}, ${wide ? 'marked by a coloured top line and tint on its heading (only one heading is marked)' : 'selected in the strip'}; the day list shows today. Evidence scope: local demo backend; this week shows the demo's own retained rows, not the synthetic fixture (which lives in a far-future week).`,
        wide ? [{ loc: page.locator('.week-toolbar'), label: 'the toolbar' }, { loc: w.heading(todayIndex), label: 'today\'s heading, marked' }]
          : [{ loc: page.locator('.week-toolbar'), label: 'the toolbar' }, { loc: w.strip.nth(todayIndex), label: 'today, selected in the strip' }]);
    } finally { f.cleanup(); }
  });

  test(`${locale} admin Week filters and Day view`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'week-calendar', 'Run with REVIEW_TOPIC=week-calendar and only this review file');
    test.setTimeout(240_000);
    const t = text(locale), f = weekFixture(info, locale), d = f.days;
    const w = weekPage(page, t, f), seen = new Set<string>();
    f.cleanup();
    try {
      f.create();
      await signIn(page, locale, 'demo.admin.a@example.test');
      await patchCalendarRead(page, f.adminPatches, seen);
      await w.openWeek('/admin', d[3], weekKeys.length);
      const wide = w.wide();

      // 06 Branch filter (Pinklao), then a room filter (PK-1).
      await w.weekBranch.selectOption('branch:pinklao');
      await expect(page.locator('.week-block')).toHaveCount(4);
      // The demo's own Pinklao rooms (e.g. PK.1) are offered too; only Pinklao rooms may be listed.
      const roomOptions = await w.weekRoom.locator('option').allTextContents();
      expect.soft(roomOptions, 'the room list offers both synthetic Pinklao rooms').toEqual(expect.arrayContaining([expect.stringContaining(f.rooms.pk1.name), expect.stringContaining(f.rooms.pk2.name)]));
      for (const other of [f.rooms.sy1, f.rooms.ek1]) expect.soft(roomOptions.filter(o => o.includes(other.name)), `the room list leaves out ${other.name}`).toEqual([]);
      await w.weekRoom.selectOption(f.rooms.pk1.id);
      await expect(page.locator('.week-block')).toHaveCount(3);
      for (const key of ['m90', 'P', 'Q']) await expect(w.block(key)).toHaveCount(1);
      await expect(w.row('P')).toHaveCount(1);
      await expect(w.row('Q').locator('.week-warning')).toHaveText(t.week.roomConflict);
      await expect(w.list.locator('> p.week-warning')).toHaveText(t.week.conflicts(2));
      if (wide) {
        await expect(w.heading(3).locator('small.week-warning')).toHaveText(t.week.conflicts(2));
        await expect(w.heading(3).locator('small').first()).toHaveText(t.week.count(2));
        await revealInGrid([w.block('m90'), w.block('P')]);
      }
      await noHorizontalScroll(page, '06');
      await shot(page, info, locale, '06-branch-room-filter', 'Admin: filter the week by branch and room',
        `Location: same view → "${t.dense.branch}" ${t.dense.branchNames['branch:pinklao']} → "${t.dense.room}" ${f.rooms.pk1.name} (week of ${named(d[0])}). Inspect: the filters and the remaining meetings. Expected: after the branch choice the room list offers "${t.week.allRooms}" and Pinklao rooms only (the two synthetic ones and the demo's own Pinklao rooms; Samyan and Eakamai rooms are left out, checked), and the week shows 4 meetings; after the room choice 3 remain (Monday 09:30 ${f.classes.b.code}, Wednesday 09:00 ${f.classes.b.code} and 09:30 ${f.classes.e.code}); Wednesday still says "${t.week.conflicts(2)}" (visible meetings affected, the filtered-away teacher clash is not counted) and the 09:30 row says "${t.week.roomConflict}". ${evidence} ${f.adminNote}`,
        [{ loc: page.locator('.week-filters'), label: `"${t.dense.branch}" ${t.dense.branchNames['branch:pinklao']}, "${t.dense.room}" ${f.rooms.pk1.name}` },
          ...(wide ? [{ loc: w.heading(3), label: `Wednesday "${t.week.count(2)}", "${t.week.conflicts(2)}"` }, { loc: w.block('m90'), label: 'Monday 09:30–11:00' }, { loc: w.block('P'), label: 'Wednesday 09:00–10:00' }, { loc: w.block('Q'), label: 'Wednesday 09:30–11:00' }]
            : [{ loc: w.strip.nth(3), label: 'Wednesday in the strip' }]),
          { loc: w.row('P'), label: '09:00–10:00' }, { loc: w.row('Q'), label: `09:30–11:00 "${t.week.roomConflict}"` }]);

      // 07 Open Day from the Wednesday heading: the filters are carried; previous / Today / next.
      const dayControls = page.locator('.calendar-day-controls');
      const dayDate = dayControls.locator('input[type=date]');
      const agenda = page.locator('.dense-day-agenda');
      const dayBranch = agenda.locator('.dense-day-controls select').nth(0), dayRoom = agenda.locator('.dense-day-controls select').nth(1);
      const dayRow = (key: string) => agenda.locator('.dense-day-session').filter({ hasText: f.classes[f.meeting(key).cls].code }).filter({ hasText: f.meeting(key).from });
      if (wide) await w.heading(3).getByRole('button').click();
      else await w.viewButton(t.week.day).click();
      await expect(w.viewButton(t.week.day)).toHaveAttribute('aria-pressed', 'true');
      await expect(dayDate).toHaveValue(d[3]);
      if (wide) await expect.soft(dayDate, 'focus moves to the Day date after opening a heading').toBeFocused();
      await expect(dayBranch).toHaveValue('branch:pinklao');
      await expect(dayRoom).toHaveValue(f.rooms.pk1.id);
      await expect(agenda.locator('.dense-day-session')).toHaveCount(2);
      await expect(dayRow('Q').locator('.day-conflict')).toHaveText(t.lanes.roomConflict);
      for (const name of [t.week.previousDay, t.week.today, t.week.nextDay]) await expect(dayControls.getByRole('button', { name, exact: true })).toBeVisible();
      await expect.soft(agenda.locator('.day-conflict-total'), 'the Day line counts the meetings shown, as Week does (GPT 4d246d35)').toHaveText(t.lanes.conflicts(2));
      await shot(page, info, locale, '07-open-day', 'Admin: from a Week day heading to Day view',
        `Location: same view → ${wide ? `the Wednesday heading ("${t.week.openDay}")` : `the Wednesday date in the strip → "${t.week.day}" (the day headings are part of the grid, which phones do not show)`}. Inspect: the Day controls and filters. Expected: "${t.week.day}" is pressed and "${t.week.date}" is ${d[3]}${wide ? ' (keyboard focus moves to it, checked)' : ''}; the "${t.week.previousDay}", "${t.week.today}" and "${t.week.nextDay}" buttons sit beside it; "${t.dense.branch}" is still ${t.dense.branchNames['branch:pinklao']} and "${t.dense.room}" still ${f.rooms.pk1.name}; two meetings remain, the 09:30 one with "${t.lanes.roomConflict}"; the day's warning line says "${t.lanes.conflicts(2)}": Day counts the meetings shown, the same as Week, while a hidden meeting can still be the reason for a flag. ${evidence} ${f.adminNote}`,
        [{ loc: dayControls, label: `"${t.week.date}" ${d[3]} with previous / "${t.week.today}" / next` }, { loc: agenda.locator('.dense-day-controls'), label: `the carried filters ${t.dense.branchNames['branch:pinklao']} / ${f.rooms.pk1.name}` },
          { loc: dayRow('P'), label: '09:00–10:00' }, { loc: dayRow('Q'), label: `09:30–11:00 "${t.lanes.roomConflict}"` }]);

      // 08 Next day steps one day; the Online class without a room is listed under Online.
      await dayControls.getByRole('button', { name: t.week.nextDay, exact: true }).click();
      await expect(dayDate).toHaveValue(d[4]);
      await expect(agenda.locator('.dense-day-session')).toHaveCount(0);
      await expect.soft(agenda.locator('.dense-day-empty')).toHaveText(t.dense.noMatches);
      await dayBranch.selectOption('branch:online');
      await expect(dayRoom).toHaveValue('');
      const online = agenda.locator('.dense-day-group');
      await expect(online).toHaveCount(1);
      await expect(online.locator('h3 > span')).toHaveText(t.dense.branchNames['branch:online']);
      await expect(dayRow('On')).toContainText(`${t.dense.room}: ${t.lanes.roomUnassigned}`);
      await shot(page, info, locale, '08-day-next-online', 'Admin: the next day, an Online class without a room',
        `Location: same Day view → "${t.week.nextDay}" → "${t.dense.branch}" ${t.dense.branchNames['branch:online']}. Inspect: the date and the Online group. Expected: "${t.week.date}" moves one day to ${d[4]} (${named(d[4])}); with the carried Pinklao / ${f.rooms.pk1.name} filters the day first said "${t.dense.noMatches}" (checked); after choosing ${t.dense.branchNames['branch:online']} the room filter resets and one group "${t.dense.branchNames['branch:online']}" lists ${f.classes.d.code} 10:00–11:30 with "${t.dense.room}: ${t.lanes.roomUnassigned}" (the class's own branch is used because the meeting has no room). "${t.week.previousDay}" then returns to ${d[3]} (checked, not pictured). ${evidence}`,
        [{ loc: dayControls, label: `"${t.week.date}" ${d[4]}` }, { loc: online.locator('h3'), label: `the "${t.dense.branchNames['branch:online']}" group` }, { loc: dayRow('On'), label: `${f.classes.d.code} "${t.lanes.roomUnassigned}"` }]);
      await dayControls.getByRole('button', { name: t.week.previousDay, exact: true }).click();
      await expect(dayDate).toHaveValue(d[3]);
    } finally { f.cleanup(); }
  });

  test(`${locale} admin keyboard Sat→Sun, Month view and dark theme`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'week-calendar', 'Run with REVIEW_TOPIC=week-calendar and only this review file');
    test.setTimeout(240_000);
    const t = text(locale), f = weekFixture(info, locale), d = f.days;
    const w = weekPage(page, t, f), seen = new Set<string>();
    f.cleanup();
    try {
      f.create();
      await signIn(page, locale, 'demo.admin.a@example.test');
      await patchCalendarRead(page, f.adminPatches, seen);
      await w.openWeek('/admin', d[6], weekKeys.length);
      const wide = w.wide();

      // 09 Saturday → Sunday with the keyboard: focus stays on "Next day" while the next week loads.
      const previousDay = w.list.getByRole('button', { name: t.week.previousDay, exact: true });
      const nextDay = w.list.getByRole('button', { name: t.week.nextDay, exact: true });
      const night = w.list.locator('.week-list-meeting').filter({ hasText: f.classes.a.code }).filter({ hasText: '23:00–00:30' });
      await expect(night.locator('.week-list-time small')).toHaveText(t.week.later);
      await previousDay.focus();
      await page.keyboard.press('Tab');
      await expect(nextDay).toBeFocused();
      await shot(page, info, locale, '09a-saturday', 'Admin: Saturday, keyboard on "Next day"',
        `Location: same view → "${t.week.date}" ${d[6]} (${named(d[6])}) → Tab to "${t.week.nextDay}" in "${t.week.list}". Inspect: the list and the focused button. Expected: the 23:00–00:30 ${f.classes.a.code} meeting shows "${t.week.later}"; "${t.week.nextDay}" has the keyboard focus ring. ${evidence}`,
        [{ loc: w.listHeader, label: `"${t.week.list}" with the focused "${t.week.nextDay}"` }, { loc: night, label: `23:00–00:30 "${t.week.later}"` }]);
      await page.keyboard.press('Enter');
      await expect(w.weekDate).toHaveValue(d[7]);
      await expect(page.locator('.week-block')).toHaveCount(2);
      await expect(night.locator('.week-list-time small')).toHaveText(t.week.earlier);
      await settle(page);
      const focused = await page.evaluate(() => ({ label: document.activeElement?.getAttribute('aria-label') ?? '', inList: !!document.activeElement?.closest('.week-day-list') }));
      expect.soft(focused, 'focus stays on the list\'s Next day control after the new week loads').toEqual({ label: t.week.nextDay, inList: true });
      await shot(page, info, locale, '09b-sunday-next-week', 'Admin: Sunday in the next week, focus kept',
        `Location: same list → Enter on "${t.week.nextDay}". Inspect: the week range, the list and the focus. Expected: the selected day is ${d[7]} (${named(d[7])}), so the next week loads (range ${d[7]} onward); "${t.week.nextDay}" still has the keyboard focus after loading (document.activeElement checked: ${focused.label === t.week.nextDay && focused.inList ? 'kept' : 'NOT kept'}); the list shows the overnight ${f.classes.a.code} 23:00–00:30 with "${t.week.earlier}" and ${f.classes.b.code} 10:00–11:00. ${evidence}`,
        [{ loc: page.locator('.week-toolbar'), label: 'the new range' }, { loc: w.listHeader, label: `Sunday with the focused "${t.week.nextDay}"` },
          { loc: night, label: `23:00–00:30 "${t.week.earlier}"` }, { loc: w.row('sun'), label: '10:00–11:00' }]);

      // 10 Month still works.
      await w.viewButton(t.week.month).click();
      const calendar = page.locator('.ops-calendar-layout .session-calendar');
      await calendar.locator('.calendar-month-control input').fill(d[1].slice(0, 7));
      const monday = calendar.locator('.calendar-date').filter({ has: page.locator(`time[datetime="${d[1]}"]`) });
      await expect(monday.locator('.calendar-date-count')).toHaveText('4');
      await monday.click();
      const agenda = page.locator('.dense-day-agenda');
      await expect(agenda.locator('.dense-day-total strong')).toHaveText('4');
      await expect(agenda.locator('.dense-day-session')).toHaveCount(4);
      await shot(page, info, locale, '10-month-still-works', 'Admin: Month view is unchanged',
        `Location: same page → "${t.week.month}" → month ${d[1].slice(0, 7)} → day ${d[1]}. Inspect: the month and the day below. Expected: "${t.week.month}" is pressed; the month grid shows 4 on ${d[1]}; choosing it lists the 4 Monday meetings ("4 ${t.dense.sessions}") as before the Week change. ${evidence}`,
        [{ loc: w.viewButton(t.week.month), label: `"${t.week.month}" pressed` }, { loc: monday, label: `${d[1]} with 4` }, { loc: agenda.locator('.dense-day-total'), label: `4 ${t.dense.sessions}` }]);

      // 12 Dark theme of the week grid and badges (review-only: staff accounts have no theme setting).
      await w.viewButton(t.week.week).click();
      await w.chooseDate(d[1]);
      await expect(page.locator('.week-block')).toHaveCount(weekKeys.length);
      const html = page.locator('html');
      const original = await html.getAttribute('data-theme');
      try {
        await html.evaluate(el => el.setAttribute('data-theme', 'dark'));
        const darkColours = await checkStatusColours(page, 'dark theme');
        if (wide) await revealInGrid([w.block('m60')]);
        await shot(page, info, locale, '12-dark-theme', 'Admin: the Week timetable in the dark theme',
          `Location: same week, ${named(d[1])}, with the page switched to the dark theme. Inspect: the grid, the legend and the status badges. Expected: dark surfaces with lighter branch accents (separate dark tokens), readable text in blocks and list; "${t.cal.classStatuses.active}" and "${t.week.review}" keep different colours, each at least 4.5:1 (computed styles, ${ratioText(darkColours)}). Review-only: staff accounts have no theme choice in the app, so this picture sets data-theme="dark" on the page (the app's dark tokens; the accent colour stays the staff default). ${evidence}`,
          [...(wide ? [{ loc: w.heading(1), label: 'the Monday heading' }, { loc: w.block('m60'), label: `${f.classes.a.code} (Samyan)` }, { loc: w.block('m90'), label: `${f.classes.b.code} (Pinklao)` }] : [{ loc: page.locator('.week-legend'), label: 'the legend' }]),
            { loc: w.row('m60'), label: `"${t.cal.classStatuses.active}"` }, { loc: w.row('m90'), label: `"${t.week.review}"` }]);
      } finally { await html.evaluate((el, value) => value === null ? el.removeAttribute('data-theme') : el.setAttribute('data-theme', value), original); }
    } finally { f.cleanup(); }
  });

  test(`${locale} phone seven-day strip`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'week-calendar', 'Run with REVIEW_TOPIC=week-calendar and only this review file');
    test.skip(info.project.name !== 'phone', 'The strip replaces the grid below 768 px; phone only');
    test.setTimeout(180_000);
    const t = text(locale), f = weekFixture(info, locale), d = f.days;
    const w = weekPage(page, t, f), seen = new Set<string>();
    f.cleanup();
    try {
      f.create();
      await signIn(page, locale, 'demo.admin.a@example.test');
      await patchCalendarRead(page, f.adminPatches, seen);
      await w.openWeek('/admin', d[3], weekKeys.length);
      const counts = [0, 4, 2, 6, 2, 2, 1];

      // 11 The strip: date, count and conflict icon per day; 44 × 44 targets; tapping a day.
      await expect(w.strip).toHaveCount(7);
      await expect(page.locator('.week-time-grid')).toBeHidden();
      for (const [i, count] of counts.entries()) await expect(w.strip.nth(i).locator('small')).toHaveText(count.toLocaleString(locale));
      await expect(w.strip.nth(3).locator('.week-warning')).toHaveText((4).toLocaleString(locale));
      await expect(w.strip.nth(3)).toHaveAttribute('aria-pressed', 'true');
      await expect(w.strip.nth(3)).toHaveAttribute('aria-label', new RegExp(escapeRe(t.week.conflicts(4))));
      const smallTargets = async () => w.strip.evaluateAll(els => els.map(el => el.getBoundingClientRect()).filter(r => r.width < 44 || r.height < 44).map(r => `${Math.round(r.width)}×${Math.round(r.height)}`));
      expect.soft(await smallTargets(), 'every strip date is at least 44 × 44 px').toEqual([]);
      await noHorizontalScroll(page, '11');
      await w.strip.nth(2).click();
      await expect(w.weekDate).toHaveValue(d[2]);
      await expect(w.strip.nth(2)).toHaveAttribute('aria-pressed', 'true');
      await expect(w.row('X')).toContainText(t.week.roomConflict);
      await shot(page, info, locale, '11-phone-strip', 'Phone: the seven-day strip',
        `Location: admin (phone) → ${t.ops.tabs.calendar} → "${t.week.week}" → week of ${named(d[0])} → tap Tuesday in "${t.week.dayOverview}". Inspect: the strip and the list. Expected: seven dates (Sunday first), each with its weekday, day number and meeting count (0, 4, 2, 6, 2, 2, 1), Tuesday and Wednesday with the warning icon (2 and 4); every date is at least 44 × 44 px (checked) and the page does not scroll sideways (checked); the tapped Tuesday is highlighted and the list below shows its two clashing meetings. ${evidence} ${f.adminNote}`,
        [{ loc: page.locator('.week-day-strip'), label: 'the seven-day strip' }, { loc: w.listHeader, label: 'Tuesday\'s list heading' }, { loc: w.row('X'), label: `10:00–11:30 with "${t.week.roomConflict}"` }]);

      // 11b At 320 px the strip wraps four then three.
      await page.setViewportSize({ width: 320, height: 844 });
      try {
        await expect(w.strip.nth(6)).toBeVisible();
        const tops = await w.strip.evaluateAll(els => els.map(el => Math.round(el.getBoundingClientRect().top)));
        expect.soft(new Set(tops.slice(0, 4)).size, 'first row: four dates').toBe(1);
        expect.soft(new Set(tops.slice(4)).size, 'second row: three dates').toBe(1);
        expect.soft(tops[4], 'the fifth date starts the second row').toBeGreaterThan(tops[0]);
        expect.soft(await smallTargets(), 'every strip date is at least 44 × 44 px at 320 px').toEqual([]);
        await noHorizontalScroll(page, '11b');
        await shot(page, info, locale, '11b-phone-320', 'Phone 320 px: the strip wraps 4 + 3',
          `Location: the same strip at a 320 px wide viewport (this picture only; the phone default is 390 × 844). Inspect: the strip. Expected: four dates in the first row and three in the second (positions checked), each still at least 44 × 44 px; no sideways scroll. ${evidence}`,
          [{ loc: page.locator('.week-day-strip'), label: 'the strip in two rows' }]);
      } finally { await page.setViewportSize({ width: 390, height: 844 }); }
    } finally { f.cleanup(); }
  });

  test(`${locale} teacher Week: own meetings with an authorized clash`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'week-calendar', 'Run with REVIEW_TOPIC=week-calendar and only this review file');
    test.setTimeout(180_000);
    const t = text(locale), f = weekFixture(info, locale), d = f.days;
    const w = weekPage(page, t, f), seen = new Set<string>();
    const own = weekKeys.filter(key => f.meeting(key).teacher === teacherA);
    f.cleanup();
    try {
      f.create();
      await signIn(page, locale, 'demo.teacher.a@example.test');
      await patchCalendarRead(page, f.teacherPatches, seen);
      await w.openWeek('/teach', d[5], own.length);
      const wide = w.wide();

      // 13 Only Demo Teacher A's meetings are drawn; the other teacher's meeting in a class A teaches is conflict context.
      for (const key of own) await expect(w.block(key)).toHaveCount(1);
      await expect(w.block('TZ')).toHaveCount(0);
      expect(seen.has(f.id('TZ')), 'the RLS-scoped read returned the other teacher\'s meeting as context').toBe(true);
      expect.soft(seen.has(f.id('Y')), 'a meeting in a class the teacher neither teaches nor holds is not read').toBe(false);
      const names = await page.locator('.week-block').evaluateAll(els => els.map(el => el.getAttribute('aria-label') ?? ''));
      expect.soft(names.filter(name => !name.includes('Demo Teacher A')), 'every drawn meeting is Demo Teacher A\'s').toEqual([]);
      await expect(w.block('TW')).toHaveAttribute('data-warning', 'true');
      await expect(w.row('TW').locator('.week-warning')).toHaveText(t.week.roomConflict);
      await expect(w.list.locator('.week-list-meeting')).toHaveCount(1);
      await expect(w.list.locator('> p.week-warning')).toHaveText(t.week.conflicts(1));
      if (wide) {
        await expect(w.heading(5).locator('small.week-warning')).toHaveText(t.week.conflicts(1));
        await revealInGrid([w.block('TW')]);
      }
      // Teachers get class, course, class status and meeting status filters; teacher and account filters are admin-only.
      await expect.soft(page.locator('.calendar-filters select'), 'no teacher or account filter for a teacher').toHaveCount(4);
      await shot(page, info, locale, '13-teacher-own-week', 'Teacher: own meetings, clash still flagged',
        `Location: teacher demo.teacher.a@example.test → ${t.ops.tabs.calendar} → "${t.week.week}" → "${t.week.date}" ${d[5]} (${named(d[5])}). Inspect: the drawn meetings and the Friday warning. Expected: only Demo Teacher A's ${own.length} meetings of the week are drawn (checked by their spoken names); the teacher filter is not offered (admin only); Friday's 15:00–16:30 ${f.classes.a.code} has the warning icon and "${t.week.roomConflict}", and the heading/list say "${t.week.conflicts(1)}": the clashing meeting (${f.classes.f.code} 15:30–17:00, Demo Teacher Other, in a class Demo Teacher A teaches) is read as authorized context but not drawn. ${evidence} The room clash cannot be stored (sessions_room_free), so for this picture only the browser's copy of the read moves that ${f.classes.f.code} meeting into ${f.rooms.sy2.name}; nothing is written. Which rows the teacher may read is the live database's (RLS) decision.`,
        [...(wide ? [{ loc: w.heading(5), label: `Friday "${t.week.conflicts(1)}"` }, { loc: w.block('TW'), label: '15:00–16:30 with the warning icon' }] : [{ loc: w.strip.nth(5), label: 'Friday in the strip' }]),
          { loc: w.row('TW'), label: `15:00–16:30 "${t.week.roomConflict}"` }]);
    } finally { f.cleanup(); }
  });

  test(`${locale} admin export this week and this day (.ics)`, async ({ page }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'week-calendar', 'Run with REVIEW_TOPIC=week-calendar and only this review file');
    test.setTimeout(240_000);
    const t = text(locale), f = weekFixture(info, locale), d = f.days;
    const w = weekPage(page, t, f), seen = new Set<string>();
    const codes = new Set(Object.values(f.classes).map(c => c.code));
    const forbidden = [...Object.values(f.classes).map(c => c.name), 'Demo Student', 'Review Week class'];
    f.cleanup();
    try {
      f.create();
      await signIn(page, locale, 'demo.admin.a@example.test');
      await patchCalendarRead(page, f.adminPatches, seen);
      await w.openWeek('/admin', d[1], weekKeys.length);
      const exportButton = (name: string) => page.locator('.ops-toolbar').getByRole('button', { name, exact: true });

      // 14a Export this week.
      await expect(exportButton(t.week.exportWeek)).toBeEnabled();
      const [weekDownload] = await Promise.all([page.waitForEvent('download'), exportButton(t.week.exportWeek).click()]);
      const week = await readIcs(weekDownload);
      expect(weekDownload.suggestedFilename()).toBe('algorithmics-classes.ics');
      expect.soft(week.uids, 'the week file holds exactly this week\'s scheduled meetings').toEqual(weekKeys.map(f.id).sort());
      expect.soft(week.uids, 'the next Sunday is not in this week').not.toContain(f.id('sun'));
      expect.soft(week.summaries.filter(s => !codes.has(s)), 'every SUMMARY is an administrative class code').toEqual([]);
      for (const name of forbidden) expect.soft(week.body, `the .ics has no "${name}"`).not.toContain(name);
      expect.soft(week.body.startsWith('BEGIN:VCALENDAR'), 'an iCalendar file').toBe(true);
      const weekNote = await annotate(page, locale, '.ops-toolbar', `${weekDownload.suggestedFilename()} · ${week.uids.length} VEVENT · SUMMARY = ${[...new Set(week.summaries)].sort().join(', ')} · no class names, no pupil names`);
      await shot(page, info, locale, '14a-export-week', 'Admin: export this week',
        `Location: admin → ${t.ops.tabs.calendar} → "${t.week.week}" → week of ${named(d[0])} → "${t.week.exportWeek}". Inspect: the button and the dashed review-only box (not product UI). Expected: the button says "${t.week.exportWeek}"; the actual downloaded file ${weekDownload.suggestedFilename()} (bytes read and checked) holds the ${weekKeys.length} meetings of this week, not the next Sunday's; each SUMMARY is a class code (${[...codes].sort().join(', ')}) and LOCATION a room label: no class names and no pupil names, as rule 27 requires ("no child's name goes in class, room or course names, calendars or .ics files"). ${evidence} Room labels in the file follow the browser-copy moves described in scene 03.`,
        [{ loc: exportButton(t.week.exportWeek), label: `"${t.week.exportWeek}"` }, { loc: weekNote, label: 'the review-only file check' }]);
      await weekNote.evaluate(el => el.remove());

      // 14b Export this day: Day view on Wednesday with the Pinklao branch filter carried from Week.
      await w.chooseDate(d[3]);
      await w.weekBranch.selectOption('branch:pinklao');
      await w.viewButton(t.week.day).click();
      await expect(page.locator('.calendar-day-controls input[type=date]')).toHaveValue(d[3]);
      await expect(exportButton(t.week.exportDay)).toBeEnabled();
      const [dayDownload] = await Promise.all([page.waitForEvent('download'), exportButton(t.week.exportDay).click()]);
      const day = await readIcs(dayDownload);
      expect(dayDownload.suggestedFilename()).toBe('algorithmics-classes.ics');
      expect.soft(day.uids, 'the day file honours the day and the Pinklao filter').toEqual([f.id('P'), f.id('Q')].sort());
      for (const name of forbidden) expect.soft(day.body, `the day .ics has no "${name}"`).not.toContain(name);
      const dayNote = await annotate(page, locale, '.ops-toolbar', `${dayDownload.suggestedFilename()} · ${day.uids.length} VEVENT (${d[3]}, ${t.dense.branchNames['branch:pinklao']}) · SUMMARY = ${[...new Set(day.summaries)].sort().join(', ')} · no class names, no pupil names`);
      await shot(page, info, locale, '14b-export-day', 'Admin: export this day with a branch filter',
        `Location: same page → "${t.week.date}" ${d[3]} → "${t.dense.branch}" ${t.dense.branchNames['branch:pinklao']} → "${t.week.day}" → "${t.week.exportDay}". Inspect: the button and the dashed review-only box. Expected: the button now says "${t.week.exportDay}"; the downloaded file holds only that day's two Pinklao meetings (${f.classes.b.code} 09:00 and ${f.classes.e.code} 09:30, checked by id), with class codes only. ${evidence}`,
        [{ loc: exportButton(t.week.exportDay), label: `"${t.week.exportDay}"` }, { loc: dayNote, label: 'the review-only file check' }]);
      await dayNote.evaluate(el => el.remove());
    } finally { f.cleanup(); }
  });
}
