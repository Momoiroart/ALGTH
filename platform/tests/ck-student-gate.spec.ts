import { test, expect, type Page } from '@playwright/test';
import { openSignIn } from './support/sign-in';
import {
  demoOrg, fixtureId, fixtureUsername, readLocalSql, removeFixtureSql, runLocalSql, seedPassword, studentAccountSql,
} from './support/local-db';
import { knightTasks } from '../apps/web/src/features/student/players/knight/tasks';
import { readBoard, startState, tap } from '../apps/web/src/features/student/players/knight/rules';

// Batch 1 B2 — the Coding Knight student gate on the real signed-in page.
// A synthetic student of their own class, the Coding Knight course assigned and every ck-l lesson open.
// Fixture rows are removed after every test so the seeded demo school is left as the seed made it.
const ckCourse = 'd1000000-0000-4000-8000-000000000009';
const ckVersion = 'd1000000-0000-4000-8000-000000000109';
const ckL1 = 'f1900000-0000-4000-8000-000000000101';
const ckL6 = 'f1900000-0000-4000-8000-000000000106';
const ckL8 = 'f1900000-0000-4000-8000-000000000108';
const ckL10 = 'f1900000-0000-4000-8000-000000000110';
const ckL11 = 'f1900000-0000-4000-8000-000000000111';
const teacher = '00000000-0000-4000-8000-000000000003';

function ckLearner(slot: number) {
  const id = fixtureId('00000000', 700 + slot);
  const classId = fixtureId('c1000000', 700 + slot);
  const username = fixtureUsername('ck', slot);
  const teardown = `
delete from public.class_lesson_access where class_id='${classId}';
delete from public.class_courses where class_id='${classId}';
${removeFixtureSql(id, classId)}`;
  runLocalSql(`${teardown}
${studentAccountSql(id, username, 'CK Learner', false)}
insert into public.classes(id,org_id,name,teacher_id) values('${classId}','${demoOrg}','CK Class ${slot}','${teacher}') on conflict(id) do nothing;
insert into public.class_courses(org_id,class_id,course_id,version_id) values('${demoOrg}','${classId}','${ckCourse}','${ckVersion}') on conflict do nothing;
insert into public.class_members(org_id,class_id,student_id) values('${demoOrg}','${classId}','${id}') on conflict do nothing;
insert into public.class_lesson_access(org_id,class_id,course_id,lesson_id,state)
select '${demoOrg}','${classId}',l.course_id,l.id,'open' from public.lessons l where l.course_id='${ckCourse}'
on conflict(org_id,class_id,lesson_id) do update set state='open';`);
  return { id, classId, username, remove: () => runLocalSql(teardown) };
}

async function signIn(page: Page, user: string, locale: 'en' | 'th') {
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await page.locator('#login-identifier').fill(user);
  await page.locator('#login-password').fill(seedPassword);
  await page.locator('form .auth-primary').click();
  await expect(page).toHaveURL(/\/learn$/);
}

/** The shortest winning program for a stage, from the same rules engine the player runs. */
function solve(task: (typeof knightTasks)[number]): string[] {
  const board = readBoard(task);
  const seen = new Set<string>();
  const queue: { state: ReturnType<typeof startState>; path: string[] }[] = [{ state: startState(board), path: [] }];
  while (queue.length) {
    const { state, path } = queue.shift()!;
    if (state.won) return path;
    const id = JSON.stringify([state.at, state.lit, state.planted, state.scared, state.crates, state.filledGaps, state.clearedGuardians, state.collectedKeys, state.openedLocks]);
    if (seen.has(id)) continue;
    seen.add(id);
    for (const key of board.keys) {
      const { state: next, outcome } = tap(board, state, key);
      const kind = outcome.kind;
      if (kind === 'blocked' || kind === 'pit-trap' || kind === 'gate-closed' || kind.startsWith('no-')
        || kind === 'already-lit' || kind === 'already-planted' || kind === 'well-early') continue;
      queue.push({ state: next, path: [...path, key] });
    }
  }
  throw new Error(`${task.id}: no winning program found`);
}

/** Plays one grid stage by pressing the dock key for every tap of its winning program. */
async function playStage(page: Page, taps: readonly string[]) {
  for (const key of taps) await page.locator(`.kit-move-key[data-key="${key}"]`).click();
  await expect(page.locator('.ck-after')).toBeVisible({ timeout: 20_000 });
}

const progress = (student: string, lesson: string, column: string) =>
  `select coalesce(${column}::text,'') from public.lesson_progress where student_id='${student}' and lesson_id='${lesson}'`;

const shot = async (page: Page, info: { project: { name: string } }, name: string) => {
  await page.screenshot({ path: `C:/prototype1/review/2026-11-25_ck-batch1-gate/${name}-${info.project.name}.png`, fullPage: false });
  // Also capture dark theme view for visual contrast scoring
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
  await page.waitForTimeout(200);
  await page.screenshot({ path: `C:/prototype1/review/2026-11-25_ck-batch1-gate/${name}-dark-${info.project.name}.png`, fullPage: false });
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
};

test('a Coding Knight stage is saved and survives a reload', async ({ page }, info) => {
  test.setTimeout(300_000);
  const learner = ckLearner(0);
  try {
    await signIn(page, learner.username, 'en');
    await page.goto(`/learn/lesson/${ckL1}`);
    await expect(page.locator('.kit-grid-tile').first()).toBeVisible({ timeout: 40_000 });
    await playStage(page, solve(knightTasks[0]));
    // The draft is written through onProgress and lands in lesson_progress.
    await expect.poll(() => readLocalSql(progress(learner.id, ckL1, 'draft_code')), { timeout: 20_000 })
      .toContain(knightTasks[0].id);
    await page.reload();
    // After the reload the trail reads the finished stage back: stop 1 done, and the player resumes on stop 2.
    // The stop's aria-label starts with its number, so this check does not depend on the interface language.
    await expect(page.locator('.kit-trail-stop[aria-current="step"]')).toHaveAttribute('aria-label', /^2,/, { timeout: 40_000 });
    await expect(page.locator('.kit-trail-stop:not([disabled]):not([aria-current])')).toHaveCount(1);
    await shot(page, info, 'ck-l1-resume-en');
  } finally { learner.remove(); }
});

test('the later board shows the rebuilt board tiles', async ({ page }, info) => {
  test.setTimeout(180_000);
  const learner = ckLearner(4);
  try {
    // A saved draft with stages 1-11 finished opens stage 12, the tile-heaviest board of Module 1.
    const stars = Object.fromEntries(Array.from({ length: 11 }, (_, i) => [`ck-t${i + 1}`, 3]));
    runLocalSql(`insert into public.lesson_progress(org_id, student_id, lesson_id, content_version, status, draft_code, attempts)
      values('${demoOrg}','${learner.id}','${ckL1}','ck-l1-2026-11-v2','started','${JSON.stringify({ v: 2, stars })}',1);`);
    await signIn(page, learner.username, 'en');
    await page.goto(`/learn/lesson/${ckL1}`);
    await expect(page.locator('.kit-grid-tile').first()).toBeVisible({ timeout: 40_000 });
    await shot(page, info, 'ck-l1-stage12-tiles-en');
  } finally { learner.remove(); }
});

test('the L8 Dragon Tower board draws the star plates behind the grid', async ({ page }, info) => {
  test.setTimeout(180_000);
  const learner = ckLearner(5);
  try {
    await signIn(page, learner.username, 'en');
    await page.goto(`/learn/lesson/${ckL8}`);
    await expect(page.locator('.kit-grid-tile').first()).toBeVisible({ timeout: 40_000 });
    // The star theme paints two backdrop plates; the grid must stay on top of them.
    await expect(page.locator('[data-world="star"]')).toHaveCount(1);
    await expect(page.locator('[data-world="star"] .kit-gamezone-bg image')).toHaveCount(2);
    await expect(page.locator('.kit-grid-tile').first()).toBeVisible();
    await shot(page, info, 'ck-l8-star-board-en');
  } finally { learner.remove(); }
});

test('the L6 Frost Peaks board queues a program step from the dock', async ({ page }, info) => {
  test.setTimeout(180_000);
  const learner = ckLearner(6);
  try {
    await signIn(page, learner.username, 'en');
    await page.goto(`/learn/lesson/${ckL6}`);
    await expect(page.locator('.kit-move-dock')).toBeVisible({ timeout: 40_000 });
    // PlanPlayer: a dock tap enqueues one program step before Play is pressed.
    await page.locator('.kit-move-key').first().click();
    await expect(page.locator('.kit-program-strip li[data-step="queued"]')).toHaveCount(1);
    await expect(page.locator('.kit-program-play')).toBeEnabled();
    await shot(page, info, 'ck-l6-planplayer-en');
  } finally { learner.remove(); }
});

test('the L10 worksheet opens signed in and shows its own scene art', async ({ page }, info) => {
  test.setTimeout(180_000);
  const learner = ckLearner(2);
  try {
    await signIn(page, learner.username, 'en');
    await page.goto(`/learn/lesson/${ckL10}`);
    const art = page.locator('.ws-scene-art');
    await expect(art).toBeVisible({ timeout: 40_000 });
    await expect(art).toHaveAttribute('src', /ws-scene-curtain/);
    await shot(page, info, 'ck-l10-scene-art-en');
    // Advancing keeps a real illustration for the next story scene rather than a shared placeholder.
    await page.locator('.ws-options-grid button').first().click();
    await expect(art).toHaveCount(1);
  } finally { learner.remove(); }
});

test('the L11 worksheet shows its step-through program example', async ({ page }, info) => {
  test.setTimeout(180_000);
  const learner = ckLearner(3);
  try {
    await signIn(page, learner.username, 'en');
    await page.goto(`/learn/lesson/${ckL11}`);
    await expect(page.locator('.ws-example-track')).toBeVisible({ timeout: 40_000 });
    await shot(page, info, 'ck-l11-stepthrough-en');
  } finally { learner.remove(); }
});

// Phase 0 Part 3: the completion regression from a4d49f3e, restored beside (not instead of) the capture tests. It plays L1's
// twelve stages, checks the lesson is completed with one positive award, then reloads and checks no second award.
test('finishing all twelve stages completes the lesson and writes XP once', async ({ page }) => {
  test.setTimeout(1_500_000);
  const learner = ckLearner(1);
  const award = `select count(*)||':'||coalesce(sum(amount),0) from public.xp_ledger where student_id='${learner.id}' and lesson_id='${ckL1}'`;
  try {
    await signIn(page, learner.username, 'th');
    expect(readLocalSql(award), 'no award before playing').toBe('0:0');
    await page.goto(`/learn/lesson/${ckL1}`);
    await expect(page.locator('.kit-grid-tile').first()).toBeVisible({ timeout: 40_000 });
    for (const [index, task] of knightTasks.entries()) {
      await playStage(page, solve(task));
      const main = page.locator('.ck-after button[data-main]');
      await expect(main).toBeVisible({ timeout: 20_000 });
      await main.click();
      if (index < knightTasks.length - 1) await expect(page.locator('.ck-after')).toBeHidden({ timeout: 20_000 });
    }
    await expect.poll(() => readLocalSql(progress(learner.id, ckL1, 'status')), { timeout: 30_000 }).toBe('completed');
    const afterFinish = readLocalSql(award);
    const [rows, amount] = afterFinish.split(':').map(Number);
    expect(rows, 'exactly one award row for the lesson').toBe(1);
    expect(amount, 'the award is positive').toBeGreaterThan(0);
    // A reload (and reopening the finished lesson) must not award the lesson a second time.
    await page.reload(); await page.waitForTimeout(3000);
    await page.goto(`/learn/lesson/${ckL1}`); await page.waitForTimeout(4000);
    expect(readLocalSql(award), 'no second award after reload').toBe(afterFinish);
    expect(readLocalSql(progress(learner.id, ckL1, 'status')), 'still completed after reload').toBe('completed');
  } finally { learner.remove(); }
});

test('the login journey renders landing and sign-in sheet in light and dark mode', async ({ page }, info) => {
  test.setTimeout(180_000);
  await page.goto('/login');
  await page.waitForSelector('.boat-journey', { timeout: 40_000 });
  await shot(page, info, 'login-landing');
  await openSignIn(page);
  await page.waitForSelector('#login-identifier', { state: 'visible', timeout: 40_000 });
  await shot(page, info, 'login-sheet');
});

test('the course destinations quest board renders cleanly in light and dark mode', async ({ page }, info) => {
  test.setTimeout(180_000);
  const learner = ckLearner(7);
  try {
    await signIn(page, learner.username, 'en');
    await page.goto('/learn/courses?look=classic');
    await expect(page.locator('.course-destinations')).toBeVisible({ timeout: 40_000 });
    await shot(page, info, 'quest-destinations-board');
  } finally { learner.remove(); }
});

// Phase 0 Part 2 (tester feedback bca20099, 096da4b4, 54dd2030): a Coding Knight learner on the DEFAULT look, not ?look=classic.
// Every visible picture must decode and fill its box; the Knight island, the next-adventure art and a Knight course picture
// must all be present on /learn and /learn/courses.
test('a Coding Knight learner sees whole Knight art on the default Learn pages', async ({ page }, info) => {
  test.setTimeout(240_000);
  const learner = ckLearner(8);
  try {
    await signIn(page, learner.username, 'en');
    const diag = process.env.CK_DIAG;
    for (const lite of diag ? [false, true] : [false]) for (const path of ['/learn', '/learn/courses']) {
      await page.evaluate(on => { if (on) localStorage.setItem('algth.lite', '1'); else localStorage.removeItem('algth.lite'); }, lite);
      await page.goto(path);
      await page.waitForLoadState('networkidle').catch(() => {});
      await page.waitForTimeout(2500);
      await shot(page, info, `ck-default-${path === '/learn' ? 'lobby' : 'courses'}${lite ? '-lite' : ''}`);
      if (diag) { await page.screenshot({ path: `${diag}/${path === '/learn' ? 'lobby' : 'courses'}${lite ? '-lite' : ''}-full.png`, fullPage: true });
        console.log(path, lite, JSON.stringify(await page.evaluate(() => [...document.images].filter(i => i.getBoundingClientRect().width > 8).map(i => [i.currentSrc.split('/').pop(), i.naturalWidth, Math.round(i.getBoundingClientRect().width), Math.round(i.getBoundingClientRect().height)])))); continue; }
      const pictures = await page.evaluate(() => [...document.images].filter(i => i.getBoundingClientRect().width > 8).map(i => {
        const r = i.getBoundingClientRect();
        return { src: i.currentSrc.split('/').pop()!, ok: i.complete && i.naturalWidth > 0, w: r.width, h: r.height };
      }));
      for (const p of pictures) expect(p.ok, `${path}: ${p.src} decodes`).toBe(true);
      if (path === '/learn') {
        expect(pictures.some(p => /waypoint-knight/.test(p.src) && p.w > 200), '/learn: next-adventure Knight art (096da4b4)').toBe(true);
        expect(await page.locator('.lobby-stage canvas').count(), '/learn: no HKICO desert 3D island for a Knight learner').toBe(0);
        expect(pictures.some(p => /course-knight/.test(p.src) && p.w > 100), '/learn: Knight course cover on its card (54dd2030)').toBe(true);
      } else {
        const island = pictures.filter(p => /island-knight/.test(p.src));
        expect(island.length, '/learn/courses: Knight island shown (bca20099)').toBeGreaterThan(0);
      }
    }
  } finally { learner.remove(); }
});

