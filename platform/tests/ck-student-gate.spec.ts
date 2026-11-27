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
  const learner = ckLearner(10);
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
      expect.soft(art?.inView, `${where}: the whole lantern on the first screen (subject ${art?.subject})`).toBe(true);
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
          pongOnIsland: meets, pong: !!pong, nextBottom: next?.bottom ?? 9999, nextHeight: next?.height ?? 0, navTop: nav.top };
      });
      if (process.env.CK_FIXSHOT) await page.screenshot({ path: `${process.env.CK_FIXSHOT}/courses-${tag.replace(/ /g, '-')}.png` });
      if (map.count === 1) expect.soft(map.offCentre, `${tag} /learn/courses: one course's island off the map's centre (share of width)`).toBeLessThanOrEqual(0.04);
      expect.soft(map.pong, `${tag} /learn/courses: Pong shown`).toBe(true);
      expect.soft(map.pongOnIsland, `${tag} /learn/courses: Pong stands on the island picture`).toBe(false);
      expect.soft(map.nextHeight, `${tag} /learn/courses: Next lesson on one line`).toBeLessThanOrEqual(52);
      expect.soft(map.nextBottom, `${tag} /learn/courses: Next lesson above the bottom bar on open`).toBeLessThanOrEqual(map.navTop);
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
    await page.goto('/learn/courses?look=classic'); await page.waitForTimeout(2000);
    await page.screenshot({ path: `${dir}/classic-courses-1440x900-en.png` });
  } finally { learner.remove(); }
});
