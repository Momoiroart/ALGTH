import { test, expect, type Locator, type Page, type TestInfo } from '@playwright/test';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { revealSignIn } from '../support/sign-in';
import { capture } from './support';
import { MODULE5, SCOPE, reads, mockIslandWorld } from './island-world-r7-mocks';

// REVIEW_TOPIC=story-learning-r12 GATE_URL=http://127.0.0.1:5231 GATE_HEAD=<built SHA> pnpm review story-learning-r12.review.ts
// Every auth/backend request is browser-mocked. No genuine login, API request context, DB reset or backend writes.
const BASE = process.env.GATE_URL || 'http://127.0.0.1:5231';
if (!['127.0.0.1', 'localhost', '[::1]'].includes(new URL(BASE).hostname)) throw new Error('R12 review is restricted to a loopback preview.');
test.use({ serviceWorkers: 'block' });
const PASSWORD = 'LocalDemo!2026';
const PACK_TITLE = 'Original island illustrations and module stories R12';
const LUAU_COURSE = 'd1000000-0000-4000-8000-000000000001';
const POSN_COURSE = 'd1000000-0000-4000-8000-000000000003';
const CLASS = 'b018cacf-a7d7-4221-a2f0-6eff42edf96e';
const MODULE1 = 'e1000000-0000-4000-8000-000000000001';
const TOPICS = [
  { id: 'e1310000-0000-4000-8000-000000000004', scene: 'meadow', art: 'loops', guides: ['wun'], total: 16 },
  { id: 'e1310000-0000-4000-8000-000000000005', scene: 'garden', art: 'nested', guides: ['tumtum', 'mok'], total: 20 },
  { id: 'e1310000-0000-4000-8000-000000000006', scene: 'train', art: 'arrays', guides: ['tao'], total: 1 },
] as const;
const hash = (bytes: Buffer | string) => createHash('sha256').update(bytes).digest('hex');
async function shot(page: Page, info: TestInfo, locale: string, id: string, title: string, check: string) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${id}: no page overflow`).toBe(true);
  await capture(page, info, { id: `${id}-${locale}`, title: `${title} - ${locale}`, check: `${check} Evidence: ${SCOPE}`, fullPage: false });
}
async function loadedArt(image: Locator, stem: string) {
  await image.scrollIntoViewIfNeeded();
  await expect(image).toHaveAttribute('src', new RegExp(`${stem}[^/]*\\.webp(?:[?].*)?$`));
  await expect.poll(() => image.evaluate(node => (node as HTMLImageElement).complete && (node as HTMLImageElement).naturalWidth >= 256), { message: `${stem}: optimized original artwork loaded` }).toBe(true);
}
async function labelsBelowArt(link: Locator, picture: string, caption: string) {
  const image = await link.locator(picture).boundingBox(), text = await link.locator(caption).boundingBox();
  expect(image).not.toBeNull(); expect(text).not.toBeNull();
  expect(text!.y, 'all textual labels occupy a separate row below the illustration').toBeGreaterThanOrEqual(image!.y + image!.height - 1);
  expect(await link.locator(picture).innerText()).toBe('');
}

function accounts(dir: string) {
  writeFileSync(join(dir, 'accounts.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${PACK_TITLE} · accounts and limits</title><style>body{font:16px/1.6 system-ui;color:#23352c;background:#f8faf4;margin:0;padding:20px;overflow-wrap:anywhere}main{max-width:800px;margin:auto}article{padding:12px 0;border-bottom:1px solid #bccbb6}h1{font-size:26px}h2{font-size:20px}a{color:#284e88}</style><main><p><a href="index.html">Review pictures</a></p><h1>${PACK_TITLE}</h1><p><a href="${BASE}/login">Live candidate ${BASE}</a>. ${SCOPE} These screenshots require the Playwright mocks. Live login and every role below are <strong>UNVERIFIED</strong>; no account was contacted.</p><p>Only local synthetic identifiers. Password for each role: <strong>${PASSWORD}</strong>.</p>${[
    ['Student → Sign in now', 'demo.student.ready', 'Purpose-made course/module illustrations, captions outside artwork, story introductions, companion evolution and native lesson locks. Only mocked student UI is exercised.'],
    ['Parent, teacher or admin → Parent', 'demo.parent.a@example.test', 'Family calendar and linked child; unavailable in this mock pack and unverified.'],
    ['Parent, teacher or admin → Teacher', 'demo.teacher.a@example.test', 'Teaching studio/calendar; unavailable in this mock pack and unverified.'],
    ['Parent, teacher or admin → Admin', 'demo.admin.a@example.test', 'Operations/calendar; unavailable in this mock pack and unverified.'],
  ].map(([role, user, inspect]) => `<article><h2>${role}</h2><p>${user}<br>Password: ${PASSWORD}</p><p>${inspect}</p></article>`).join('')}<p>No shared progress is reset or saved. Browser emulation does not verify physical devices or hosted access rules.</p></main></html>`);
}