// Part 2 score-sheet fixes 1-4 (Relief self-review 27 Nov, score-sheet.md): measured on the real signed-in pages.
// 1 the whole Knight lantern on /learn; 2 dark mode set the way a learner sets it (their saved theme), every card readable;
// 3 phone /learn: every rail stop inside the rail, Side quests clear of the stage, Continue above the bottom bar on open;
// 4 phone /learn/courses: one course's island centred, Pong clear of it, Next lesson above the bottom bar on open.
test('Part 2 fix list: whole Knight art, readable dark cards, phone lobby and phone map fit the first screen', async ({ page }) => {
  test.setTimeout(420_000);
  const learner = ckLearner(11);
  const settle = async (path: string) => {
    await page.goto(path); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2200);
    const skip = page.getByRole('button', { name: /Skip tour|ข้ามการแนะนำ|ข้าม/ }); if (await skip.isVisible().catch(() => false)) await skip.click();
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(300);
  };
  const setPrefs = (lang: 'en' | 'th', lite: boolean) => page.evaluate(([l, on]) => {
    localStorage.setItem('algorithmics.language', l as string); localStorage.setItem('algth.tour.done', '1');
    if (on) localStorage.setItem('algth.lite', '1'); else localStorage.removeItem('algth.lite');
  }, [lang, lite] as const);
  try {
    await signIn(page, learner.username, 'en');
    // 1: the lobby stage shows the whole Knight picture (no part cut away by object-fit: cover).
    for (const lite of [false, true]) for (const lang of ['en', 'th'] as const) for (const [w, h] of [[2560, 1440], [1920, 1080], [1440, 900], [1366, 768], [768, 1024]] as const) {
      if (lite && w !== 1440) continue;
      await page.setViewportSize({ width: w, height: h }); await setPrefs(lang, lite); await settle('/learn');
      const art = await page.evaluate(() => {
        const img = document.querySelector<HTMLImageElement>('.lobby-stage .module-story-illustration img:not(.module-story-backdrop)'); if (!img) return null;
        const r = img.getBoundingClientRect(), fit = getComputedStyle(img).objectFit;
        const s = fit === 'cover' ? Math.max(r.width / img.naturalWidth, r.height / img.naturalHeight) : Math.min(r.width / img.naturalWidth, r.height / img.naturalHeight);
        // Where the picture is drawn, and its subject (the lantern and its stones fill the middle 60% of the square art).
        const [px, py] = getComputedStyle(img).objectPosition.split(' ').map(v => parseFloat(v) / 100);
        const cw = img.naturalWidth * s, ch = img.naturalHeight * s, cl = r.left + (r.width - cw) * (px ?? .5), ct = r.top + (r.height - ch) * (py ?? .5);
        // The share of the drawn picture left after the box and the stage (overflow hidden) clip it.
        const clip = img.closest('.module-story-world')!.getBoundingClientRect();
        const vw = Math.max(0, Math.min(cl + cw, r.right, clip.right) - Math.max(cl, r.left, clip.left)), vh = Math.max(0, Math.min(ct + ch, r.bottom, clip.bottom) - Math.max(ct, r.top, clip.top));
        const shown = (vw * vh) / (cw * ch);
        const subject = { left: cl + cw * .2, right: cl + cw * .8, top: ct + ch * .18, bottom: ct + ch * .8 };
        const card = document.querySelector('.lobby-primary-quest')?.getBoundingClientRect();
        const underCard = !!card && subject.left < card.right && card.left < subject.right && subject.top < card.bottom && card.top < subject.bottom;
        const dbg = [img.closest('.module-story-world'), img.parentElement, img].map(n => { const c = getComputedStyle(n!), b = n!.getBoundingClientRect(); return `${n!.className}|${(n as HTMLElement).dataset?.still ?? ''}|${c.position}|${c.height}|${Math.round(b.top)},${Math.round(b.height)}`; });
        // The friend's words stay on top of the picture: the point at the middle of the bubble's text is the bubble.
        const speech = document.querySelector('.lobby-stage-speech'), sr = speech?.getBoundingClientRect();
        // (The callout ignores the pointer, so hit-test it with pointer events on for this one read.)
        const callout = speech?.closest<HTMLElement>('.lobby-stage-callout'); callout?.style.setProperty('pointer-events', 'auto');
        const hit = sr && document.elementFromPoint(sr.left + sr.width * .6, sr.top + sr.height / 2);
        callout?.style.removeProperty('pointer-events');
        const speechOnTop = !speech || !!(hit && speech.contains(hit));
        return { speechOnTop, dbg, src: img.currentSrc.split('/').pop(), fit, shown, inView: subject.top >= 0 && subject.bottom <= innerHeight, underCard,
          subject: [Math.round(subject.top), Math.round(subject.bottom), Math.round(subject.left), Math.round(subject.right)], card: card && [Math.round(card.top), Math.round(card.left)] };
      });
      const where = `${w}x${h} ${lang}${lite ? ' lite' : ''}`;
      if (process.env.CK_FIXSHOT) console.log('ART', where, JSON.stringify(art?.dbg));
      if (process.env.CK_FIXSHOT) await page.screenshot({ path: `${process.env.CK_FIXSHOT}/stage-${where.replace(/ /g, '-')}.png` });
      expect.soft(art?.src, `${where}: Knight waypoint art on the stage`).toMatch(/waypoint-knight/);
      expect.soft(art?.shown ?? 0, `${where}: share of the Knight picture drawn (${art?.fit})`).toBeGreaterThanOrEqual(0.98);
      expect.soft(art?.speechOnTop, `${where}: the friend's words over the picture, not under it`).toBe(true);
      // Under 900 px the next lesson comes first and the lantern follows it (fix pass 2: Continue on the first screen wins).
      if (w > 900) expect.soft(art?.inView, `${where}: the whole lantern on the first screen (subject ${art?.subject})`).toBe(true);
      expect.soft(art?.underCard, `${where}: the lantern clear of the Next quest card (subject ${art?.subject}, card ${art?.card})`).toBe(false);
    }
    // 2: dark mode the learner's own way (their saved theme), then every lobby card's words read at AA (4.5:1) or more.
    runLocalSql(`update public.student_profiles set theme_mode='dark' where user_id='${learner.id}';`);
    for (const [w, h] of [[1440, 900], [390, 844]] as const) for (const lang of ['en', 'th'] as const) {
      await page.setViewportSize({ width: w, height: h }); await setPrefs(lang, false); await settle('/learn');
      const ratios = await page.evaluate(() => {
        const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number);
        const lum = ([r, g, b]: number[]) => [r, g, b].map(v => v / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i]!, 0);
        const ground = (el: Element | null): number[] => { for (let n = el; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c.length >= 3 && (c[3] ?? 1) > 0.5) return c; } return [255, 255, 255]; };
        const ratio = (sel: string) => { const el = document.querySelector(sel); if (!el) return null; const a = lum(rgb(getComputedStyle(el).color)), b = lum(ground(el)); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
        return { theme: document.documentElement.dataset.theme, world: ratio('.lobby-tile-world .lobby-tile-value'), worldNote: ratio('.lobby-tile-world .lobby-tile-note'),
          course: ratio('.lobby-course-name'), courseCount: ratio('.lobby-course-count'), courseHere: ratio('.lobby-course-here'), nav: ratio('.app-navigation a.active') };
      });
      console.log('dark contrast', w, lang, JSON.stringify(ratios));
      expect.soft(ratios.theme, `${w} ${lang}: the saved dark theme is on`).toBe('dark');
      for (const [part, value] of Object.entries(ratios)) if (part !== 'theme' && value !== null) expect.soft(value as number, `${w} ${lang} dark: ${part} contrast`).toBeGreaterThanOrEqual(4.5);
    }
    runLocalSql(`update public.student_profiles set theme_mode='light' where user_id='${learner.id}';`);
    // 4 on a wide Lite map too: Pong on the water beside the lone island, not on its base.
    for (const lang of ['en', 'th'] as const) {
      await page.setViewportSize({ width: 1440, height: 900 }); await setPrefs(lang, true); await settle('/learn/courses');
      const wideMeets = await page.evaluate(() => {
        const isle = document.querySelector('.course-sea-island')?.getBoundingClientRect(), pong = document.querySelector('.kit-map-here-pill')?.getBoundingClientRect();
        if (!isle || !pong) return null;
        const s = { left: isle.left + isle.width * .03 - 8, right: isle.right - isle.width * .03 + 8, top: isle.top + isle.height * .03 - 8, bottom: isle.bottom - isle.height * .03 + 8 };
        return pong.left < s.right && s.left < pong.right && pong.top < s.bottom && s.top < pong.bottom;
      });
      expect.soft(wideMeets, `1440x900 ${lang} lite /learn/courses: Pong stands on the island picture`).toBe(false);
    }
    // 3 and 4: the phone pages, EN and TH, default look and Lite.
    for (const lite of [false, true]) for (const lang of ['en', 'th'] as const) for (const [w, h] of [[390, 844], [375, 812]] as const) {
      if (lite && w !== 390) continue;
      const tag = `${w}x${h} ${lang}${lite ? ' lite' : ''}`;
      await page.setViewportSize({ width: w, height: h }); await setPrefs(lang, lite); await settle('/learn');
      const lobby = await page.evaluate(() => {
        const box = (el: Element | null) => el && el.getBoundingClientRect();
        const meets = (a: DOMRect | null, b: DOMRect | null) => !!a && !!b && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
        const chain = box(document.querySelector('.voyage-chain'));
        const stops = [...document.querySelectorAll('.voyage-stop')].map(s => s.getBoundingClientRect());
        const outside = stops.filter(s => !chain || s.left < chain.left - 0.5 || s.right > chain.right + 0.5).length;
        const toggle = box(document.querySelector('.side-quest-toggle'));
        const covered = ['.lobby-stage-speech', '.lobby-world-badge', '.voyage-chain', '.quest-continue-btn', '.lobby-tile-world'].filter(sel => meets(toggle, box(document.querySelector(sel))));
        const nav = box(document.querySelector('.app-navigation'));
        const go = box(document.querySelector('.quest-continue-btn'));
        const g = document.querySelector('.lobby-greeting'); const gs = g && getComputedStyle(g);
        return { greet: gs && `${gs.fontSize}/${gs.lineHeight}/${Math.round(g!.getBoundingClientRect().width)}x${Math.round(g!.getBoundingClientRect().height)}`, outside, stops: stops.length, covered, goBottom: go?.bottom ?? 9999, navTop: nav?.top ?? innerHeight };
      });
      if (process.env.CK_FIXSHOT) console.log('LOBBY', tag, JSON.stringify(lobby));
      if (process.env.CK_FIXSHOT) await page.screenshot({ path: `${process.env.CK_FIXSHOT}/lobby-${tag.replace(/ /g, '-')}.png` });
      expect.soft(lobby.outside, `${tag} /learn: rail stops cut off (of ${lobby.stops})`).toBe(0);
      expect.soft(lobby.covered, `${tag} /learn: parts under the Side quests button`).toEqual([]);
      expect.soft(lobby.goBottom, `${tag} /learn: Continue quest above the bottom bar on open`).toBeLessThanOrEqual(lobby.navTop);
      await settle('/learn/courses');
      const map = await page.evaluate(() => {
        const stage = document.querySelector('.course-sea-stage')!.getBoundingClientRect();
        const islands = [...document.querySelectorAll('.course-sea-island')].map(i => i.getBoundingClientRect());
        const pong = document.querySelector('.kit-map-here-pill')?.getBoundingClientRect() ?? null;
        const nav = document.querySelector('.app-navigation')!.getBoundingClientRect();
        const next = document.querySelector('.course-sea-next')?.getBoundingClientRect() ?? null;
        const isle = islands[0];
        // The Knight island picture fills 97% of its square (bca20099 recut): measure from 3% in.
        // Pong keeps at least 8 px of water from it, so the marker never reads as sitting on the island's edge.
        const solid = isle && { left: isle.left + isle.width * .03 - 8, right: isle.right - isle.width * .03 + 8, top: isle.top + isle.height * .03 - 8, bottom: isle.bottom - isle.height * .03 + 8 };
        const meets = !!pong && !!solid && pong.left < solid.right && solid.left < pong.right && pong.top < solid.bottom && solid.top < pong.bottom;
        return { count: islands.length, offCentre: isle ? Math.abs((isle.left + isle.right) / 2 - (stage.left + stage.right) / 2) / stage.width : 1,
          pongOnIsland: meets, pong: !!pong, nextBottom: next?.bottom ?? 9999, nextHeight: next?.height ?? 0, navTop: nav.top,
          overflow: (() => { const bar = document.querySelector('.kit-map-bar')?.getBoundingClientRect(); return bar ? [...document.querySelectorAll('.kit-map-bar-actions > *')].filter(b => b.getBoundingClientRect().width > 0).filter(b => b.getBoundingClientRect().right > bar.right - 1 || b.getBoundingClientRect().left < bar.left + 1).length : 0; })() };
      });
      if (process.env.CK_FIXSHOT) await page.screenshot({ path: `${process.env.CK_FIXSHOT}/courses-${tag.replace(/ /g, '-')}.png` });
      if (map.count === 1) expect.soft(map.offCentre, `${tag} /learn/courses: one course's island off the map's centre (share of width)`).toBeLessThanOrEqual(0.04);
      expect.soft(map.pong, `${tag} /learn/courses: Pong shown`).toBe(true);
      expect.soft(map.pongOnIsland, `${tag} /learn/courses: Pong stands on the island picture`).toBe(false);
      expect.soft(map.overflow, `${tag} /learn/courses: bar buttons inside their card`).toBe(0);
      expect.soft(map.nextHeight, `${tag} /learn/courses: Next lesson on one line`).toBeLessThanOrEqual(52);
      expect.soft(map.nextBottom, `${tag} /learn/courses: Next lesson above the bottom bar on open`).toBeLessThanOrEqual(map.navTop);
    }
  } finally { learner.remove(); }
});

// Part 2 fix pass 2 (Phase 0 operational review, 27 Nov; score-sheet-r3 A-F + AppSheet BUG-001, IMP-001, bca20099):
// every visible word on the Learn pages reads at AA in light and dark (the learner's own saved theme), every learner
// control is 48 px, Lite keeps the Next lesson badge, the tablet keeps Continue on the first screen, the course map is the
// target's sea chart (grid letters, compass, route, plaques) with the Knight's own Toybox island, and no sailing words.
test('Part 2 fix pass 2: readable, 48 px, sea chart with the Knight island, plain words', async ({ page }) => {
  test.setTimeout(900_000);
  const learner = ckLearner(12);
  const settle = async (path: string) => {
    await page.goto(path); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2600);
    const skip = page.getByRole('button', { name: /Skip tour|ข้ามการแนะนำ|ข้าม/ }); if (await skip.isVisible().catch(() => false)) await skip.click();
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(300);
  };
  const setPrefs = (lang: 'en' | 'th', lite: boolean) => page.evaluate(([l, on]) => {
    localStorage.setItem('algorithmics.language', l as string); localStorage.setItem('algth.tour.done', '1');
    if (on) localStorage.setItem('algth.lite', '1'); else localStorage.removeItem('algth.lite');
  }, [lang, lite] as const);
  // Words whose colour and ground are both solid, below 4.5:1 (3:1 for large text); controls under 48 px.
  const audit = () => page.evaluate(() => {
    // rgb()/rgba() in 0-255; color(srgb r g b / a) in 0-1 (color-mix results); other spaces (oklab) are not read.
    const rgb = (c: string) => { const n = (c.match(/[\d.]+/g) ?? []).map(Number); if (c.startsWith('color(srgb')) return [n[0]! * 255, n[1]! * 255, n[2]! * 255, n[3] ?? 1]; return c.startsWith('rgb') ? n : []; };
    const lum = ([r, g, b]: number[]) => [r!, g!, b!].map(v => v / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i]!, 0);
    const ground = (el: Element | null): number[] | null => { for (let n = el; n; n = n.parentElement) { const st = getComputedStyle(n); if (st.backgroundImage !== 'none') return null; const raw = st.backgroundColor, c = rgb(raw); if (!c.length && raw !== 'rgba(0, 0, 0, 0)' && raw !== 'transparent') return null; if (c.length >= 3 && (c[3] ?? 1) > 0.5) return c; } return null; };
    const main = document.querySelector('main') ?? document.body;
    const low: string[] = [];
    for (const el of main.querySelectorAll('*')) {
      if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent!.trim())) continue;
      const r = el.getBoundingClientRect(), st = getComputedStyle(el);
      if (r.width < 2 || r.height < 2 || st.visibility === 'hidden' || +st.opacity < .5) continue;
      // Words over the map picture (chart letters, compass) have a painted ground: checked by eye on the captures.
      if (el.closest('.course-sea-stage') && !el.closest('.kit-map-stop, .kit-map-here')) continue;
      const fg = rgb(st.color); if (fg.length < 3) continue;
      const g = ground(el); if (!g) continue;
      const a = lum(fg), b = lum(g), ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
      const size = parseFloat(st.fontSize), large = size >= 24 || (size >= 18.66 && +st.fontWeight >= 700);
      if (ratio < (large ? 3 : 4.5)) low.push(`${String(el.className) || el.tagName}:"${el.textContent!.trim().slice(0, 24)}" ${ratio.toFixed(2)}`);
    }
    const small = [...main.querySelectorAll('a, button, [role=button], select')].filter(el => {
      const r = el.getBoundingClientRect(); if (!r.width || !r.height || el.closest('[hidden]')) return false;
      return Math.min(r.width, r.height) < 47.5;
    }).map(el => `${String(el.className) || el.tagName}:${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`);
    const words = (main as HTMLElement).innerText;
    return { low, small, sailing: (words.match(/set sail|\bsail\b|ออกเรือ|\bstage\b|Island \d|เกาะ \d/gi) ?? []) };
  });
  try {
    await signIn(page, learner.username, 'en');
    for (const theme of ['light', 'dark'] as const) {
      runLocalSql(`update public.student_profiles set theme_mode='${theme}' where user_id='${learner.id}';`);
      for (const [w, h] of [[1440, 900], [768, 1024], [390, 844]] as const) for (const lang of ['en', 'th'] as const) for (const path of ['/learn', '/learn/courses']) {
        const tag = `${path} ${w} ${lang} ${theme}`;
        await page.setViewportSize({ width: w, height: h }); await setPrefs(lang, false); await settle(path);
        const found = await audit();
        expect.soft(found.low, `${tag}: words under AA (BUG-001)`).toEqual([]);
        expect.soft(found.small, `${tag}: learner controls under 48 px`).toEqual([]);
        expect.soft(found.sailing, `${tag}: sailing / stage / island-number words (IMP-001)`).toEqual([]);
      }
    }
    runLocalSql(`update public.student_profiles set theme_mode='light' where user_id='${learner.id}';`);
    // C: Lite keeps the badge's own fill (it lost its gradient and read white on white).
    for (const lang of ['en', 'th'] as const) {
      await page.setViewportSize({ width: 1440, height: 900 }); await setPrefs(lang, true); await settle('/learn');
      const badge = await page.evaluate(() => { const b = document.querySelector('.quest-scroll-badge'); const c = b && getComputedStyle(b).backgroundColor; return c && +((c.match(/[\d.]+/g) ?? [])[3] ?? 1); });
      expect.soft(badge, `1440 ${lang} lite: Next lesson badge keeps a solid fill`).toBeGreaterThan(.9);
      const backdrop = await page.evaluate(() => { const b = document.querySelector('.module-story-backdrop'); return b ? getComputedStyle(b).display : 'none'; });
      expect.soft(backdrop, `1440 ${lang} lite: no sharp backdrop copy (Lite drops blur)`).toBe('none');
    }
    // D: tablet - Side quests in the greeting row, Continue on the first screen.
    for (const lang of ['en', 'th'] as const) {
      await page.setViewportSize({ width: 768, height: 1024 }); await setPrefs(lang, false); await settle('/learn');
      const tab = await page.evaluate(() => ({ inRow: !!document.querySelector('.lobby-hud .side-quest-toggle'), go: document.querySelector('.quest-continue-btn')?.getBoundingClientRect().bottom ?? 9999 }));
      expect.soft(tab.inRow, `768 ${lang}: Side quests in the greeting row`).toBe(true);
      expect.soft(tab.go, `768 ${lang}: Continue on the first screen`).toBeLessThanOrEqual(1024);
    }
    // E: the course map is the target's sea chart, default 3D and the 2D (Lite, phone).
    for (const lite of [false, true]) for (const [w, h] of [[1440, 900], [390, 844]] as const) for (const lang of ['en', 'th'] as const) {
      const tag = `${w} ${lang}${lite ? ' lite' : ''}`;
      await page.setViewportSize({ width: w, height: h }); await setPrefs(lang, lite); await settle('/learn/courses');
      if (process.env.CK_FIXSHOT) await page.screenshot({ path: `${process.env.CK_FIXSHOT}/p2-courses-${tag.replace(/ /g, '-')}.png` });
      const chart = await page.evaluate(() => {
        const shown = (sel: string) => [...document.querySelectorAll(sel)].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.closest('[hidden]'); });
        const canvas = document.querySelector<HTMLCanvasElement>('.course-sea canvas');
        const isle = document.querySelector<HTMLImageElement>('.course-sea-island');
        const stop = document.querySelector('.kit-map-stop')?.getBoundingClientRect();
        const ir = isle?.getBoundingClientRect();
        return { letters: shown('.course-sea .sea-map-columns span').length, compass: shown('.course-sea .sea-map-compass').length,
          grid: shown('.course-sea .course-sea-grid').length ? document.querySelectorAll('.course-sea .course-sea-grid line').length : 0, route: shown('.course-sea .course-sea-route').length, plaque: shown('.course-sea .kit-map-stop[data-plaque]').length,
          mode: document.querySelector('.course-sea-stage')?.getAttribute('data-mode'), stills: canvas?.dataset.stills ?? '', paper: canvas?.dataset.paper ?? '',
          isle: isle?.currentSrc.split('/').pop() ?? '', gap: ir && stop ? Math.round((ir.top + ir.height * .03) - stop.bottom) : null };
      });
      expect.soft(chart.letters, `${tag}: grid letters A-F`).toBe(6);
      expect.soft(chart.compass, `${tag}: compass rose`).toBe(1);
      const disc = await page.evaluate(() => { const r = document.querySelector('.course-sea .sea-map-compass circle'); return r ? getComputedStyle(r).fill : 'none'; });
      expect.soft(disc, `${tag}: compass on its own parchment disc, readable over any island`).not.toBe('none');
      expect.soft(chart.plaque, `${tag}: course plaque`).toBeGreaterThan(0);
      if (chart.mode === '3d') {
        expect.soft(chart.paper, `${tag}: the overview drawn as the sea chart`).toBe('true');
        expect.soft(chart.stills, `${tag}: the Knight's own Toybox island in 3D`).toContain('knight');
      } else {
        expect.soft(chart.grid, `${tag}: the chart's 6 x 4 grid lines, kept in Lite`).toBe(8);
        expect.soft(chart.route, `${tag}: Pong's route to the island`).toBe(1);
        expect.soft(chart.isle, `${tag}: the Knight island picture (bca20099)`).toMatch(/island-knight/);
        // Fix pass 11 (r13 defect 3): a lone course's plaque now stands beside the island on open water, its tail leaning in;
        // the tail meets the island's upper half (beside the tower), never far above or below it.
        // Decision 3 (fix pass 12): on a narrow chart (under 640 px) the sign stands whole above the tower instead.
        const phone = await page.evaluate(() => (document.querySelector('.course-sea-stage')?.getBoundingClientRect().width ?? 999) < 640);
        if (!phone) {
          expect.soft(chart.gap ?? 99, `${tag}: the plaque's tail by the island (px above its top)`).toBeLessThanOrEqual(40);
          expect.soft(chart.gap ?? -999, `${tag}: the plaque's tail within the island's top half`).toBeGreaterThanOrEqual(-110);
        } else {
          const over = await page.evaluate(() => { const i = document.querySelector('.course-sea-flat .course-sea-island')?.getBoundingClientRect(); const s = document.querySelector('.course-sea .kit-map-stop')?.getBoundingClientRect(); const st = document.querySelector('.course-sea-stage')?.getBoundingClientRect();
            return !!i && !!s && !!st && s.top >= st.top && s.bottom <= i.top + i.height * .35; });
          expect.soft(over, `${tag}: the phone sign stands whole above the island, inside the chart`).toBe(true);
        }
      }
    }
  } finally { learner.remove(); }
});

// Part 2 fix pass 3 (score-sheet-r6 findings 1-6, independent Impeccable A/B r6): the 3D chart shows Pong and the route
// like the 2D chart and its grid letters stay readable over the drawn islands; the compass keeps clear of the row numbers;
// one course is listed once; no placeholder or hard words; the header's My learning pill reads at body size.
test('Part 2 fix pass 3: one chart in every mode, compass clear, one listing, plain words, body-size pill', async ({ page }) => {
  test.setTimeout(900_000);
  const learner = ckLearner(13);
  const settle = async (path: string) => {
    await page.goto(path); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2800);
    const skip = page.getByRole('button', { name: /Skip tour|ข้ามการแนะนำ|ข้าม/ }); if (await skip.isVisible().catch(() => false)) await skip.click();
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(300);
  };
  const setPrefs = (lang: 'en' | 'th', lite: boolean) => page.evaluate(([l, on]) => {
    localStorage.setItem('algorithmics.language', l as string); localStorage.setItem('algth.tour.done', '1');
    if (on) localStorage.setItem('algth.lite', '1'); else localStorage.removeItem('algth.lite');
  }, [lang, lite] as const);
  const HARD = /island motion|Switch to Rotate|Hard step|Hardest|ยากสุด|ขั้นที่ยาก|8 questions|8 ข้อ|หยุดภาพเคลื่อนไหวของเกาะ/i;
  try {
    await signIn(page, learner.username, 'en');
    for (const theme of ['light', 'dark'] as const) for (const lite of [false, true]) for (const [w, h] of [[1440, 900], [1366, 768], [768, 1024], [390, 844]] as const) for (const lang of ['en', 'th'] as const) {
      if (lite && w !== 1440 && w !== 390) continue;
      if (theme === 'dark' && (lite || lang === 'th')) continue;
      runLocalSql(`update public.student_profiles set theme_mode='${theme}' where user_id='${learner.id}';`);
      const tag = `${w} ${lang}${lite ? ' lite' : ''}`;
      await page.setViewportSize({ width: w, height: h }); await setPrefs(lang, lite); await settle('/learn/courses');
      const map = await page.evaluate(() => {
        const vis = (e: Element | null) => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.closest('[hidden]'); };
        const meets = (a: DOMRect, b: DOMRect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
        const compass = document.querySelector('.course-sea .sea-map-compass')?.getBoundingClientRect();
        const rows = [...document.querySelectorAll('.course-sea .sea-map-rows span')].map(s => s.getBoundingClientRect());
        const letters = [...document.querySelectorAll('.course-sea .sea-map-columns span, .course-sea .sea-map-rows span')];
        const bare = letters.filter(s => { const c = getComputedStyle(s).backgroundColor.match(/[\d.]+/g)?.map(Number) ?? []; return c.length < 3 || (c[3] ?? 1) < .85; }).length;
        return { mode: document.querySelector('.course-sea-stage')?.getAttribute('data-mode'),
          pong: vis(document.querySelector('.course-sea .kit-map-here')), route: vis(document.querySelector('.course-sea .course-sea-route')),
          compassOnRow: !!compass && rows.some(r => meets(compass, r)), bare,
          cards: [...document.querySelectorAll('.course-sea .kit-map-card')].filter(vis).length, words: (document.querySelector('main') as HTMLElement).innerText };
      });
      expect.soft(map.pong, `${tag} (${map.mode}): Pong on the chart`).toBe(true);
      expect.soft(map.route, `${tag} (${map.mode}): Pong's route on the chart`).toBe(true);
      expect.soft(map.bare, `${tag}: grid letters with no ground of their own`).toBe(0);
      expect.soft(map.compassOnRow, `${tag}: compass over a row number`).toBe(false);
      expect.soft(map.cards, `${tag}: one course listed a second time below the bar`).toBe(0);
      // The camera arrows keep 3:1 against their own box in light and dark (r7: a blank white box in dark).
      const arrows = await page.evaluate(() => {
        const box = document.querySelector('.course-sea .voyage-camera-controls'), btn = box?.querySelector('button svg');
        if (!box || !btn) return 99;
        const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number);
        const lum = (c: number[]) => [c[0]!, c[1]!, c[2]!].map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((t, v, i) => t + v * [.2126, .7152, .0722][i]!, 0);
        const a = lum(rgb(getComputedStyle(btn).color)), b = lum(rgb(getComputedStyle(box).backgroundColor));
        return (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
      });
      expect.soft(arrows, `${tag} ${theme}: map arrows against their box`).toBeGreaterThanOrEqual(3);
      expect.soft(map.words.match(HARD)?.[0] ?? '', `${tag} /learn/courses: hard or placeholder words`).toBe('');
      await settle('/learn');
      const lobby = await page.evaluate(() => ({ words: (document.querySelector('main') as HTMLElement).innerText,
        pill: (() => { const p = document.querySelector('.app-topbar .auth-role-switcher a'); return p && p.getBoundingClientRect().width ? parseFloat(getComputedStyle(p).fontSize) : 99; })() }));
      expect.soft(lobby.words.match(HARD)?.[0] ?? '', `${tag} /learn: hard or placeholder words`).toBe('');
      expect.soft(lobby.pill, `${tag}: header My learning pill at body size`).toBeGreaterThanOrEqual(16);
    }
  } finally { learner.remove(); }
});

// Part 2 fix pass 4 (Impeccable A/B r8, score-sheet-r8): the map hint never names a control the learner cannot see; one
// course's sign keeps its count on a phone; no static "All courses" chip; the Lite chart has its paper frame; the Thai
// bottom bar keeps one line; a learner never sees the developer connection strip; lesson titles say Lesson, not Level.
test('Part 2 fix pass 4: honest hint, counted sign, chart frame, one-line Thai bar, no dev strip, Lesson titles', async ({ page }) => {
  test.setTimeout(600_000);
  const learner = ckLearner(14);
  const settle = async (path: string) => {
    await page.goto(path); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2600);
    const skip = page.getByRole('button', { name: /Skip tour|ข้ามการแนะนำ|ข้าม/ }); if (await skip.isVisible().catch(() => false)) await skip.click();
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(300);
  };
  const setPrefs = (lang: 'en' | 'th', lite: boolean) => page.evaluate(([l, on]) => {
    localStorage.setItem('algorithmics.language', l as string); localStorage.setItem('algth.tour.done', '1');
    if (on) localStorage.setItem('algth.lite', '1'); else localStorage.removeItem('algth.lite');
  }, [lang, lite] as const);
  try {
    await signIn(page, learner.username, 'en');
    for (const lite of [false, true]) for (const [w, h] of [[2560, 1440], [1440, 900], [375, 812]] as const) for (const lang of ['en', 'th'] as const) {
      const tag = `${w} ${lang}${lite ? ' lite' : ''}`;
      await page.setViewportSize({ width: w, height: h }); await setPrefs(lang, lite); await settle('/learn/courses');
      const r = await page.evaluate(() => {
        const vis = (e: Element | null) => !!e && e.getBoundingClientRect().width > 0 && !e.closest('[hidden]');
        const hint = document.querySelector('.desert-map-hint')?.textContent ?? '';
        const tools = document.querySelector('.course-map-modes'); const toolsShown = !!tools && tools.getBoundingClientRect().top < innerHeight;
        const sign = document.querySelector('.kit-map-stop .kit-map-stop-detail');
        const flat = document.querySelector('.course-sea-flat'); const frame = flat ? parseFloat(getComputedStyle(flat).borderTopWidth) : 0;
        const nav = [...document.querySelectorAll('.app-navigation a')].map(a => Math.round(a.getBoundingClientRect().height));
        const labels = [...document.querySelectorAll('.app-navigation a')].map(a => { const t = [...a.childNodes].map(n => n.nodeType === 3 ? n : n.firstChild && n.firstChild.nodeType === 3 ? n.firstChild : null).find(n => n && n.textContent!.trim()); if (!t) return 1; const r = document.createRange(); r.selectNodeContents(t); return new Set([...r.getClientRects()].map(x => Math.round(x.top))).size; });
        return { hint, toolsShown, count: !!sign && vis(sign) && !sign.classList.contains('kit-sr'), chip: vis(document.querySelector('.desert-map-pill[data-static]')),
          frame, flat: !!flat, navSpread: nav.length ? Math.max(...nav) - Math.min(...nav) : 0, footer: vis(document.querySelector('.app-footer .backend-status')),
          words: (document.querySelector('main') as HTMLElement).innerText, labels };
      });
      if (r.hint) expect.soft(/Turn|Rotate|หมุน/.test(r.hint) && !r.toolsShown, `${tag}: hint names a control below the first screen ("${r.hint}")`).toBe(false);
      expect.soft(r.count, `${tag}: the one course's sign shows its count`).toBe(true);
      expect.soft(r.chip, `${tag}: a static All courses chip`).toBe(false);
      if (r.flat) expect.soft(r.frame, `${tag}: the 2D chart's paper frame`).toBeGreaterThanOrEqual(4);
      expect.soft(r.navSpread, `${tag}: bottom bar tabs one height`).toBeLessThanOrEqual(1);
      // A long Thai tab label may break between words at 16 px (Relief 13 Nov 09:01, navLabels.test.ts): the tabs stay one
      // height (navSpread above); a third line would be a defect.
      expect.soft(Math.max(1, ...r.labels), `${tag}: a bottom-bar label on three lines`).toBeLessThanOrEqual(2);
      expect.soft(r.footer, `${tag}: developer connection strip on a learner page`).toBe(false);
      expect.soft(r.words.match(/Level \d+ ·|ด่านที่ \d+/)?.[0] ?? '', `${tag}: lesson titles say Level / ด่านที่`).toBe('');
      await settle('/learn');
      const lobby = await page.evaluate(() => (document.querySelector('main') as HTMLElement).innerText);
      expect.soft(lobby.match(/Level \d+ ·|ด่านที่ \d+/)?.[0] ?? '', `${tag} /learn: lesson titles say Level / ด่านที่`).toBe('');
    }
  } finally { learner.remove(); }
});