for (const locale of ['en', 'th'] as const) test(`story learning r12 - ${locale} - every backend request mocked`, async ({ page, context }, info) => {
  test.skip(process.env.REVIEW_TOPIC !== 'story-learning-r12');
  test.setTimeout(240000);
  const dir = process.env.REVIEW_DIR!; mkdirSync(dir, { recursive: true }); accounts(dir);
  const mock = await mockIslandWorld(context, locale);
  // A single-class map intentionally omits redundant class query parameters. Add a
  // second empty synthetic class so the route actually exercises explicit scoping.
  await context.route(/\/rest\/v1\/classes(?:\?|$)/, async route => {
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization,apikey,content-type,x-client-info,prefer' };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    await route.fulfill({ status: 200, headers, json: [
      ...(reads.classes as { id: string; name: string; learning_platform: string }[]),
      { id: 'b7770000-0000-4000-8000-000000000099', name: 'Demo empty class', learning_platform: 'ours' },
    ] });
  });
  // These local fixture variants change only the browser response. Missing safe-map rows simulate hidden lessons.
  let hiddenLessonId = '';
  let progressRows: { lesson_id: string; status: 'completed'; answer_revealed: boolean }[] = [];
  const fixtureRequests: string[] = [];
  await context.route(/\/rest\/v1\/(?:rpc\/get_my_course_map|lesson_progress)(?:\?|$)/, async route => {
    fixtureRequests.push(`${route.request().method()} ${new URL(route.request().url()).pathname}`);
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization,apikey,content-type,x-client-info,prefer', 'access-control-allow-methods': 'GET,POST,OPTIONS' } });
    const rows = new URL(route.request().url()).pathname.endsWith('/lesson_progress') ? progressRows : reads.get_my_course_map.filter(row => row.id !== hiddenLessonId);
    await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(rows) });
  });
  const errors: string[] = []; page.on('pageerror', error => errors.push(String(error)));
  const loadedAssets: string[] = []; page.on('response', response => { if (/\.(glb|webp|png|js|css)(?:\?|$)/.test(response.url()) && response.ok()) loadedAssets.push(response.url()); });
  const record: Record<string, unknown> = { base: BASE, head: process.env.GATE_HEAD || 'UNSPECIFIED working tree', locale, project: info.project.name, scope: SCOPE, checks: [], errors, mock, fixtureRequests, loadedAssets,
    completionFixtures: TOPICS.map(topic => ({ module: topic.id, expected: topic.total, completedSlugs: reads.get_my_course_map.filter(row => row.module_id === topic.id).map(row => row.slug) })),
  };
  const courseUrl = (course: string, unit = '') => `${BASE}/learn/courses?course=${course}${unit ? `&unit=${unit}` : ''}&class=${CLASS}`;
  try {
    const entry = await page.goto(`${BASE}/login`);
    record.servedIndexSha256 = entry ? hash(await entry.body()) : null;
    await revealSignIn(page);
    await page.locator('#login-identifier').fill('demo.student.ready');
    await page.locator('#login-password').fill(PASSWORD);
    await page.locator('form .auth-primary').click();
    await expect(page).toHaveURL(/\/learn$/);
    await expect(page.locator('.dock-hero')).toBeVisible();
    await page.keyboard.press('Escape');
    const dockBox = await page.locator('.dock-art').boundingBox();
    expect(dockBox!.height, 'lobby art supports the compact greeting').toBeLessThanOrEqual(220.1);
    await shot(page, info, locale, '01-lobby', 'Compact learner lobby retained', 'Location: synthetic Student > Home. Inspect greeting, next lesson and compact supporting island. Existing lobby hierarchy stays intact; this pack does not accept the separate 3D remodel.');

    await page.goto(`${BASE}/learn/courses?class=${CLASS}`);
    const chart = page.locator('.island-chart');
    await expect(page.locator('.course-destination')).toHaveCount(2);
    await expect(chart).toHaveCount(0); await expect(page.locator('.lesson-path')).toHaveCount(0);
    for (const theme of ['luau', 'posn']) {
      const link = page.locator(`.course-destination:has([data-course-scene="${theme}"])`);
      await loadedArt(link.locator('.course-story-illustration'), `course-${theme}`);
      await labelsBelowArt(link, '.course-destination-scene', '.course-destination-content');
      await expect(link.locator('.course-bridge-preview,.course-trace-world,.revised-friend-art')).toHaveCount(0);
    }
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    const courseAction = await page.locator('.course-destination-action').first().boundingBox();
    expect(courseAction!.y + courseAction!.height, 'first course selection action is visible before scrolling').toBeLessThanOrEqual(info.project.use.viewport!.height - (info.project.name === 'phone' ? 74 : 0));
    await shot(page, info, locale, '02-course-choice', 'Original course illustrations', 'Location: Courses, before choosing a course. Expected: distinct purpose-made Luau coding-world and POSN tracing-story illustrations, not live-world screenshots or repeated generic islands. Course names, summaries and progress sit below the pictures.');
    await page.locator('[data-course-scene="posn"]').evaluate(node => node.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await shot(page, info, locale, '02b-posn-course', 'POSN story picture', 'Location: second course destination. Inspect the whole illustration and its caption. Expected: the course picture tells its own visual story without labels covering any character or island.');

    await page.locator(`.course-destination[href*="course=${LUAU_COURSE}"]`).click();
    await expect(chart.locator('.island-stop')).toHaveCount(5);
    await expect(page.locator('.lesson-path')).toHaveCount(0);
    for (let i = 1; i <= 5; i++) {
      const link = chart.locator(`.island-stop[href*="unit=e1000000-0000-4000-8000-00000000000${i}"]`);
      await loadedArt(link.locator('.island-flat-art'), `module-luau-${i}`);
      await labelsBelowArt(link, '.module-illustration', '.island-caption');
      await expect(link.locator('.module-first-stops')).not.toBeEmpty();
      await expect(link.locator('.module-caption-purpose')).not.toBeEmpty();
      expect(new URL(await link.getAttribute('href') || '', BASE).searchParams.get('class')).toBe(CLASS);
    }
    await chart.locator('.island-stop').first().evaluate(node => node.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await shot(page, info, locale, '03-module-gallery', 'Luau module destinations', 'Location: Courses > Luau. Expected: five different original module illustrations, each showing its own task theme. Number, title, purpose, lesson count, progress and first real lesson titles are below the artwork and readable without hover.');
    const module5 = chart.locator(`.island-stop[href*="unit=${MODULE5}"]`);
    await module5.evaluate(node => node.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await shot(page, info, locale, '04-module-detail', 'Module 5 picture and separate caption', 'Location: Luau module gallery > Module 5. Expected: saving-score illustration above, complete module detail below; no labels overlap the island picture. The entire native destination link works on touch and keyboard.');
    await module5.click();
    await expect(page).toHaveURL(new RegExp(`unit=${MODULE5}`));
    await expect(page.locator('#unit-heading')).toBeFocused();
    await expect(chart).toHaveCount(0);
    await expect(page.locator('.module-story')).toBeVisible();
    await loadedArt(page.locator('.module-story-illustration img'), 'module-luau-5');
    await expect(page.locator('.module-story .companion-growth')).toHaveCount(0);
    await expect(page.locator('.module-story-start')).toHaveCount(0);
    await expect(page.locator('.module-story-waiting')).toBeVisible();
    for (const [index, waypoint] of ['save', 'save', 'save', 'bridge'].entries()) await loadedArt(page.locator('.lesson-path .trail-waypoint-art').nth(index), `waypoint-${waypoint}`);
    const storyBox = await page.locator('.module-story').boundingBox(), trailBox = await page.locator('.trail-route').boundingBox();
    expect(storyBox!.y + storyBox!.height, 'story comes before the lesson route').toBeLessThanOrEqual(trailBox!.y);
    await page.locator('.module-story').evaluate(node => node.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await shot(page, info, locale, '05-story-mission', 'A mission before the path', 'Location: Luau Module 5. Expected: original module image, a score/load/save mission and clear waiting state before the dotted route. Every lesson is locked in this fixture, so no Start link is offered and no unrelated POSN companion appears.');
    const locked = page.locator('.lesson-path .lesson-lock').first();
    await locked.scrollIntoViewIfNeeded(); await locked.click();
    await expect(page.locator('.lesson-lock-hint[role="status"]')).toBeVisible();
    await expect(locked).toHaveAttribute('aria-expanded', 'true');
    await expect(page).toHaveURL(new RegExp(`unit=${MODULE5}`));
    await expect(page.locator('.lesson-path .trail-companion')).toHaveCount(0);
    await expect(page.locator('.lesson-path .trail-waypoint-art')).toHaveCount(4);
    await shot(page, info, locale, '06-locked-route', 'Clear illustrated checkpoints', 'Location: Module 5 > first locked stop. Expected: original score-and-saving prop vignette, lesson title and explicit lock explanation. The whole island and host are not repeated on every stop. Pressing a locked stop never navigates or calls the backend.');
    await page.locator('.course-map-unit > .island-all').click();
    await expect(page).not.toHaveURL(/unit=/);
    expect(new URL(page.url()).searchParams.get('class')).toBe(CLASS);
    await chart.locator(`.island-stop[href*="unit=${MODULE1}"]`).click();
    const start = page.locator('.module-story-start');
    await expect(start).toHaveAttribute('href', /\/learn\/lesson\//);
    expect(new URL(await start.getAttribute('href') || '', BASE).searchParams.get('class')).toBe(CLASS);
    const open = page.locator('.lesson-path a.lesson-tile').first();
    await loadedArt(open.locator('.trail-waypoint-art'), 'waypoint-bridge');
    await expect(open).toHaveAttribute('href', /\/learn\/lesson\//);
    expect(new URL(await open.getAttribute('href') || '', BASE).searchParams.get('class')).toBe(CLASS);
    await page.locator('.trail-caption').evaluate(node => node.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await shot(page, info, locale, '07-open-route', 'Open illustrated Luau checkpoints', 'Location: Luau Module 1, below its story. Expected: a dotted lesson route with original bridge-and-building prop vignettes, genuine lesson titles and open links retaining the selected class.');

    await page.locator('a.course-all').click();
    await expect(page.locator('.course-destination')).toHaveCount(2);
    await page.locator(`.course-destination[href*="course=${POSN_COURSE}"]`).click();
    await expect(chart.locator('.island-stop')).toHaveCount(3);
    for (const topic of TOPICS) {
      const link = chart.locator(`.island-stop[href*="unit=${topic.id}"]`);
      await loadedArt(link.locator('.island-flat-art'), `module-posn-${topic.art}`);
      await labelsBelowArt(link, '.module-illustration', '.island-caption');
    }
    await chart.locator('.island-stop').first().evaluate(node => node.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await shot(page, info, locale, '08-posn-modules', 'Three POSN story destinations', 'Location: Courses > POSN. Expected: meadow values, garden nested loops and train arrays each have their own original illustration, real lesson counts and separate readable caption.');
    await page.goBack(); await expect(page.locator('.course-destination')).toHaveCount(2);
    await page.goBack(); await expect(page.locator('.lesson-path')).toHaveCount(1);
    expect(new URL(page.url()).searchParams.get('course')).toBe(LUAU_COURSE);

    for (const [i, topic] of TOPICS.entries()) {
      const fixtureRows = reads.get_my_course_map.filter(row => row.module_id === topic.id);
      expect(new Set(fixtureRows.map(row => row.slug)).size, 'fixture contains the complete shipped topic curriculum').toBe(topic.total);
      await page.goto(courseUrl(POSN_COURSE, topic.id));
      const story = page.locator('.module-story');
      await expect(story).toHaveAttribute('data-scene', topic.scene);
      await expect(story).toHaveAttribute('data-form', 'base');
      await expect(story.locator('.module-story-start')).toHaveAttribute('data-next', 'true');
      await expect(page.locator('.lesson-path [aria-current="step"]')).toHaveCount(1);
      expect(await page.locator('.lesson-path [aria-current="step"]').getAttribute('href')).toBe(await story.locator('.module-story-start').getAttribute('href'));
      await loadedArt(story.locator('.module-story-illustration img'), `module-posn-${topic.art}`);
      await expect(story.locator('.companion-growth figure')).toHaveCount(topic.guides.length);
      for (const guide of topic.guides) await loadedArt(story.locator(`.companion-growth figure img[src*="companion-${guide}-"]`), `companion-${guide}-base`);
      await expect(page.locator('.lesson-path .trail-island')).toHaveCount(topic.total);
      await expect(page.locator(`.lesson-path .trail-island[data-scene="${topic.scene}"]`)).toHaveCount(topic.total);
      await expect(page.locator('.lesson-path .trail-waypoint-art')).toHaveCount(topic.total);
      await loadedArt(page.locator('.lesson-path .trail-waypoint-art').first(), `waypoint-${topic.scene === 'meadow' ? 'longan' : topic.scene}`);
      await story.evaluate(node => node.scrollIntoView({ block: 'start', behavior: 'instant' }));
      await shot(page, info, locale, `09${i}-${topic.scene}-story`, `${topic.scene} companions introduce their mission`, `Location: POSN ${topic.scene} module. Expected: ${topic.guides.join(' and ')} introduce the actual ${topic.scene} task; original illustration and base portraits appear above the route. All ${topic.total} lesson checkpoints have the same correct scenario identity.`);
    }
    for (const [i, topic] of TOPICS.entries()) {
      const fixtureRows = reads.get_my_course_map.filter(row => row.module_id === topic.id);
      progressRows = fixtureRows.map(row => ({ lesson_id: row.id, status: 'completed', answer_revealed: false }));
      await page.goto(courseUrl(POSN_COURSE, topic.id));
      const growth = page.locator('.companion-growth');
      await expect(growth).toHaveAttribute('data-form', 'evolved');
      for (const guide of topic.guides) await loadedArt(growth.locator(`figure img[src*="companion-${guide}-"]`), `companion-${guide}-evolved`);
      await expect(page.locator('.lesson-path [data-state="mastered"].trail-stop')).toHaveCount(topic.total);
      await growth.evaluate(node => node.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await shot(page, info, locale, `10${i}-${topic.scene}-evolved`, `${topic.scene} completion reveals the new form`, `SIMULATED COMPLETE CURRICULUM: browser fixture marks every one of this module's ${topic.total} canonical lessons completed. Expected: only now do ${topic.guides.join(' and ')} use their evolved portraits. This does not award XP, save progress or prove persistence.`);
    }
    // Negative case: all visible garden lessons are complete, but one authoritative lesson is hidden.
    const garden = TOPICS[1];
    const gardenRows = reads.get_my_course_map.filter(row => row.module_id === garden.id);
    hiddenLessonId = gardenRows[0]!.id;
    record.hiddenFixture = { module: garden.id, hiddenLessonId, hiddenSlug: gardenRows[0]!.slug, visibleCompleted: 19, authoritativeTotal: 20, expectedForm: 'base' };
    progressRows = gardenRows.filter(row => row.id !== hiddenLessonId).map(row => ({ lesson_id: row.id, status: 'completed', answer_revealed: false }));
    await page.goto(courseUrl(POSN_COURSE, garden.id));
    await expect(page.locator('.lesson-path .trail-stop')).toHaveCount(19);
    await expect(page.locator('.companion-growth')).toHaveAttribute('data-form', 'base');
    for (const guide of garden.guides) await loadedArt(page.locator(`.companion-growth figure img[src*="companion-${guide}-"]`), `companion-${guide}-base`);
    await page.locator('.companion-growth').evaluate(node => node.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await shot(page, info, locale, '11-hidden-not-complete', 'A hidden lesson cannot grant evolution', 'SIMULATED MISSING CURRICULUM: only 19 of 20 garden lessons are visible and all 19 are complete. Expected: Tumtum and Mok return to base portraits; the display still requires all 20. No completion is inferred from a shortened visible list.');

    hiddenLessonId = ''; progressRows = [];
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`${BASE}/learn/courses?unit=${MODULE5}&class=${CLASS}`);
    await expect(page.locator('.module-story')).toBeVisible();
    await expect(page.locator('.island-chart canvas')).toHaveCount(0);
    const stops = page.locator('.lesson-path .lesson-tile');
    for (const stop of await stops.all()) {
      await stop.scrollIntoViewIfNeeded(); const box = await stop.boundingBox();
      expect(box!.width).toBeGreaterThanOrEqual(44); expect(box!.height).toBeGreaterThanOrEqual(44);
      expect(await stop.evaluate(node => { const b = node.getBoundingClientRect(); return node.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)); })).toBe(true);
    }
    await stops.last().click(); await expect(page.locator('.lesson-lock-hint[role="status"]')).toBeVisible();
    await page.locator('.trail-end').scrollIntoViewIfNeeded();
    const safeBottom = info.project.use.viewport!.height - (info.project.name === 'phone' ? 74 : 0);
    for (const node of [stops.last().locator('.lesson-action'), page.locator('.trail-end')]) {
      const box = await node.boundingBox(); expect(box!.y).toBeGreaterThanOrEqual(0); expect(box!.y + box!.height).toBeLessThanOrEqual(safeBottom);
    }
    await shot(page, info, locale, '12-safe-route-end', 'Calm route and phone-safe last action', 'Location: legacy direct Module 5 URL with reduced motion, at the final stop. Expected: correct course/module, working 44px targets and lock explanation, with the final action and end marker above fixed phone navigation.');
    expect(mock.unexpected, 'no backend request escapes the explicit mock').toEqual([]);
    expect(errors).toEqual([]);
    await page.setContent(readFileSync(join(dir, 'accounts.html'), 'utf8'));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'account card fits actual viewport').toBe(true);
    await expect(page.getByText('demo.admin.a@example.test', { exact: false })).toBeVisible();
    record.checks = ['mocked form sign-in', 'two original course images', 'eight distinct original module images', 'module labels outside art on every card', 'touch-visible actual module detail', 'story before route', 'native class context and Back', 'locked explanation without navigation', 'all 37 POSN scenario assignments', 'all four base/evolved companion portrait pairs', 'complete canonical module fixtures 16/20/1', 'missing authoritative lesson blocks evolution', 'reduced-motion legacy deep link', '44px targets and phone-safe route footer', 'no unexpected API or page errors'];
    if (existsSync('apps/web/dist/index.html')) expect(record.servedIndexSha256, 'served candidate matches built index').toBe(hash(readFileSync('apps/web/dist/index.html')));
    record.passed = true;
  } finally {
    record.passed ??= false;
    if (existsSync('apps/web/dist/index.html')) record.builtIndexSha256 = hash(readFileSync('apps/web/dist/index.html'));
    writeFileSync(join(dir, `verification-${info.project.name}-${locale}.json`), JSON.stringify(record, null, 2));
    writeFileSync(join(dir, 'verification.json'), JSON.stringify({ base: BASE, head: process.env.GATE_HEAD || 'UNSPECIFIED working tree', scope: SCOPE, records: [...['desktop', 'tablet', 'phone'].flatMap(device => ['en', 'th'].map(language => `verification-${device}-${language}.json`)), 'verification-user-2048-en.json'], limits: 'Per-device files report actual pass/failure. Parent must inspect images and build hashes; all real roles, persistence, access rules and physical devices remain UNVERIFIED. Evolution captures use explicit synthetic completed/hidden fixture variants.' }, null, 2));
  }
});