// Part 2 fix pass 5 (Impeccable A/B r9, score-sheet-r9): the map hint names only controls on the first screen; a phone
// sign keeps "Coding Knight" and its count each on one line; the lobby names a lesson once; one place, one name; the
// empty weekday marks keep 3:1.
test('Part 2 fix pass 5: honest hint everywhere, whole sign lines, lesson named once, one name, weekday marks', async ({ page }) => {
  test.setTimeout(600_000);
  const learner = ckLearner(15);
  const settle = async (path: string) => {
    await page.goto(path); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2600);
    const skip = page.getByRole('button', { name: /Skip tour|ข้ามการแนะนำ|ข้าม/ }); if (await skip.isVisible().catch(() => false)) await skip.click();
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(300);
  };
  const setPrefs = (lang: 'en' | 'th') => page.evaluate(l => { localStorage.setItem('algorithmics.language', l); localStorage.setItem('algth.tour.done', '1'); localStorage.removeItem('algth.lite'); }, lang);
  try {
    await signIn(page, learner.username, 'en');
    for (const theme of ['light', 'dark'] as const) {
      runLocalSql(`update public.student_profiles set theme_mode='${theme}' where user_id='${learner.id}';`);
      for (const [w, h] of [[1920, 1080], [1366, 768], [768, 1024], [390, 844], [375, 812]] as const) for (const lang of ['en', 'th'] as const) {
        if (theme === 'dark' && w !== 1366 && w !== 390) continue;
        const tag = `${w} ${lang} ${theme}`;
        await page.setViewportSize({ width: w, height: h }); await setPrefs(lang); await settle('/learn/courses');
        const map = await page.evaluate(() => {
          const hint = document.querySelector('.desert-map-hint'); const hr = hint?.getBoundingClientRect();
          const tools = document.querySelector('.course-map-modes'); const tr = tools?.getBoundingClientRect();
          const lines = (el: Element | null) => { if (!el) return 0; const r = document.createRange(); r.selectNodeContents(el); return new Set([...r.getClientRects()].map(x => Math.round(x.top))).size; };
          return { hint: hint && hr!.width > 0 ? hint.textContent : '', toolsShown: !!tr && tr.width > 0 && tr.bottom <= innerHeight,
            place: lines(document.querySelector('.kit-map-stop .kit-map-stop-place')), detail: lines(document.querySelector('.kit-map-stop .kit-map-stop-detail:not(.kit-sr)')) };
        });
        if (map.hint) expect.soft(/Turn|Rotate|หมุน/.test(map.hint) && !map.toolsShown, `${tag}: hint "${map.hint}" names a control off the first screen`).toBe(false);
        expect.soft(map.place, `${tag}: course name on the sign in one line`).toBeLessThanOrEqual(1);
        const waves = await page.evaluate(() => document.querySelectorAll('.course-sea-flat .course-sea-waves path').length);
        if (w < 500) expect.soft(waves, `${tag}: the 2D chart's drawn sea (waves)`).toBeGreaterThanOrEqual(6);
        expect.soft(map.detail, `${tag}: sign count in one line`).toBeLessThanOrEqual(1);
        await settle('/learn');
        const lobby = await page.evaluate(() => {
          const words = (document.querySelector('main') as HTMLElement).innerText;
          const title = document.querySelector('.quest-title')?.textContent?.split('·').pop()?.trim() ?? '';
          const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number);
          const lum = (c: number[]) => [c[0]!, c[1]!, c[2]!].map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((t, v, i) => t + v * [.2126, .7152, .0722][i]!, 0);
          const mark = document.querySelector('.lobby-week-day:not([data-on]) .lobby-week-mark, .lobby-week-mark:not([data-on])');
          let ring = 99;
          if (mark) { const st = getComputedStyle(mark); let g: number[] = [255, 255, 255]; for (let n = mark.parentElement; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c.length >= 3 && (c[3] ?? 1) > .5) { g = c; break; } } const a = lum(rgb(st.borderTopColor)), b = lum(g); ring = (Math.max(a, b) + .05) / (Math.min(a, b) + .05); }
          return { repeats: title ? words.split(title).length - 1 : 0, ring, pill: document.querySelector('.app-topbar .auth-role-switcher a')?.textContent?.trim() ?? '' };
        });
        expect.soft(lobby.repeats, `${tag} /learn: the lesson name said more than twice`).toBeLessThanOrEqual(2);
        expect.soft(lobby.ring, `${tag} /learn: empty weekday mark contrast`).toBeGreaterThanOrEqual(3);
        expect.soft(lobby.pill, `${tag}: header calls the learner's place something other than the nav`).not.toMatch(/My learning|การเรียนรู้/);
      }
    }
    runLocalSql(`update public.student_profiles set theme_mode='light' where user_id='${learner.id}';`);
  } finally { learner.remove(); }
});

// Part 2 fix pass 6 (Impeccable A/B r10): the map's camera tools sit inside the map on the first screen; the phone map keeps
// its instruction line; the wide lobby keeps the next lesson beside the art (not pinned far right) and its stage no
// taller than the first screen allows; the 768 greeting keeps one line; the progress caption is no fake link.
test('Part 2 fix pass 6: tools in the map, phone instruction, wide lobby composition, one-line greeting', async ({ page }) => {
  test.setTimeout(600_000);
  const learner = ckLearner(16);
  const settle = async (path: string) => {
    await page.goto(path); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2600);
    const skip = page.getByRole('button', { name: /Skip tour|ข้ามการแนะนำ|ข้าม/ }); if (await skip.isVisible().catch(() => false)) await skip.click();
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(300);
  };
  const setPrefs = (lang: 'en' | 'th') => page.evaluate(l => { localStorage.setItem('algorithmics.language', l); localStorage.setItem('algth.tour.done', '1'); localStorage.removeItem('algth.lite'); }, lang);
  try {
    await signIn(page, learner.username, 'en');
    for (const [w, h] of [[2560, 1440], [1920, 1080], [1366, 768], [768, 1024], [390, 844]] as const) for (const lang of ['en', 'th'] as const) {
      const tag = `${w} ${lang}`;
      await page.setViewportSize({ width: w, height: h }); await setPrefs(lang); await settle('/learn/courses');
      const map = await page.evaluate(() => {
        const tools = document.querySelector('.course-sea .voyage-camera-controls')?.getBoundingClientRect();
        const stage = document.querySelector('.course-sea .kit-map-stage')?.getBoundingClientRect();
        const hint = document.querySelector('.course-sea .kit-map-hint'); const hr = hint?.getBoundingClientRect();
        const meets = (a: DOMRect, b: DOMRect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
        const labels = [...document.querySelectorAll('.course-sea .sea-map-rows span, .course-sea .sea-map-columns span')].map(e => e.getBoundingClientRect());
        const box = document.querySelector('.course-sea .course-sea-tools')?.getBoundingClientRect();
        const coverLabel = !!box && box.width > 0 && labels.some(l => meets(box, l));
        return { coverLabel, tools: tools && tools.width ? { inMap: !!stage && tools.top >= stage.top && tools.bottom <= stage.bottom + 1, shown: tools.bottom <= innerHeight } : null,
          hint: !!hr && hr.width > 0 && hr.height > 0 };
      });
      // Fix pass 10 (Impeccable A r12): the tools moved from the chart's corner to the strip right under it; still on the first screen.
      if (map.tools) expect.soft(map.tools.shown, `${tag}: camera tools on the first screen`).toBe(true);
      expect.soft(map.hint, `${tag}: the "tap a course" instruction line shown`).toBe(true);
      expect.soft(map.coverLabel, `${tag}: camera tools over a grid letter or number`).toBe(false);
      await settle('/learn');
      const lobby = await page.evaluate(() => {
        const card = document.querySelector('.lobby-primary-quest')?.getBoundingClientRect(), stage = document.querySelector('.lobby-stage')?.getBoundingClientRect();
        const art = document.querySelector('.lobby-stage .module-story-illustration img:not(.module-story-backdrop)')?.getBoundingClientRect();
        const greet = document.querySelector('.lobby-greeting'); const lines = (() => { if (!greet) return 1; const r = document.createRange(); r.selectNodeContents(greet); return new Set([...r.getClientRects()].map(x => Math.round(x.top))).size; })();
        const cap = document.querySelector('.voyage-caption-link'); const st = cap && getComputedStyle(cap);
        return { gap: card && art ? Math.round(card.left - art.right) : 0, stageH: stage?.height ?? 0, lines, dotted: !!st && /dotted|dashed/.test(st.borderBottomStyle) };
      });
      if (w > 900) expect.soft(lobby.gap, `${tag}: next-lesson card far from the art (px between)`).toBeLessThanOrEqual(220);
      if (w > 900) expect.soft(lobby.stageH, `${tag}: lobby stage height`).toBeLessThanOrEqual(560);
      // Fix pass 9 (Impeccable A r11): the whole name wins over one line; a long greeting may take a balanced second line.
      expect.soft(lobby.lines, `${tag}: greeting at most two lines`).toBeLessThanOrEqual(2);
      expect.soft(lobby.dotted, `${tag}: progress caption underlined like a link`).toBe(false);
    }
  } finally { learner.remove(); }
});

// Part 2 fix pass 8: on a phone each bottom-bar tab label keeps one line (Thai shows its short word) and Side quests shows
// its words beside the sparkle.
test('Part 2 fix pass 8: one-line phone tabs and a labelled Side quests button', async ({ page }) => {
  test.setTimeout(300_000);
  const learner = ckLearner(17);
  try {
    await signIn(page, learner.username, 'en');
    for (const [w, h] of [[390, 844], [375, 812], [360, 780]] as const) for (const lang of ['en', 'th'] as const) {
      await page.setViewportSize({ width: w, height: h });
      await page.evaluate(l => { localStorage.setItem('algorithmics.language', l); localStorage.setItem('algth.tour.done', '1'); }, lang);
      for (const path of ['/learn', '/learn/courses']) {
      await page.goto(path); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2200);
      const r = await page.evaluate(() => {
        const lines = (el: Element) => { const r = document.createRange(); r.selectNodeContents(el); return new Set([...r.getClientRects()].filter(x => x.width > 1).map(x => Math.round(x.top))).size; };
        const tabs = [...document.querySelectorAll('.app-navigation a')].map(a => lines(a.querySelector(':scope > span') ?? a));
        const label = document.querySelector('.lobby-hud .side-quest-toggle-label'); const lr = label?.getBoundingClientRect();
        const btn = document.querySelector('.lobby-hud .side-quest-toggle')?.getBoundingClientRect();
        return { tabs, labelShown: !!lr && lr.width > 8, btnH: btn?.height ?? 0, name: document.querySelector('.lobby-hud .side-quest-toggle')?.getAttribute('aria-label') ?? '' };
      });
      expect.soft(Math.max(...r.tabs), `${w} ${lang} ${path}: a bottom-bar label on two lines (${r.tabs})`).toBe(1);
      if (path !== '/learn') continue;
      expect.soft(r.labelShown, `${w} ${lang}: Side quests words shown`).toBe(true);
      expect.soft(r.btnH, `${w} ${lang}: Side quests 48 px tall`).toBeGreaterThanOrEqual(48);
      expect.soft(r.name, `${w} ${lang}: Side quests keeps its spoken name`).not.toBe('');
      }
    }
  } finally { learner.remove(); }
});

// Part 2 fix pass 9 (score-sheet-r11 defects): one check per defect, every check measured on the real signed-in pages.
test('Part 2 fix pass 9: r11 defects 3-9', async ({ page }) => {
  test.setTimeout(900_000);
  const learner = ckLearner(18);
  const settle = async (path: string) => {
    await page.goto(path); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2600);
    const skip = page.getByRole('button', { name: /Skip tour|ข้ามการแนะนำ|ข้าม/ }); if (await skip.isVisible().catch(() => false)) await skip.click();
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(300);
  };
  const setPrefs = (lang: 'en' | 'th', lite: boolean) => page.evaluate(([l, on]) => {
    localStorage.setItem('algorithmics.language', l as string); localStorage.setItem('algth.tour.done', '1');
    if (on) localStorage.setItem('algth.lite', '1'); else localStorage.removeItem('algth.lite');
  }, [lang, lite] as const);
  const contrast = (sel: string) => page.evaluate(s => {
    const el = document.querySelector(s); if (!el) return 99;
    const rgb = (c: string) => { const n = (c.match(/[\d.]+/g) ?? []).map(Number); return c.startsWith('color(srgb') ? [n[0]! * 255, n[1]! * 255, n[2]! * 255, n[3] ?? 1] : n; };
    const lum = (c: number[]) => [c[0]!, c[1]!, c[2]!].map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((t, v, i) => t + v * [.2126, .7152, .0722][i]!, 0);
    const st = getComputedStyle(el); const a = lum(rgb(st.color)), b = lum(rgb(st.backgroundColor));
    return (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
  }, sel);
  try {
    await signIn(page, learner.username, 'en');
    for (const theme of ['light', 'dark'] as const) {
      runLocalSql(`update public.student_profiles set theme_mode='${theme}' where user_id='${learner.id}';`);
      for (const [w, h] of [[1440, 900], [768, 1024], [390, 844]] as const) for (const lang of ['en', 'th'] as const) {
        const tag = `${w} ${lang} ${theme}`;
        await page.setViewportSize({ width: w, height: h }); await setPrefs(lang, false); await settle('/learn/courses');
        // 1 + 4: on the 3D chart the course's island is the same gold Toybox picture as the 2D chart, drawn above the chart's
        // paper wash and grid (one look for one map; no grid line across it).
        const live = await page.evaluate(() => { const st = document.querySelector('.course-sea-stage'); if (st?.getAttribute('data-mode') !== '3d') return null;
          const img = document.querySelector<HTMLImageElement>('.course-sea .course-sea-island-live'); const r = img?.getBoundingClientRect();
          const canvas = document.querySelector('.course-sea canvas'); const z = (e: Element | null | undefined) => e ? Number(getComputedStyle(e).zIndex) || 0 : 0;
          return { src: img?.currentSrc.split('/').pop() ?? '', shown: !!r && r.width > 40, above: !!img && z(img) > z(canvas) }; });
        if (live) { expect.soft(live.src, `${tag}: 3D chart island picture (defect 1)`).toMatch(/island-knight/); expect.soft(live.shown && live.above, `${tag}: island drawn above the chart grid (defect 4)`).toBe(true); }
        // 3: every filled map button reads at AA in both themes.
        expect.soft(await contrast('.course-sea .kit-map-go, .course-sea .course-sea-direct'), `${tag}: Open course contrast (defect 3)`).toBeGreaterThanOrEqual(4.5);
        // 6: the header learner pill is a 48 px target and not marked current on Home.
        await settle('/learn');
        const pill = await page.evaluate(() => { const a = document.querySelector('.app-topbar .auth-role-switcher a'); const r = a?.getBoundingClientRect(); return { h: r && r.width ? r.height : 99, current: a?.getAttribute('aria-current') ?? '' }; });
        expect.soft(pill.h, `${tag}: header Learn pill height (defect 6)`).toBeGreaterThanOrEqual(48);
        const lobby = await page.evaluate(() => {
          const g = document.querySelector('.lobby-greeting') as HTMLElement | null;
          const ribbon = document.querySelector('.lobby-voyage-ribbon')?.getBoundingClientRect();
          const today = document.querySelector('.lobby-week-day[data-today]');
          const todayWord = !!today && (today.textContent ?? '').length > 2;
          const mark = document.querySelector('.lobby-week-mark'); const radius = mark ? parseFloat(getComputedStyle(mark).borderTopLeftRadius) : 0;
          const words = (document.querySelector('main') as HTMLElement).innerText;
          return { cut: !!g && g.scrollWidth > g.clientWidth + 1, ribbonH: ribbon?.height ?? 0, todayWord, radius, words };
        });
        // 5: the greeting is not cut.
        expect.soft(lobby.cut, `${tag}: greeting cut with an ellipsis (defect 5)`).toBe(false);
        // 7: the lesson path is slim; today is named; the day marks are round, not checkboxes.
        // One row on a wide screen. At 768 five 48 px stops (402 px) and the caption (159 px) do not fit one 486 px row, so
        // tablet and phone keep two touch rows (fix pass 10: a hidden sideways scroll was worse, Impeccable B r12).
        expect.soft(lobby.ribbonH, `${tag}: lesson-path card height (defect 7)`).toBeLessThanOrEqual(w <= 900 ? 120 : 72);
        expect.soft(lobby.todayWord, `${tag}: today named in the week (defect 7)`).toBe(true);
        expect.soft(lobby.radius, `${tag}: week marks round (defect 7)`).toBeGreaterThanOrEqual(13);
        // 8: Thai keeps "เลเวล 2" and "เกาะสวน" whole on one line.
        if (lang === 'th') for (const phrase of ['เลเวล 2', 'เกาะสวน']) {
          const whole = await page.evaluate(p => { for (const el of document.querySelectorAll('.lobby-tile-note')) { const i = (el.textContent ?? '').indexOf(p); if (i < 0) continue; const r = document.createRange(); const node = [...el.childNodes].find(n => n.nodeType === 3 && n.textContent!.includes(p)); if (!node) return true; const j = node.textContent!.indexOf(p); r.setStart(node, j); r.setEnd(node, j + p.length); return new Set([...r.getClientRects()].map(x => Math.round(x.top))).size <= 1; } return true; }, phrase);
          expect.soft(whole, `${tag}: "${phrase}" split across lines (defect 8)`).toBe(true);
        }
      }
    }
    runLocalSql(`update public.student_profiles set theme_mode='light' where user_id='${learner.id}';`);
    // 9: the light-mode Lite hero is not a flat heavy navy block.
    for (const lang of ['en', 'th'] as const) {
      await page.setViewportSize({ width: 1440, height: 900 }); await setPrefs(lang, true); await settle('/learn');
      const bg = await page.evaluate(() => { const el = document.querySelector('.lobby-stage .module-story-illustration'); if (!el) return 255; const cv = document.createElement('canvas'); cv.width = cv.height = 1; const x = cv.getContext('2d')!; x.fillStyle = getComputedStyle(el).backgroundColor; x.fillRect(0, 0, 1, 1); const [r, g, b] = x.getImageData(0, 0, 1, 1).data; return (r! + g! + b!) / 3; });
      expect.soft(bg, `1440 ${lang} lite light: hero ground lightness (defect 9)`).toBeGreaterThanOrEqual(60);
    }
  } finally { learner.remove(); }
});

// Part 2 fix pass 10 (score-sheet-r12 defects): one check per defect on the real signed-in pages.
test('Part 2 fix pass 10: r12 defects', async ({ page }) => {
  test.setTimeout(900_000);
  // CK_DEFECT=<n> runs one defect's checks alone (fix pass 10: each defect rerun on its own).
  const only = (n: number) => !process.env.CK_DEFECT || process.env.CK_DEFECT === String(n);
  const learner = ckLearner(19);
  const settle = async (path: string) => {
    await page.goto(path); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2800);
    const skip = page.getByRole('button', { name: /Skip tour|ข้ามการแนะนำ|ข้าม/ }); if (await skip.isVisible().catch(() => false)) await skip.click();
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(300);
  };
  const setPrefs = (lang: 'en' | 'th', lite: boolean) => page.evaluate(([l, on]) => {
    localStorage.setItem('algorithmics.language', l as string); localStorage.setItem('algth.tour.done', '1');
    if (on) localStorage.setItem('algth.lite', '1'); else localStorage.removeItem('algth.lite');
  }, [lang, lite] as const);
  try {
    await signIn(page, learner.username, 'en');
    for (const lite of [false, true]) for (const [w, h] of [[1440, 900], [768, 1024], [390, 844]] as const) for (const lang of ['en', 'th'] as const) {
      if (lite && w === 768) continue;
      const tag = `${w} ${lang}${lite ? ' lite' : ''}`;
      await page.setViewportSize({ width: w, height: h }); await setPrefs(lang, lite); await settle('/learn/courses');
      const map = await page.evaluate(() => {
        const stage = document.querySelector('.course-sea-stage'); const sr = stage?.getBoundingClientRect();
        const frame = stage ? parseFloat(getComputedStyle(stage).borderTopWidth) || parseFloat(getComputedStyle(document.querySelector('.course-sea-flat') ?? stage).borderTopWidth) : 0;
        const waves = document.querySelectorAll('.course-sea .course-sea-waves path').length;
        const tools = document.querySelector('.course-sea .course-sea-tools')?.getBoundingClientRect();
        const toolsOnChart = !!tools && !!sr && tools.width > 0 && tools.top < sr.bottom - 1 && tools.bottom > sr.top;
        const flatIsle = document.querySelector('.course-sea-flat .course-sea-island')?.getBoundingClientRect();
        const islets = document.querySelectorAll('.course-sea-flat .course-sea-islet').length;
        return { frame, waves, toolsOnChart, isle: flatIsle?.width ?? 0, islets, mode: stage?.getAttribute('data-mode') };
      });
      // 1: every map mode has the chart's sand frame and drawn waves.
      if (only(1)) expect.soft(map.frame, `${tag} (${map.mode}): chart sand frame (defect 1)`).toBeGreaterThanOrEqual(4);
      if (only(1)) expect.soft(map.waves, `${tag} (${map.mode}): chart waves (defect 1)`).toBeGreaterThanOrEqual(6);
      // 2: the camera tools sit in the strip under the chart, not on it.
      if (only(2)) expect.soft(map.toolsOnChart, `${tag}: Move/Turn on the chart (defect 2)`).toBe(false);
      // 3: the 2D chart has small still islets, and its island is large enough to read at 1440.
      if (only(3)) if (map.mode === 'flat') { expect.soft(map.islets, `${tag}: still islets on the 2D chart (defect 3)`).toBeGreaterThanOrEqual(3); if (w === 1440) expect.soft(map.isle, `${tag}: 2D island size (defect 3)`).toBeGreaterThanOrEqual(150); }
      await settle('/learn');
      const lobby = await page.evaluate(() => {
        const chain = document.querySelector('.voyage-chain'); const cr = chain?.getBoundingClientRect();
        const stops = [...document.querySelectorAll('.voyage-stop')].map(s => s.getBoundingClientRect());
        const clipped = !!cr && stops.some(s => s.left < cr.left - 1 || s.right > cr.right + 1);
        const scrolls = !!chain && chain.scrollWidth > chain.clientWidth + 1;
        const art = document.querySelector('.lobby-stage .module-story-world')?.getBoundingClientRect();
        const chip = document.querySelector('.lobby-stage-callout')?.getBoundingClientRect();
        const chipIn = !!art && !!chip && chip.top >= art.top - 1 && chip.bottom <= art.bottom + 1;
        const notes = [...document.querySelectorAll('.lobby-tile-note')].map(n => { const r = document.createRange(); r.selectNodeContents(n); return new Set([...r.getClientRects()].filter(x => x.width > 1).map(x => Math.round(x.top))).size; });
        const spill = [...document.querySelectorAll('.lobby-tile-note')].filter(n => n.scrollWidth > (n.parentElement?.clientWidth ?? 9999) + 1).length;
        const noteSize = Math.min(...[...document.querySelectorAll('.lobby-tile-note')].map(n => parseFloat(getComputedStyle(n).fontSize)));
        const cards = (document.querySelector('.lobby-courses') as HTMLElement | null)?.innerText ?? '';
        const lantern = document.querySelector('.lobby-stage .module-story-illustration > img:not(.module-story-backdrop)');
        const mask = lantern ? getComputedStyle(lantern).maskImage || getComputedStyle(lantern).webkitMaskImage : 'none';
        // r13 regression: in Lite the lantern picture's own dark square edge must not show on the light panel: sample the
        // picture's corner pixel colour against the panel ground.
        const pic = document.querySelector<HTMLImageElement>('.lobby-stage .module-story-illustration > img:not(.module-story-backdrop)');
        const panel = document.querySelector('.lobby-stage .module-story-illustration');
        let corner = 0;
        if (pic && panel && pic.complete && pic.naturalWidth) { const cv = document.createElement('canvas'); cv.width = cv.height = 8; const x = cv.getContext('2d')!; x.drawImage(pic, 0, 0, 8, 8); const [r, g, b] = x.getImageData(0, 0, 1, 1).data; corner = (r! + g! + b!) / 3;
          const cv2 = document.createElement('canvas'); cv2.width = cv2.height = 1; const y = cv2.getContext('2d')!; y.fillStyle = getComputedStyle(panel).backgroundColor; y.fillRect(0, 0, 1, 1); const [r2, g2, b2] = y.getImageData(0, 0, 1, 1).data; corner = Math.abs(corner - (r2! + g2! + b2!) / 3);
          if (getComputedStyle(pic).maskImage !== 'none' || getComputedStyle(pic).opacity === '0') corner = 0;
          // Decision 2: a framed window (>= 3 px frame, stage corners) is a deliberate edge, not a raw square.
          const ps = getComputedStyle(pic); if (parseFloat(ps.borderTopWidth) >= 3 && parseFloat(ps.borderTopLeftRadius) >= 20 && ps.borderTopStyle !== 'none') corner = 0; }
        return { clipped, scrolls, chipIn, notes, spill, noteSize, cards, mask, corner };
      });
      // 4: every lesson stop in view, none in a hidden sideways scroll.
      if (only(4)) expect.soft(lobby.clipped || lobby.scrolls, `${tag}: lesson path stops cut or scrolled away (defect 4)`).toBe(false);
      // 5: the world chip and the friend's words belong to the picture panel.
      if (only(5)) expect.soft(lobby.chipIn, `${tag}: chip and bubble inside the art panel (defect 5)`).toBe(true);
      // 7: each small tile note keeps its one sentence on one line (Thai broke mid-sentence).
      if (only(7)) if (lang === 'th') expect.soft(Math.max(1, ...lobby.notes), `${tag}: a tile note broken across lines (defect 7)`).toBe(1);
      if (only(7)) expect.soft(lobby.spill, `${tag}: a tile note running out of its tile (defect 7)`).toBe(0);
      if (only(7)) expect.soft(lobby.noteSize, `${tag}: tile note text at 14 px or more (defect 7)`).toBeGreaterThanOrEqual(14);
      // 8: the course card names a lesson as a lesson (บทที่ / Lesson), never the module label with a lesson's name.
      if (only(8)) expect.soft(lobby.cards, `${tag}: course card lesson naming (defect 8)`).not.toMatch(/ชุดที่ \d+ · |Module \d+ · /);
      // 9: Lite keeps no dark ring around the lantern (no fade mask on a light panel).
      // Defect 9 (r12: a dark ring) and its r13 regression (no fade: a hard navy square): in Lite the picture meets the panel
      // without a hard edge, so either a fade is kept or the picture's edge colour matches the panel within 40 of 255.
      if (only(9)) if (lite) expect.soft(lobby.corner, `${tag}: lantern picture edge against the panel (defect 9)`).toBeLessThanOrEqual(40);
    }
  } finally { learner.remove(); }
});

// Part 2 fix pass 11 (score-sheet-r13 defects 2-8): one check per defect on the real signed-in pages; CK_DEFECT=<n> alone.
test('Part 2 fix pass 11: r13 defects', async ({ page }) => {
  test.setTimeout(900_000);
  const only = (n: number) => !process.env.CK_DEFECT || process.env.CK_DEFECT === String(n);
  const learner = ckLearner(20);
  const settle = async (path: string) => {
    await page.goto(path); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2800);
    const skip = page.getByRole('button', { name: /Skip tour|ข้ามการแนะนำ|ข้าม/ }); if (await skip.isVisible().catch(() => false)) await skip.click();
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(300);
  };
  const setPrefs = (lang: 'en' | 'th', lite: boolean) => page.evaluate(([l, on]) => {
    localStorage.setItem('algorithmics.language', l as string); localStorage.setItem('algth.tour.done', '1');
    if (on) localStorage.setItem('algth.lite', '1'); else localStorage.removeItem('algth.lite');
  }, [lang, lite] as const);
  try {
    await signIn(page, learner.username, 'en');
    for (const lite of [false, true]) for (const [w, h] of [[1920, 1080], [1366, 768], [768, 1024], [375, 812]] as const) for (const lang of ['en', 'th'] as const) {
      if (lite && (w === 1920 || w === 768)) continue;
      const tag = `${w} ${lang}${lite ? ' lite' : ''}`;
      await page.setViewportSize({ width: w, height: h }); await setPrefs(lang, lite); await settle('/learn/courses');
      const map = await page.evaluate(() => {
        const vis = (e: Element | null) => !!e && e.getBoundingClientRect().width > 0;
        const meets = (a: DOMRect, b: DOMRect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
        const stage = document.querySelector('.course-sea-stage'); const sr = stage?.getBoundingClientRect();
        const plaque = document.querySelector('.course-sea .kit-map-stop')?.getBoundingClientRect();
        const isle = (document.querySelector('.course-sea-island-live') ?? document.querySelector('.course-sea-flat .course-sea-island'))?.getBoundingClientRect();
        // The tower: the top 40% of the island picture's middle third.
        const tower = isle && new DOMRect(isle.left + isle.width * .30, isle.top, isle.width * .17, isle.height * .42);
        const pin = document.querySelector('.course-sea .kit-map-here');
        return {
          lanes: document.querySelectorAll('.course-sea .course-sea-lanes path').length,
          rhumb: document.querySelectorAll('.course-sea .course-sea-rhumb line').length,
          shoals: document.querySelectorAll('.course-sea .course-sea-shoal').length,
          edge: vis(document.querySelector('.course-sea .course-sea-paper-edge')),
          overTower: !!plaque && !!tower && meets(plaque, tower),
          pinText: [(pin as HTMLElement | null)?.innerText ?? '', (document.querySelector('.course-sea-here-caption') as HTMLElement | null)?.innerText ?? ''].join(' ').trim(),
          inFrame: !!sr,
          // 4: the chart's still islets, in every mode: inside the frame, off the letters, the sign and the pin.
          islets: (() => { const all = [...document.querySelectorAll('.course-sea .course-sea-islet')].map(e => e.getBoundingClientRect()).filter(r => r.width > 0);
            const marks = [...document.querySelectorAll('.course-sea .sea-map-columns span, .course-sea .sea-map-rows span, .course-sea .kit-map-stop, .course-sea .kit-map-here, .course-sea .course-sea-here-caption, .course-sea .sea-map-compass')].map(e => e.getBoundingClientRect());
            const bad = all.filter(r => !sr || r.left < sr.left + 6 || r.right > sr.right - 6 || r.top < sr.top + 6 || r.bottom > sr.bottom - 6 || marks.some(m => meets(r, m)));
            return { count: all.length, bad: bad.length }; })(),
        };
      });
      if (process.env.CK_FIXSHOT) await page.screenshot({ path: `${process.env.CK_FIXSHOT}/p11-courses-${w}-${lang}${lite ? '-lite' : ''}.png` });
      // 2: the chart carries the target's detail: dashed sea lanes, rhumb lines, shoals and an aged-paper edge.
      if (only(2)) { expect.soft(map.lanes, `${tag}: dashed sea lanes (defect 2)`).toBeGreaterThanOrEqual(2); expect.soft(map.rhumb, `${tag}: rhumb lines (defect 2)`).toBeGreaterThanOrEqual(8); expect.soft(map.shoals, `${tag}: shoals (defect 2)`).toBeGreaterThanOrEqual(2); expect.soft(map.edge, `${tag}: aged-paper edge (defect 2)`).toBe(true); }
      // 3: the course plaque stands clear of the island's tower.
      if (only(3)) expect.soft(map.overTower, `${tag}: plaque over the tower (defect 3)`).toBe(false);
      // 4: still islets in every mode (3D too: the 3D islets stood cut at the frame), inside it and off every mark.
      if (only(4)) { expect.soft(map.islets.count, `${tag}: still islets on the chart (defect 4)`).toBeGreaterThanOrEqual(3); expect.soft(map.islets.bad, `${tag}: an islet at the frame or on a mark (defect 4)`).toBe(0); }
      // 5: Pong's pin says where the learner is.
      if (only(5)) expect.soft(map.pinText, `${tag}: You are here on Pong's pin (defect 5)`).toMatch(/You are here|อยู่ตรงนี้/);
      await settle('/learn');
      const lobby = await page.evaluate(() => {
        const words = (document.querySelector('main') as HTMLElement).innerText;
        const pill = document.querySelector('.app-topbar .auth-role-switcher a');
        const today = document.querySelector('.lobby-week-day[data-today]');
        const ring = today?.querySelector('.lobby-week-mark')?.getBoundingClientRect(), label = today?.querySelector('span:not(.lobby-week-mark):not(.lobby-sr)')?.getBoundingClientRect();
        return { words, pillActive: !!pill && (pill.classList.contains('active') || pill.getAttribute('aria-current') === 'page'), gap: ring && label ? label.top - ring.bottom : 99 };
      });
      // 6: one name for a unit and one verb for the next lesson.
      if (only(6)) { expect.soft(lobby.words, `${tag}: "units" next to "Module" (defect 6)`).not.toMatch(/\d+ units?\b|\d+ หน่วย/); expect.soft(lobby.words, `${tag}: "Play next lesson" next to "Continue" (defect 6)`).not.toMatch(/Play next lesson|เล่นบทเรียนถัดไป/); }
      // 7: the header Learn pill is not marked current on Home.
      if (only(7)) expect.soft(lobby.pillActive, `${tag}: header Learn pill active on Home (defect 7)`).toBe(false);
      // 8: Thai วันนี้ keeps 4 px from its ring.
      if (only(8)) expect.soft(lobby.gap, `${tag}: today label touching its ring (defect 8)`).toBeGreaterThanOrEqual(4);
      if (only(6)) { await settle('/learn/courses'); const mapWords = await page.evaluate(() => (document.querySelector('main') as HTMLElement).innerText); expect.soft(mapWords, `${tag} map: "Play next lesson" (defect 6)`).not.toMatch(/Play next lesson|เล่นบทเรียนถัดไป/); }
    }
  } finally { learner.remove(); }
});

// Part 2 Rule 11 captures (CK_CAPTURE=<dir>): default look and the Lite 2D fallback, every gate size, TH/EN, light/dark.
test('Part 2 capture matrix for the default Learn pages', async ({ page }) => {
  const dir = process.env.CK_CAPTURE; test.skip(!dir, 'capture run only');
  test.setTimeout(1_800_000);
  const learner = ckLearner(9);
  const sizes: [string, number, number][] = [['2560x1440', 2560, 1440], ['1920x1080', 1920, 1080], ['1440x900', 1440, 900], ['1366x768', 1366, 768], ['768x1024', 768, 1024], ['390x844', 390, 844], ['375x812', 375, 812]];
  try {
    await signIn(page, learner.username, 'en');
    await page.evaluate(() => { localStorage.setItem('algth.tour.done', '1'); });
    for (const lite of [false, true]) for (const lang of ['en', 'th'] as const) for (const [name, w, h] of sizes) {
      if (lite && !['1440x900', '390x844'].includes(name)) continue;
      await page.setViewportSize({ width: w, height: h });
      await page.evaluate(([on, l]) => { localStorage.setItem('algorithmics.language', l as string); if (on) localStorage.setItem('algth.lite', '1'); else localStorage.removeItem('algth.lite'); }, [lite, lang] as const);
      // Dark is the learner's own saved theme (ThemeSync then sets the matching primary and soft tints). Forcing only the
      // data-theme attribute left the light tints on, a page no learner sees (the 6ff61d40 sheet's dark-card item 2).
      for (const theme of ['light', 'dark']) {
        runLocalSql(`update public.student_profiles set theme_mode='${theme}' where user_id='${learner.id}';`);
        for (const path of ['/learn', '/learn/courses']) {
          await page.goto(path); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2200);
          const skip = page.getByRole('button', { name: /Skip tour|ข้ามการแนะนำ|ข้าม/ }); if (await skip.isVisible().catch(() => false)) await skip.click();
          await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(250);
          expect(await page.evaluate(() => document.documentElement.dataset.theme), `${path} ${name} ${lang} theme`).toBe(theme);
          await page.screenshot({ path: `${dir}/${path === '/learn' ? 'lobby' : 'courses'}-${name}-${lang}-${theme}${lite ? '-lite' : ''}.png` });
        }
      }
      runLocalSql(`update public.student_profiles set theme_mode='light' where user_id='${learner.id}';`);
    }
    // Classic is checked separately and never counts as the default (Owner 27 Nov).
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => { localStorage.setItem('algorithmics.language', 'en'); localStorage.removeItem('algth.lite'); });
    await page.goto('/learn/courses?look=classic'); await page.waitForTimeout(2000);
    await page.screenshot({ path: `${dir}/classic-courses-1440x900-en.png` });
  } finally { learner.remove(); }
});

// Phase 0 Part 4: Coding Knight stage backgrounds, dark mode and the first-visit tour on the real signed-in lesson.
// Per world (Desert L1, Frost L6, Star L8), theme and size: (1) the painted scene has no straight seam (an inset frame or a
// plate's hard edge) - measured on a screenshot of the scene with the board, header and dock hidden, at rest and after a
// move; (2) every word on a solid ground in the lesson page is AA; (3) dock controls are 48 px; (4) the tour card never
// covers the board or the dock. CK_P4SHOT=<dir> saves the pictures.
test('Phase 0 Part 4: stage backgrounds, dark mode and tour', async ({ page }) => {
  test.setTimeout(1_200_000);
  const learner = ckLearner(21);
  const dir = process.env.CK_P4SHOT;
  page.setDefaultTimeout(30_000);
  const limit = Number(process.env.CK_SEAM ?? 50);
  const hide = (on: boolean) => page.evaluate(v => document.querySelectorAll<HTMLElement>('.kit-gamezone-board-slot, .kit-gamezone-header, .kit-gamezone-companion, .kit-gamezone-overlay').forEach(el => { el.style.visibility = v ? 'hidden' : ''; }), on);
  const seam = async (name?: string) => {
    await hide(true);
    const shot = await page.locator('.kit-gamezone-scene').screenshot({ animations: 'disabled', timeout: 30_000, ...(dir && name ? { path: `${dir}/${name}.png` } : {}) });
    await hide(false);
    return page.evaluate(async (b64: string) => {
      const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
      const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const x = cv.getContext('2d')!; x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, cv.width, cv.height).data, w = cv.width, h = cv.height;
      const L = (i: number) => d[i]! * .2126 + d[i + 1]! * .7152 + d[i + 2]! * .0722;
      // A straight seam (an inset frame, a plate's hard edge) is a sharp step (> 12) along most of one column or row; natural
      // edges (a tree trunk, the dune horizon) cover far less of it. Percent of the column (row) length; the old baked frost
      // frame measured 56 / 63, the clean scenes 14-43.
      let col = 0, at = 0, row = 0, rat = 0;
      for (let cx = 4; cx < w - 5; cx++) { let n = 0; for (let y = 0; y < h; y++) if (Math.abs(L((y * w + cx + 1) * 4) - L((y * w + cx) * 4)) > 12) n++; if (n / h > col) { col = n / h; at = cx / w; } }
      for (let ry = 4; ry < h - 5; ry++) { let n = 0; for (let c = 0; c < w; c++) if (Math.abs(L(((ry + 1) * w + c) * 4) - L((ry * w + c) * 4)) > 12) n++; if (n / w > row) { row = n / w; rat = ry / h; } }
      return { col: Math.round(col * 100), at: Math.round(at * 100), row: Math.round(row * 100), rat: Math.round(rat * 100) };
    }, shot.toString('base64'));
  };
  const audit = () => page.evaluate(() => {
    const rgb = (c: string) => { const n = (c.match(/[\d.]+/g) ?? []).map(Number); if (c.startsWith('color(srgb')) return [n[0]! * 255, n[1]! * 255, n[2]! * 255, n[3] ?? 1]; return c.startsWith('rgb') ? n : []; };
    const lum = ([r, g, b]: number[]) => [r!, g!, b!].map(v => v / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i]!, 0);
    const ground = (el: Element | null): number[] | null => { for (let n = el; n; n = n.parentElement) { const st = getComputedStyle(n); if (st.backgroundImage !== 'none') return null; const raw = st.backgroundColor, c = rgb(raw); if (!c.length && raw !== 'rgba(0, 0, 0, 0)' && raw !== 'transparent') return null; if (c.length >= 3 && (c[3] ?? 1) > 0.5) return c; } return null; };
    const main = document.querySelector('main') ?? document.body; const low: string[] = [];
    for (const el of main.querySelectorAll('*')) {
      if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent!.trim())) continue;
      const r = el.getBoundingClientRect(), st = getComputedStyle(el);
      if (r.width < 2 || r.height < 2 || st.visibility === 'hidden' || +st.opacity < .5 || el.closest('[disabled], [aria-disabled=true]')) continue;
      const fg = rgb(st.color); if (fg.length < 3) continue; const g = ground(el); if (!g) continue;
      const a = lum(fg), b = lum(g), ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
      const size = parseFloat(st.fontSize), large = size >= 24 || (size >= 18.66 && +st.fontWeight >= 700);
      if (ratio < (large ? 3 : 4.5)) low.push(`${String(el.className) || el.tagName}:"${el.textContent!.trim().slice(0, 24)}" ${ratio.toFixed(2)}`);
    }
    const small = [...main.querySelectorAll('.kit-gamezone-dock button, .kit-gamezone-dock select, .kit-gamezone-header button')].filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && Math.min(r.width, r.height) < 47.5; })
      .map(el => `${String(el.className) || el.tagName}:${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`);
    return { low, small };
  });
  const tourOver = () => page.evaluate(() => {
    const card = document.querySelector('section.page-tour')?.getBoundingClientRect();
    if (!card || !card.width) return 'no tour';
    const meets = (o: DOMRect | undefined) => !!o && o.width > 0 && card.left < o.right && o.left < card.right && card.top < o.bottom && o.top < card.bottom;
    return [['board', '.kit-grid'], ['dock', '.kit-gamezone-dock']].filter(([, s]) => meets(document.querySelector(s!)?.getBoundingClientRect())).map(([n]) => n).join(',') || 'clear';
  });
  const lessons = [['desert', ckL1], ['frost', ckL6], ['star', ckL8]] as const;
  try {
    await signIn(page, learner.username, 'en');
    for (const theme of ['light', 'dark'] as const) {
      runLocalSql(`update public.student_profiles set theme_mode='${theme}' where user_id='${learner.id}';`);
      for (const [w, h] of [[1440, 900], [768, 1024], [390, 844]] as const) for (const lang of ['en', 'th'] as const) for (const [world, lesson] of lessons) {
        const tag = `${world} ${w} ${lang} ${theme}`;
        console.log(`P4 ${tag}: open`);
        await page.setViewportSize({ width: w, height: h });
        // Keep every viewport below the known baked-frame baseline (56/63); never relax the phone gate.
        const seamLimit = Math.min(limit, 50);
        await page.evaluate(l => { localStorage.setItem('algorithmics.language', l); localStorage.removeItem('algth.lite'); }, lang);
        await page.goto(`/learn/lesson/${lesson}`);
        await expect(page.locator('.kit-grid-tile').first()).toBeVisible({ timeout: 40_000 });
        await page.waitForTimeout(1500);
        // The first-visit tour never covers the board or the dock while it explains the page.
        const over = await tourOver();
        expect.soft(over, `${tag}: tour card over the board or dock`).not.toMatch(/board|dock/);
        if (dir && over !== 'no tour') await page.screenshot({ path: `${dir}/ck-${world}-${w}-${lang}-${theme}-tour.png` });
        const skip = page.getByRole('button', { name: /Skip tour|ข้ามการแนะนำ|ข้าม/ }); if (await skip.isVisible().catch(() => false)) await skip.click();
        // Measure an initial-entry layout, not a position altered by Skip tour's focus/scroll behaviour.
        await page.goto(`/learn/lesson/${lesson}`);
        await expect(page.locator('.kit-grid-tile').first()).toBeVisible({ timeout: 40_000 });
        await page.waitForTimeout(400);
        expect.soft(await page.evaluate(() => ({ x: scrollX, y: scrollY })), `${tag}: initial scroll origin`).toEqual({ x: 0, y: 0 });
        if (dir) await page.screenshot({ path: `${dir}/ck-${world}-${w}-${lang}-${theme}.png` });
        console.log(`P4 ${tag}: audit`);
        // The whole game area (scene + dock + its hint) fits the first screen on PC and tablet, and on a phone the queued
        // program bar stays one slim row over the scene (it wrapped into a tall panel over the board).
        const fit = await page.evaluate(() => { const z = document.querySelector('.kit-gamezone')?.getBoundingClientRect(); const head = document.querySelector('.kit-gamezone-header .kit-program')?.getBoundingClientRect();
          return { bottom: z ? Math.round(z.bottom) : 0, view: innerHeight, head: head ? Math.round(head.height) : 0 }; });
        expect.soft(fit.bottom, `${tag}: game area bottom inside the first screen (${fit.view})`).toBeLessThanOrEqual(fit.view);
        // Read actual initial hit targets without Locator.click's automatic scrolling hiding a fold defect.
        const dockTargets = async () => page.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>('.kit-gamezone-dock .kit-move-key, .kit-gamezone-dock .kit-program-play, .kit-gamezone-dock .kit-program-clear')].map(button => {
          const r = button.getBoundingClientRect(); const style = getComputedStyle(button);
          const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          return { key: button.dataset.key ?? button.className, disabled: button.disabled,
            visible: style.visibility !== 'hidden' && style.display !== 'none' && Number(style.opacity) > 0,
            fits: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight,
            sized: r.width >= 47.5 && r.height >= 47.5, owned: !!hit && (hit === button || button.contains(hit)) };
        }));
        if (world !== 'desert') {
          for (const key of ['left', 'up', 'down', 'right', world === 'frost' ? 'sword' : 'torch'])
            await expect.soft(page.locator(`.kit-gamezone-dock .kit-move-key[data-key="${key}"]`), `${tag}: required ${key} control`).toHaveCount(1);
          await expect.soft(page.locator('.kit-gamezone-dock .kit-program-play'), `${tag}: required Play`).toHaveCount(1);
          await expect.soft(page.locator('.kit-gamezone-dock .kit-program-clear'), `${tag}: required Clear`).toHaveCount(1);
          await expect.soft(page.locator('.kit-program-clear'), `${tag}: empty queue cannot clear`).toBeDisabled();
          for (const selector of ['.kit-program-play', '.kit-program-clear']) {
            const disabledContrast = await page.locator(selector).evaluate(el => {
              const s = getComputedStyle(el);
              const rgb = (value: string) => { const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d')!; x.fillStyle = value; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data]; };
              const lum = (c: number[]) => c.slice(0, 3).map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i]!, 0);
              const fg = rgb(s.color), bg = rgb(s.backgroundColor);
              if (bg[3] !== 255 || Number(s.opacity) !== 1) return 0;
              const a = lum(fg), b = lum(bg); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
            });
            console.log(`DISABLED ${tag} ${selector} ratio=${disabledContrast.toFixed(3)}`);
            expect.soft(disabledContrast, `${tag}: disabled ${selector} project readability`).toBeGreaterThanOrEqual(4.5);
          }
        }
        const emptyTargets = await dockTargets();
        expect.soft(emptyTargets.length, `${tag}: expected dock controls`).toBeGreaterThan(0);
        for (const control of emptyTargets) {
          expect.soft(control.visible && control.fits && control.sized && control.owned, `${tag} empty: ${JSON.stringify(control)}`).toBe(true);
        }
        const programPlay = page.locator('.kit-program-play');
        if (await programPlay.count()) {
          await expect.soft(programPlay, `${tag}: empty program cannot play`).toBeDisabled();
          const firstArrow = page.locator('.kit-gamezone-dock .kit-move-key[data-key="right"]');
          const r = await firstArrow.boundingBox();
          if (r && r.y >= 0 && r.y + r.height <= h) {
            await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
            expect.soft(await page.evaluate(() => ({ x: scrollX, y: scrollY })), `${tag}: enqueue does not scroll`).toEqual({ x: 0, y: 0 });
            await expect.soft(programPlay, `${tag}: queued program can play`).toBeEnabled();
            await expect.soft(page.locator('.kit-program-clear'), `${tag}: queued program can clear`).toBeEnabled();
            const populatedTargets = await dockTargets();
            for (const control of populatedTargets) expect.soft(control.visible && control.fits && control.sized && control.owned, `${tag} populated: ${JSON.stringify(control)}`).toBe(true);
            const after = await page.locator('.kit-gamezone').boundingBox();
            expect.soft(after ? Math.round(after.y + after.height) : 0, `${tag}: populated queue keeps game area stable`).toBe(fit.bottom);
            const clear = page.locator('.kit-program-clear'); const cr = await clear.boundingBox();
            if (cr && cr.y >= 0 && cr.y + cr.height <= h) await page.mouse.click(cr.x + cr.width / 2, cr.y + cr.height / 2);
          } else expect.soft(false, `${tag}: cannot enqueue without auto-scrolling offscreen arrow`).toBe(true);
        }
        if (w < 640 && fit.head) expect.soft(fit.head, `${tag}: phone program bar height`).toBeLessThanOrEqual(76);
        // The board's empty tiles are part of the game world: the same light ground in both themes (dark showed grey).
        const tile = await page.evaluate(() => { const el = [...document.querySelectorAll('.kit-grid-tile')].find(t => !t.querySelector('img') && t.getAttribute('data-kind') !== 'gap'); if (!el) return 255;
          const cv = document.createElement('canvas'); cv.width = cv.height = 1; const x = cv.getContext('2d')!; x.fillStyle = getComputedStyle(el).backgroundColor; x.fillRect(0, 0, 1, 1); const [r, g, b] = x.getImageData(0, 0, 1, 1).data; return (r! + g! + b!) / 3; });
        expect.soft(tile, `${tag}: empty board tile ground (light in both themes)`).toBeGreaterThanOrEqual(200);
        const found = await audit();
        expect.soft(found.low, `${tag}: words under AA`).toEqual([]);
        expect.soft(found.small, `${tag}: dock controls under 48 px`).toEqual([]);
        // QA 1 Dec: the enabled Reset button reads at AA against its own drawn ground in both themes.
        const reset = await page.evaluate(() => {
          const btn = document.querySelector<HTMLButtonElement>('.ck-actions .ck-btn:not([disabled])'); if (!btn) return null;
          const rgb = (c: string) => { const cv = document.createElement('canvas'); cv.width = cv.height = 1; const x = cv.getContext('2d')!; x.fillStyle = c; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data]; };
          const lum = (c: number[]) => [c[0]!, c[1]!, c[2]!].map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((t, v, i) => t + v * [.2126, .7152, .0722][i]!, 0);
          let ground = [255, 255, 255];
          for (let n: Element | null = btn; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c[3]! > 128) { ground = c; break; } }
          const a = lum(rgb(getComputedStyle(btn).color)), b = lum(ground);
          return (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
        });
        await expect(page.locator('.ck-actions .ck-btn:not([disabled])'), `${tag}: enabled Reset exists`).toHaveCount(1);
        expect.soft(reset ?? 0, `${tag}: Reset words contrast`).toBeGreaterThanOrEqual(4.5);
        await expect(page.locator('html'), `${tag}: actual theme`).toHaveAttribute('data-theme', theme);
        console.log(`RESET ${tag} ratio=${reset?.toFixed(3)} theme=${await page.locator('html').getAttribute('data-theme')}`);
        if (lang === 'en' || (world === 'frost' && w === 390)) {
          const rest = await seam(`scene-${world}-${w}-${theme}${lang === 'th' ? '-th' : ''}`);
          expect.soft(rest.col, `${tag}: straight vertical seam in the scene at ${rest.at}%`).toBeLessThanOrEqual(seamLimit);
          expect.soft(rest.row, `${tag}: straight horizontal seam in the scene at ${rest.rat}%`).toBeLessThanOrEqual(seamLimit);
          // A movement extreme: the knight steps right three times, the plates slide; no plate edge may come into view.
          const right = page.locator('.kit-move-key[data-key="right"]').first();
          const knightAt = () => page.locator('.kit-grid-knight').evaluate(el => `${(el as HTMLElement).style.getPropertyValue('--x')},${(el as HTMLElement).style.getPropertyValue('--y')}`).catch(() => '');
          const before = await knightAt();
          if (await right.isVisible().catch(() => false)) {
            for (let i = 0; i < 3; i++) await right.click().catch(() => {});
            const play = page.locator('.kit-program-play'); if (await play.isEnabled().catch(() => false)) await play.click();
            await page.waitForTimeout(2500);
          }
          // QA 1 Dec: the "moved" capture is only evidence if the Knight really moved.
          const after = await knightAt();
          expect.soft(after !== '' && after !== before, `${tag}: Knight moved before the moved capture (${before} -> ${after})`).toBe(true);
          const moved = await seam(`scene-${world}-${w}-${theme}${lang === 'th' ? '-th' : ''}-moved`);
          console.log(`MOVE ${tag} ${before} -> ${after}`);
          expect.soft(moved.col, `${tag} moved: straight vertical seam at ${moved.at}%`).toBeLessThanOrEqual(seamLimit);
          expect.soft(moved.row, `${tag} moved: straight horizontal seam at ${moved.rat}%`).toBeLessThanOrEqual(seamLimit);
          console.log(`SEAM ${tag} rest col ${rest.col}@${rest.at} row ${rest.row}@${rest.rat} moved col ${moved.col}@${moved.at} row ${moved.row}@${moved.rat}`);
          if (dir) await page.screenshot({ path: `${dir}/ck-${world}-${w}-${lang}-${theme}-moved.png` });
          // Movement persists the queue. Restore the empty state before the next locale/viewport case.
          const clearQueue = page.locator('.kit-program-clear');
          if (await clearQueue.count()) {
            await expect(clearQueue).toBeEnabled();
            await clearQueue.click();
            await expect(page.locator('.kit-program-strip li[data-step="queued"]')).toHaveCount(0);
            await expect(page.locator('.kit-program-play')).toBeDisabled();
          }
        }
      }
    }
  } finally { runLocalSql(`update public.student_profiles set theme_mode='light' where user_id='${learner.id}';`); learner.remove(); }
});

// Part 2 fix pass 13 (score-sheet-r14 frozen list, Impeccable A/B r14): one check per defect; CK_DEFECT=<n> alone.
test('Part 2 fix pass 13: r14 defects', async ({ page }) => {
  test.setTimeout(900_000);
  const only = (n: number) => !process.env.CK_DEFECT || process.env.CK_DEFECT === String(n);
  const learner = ckLearner(22);
  const settle = async (path: string) => {
    await page.goto(path); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2800);
    const skip = page.getByRole('button', { name: /Skip tour|ข้ามการแนะนำ|ข้าม/ }); if (await skip.isVisible().catch(() => false)) await skip.click();
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(300);
  };
  const setPrefs = (lang: 'en' | 'th', lite: boolean) => page.evaluate(([l, on]) => {
    localStorage.setItem('algorithmics.language', l as string); localStorage.setItem('algth.tour.done', '1');
    if (on) localStorage.setItem('algth.lite', '1'); else localStorage.removeItem('algth.lite');
  }, [lang, lite] as const);
  try {
    await signIn(page, learner.username, 'en');
    for (const theme of ['light', 'dark'] as const) {
      runLocalSql(`update public.student_profiles set theme_mode='${theme}' where user_id='${learner.id}';`);
      for (const lite of [false, true]) for (const [w, h] of [[1440, 900], [768, 1024], [390, 844]] as const) for (const lang of ['en', 'th'] as const) {
        if (lite && w === 768) continue;
        const tag = `${w} ${lang} ${theme}${lite ? ' lite' : ''}`;
        await page.setViewportSize({ width: w, height: h }); await setPrefs(lang, lite); await settle('/learn/courses');
        const map = await page.evaluate(() => {
          const meets = (a: DOMRect, b: DOMRect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
          const cap = document.querySelector('.course-sea-here-caption')?.getBoundingClientRect();
          const labels = [...document.querySelectorAll('.sea-map-columns span, .sea-map-rows span')].map(e => e.getBoundingClientRect()).filter(r => r.width > 0);
          const stage = document.querySelector('.course-sea-stage')!; const sr = stage.getBoundingClientRect();
          const sign = document.querySelector('.course-sea .kit-map-stop')?.getBoundingClientRect();
          const isle = (document.querySelector('.course-sea-island-live') ?? document.querySelector('.course-sea-flat .course-sea-island'))?.getBoundingClientRect();
          const after = getComputedStyle(stage, '::after'); const edge = /inset/.test(after.boxShadow) || parseFloat(after.borderTopWidth) >= 4 ? 'inset' : after.boxShadow;
          return { capOnLabel: !!cap && labels.some(l => meets(cap, l)), narrow: sr.width < 640, signBottom: sign?.bottom ?? 0, isleTop: isle?.top ?? 0, edge };
        });
        // 1: Pong's "You are here" caption never sits on a grid row number or column letter (768 EN met row 3).
        if (only(1)) expect.soft(map.capOnLabel, `${tag}: You are here on a grid label (defect 1)`).toBe(false);
        // 2: on a narrow chart the sign stands clear above the picture's top (it sat on the lantern top).
        if (only(2) && map.narrow && process.env.CK_FIXSHOT) await page.screenshot({ path: `${process.env.CK_FIXSHOT}/p13-${w}-${lang}-${theme}${lite ? '-lite' : ''}.png` });
        if (only(2) && map.narrow) expect.soft(map.signBottom, `${tag}: narrow sign over the lantern top (defect 2)`).toBeLessThanOrEqual(map.isleTop + 2);
        // 3: the chart has an aged-paper edge: an inner shadow (Lite: an inner border, Lite drops shadows) in every mode.
        if (only(3)) expect.soft(map.edge, `${tag}: aged-paper inner edge (defect 3)`).toMatch(/inset/);
        await settle('/learn');
        const lobby = await page.evaluate(() => {
          const pic = document.querySelector<HTMLElement>('.lobby-stage .module-story-illustration > img:not(.module-story-backdrop)');
          const ps = pic ? getComputedStyle(pic) : null;
          const today = document.querySelector('.lobby-week-day[data-today]');
          const ring = today?.querySelector('.lobby-week-mark'); const rr = ring?.getBoundingClientRect();
          const label = today?.querySelector('span:not(.lobby-week-mark):not(.lobby-sr)')?.getBoundingClientRect();
          const out = ring ? (parseFloat(getComputedStyle(ring).outlineWidth) || 0) + (parseFloat(getComputedStyle(ring).outlineOffset) || 0) : 0;
          return { frame: ps ? parseFloat(ps.borderTopWidth) : 0, radius: ps ? parseFloat(ps.borderTopLeftRadius) : 0,
            gap: rr && label ? label.top - (rr.bottom + out) : 99, words: (document.querySelector('main') as HTMLElement).innerText };
        });
        // 4: Lite shows the lantern picture as a framed window in dark too (a hard navy band before).
        if (only(4) && lite) { expect.soft(lobby.frame, `${tag}: Lite picture frame (defect 4)`).toBeGreaterThanOrEqual(3); expect.soft(lobby.radius, `${tag}: Lite picture corners (defect 4)`).toBeGreaterThanOrEqual(20); }
        // 5: "Today" / "วันนี้" keeps 4 px clear of its ring's outer outline.
        if (only(5)) expect.soft(lobby.gap, `${tag}: today label touching its ring outline (defect 5)`).toBeGreaterThanOrEqual(4);
        // 6: no test name shown to a child on the lobby.
        if (only(6)) expect.soft(lobby.words, `${tag}: a test name on the lobby (defect 6)`).not.toMatch(/\bTest\b/);
      }
    }
  } finally { learner.remove(); }
});

// Phase 0 fix pass 14 (score-sheet-r15 frozen list): lesson items 2, 4, 5, 6, 7, 9 and Learn page items 10, 11; one check
// per item on the real signed-in pages; CK_DEFECT=<n> alone.
test('Phase 0 fix pass 14: r15 defects', async ({ page }) => {
  test.setTimeout(1_200_000);
  page.setDefaultTimeout(30_000);
  const only = (n: number) => !process.env.CK_DEFECT || process.env.CK_DEFECT === String(n);
  const shots = process.env.CK_FIXSHOT;
  const learner = ckLearner(24);
  const settle = async (path: string) => {
    await page.goto(path); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2500);
    const skip = page.getByRole('button', { name: /Skip tour|ข้ามการแนะนำ|ข้าม/ }); if (await skip.isVisible().catch(() => false)) await skip.click();
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(300);
  };
  const setPrefs = (lang: 'en' | 'th', lite: boolean) => page.evaluate(([l, on]) => {
    localStorage.setItem('algorithmics.language', l as string); localStorage.setItem('algth.tour.done', '1');
    if (on) localStorage.setItem('algth.lite', '1'); else localStorage.removeItem('algth.lite');
  }, [lang, lite] as const);
  const lessons = [['desert', ckL1], ['frost', ckL6], ['star', ckL8]] as const;
  try {
    await signIn(page, learner.username, 'en');
    for (const theme of ['light', 'dark'] as const) {
      runLocalSql(`update public.student_profiles set theme_mode='${theme}' where user_id='${learner.id}';`);
      if ([2, 4, 5, 6, 7, 9].some(only)) for (const [w, h] of [[1440, 900], [768, 1024], [390, 844]] as const) for (const lang of ['en', 'th'] as const) {
        const tints: string[] = [];
        for (const [world, lesson] of lessons) {
          const tag = `${world} ${w} ${lang} ${theme}`;
          await page.setViewportSize({ width: w, height: h }); await setPrefs(lang, false); await settle(`/learn/lesson/${lesson}`);
          await expect(page.locator('.kit-grid-tile').first()).toBeVisible({ timeout: 40_000 });
          if (shots) await page.screenshot({ path: `${shots}/p14-${world}-${w}-${lang}-${theme}.png` });
          const r = await page.evaluate(() => {
            const box = (s: string) => document.querySelector(s)?.getBoundingClientRect();
            const zone = box('.kit-gamezone');
            const line = document.querySelector<HTMLElement>('.ck-task-line'); const lr = line?.getBoundingClientRect();
            const story = document.querySelector<HTMLElement>('.ck-story');
            const head = document.querySelector('.ck-head');
            const nav = [...document.querySelectorAll('.kit-trail-nav')].map(b => b.getBoundingClientRect()).filter(b => b.width > 0).map(b => `${Math.round(b.width)}x${Math.round(b.height)}`);
            // The last line of the task heading carries more than one short word (Thai "ธง" stood alone).
            const idea = document.querySelector('.ck-idea'); let orphan = 1;
            if (idea?.firstChild) { const range = document.createRange(); range.selectNodeContents(idea); const rows = new Map<number, number>();
              for (const rect of range.getClientRects()) rows.set(Math.round(rect.top), (rows.get(Math.round(rect.top)) ?? 0) + rect.width);
              const widths = [...rows.values()]; if (widths.length > 1) orphan = widths[widths.length - 1]! / Math.max(...widths); }
            const word = document.querySelector('.kit-move-key[data-key=torch] .kit-move-action-word'), key = word?.closest('button');
            const torch = word && key ? Math.min(word.getBoundingClientRect().left - key.getBoundingClientRect().left, key.getBoundingClientRect().right - word.getBoundingClientRect().right) : 99;
            return { dockPlay: !!document.querySelector('.kit-gamezone-dock .kit-program-play'), headPlay: !!document.querySelector('.kit-gamezone-header .kit-program-play'),
              program: !!document.querySelector('.kit-program'),
              line: line && lr && lr.width > 0 ? { text: line.innerText.trim(), above: zone ? lr.bottom <= zone.top + 1 : false, inView: lr.bottom <= innerHeight } : null,
              story: story && story.getBoundingClientRect().width > 0 ? story.innerText.trim() : '', tint: head ? getComputedStyle(head).backgroundColor : '',
              level: document.querySelector<HTMLElement>('.ck-level')?.innerText.trim() ?? '', nav, orphan, torch };
          });
          // 2: Play / Clear sit in the bottom button panel of the game area, not at its top.
          if (only(2) && r.program) { expect.soft(r.dockPlay, `${tag}: Play in the bottom dock (item 2)`).toBe(true); expect.soft(r.headPlay, `${tag}: Play at the top of the game (item 2)`).toBe(false); }
          // 4: under 1024 px a short task line stands above the game, inside the first screen.
          if (only(4) && w < 1024) { expect.soft(r.line?.text.length ?? 0, `${tag}: task line above the game (item 4)`).toBeGreaterThan(8); expect.soft(r.line?.above && r.line?.inView, `${tag}: task line above the game and in view (item 4)`).toBe(true); }
          // 5: each module shows its own story line and its own theme colour behind the lesson title.
          if (only(5)) { expect.soft(r.story.length, `${tag}: story line (item 5)`).toBeGreaterThan(12); tints.push(r.tint); }
          // 6: one title format on every lesson: "Lesson N · Name" / "บทที่ N · ชื่อ" (the course name is in the top bar).
          if (only(6)) expect.soft(r.level, `${tag}: lesson title format (item 6)`).toMatch(/^(Lesson|บทที่) \d+ · \S/);
          // 7: the trail's ‹ › buttons are 48 px learner targets.
          if (only(7)) expect.soft(r.nav.filter(s => !/^4[89]x4[89]$|^5\dx/.test(s)), `${tag}: trail arrows under 48 px (item 7)`).toEqual([]);
          // 9: Thai: no lone short word on the heading's last line; the Torch word keeps 8 px inside its key.
          if (only(9) && lang === 'th') { expect.soft(r.orphan, `${tag}: last heading line too short (item 9)`).toBeGreaterThanOrEqual(.25); expect.soft(r.torch, `${tag}: Torch word tight in its key (item 9)`).toBeGreaterThanOrEqual(8); }
        }
        if (only(5)) expect.soft(new Set(tints).size, `${w} ${lang} ${theme}: three modules, three theme colours (item 5) ${tints.join(' | ')}`).toBe(3);
      }
      if ([10, 11].some(only)) for (const lite of [false, true]) for (const [w, h] of [[1440, 900], [768, 1024], [390, 844]] as const) for (const lang of ['en', 'th'] as const) {
        const tag = `${w} ${lang} ${theme}${lite ? ' lite' : ''}`;
        await page.setViewportSize({ width: w, height: h }); await setPrefs(lang, lite);
        if (only(10) && !lite) {
          await settle('/learn/courses');
          // 10: the course sign never covers a grid column letter or row number (768 covered C/D).
          const hit = await page.evaluate(() => { const sign = document.querySelector('.course-sea .kit-map-stop')?.getBoundingClientRect(); if (!sign) return 'no sign';
            return [...document.querySelectorAll('.sea-map-columns span, .sea-map-rows span')].filter(l => { const r = l.getBoundingClientRect(); return r.width > 0 && sign.left < r.right && r.left < sign.right && sign.top < r.bottom && r.top < sign.bottom; }).map(l => l.textContent).join(','); });
          if (shots && w === 768) await page.screenshot({ path: `${shots}/p14-courses-${w}-${lang}-${theme}.png` });
          expect.soft(hit, `${tag}: course sign over grid labels (item 10)`).toBe('');
        }
        if (only(11) && lite) {
          await settle('/learn');
          // 11: Lite: Pong's discovery bubble and the world chip stay off the lantern picture's frame, and the bubble stands
          // out from the night panel (dark-on-dark in Lite dark).
          const r = await page.evaluate(() => {
            const pic = document.querySelector('.lobby-stage .module-story-illustration > img:not(.module-story-backdrop)')?.getBoundingClientRect();
            const callout = [...document.querySelectorAll('.lobby-stage-speech, .lobby-world-badge')].map(e => e.getBoundingClientRect()).filter(b => b.width > 0);
            const over = !!pic && callout.some(b => b.left < pic.right && pic.left < b.right && b.top < pic.bottom && pic.top < b.bottom);
            const speech = document.querySelector('.lobby-stage-speech'), panel = document.querySelector('.lobby-stage .module-story-illustration');
            const px = (c: string) => { const cv = document.createElement('canvas'); cv.width = cv.height = 1; const x = cv.getContext('2d')!; x.fillStyle = c; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3); };
            const lum = (rgb: number[]) => rgb.map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i]!, 0);
            const ratio = (a: number, b: number) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
            const st = speech ? getComputedStyle(speech) : null, b = panel ? lum(px(getComputedStyle(panel).backgroundColor)) : 0;
            // It stands out by its fill, or by a 2 px edge, at 3:1 against the panel.
            const fill = st ? ratio(lum(px(st.backgroundColor)), b) : 0, edge = st && parseFloat(st.borderTopWidth) >= 2 ? ratio(lum(px(st.borderTopColor)), b) : 0;
            return { over, stand: Math.max(fill, edge) };
          });
          if (shots) await page.screenshot({ path: `${shots}/p14-lobby-${w}-${lang}-${theme}-lite.png` });
          expect.soft(r.over, `${tag}: Lite bubble or chip over the picture frame (item 11)`).toBe(false);
          expect.soft(r.stand, `${tag}: Lite bubble lost on its panel (item 11)`).toBeGreaterThanOrEqual(3);
        }
      }
    }
  } finally { runLocalSql(`update public.student_profiles set theme_mode='light' where user_id='${learner.id}';`); learner.remove(); }
});

// Phase 0 gate captures (CK_CAPTURE=<dir>): the Coding Knight lesson stage (Desert L1, Frost L6, Star L8) at every gate size,
// TH/EN, light/dark; and the school TV (3840x2160 = 1920x1080 CSS px at Windows 200%, Owner 19 Nov) for the lessons and both
// Learn pages.
test('Phase 0 gate capture matrix: lessons and the school TV', async ({ browser }) => {
  const dir = process.env.CK_CAPTURE; test.skip(!dir, 'capture run only');
  test.setTimeout(2_400_000);
  const learner = ckLearner(23);
  const sizes: [string, number, number, number][] = [['2560x1440', 2560, 1440, 1], ['1920x1080', 1920, 1080, 1], ['1440x900', 1440, 900, 1], ['1366x768', 1366, 768, 1], ['768x1024', 768, 1024, 1], ['390x844', 390, 844, 1], ['375x812', 375, 812, 1], ['tv3840x2160', 1920, 1080, 2]];
  const lessons = [['desert', ckL1], ['frost', ckL6], ['star', ckL8]] as const;
  try {
    for (const [name, w, h, scale] of sizes) {
      const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
      const page = await context.newPage();
      try {
        await signIn(page, learner.username, 'en');
        await page.evaluate(() => { localStorage.setItem('algth.tour.done', '1'); localStorage.removeItem('algth.lite'); });
        for (const lang of ['en', 'th'] as const) for (const theme of ['light', 'dark'] as const) {
          runLocalSql(`update public.student_profiles set theme_mode='${theme}' where user_id='${learner.id}';`);
          await page.evaluate(l => localStorage.setItem('algorithmics.language', l), lang);
          const paths: [string, string][] = lessons.map(([world, id]) => [`lesson-${world}`, `/learn/lesson/${id}`]);
          if (scale === 2) paths.push(['lobby', '/learn'], ['courses', '/learn/courses']);
          for (const [label, path] of paths) {
            await page.goto(path); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2500);
            const skip = page.getByRole('button', { name: /Skip tour|ข้ามการแนะนำ|ข้าม/ }); if (await skip.isVisible().catch(() => false)) await skip.click();
            await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(300);
            await page.screenshot({ path: `${dir}/${label}-${name}-${lang}-${theme}.png` });
          }
          // Lite lessons (AppSheet BUG-002: the Lite board lost the Knight and no round had shot it).
          if (scale === 1) {
            await page.evaluate(() => localStorage.setItem('algth.lite', '1'));
            for (const [world, id] of lessons) {
              await page.goto(`/learn/lesson/${id}`); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2500);
              const skip = page.getByRole('button', { name: /Skip tour|ข้ามการแนะนำ|ข้าม/ }); if (await skip.isVisible().catch(() => false)) await skip.click();
              await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(300);
              await page.screenshot({ path: `${dir}/lesson-${world}-${name}-${lang}-${theme}-lite.png` });
            }
            await page.evaluate(() => localStorage.removeItem('algth.lite'));
          }
        }
      } finally { await context.close(); }
    }
  } finally { runLocalSql(`update public.student_profiles set theme_mode='light' where user_id='${learner.id}';`); learner.remove(); }
});

// AppSheet tester tickets (Algo-NewPlatform Issue Tracker, read 29 Nov from docs/TESTER_FEEDBACK.md):
// BUG-002 the Knight is drawn on the Stage 1 board; ac909c8d / 9c8f9119 / bdb86478 Space never repeats a focused
// arrow button: it is only the stage's own action (light / push / sword), so it cannot walk the Knight or reset him.
test('AppSheet tickets: Knight on the Stage 1 board, Space never repeats a focused arrow', async ({ page }) => {
  test.setTimeout(600_000);
  page.setDefaultTimeout(30_000);
  const learner = ckLearner(25);
  const at = () => page.locator('.kit-grid-knight').evaluate(el => `${(el as HTMLElement).style.getPropertyValue('--x')},${(el as HTMLElement).style.getPropertyValue('--y')}`);
  const open = async (lesson: string) => {
    await page.goto(`/learn/lesson/${lesson}`);
    await expect(page.locator('.kit-grid-tile').first()).toBeVisible({ timeout: 40_000 });
    const skip = page.getByRole('button', { name: /Skip tour|ข้ามการแนะนำ|ข้าม/ }); if (await skip.isVisible().catch(() => false)) await skip.click();
  };
  try {
    await signIn(page, learner.username, 'en');
    await page.evaluate(() => localStorage.setItem('algth.tour.done', '1'));
    // BUG-002: the Knight is on the Stage 1 board in every look, size, language and theme.
    for (const theme of ['light', 'dark'] as const) for (const lite of [false, true]) for (const [w, h] of [[1440, 900], [390, 844]] as const) for (const lang of ['en', 'th'] as const) {
      runLocalSql(`update public.student_profiles set theme_mode='${theme}' where user_id='${learner.id}';`);
      await page.setViewportSize({ width: w, height: h });
      await page.evaluate(([l, on]) => { localStorage.setItem('algorithmics.language', l as string); if (on) localStorage.setItem('algth.lite', '1'); else localStorage.removeItem('algth.lite'); }, [lang, lite] as const);
      await open(ckL1);
      // The Knight is the kit sprite (.kit-game-pong, a CSS background strip): its picture must decode and have a size.
      const knight = await page.locator('.kit-grid-knight .kit-game-pong').evaluate(async el => {
        const r = el.getBoundingClientRect(); const s = getComputedStyle(el); const k = getComputedStyle(el.parentElement!);
        const url = /url\("?([^")]+)"?\)/.exec(s.backgroundImage)?.[1];
        const art = url ? await new Promise<boolean>(done => { const im = new Image(); im.onload = () => done(im.naturalWidth > 0); im.onerror = () => done(false); im.src = url; }) : false;
        return { w: Math.round(r.width), h: Math.round(r.height), art, bg: s.backgroundImage.slice(0, 90), lite: document.documentElement.hasAttribute('data-lite'),
          shown: [s, k].every(c => c.visibility !== 'hidden' && c.display !== 'none' && Number(c.opacity) > 0.5) };
      });
      expect.soft(knight, `BUG-002 ${w} ${lang} ${theme}${lite ? ' lite' : ''}: Knight drawn on the Stage 1 board ${JSON.stringify(knight)}`).toMatchObject({ shown: true, art: true });
      expect.soft(knight.w >= 24 && knight.h >= 24, `BUG-002 ${w} ${lang} ${theme}${lite ? ' lite' : ''}: Knight ${knight.w}x${knight.h}`).toBe(true);
    }
    runLocalSql(`update public.student_profiles set theme_mode='light' where user_id='${learner.id}';`);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => { localStorage.setItem('algorithmics.language', 'en'); localStorage.removeItem('algth.lite'); });
    // ac909c8d + 9c8f9119: Stage 1 (right arrow only). Tap the arrow so it has focus, then Space: the Knight stays put.
    await open(ckL1);
    // ac909c8d: Stage 1 has no Space action, so its keyboard line names only the arrows.
    expect.soft(await page.locator('.ck-keys').innerText(), 'ac909c8d: Stage 1 keyboard line must not promise a Space action').not.toMatch(/Space/);
    await page.locator('.kit-move-key[data-key="right"]').click();
    await expect.poll(at).toBe('1,0');
    await expect(page.locator('.kit-move-key[data-key="right"]')).toBeFocused();
    await page.keyboard.press('Space'); await page.waitForTimeout(900);
    expect.soft(await at(), 'ac909c8d/9c8f9119: Space with the right arrow focused must not walk the Knight').toBe('1,0');
    await page.keyboard.press('ArrowRight');
    await expect.poll(at, { message: 'the arrow key still walks right' }).toBe('2,0');
    // bdb86478: Stage 6 lantern. Walk onto the lantern with the dock arrows (last one keeps focus), then Space lights it.
    for (let i = 0; i < 5; i++) {
      // Stage 1 already took two steps right above, so it plays the rest of its program.
      await playStage(page, i === 0 ? solve(knightTasks[0]).slice(2) : solve(knightTasks[i]));
      await page.locator('.ck-after button[data-main]').click();
      await expect(page.locator('.kit-trail-stop[aria-current="step"]')).toHaveAttribute('aria-label', new RegExp(`^${i + 2},`), { timeout: 20_000 });
    }
    const path = solve(knightTasks[5]);
    const toLantern = path.slice(0, path.indexOf('light'));
    for (const key of toLantern) await page.locator(`.kit-move-key[data-key="${key}"]`).click();
    const onLantern = await at();
    const tilesBefore = await page.locator('.kit-grid-tiles').evaluate(el => el.innerHTML);
    await page.keyboard.press('Space'); await page.waitForTimeout(1200);
    expect.soft(await at(), 'bdb86478: Space on the lantern keeps the Knight on the lantern (no reset)').toBe(onLantern);
    const tilesAfter = await page.locator('.kit-grid-tiles').evaluate(el => el.innerHTML);
    expect.soft(tilesAfter !== tilesBefore, 'bdb86478: Space on the lantern lights it (a hidden path opens)').toBe(true);
    // 9c8f9119 on a program (plan) board: Space with a dock arrow focused queues no extra arrow step.
    await open(ckL6);
    const right = page.locator('.kit-move-key[data-key="right"]');
    const sword = page.locator('.kit-move-key[data-key="sword"]');
    const rightLabel = await right.getAttribute('aria-label');
    const swordLabel = await sword.getAttribute('aria-label');
    expect(rightLabel).toBeTruthy();
    expect(swordLabel).toBeTruthy();
    const queuedLabels = page.locator('.kit-program-strip > li[data-step="queued"] > span');
    await right.click();
    await expect(right).toBeFocused();
    await expect(queuedLabels).toHaveText([rightLabel!]);
    await page.keyboard.press('Space');
    await expect.soft(queuedLabels, '9c8f9119 plan board: focused Right + Space queues exactly Right then Sword')
      .toHaveText([rightLabel!, swordLabel!]);
  } finally { runLocalSql(`update public.student_profiles set theme_mode='light' where user_id='${learner.id}';`); learner.remove(); }
});

// QA 1 Dec: Dragon Tower (L8) on a 390x844 phone, EN and TH, light and dark. (A) five Repeat-2 Right blocks queued and
// (B) eight repeat blocks restored after a reload: every dock control, the repeat editors' row, Play and Clear stay on
// the first screen (touch: the control owns its centre point; keyboard: focusing it moves no page), with no page scroll,
// and the board keeps at least 160 px.
test('Dragon Tower phone repeat queue keeps Play, Clear and the dock on the first screen', async ({ page }) => {
  test.setTimeout(900_000);
  page.setDefaultTimeout(30_000);
  const learner = ckLearner(26);
  const origin = () => page.evaluate(() => ({ x: scrollX, y: scrollY }));
  const open = async () => {
    await page.goto(`/learn/lesson/${ckL8}`);
    await expect(page.locator('.kit-grid-tile').first()).toBeVisible({ timeout: 40_000 });
    await page.waitForTimeout(600);
  };
  // Click at the control's own centre, only if it is already inside the first screen (no auto-scroll hiding a fold).
  const tap = async (selector: string, tag: string) => {
    const box = await page.locator(selector).first().boundingBox();
    const inside = !!box && box.y >= 0 && box.y + box.height <= 844 && box.x >= 0 && box.x + box.width <= 390;
    expect.soft(inside, `${tag}: ${selector} inside the first screen before tapping`).toBe(true);
    if (box && inside) await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  };
  const audit = async (tag: string, blocks: number) => {
    await expect.soft(page.locator('.kit-program-strip li[data-step="queued"]'), `${tag}: queued blocks`).toHaveCount(blocks);
    await expect.soft(page.locator('.ck-repeat-edits select'), `${tag}: one repeat editor per block`).toHaveCount(blocks);
    const counts = await page.locator('.ck-repeat-edits select').evaluateAll(els => els.map(e => (e as HTMLSelectElement).value));
    expect.soft(counts.every(v => v === '2'), `${tag}: every block keeps Repeat 2 (${counts.join(',')})`).toBe(true);
    expect.soft(await origin(), `${tag}: page not scrolled`).toEqual({ x: 0, y: 0 });
    const controls = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.kit-gamezone-dock .kit-move-key, .kit-gamezone-dock .kit-program-play, .kit-gamezone-dock .kit-program-clear, .ck-repeat-count select, .ck-repeat-edits')].map(el => {
      const r = el.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + Math.min(r.width, 40) / 2, r.top + r.height / 2);
      return { what: el.dataset.key ?? el.className ?? el.tagName, sized: r.width >= 47.5 && r.height >= 47.5, fits: r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth, owned: !!hit && (hit === el || el.contains(hit)) };
    }));
    for (const c of controls) expect.soft(c.sized && c.fits && c.owned, `${tag}: ${JSON.stringify(c)}`).toBe(true);
    // Seed at the final movement key; actual Tab navigation must then reach Play and Clear.
    await page.locator('.kit-gamezone-dock .kit-move-key').last().evaluate(el => (el as HTMLElement).focus({ preventScroll: true }));
    for (const sel of ['.kit-program-play', '.kit-program-clear']) {
      await page.keyboard.press('Tab');
      await expect(page.locator(sel), `${tag}: Tab reaches ${sel}`).toBeFocused();
      const ring = await page.locator(sel).evaluate(el => { const s = getComputedStyle(el); return el.matches(':focus-visible') && s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2; });
      expect.soft(ring, `${tag}: ${sel} visible keyboard focus ring`).toBe(true);
      expect.soft(await origin(), `${tag}: Tab to ${sel} moves no page`).toEqual({ x: 0, y: 0 });
    }
    const board = await page.locator('.kit-gamezone-board-slot').boundingBox();
    expect.soft(board ? Math.round(board.height) : 0, `${tag}: board height`).toBeGreaterThanOrEqual(160);
    const bottom = await page.locator('.kit-gamezone').boundingBox();
    expect.soft(bottom ? Math.round(bottom.y + bottom.height) : 9999, `${tag}: game area inside 844`).toBeLessThanOrEqual(844);
  };
  try {
    await signIn(page, learner.username, 'en');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => { localStorage.setItem('algth.tour.done', '1'); localStorage.removeItem('algth.lite'); });
    for (const theme of ['light', 'dark'] as const) for (const lang of ['en', 'th'] as const) {
      runLocalSql(`update public.student_profiles set theme_mode='${theme}' where user_id='${learner.id}';`);
      await page.evaluate(l => localStorage.setItem('algorithmics.language', l), lang);
      const tag = `L8 390 ${lang} ${theme}`;
      await open();
      await expect(page.locator('html'), `${tag}: actual theme`).toHaveAttribute('data-theme', theme);
      if (await page.locator('.kit-program-clear').isEnabled()) await page.locator('.kit-program-clear').click();
      // (A) five Repeat-2 Right blocks.
      await page.locator('.ck-repeat-count select').selectOption('2');
      for (let i = 0; i < 5; i++) await tap('.kit-gamezone-dock .kit-move-key[data-key="right"]', `${tag} A tap ${i + 1}`);
      await audit(`${tag} five Repeat-2 Right`, 5);
      if (dirP4()) await page.screenshot({ path: `${dirP4()}/l8-390-${lang}-${theme}-repeat5.png` });
      await tap('.kit-program-clear', `${tag} A clear`);
      await expect(page.locator('.kit-program-strip li[data-step="queued"]')).toHaveCount(0);
      // (B) eight repeat blocks, then a reload restores them.
      await page.locator('.ck-repeat-count select').selectOption('2');
      for (let i = 0; i < 8; i++) await tap('.kit-gamezone-dock .kit-move-key[data-key="right"]', `${tag} B tap ${i + 1}`);
      await expect(page.locator('.kit-program-strip li[data-step="queued"]')).toHaveCount(8);
      // Prove the final structured queue reached the local DB before testing reload restoration.
      await expect.poll(() => readLocalSql(`select coalesce((nullif(btrim(draft_code), '')::jsonb ->> 'version') = '1' and
        (nullif(btrim(draft_code), '')::jsonb -> 'queue') = (select jsonb_agg(jsonb_build_object('tap','right','times',2)) from generate_series(1,8)), false)::text
        from public.lesson_progress where student_id='${learner.id}' and lesson_id='${ckL8}';`), { timeout: 20_000 }).toBe('true');
      await open();
      await audit(`${tag} eight repeats restored`, 8);
      if (dirP4()) await page.screenshot({ path: `${dirP4()}/l8-390-${lang}-${theme}-repeat8-restored.png` });
      await tap('.kit-program-clear', `${tag} B clear`);
      await expect(page.locator('.kit-program-strip li[data-step="queued"]')).toHaveCount(0);
    }
  } finally { runLocalSql(`update public.student_profiles set theme_mode='light' where user_id='${learner.id}';`); learner.remove(); }
});

function dirP4() { return process.env.CK_P4SHOT; }
