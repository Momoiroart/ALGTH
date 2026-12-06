// Quest Picker v2 probe (Owner #11777 Q3-Q7): the built app (vite preview of apps/web/dist) against a synthetic loopback
// backend (no real data, no Supabase). Per case: Start/Continue visible and tappable before any scroll, the lesson opens
// in the class; the course cards (no select); the CK M1/M2 module banner state (scene / still); no horizontal scroll;
// a first-screen picture. Also the first-time intro (fresh learner) at 1440 EN Full and 390 TH Lite.
//   OUT=<dir> node .scratch/quest-v2/probe.mjs [first|shots|intro|all]
import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const root = process.cwd();
const { chromium } = await import(pathToFileURL(path.join(root, 'node_modules/@playwright/test/index.mjs')));
const { preview } = await import(pathToFileURL(path.join(root, 'node_modules/vite/dist/node/index.js')));
const what = process.argv[2] ?? 'all';
const sha = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const out = process.env.OUT ?? `C:/ALGTH-Work/active/ALGTH-Student-UX/quest-v2-evidence/${sha.slice(0, 8)}`; await mkdir(out, { recursive: true });
const server = await preview({ root: 'apps/web', preview: { host: '127.0.0.1', port: 0 }, logLevel: 'warn' });
const base = `http://127.0.0.1:${server.httpServer.address().port}`, backend = 'http://127.0.0.1:54329';
const id = n => `b0000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const [uid, org, clsA, clsB] = [5, 1, 201, 202].map(id);
const user = { id: uid, aud: 'authenticated', role: 'authenticated', email: 'fixture@example.test', app_metadata: {}, user_metadata: {} };
const exp = Math.floor(Date.now() / 1000) + 3600;
const token = [{ alg: 'HS256', typ: 'JWT' }, { sub: uid, aud: 'authenticated', role: 'authenticated', exp }].map(v => Buffer.from(JSON.stringify(v)).toString('base64url')).concat('synthetic').join('.');
const session = { access_token: token, refresh_token: 'fixture', token_type: 'bearer', expires_in: 3600, expires_at: exp, user };
// Coding Knight with its real module ids (M1 ck-l1..l5, M2 ck-l6..l8) and the content versions this build ships.
const CK_M1 = 'e1900000-0000-4000-8000-000000000001', CK_M2 = 'e1900000-0000-4000-8000-000000000002';
const ckVersions = { 'ck-l1': 'ck-l1-2026-11-v2', 'ck-l2': 'ck-l2-2026-11-v1', 'ck-l3': 'ck-l3-2026-11-v1', 'ck-l4': 'coding-knight-plan-v1', 'ck-l5': 'coding-knight-guardians-v1', 'ck-l6': 'ck-l6-2026-11-v1', 'ck-l7': 'ck-l7-2026-11-v1', 'ck-l8': 'ck-l8-2026-11-v1' };
const ckTitles = {
  'ck-l1': ['Light the camp', 'จุดไฟให้แคมป์'], 'ck-l2': ['Bring the oasis back', 'ชุบชีวิตโอเอซิส'], 'ck-l3': ['The crab cave', 'ถ้ำปู'], 'ck-l4': ['Plan, then go', 'วางแผนแล้วลุย'],
  'ck-l5': ['The stone guardians', 'ผู้พิทักษ์หิน'], 'ck-l6': ['Snowy Peaks', 'ยอดเขาหิมะ'], 'ck-l7': ['The Castle of Keys', 'ปราสาทกุญแจ'], 'ck-l8': ['The Dragon Tower', 'หอคอยมังกร'],
};
const courses = [
  [10, 'coding-knight', { en: 'Coding Knight', th: 'อัศวินนักโค้ด' }],
  [9, 'hkico-python', { en: 'HKICO Python', th: 'HKICO Python' }],
  [12, 'posn', { en: 'fastx POSN', th: 'fastx POSN' }],
  [13, 'luau', { en: 'Luau Foundations', th: 'Luau Foundations' }],
];
let n = 300;
const rows = [
  ...Object.keys(ckVersions).map((slug, i) => ({ id: id(n++), slug, title: { en: ckTitles[slug][0], th: ckTitles[slug][1] }, content_version: ckVersions[slug], sort_order: i < 5 ? i + 1 : i - 4, course_id: id(10), course_slug: 'coding-knight', module_id: i < 5 ? CK_M1 : CK_M2, access_state: i < 1 || i === 5 ? 'open' : 'locked', kind: 'grid', xp_reward: 50, status: null })),
  ...[[9, 'hkico-python', [['hkico-py1-l1', 'posn-2026-09-v1']]], [12, 'posn', [['posn-py1-l1', 'posn-2026-09-v1'], ['posn-2560-q1', 'posn-2026-09-v1']]], [13, 'luau', [['find-the-platform', 'luau-2026-09-v1'], ['use-a-variable', 'luau-2026-09-v1']]]]
    .flatMap(([c, slug, ls]) => ls.map(([s, v], i) => ({ id: id(n++), slug: s, title: { en: `${slug} ${i + 1}`, th: `${slug} ${i + 1}` }, content_version: v, sort_order: i + 1, course_id: id(c), course_slug: slug, module_id: id(c + 100), access_state: i < 1 ? 'open' : 'locked', kind: 'grid', xp_reward: 50, status: null }))),
];
const ck1 = rows.find(r => r.slug === 'ck-l1');
const modules = [{ id: CK_M1, course_id: id(10), title: { en: 'Module 1', th: 'โมดูล 1' }, sort_order: 1 }, { id: CK_M2, course_id: id(10), title: { en: 'Module 2', th: 'โมดูล 2' }, sort_order: 2 },
  ...courses.slice(1).map(([c, , title]) => ({ id: id(c + 100), course_id: id(c), title, sort_order: 1 }))];
const FEATURES = ['quest.scroll', 'quest.talk', 'quest.course-switcher'];

const launch = mode => chromium.launch({ channel: 'msedge', args: mode === 'nowebgl' ? ['--disable-gpu', '--disable-webgl', '--disable-3d-apis'] : ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
async function openPage(browser, { w, h, locale, mode, resume = false, fresh = false, unit = CK_M1 }) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: w < 800, reducedMotion: mode === 'reduced' ? 'reduce' : 'no-preference', serviceWorkers: 'block' });
  const progress = resume ? [{ lesson_id: ck1.id, status: 'started', answer_revealed: false, clean_retry_at: null, draft_code: null, attempts: 1, content_version: ck1.content_version }] : [];
  const tables = { profiles: { id: uid, org_id: org, display_name: 'Synthetic Learner', locale, status: 'active', must_change_password: false }, user_roles: [{ role: 'student', org_id: org }], student_profiles: { user_id: uid, org_id: org, username: 'fixture', must_change_password: false, onboarding_complete: true, theme_mode: 'light', avatar: {}, world_name: 'Fixture Isles' }, courses: courses.map(([c, slug, title]) => ({ id: id(c), slug, title })), modules, classes: [{ id: clsA, name: 'Fixture A', learning_platform: 'ours', status: 'active' }, { id: clsB, name: 'Fixture B', learning_platform: 'ours', status: 'active' }], class_courses: [clsA, clsB].flatMap(k => courses.map(([c]) => ({ class_id: k, course_id: id(c) }))), lesson_progress: progress, predictions: null, notebook_entries: null };
  const rowsAll = [clsA, clsB].flatMap(k => rows.map(r => ({ ...r, class_id: k })));
  await context.route('**/*', route => {
    const r = route.request(), u = new URL(r.url());
    if (u.origin === base && r.method() === 'GET') return route.continue();
    if (u.origin !== backend) return route.abort();
    const headers = { 'access-control-allow-origin': base, 'access-control-allow-headers': r.headers()['access-control-request-headers'] || '*', 'access-control-allow-methods': 'GET,POST,PATCH,OPTIONS' };
    if (r.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    const name = u.pathname.split('/').at(-1);
    const json = u.pathname === '/auth/v1/user' ? user : name === 'get_my_course_map' ? rowsAll : name === 'platform_health' ? { status: 'ok', phase: 0 } : Object.hasOwn(tables, name) ? tables[name] : r.method() === 'GET' ? [] : {};
    return route.fulfill({ status: 200, headers, json });
  });
  await context.addInitScript(({ base, session, locale, lite, uid, features, fresh }) => {
    if (location.origin !== base) return;
    localStorage.setItem('sb-127-auth-token', JSON.stringify(session)); localStorage.setItem('algorithmics.language', locale); localStorage.setItem('algth.tour.done', '1');
    if (lite) localStorage.setItem('algth.lite', '1');
    if (!fresh) for (const f of features) localStorage.setItem(`algth.intro.v1:${encodeURIComponent(uid)}:${encodeURIComponent(f)}`, '1');
  }, { base, session, locale, lite: mode === 'lite', uid, features: FEATURES, fresh });
  const page = await context.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`${base}/learn/courses?course=${id(10)}&unit=${unit}&class=${clsB}`);
  await page.waitForSelector('.quest-card'); await page.waitForTimeout(1500);
  const skip = page.getByRole('button', { name: locale === 'en' ? 'Skip tour' : 'ข้ามคำแนะนำ', exact: true });
  if (await skip.isVisible().catch(() => false)) { await skip.click(); await page.waitForTimeout(400); }
  return { context, page, errors };
}
const SIZES = [[320, 568], [320, 700], [390, 844], [768, 1024], [1366, 768], [1440, 900]];
const results = { sha, first: [], shots: [], intro: [] };
try {
  if (what === 'first' || what === 'all') {
    for (const mode of ['full', 'lite', 'reduced']) {
      const browser = await launch(mode);
      for (const [w, h] of SIZES) for (const locale of ['th', 'en']) for (const resume of [false, true]) {
        const { context, page, errors } = await openPage(browser, { w, h, locale, mode, resume });
        const tag = `${mode}-${w}x${h}-${locale}-${resume ? 'resume' : 'new'}`;
        const first = await page.evaluate(() => {
          const nav = [...document.querySelectorAll('nav')].filter(n => ['fixed', 'sticky'].includes(getComputedStyle(n).position)).map(n => n.getBoundingClientRect()).find(r => r.top > innerHeight / 2 && r.top < innerHeight && r.height < 140);
          const limit = Math.min(innerHeight, nav?.top ?? innerHeight); const el = document.querySelector('a.quest-start'); const q = el.getBoundingClientRect();
          const hit = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
          const banner = document.querySelector('.quest-banner');
          return { limit: Math.round(limit), bottom: Math.round(q.bottom), gap: Math.round(limit - q.bottom), inView: q.top >= 0 && q.bottom <= limit - 4 && !!hit?.closest('a.quest-start'),
            label: el.innerText.trim(), state: document.querySelector('.quest-card')?.dataset.state ?? null, hscroll: document.documentElement.scrollWidth > innerWidth,
            courseCards: document.querySelectorAll('a.quest-course-card').length, select: !!document.querySelector('select.quest-course-select'),
            wallpaper: banner?.dataset.wallpaper ?? null, scene: banner?.dataset.scene ?? null, goal: document.querySelector('.quest-goal')?.textContent ?? null };
        });
        await page.screenshot({ path: `${out}/first-${tag}.png` });
        const r = { tag, first };
        if (first.inView) { await page.locator('a.quest-start').tap(); await page.waitForURL(/\/learn\/lesson\//, { timeout: 8000 }).catch(() => {}); const url = new URL(page.url()); r.classKept = url.searchParams.get('class') === clsB; r.lessonIsCk1 = url.pathname.endsWith(`/${ck1.id}`); }
        const want = resume ? { label: locale === 'en' ? 'Continue' : 'ไปต่อ', state: 'current' } : { label: locale === 'en' ? 'Start quest' : 'เริ่มภารกิจ', state: 'ready' };
        r.pass = first.inView && first.label === want.label && first.state === want.state && r.classKept && r.lessonIsCk1 && !first.hscroll && first.courseCards === 4 && !first.select;
        if (errors.length) r.errors = errors;
        results.first.push(r); console.log(tag, r.pass ? 'PASS' : 'FAIL', JSON.stringify(first));
        await context.close();
      }
      await browser.close();
    }
  }
  if (what === 'shots' || what === 'all') {
    // Pictures for scoring: M1 and M2, TH/EN, Full / Lite / reduced, 1440x900, 1366x768, 390x844, 2548x1256; full page too.
    for (const mode of ['full', 'lite', 'reduced']) {
      const browser = await launch(mode);
      for (const [w, h] of [[1440, 900], [1366, 768], [390, 844], [2548, 1256]]) for (const locale of ['th', 'en']) for (const unit of [CK_M1, CK_M2]) {
        if (mode !== 'full' && w === 2548) continue;
        const { context, page, errors } = await openPage(browser, { w, h, locale, mode, unit });
        if (mode === 'full') await page.waitForFunction(() => ['ready', 'still', 'fallback'].includes(document.querySelector('.quest-banner')?.dataset.scene ?? 'still'), null, { timeout: 25000 }).catch(() => {});
        await page.waitForTimeout(mode === 'full' ? 2500 : 600);
        const tag = `${mode}-${w}-${locale}-${unit === CK_M1 ? 'm1' : 'm2'}`;
        await page.screenshot({ path: `${out}/shot-${tag}.png` });
        if (w === 390 || w === 1440) await page.screenshot({ path: `${out}/page-${tag}.png`, fullPage: true });
        const state = await page.evaluate(() => { const b = document.querySelector('.quest-banner'); const c = b?.querySelector('canvas'); return { scene: b?.dataset.scene, wallpaper: b?.dataset.wallpaper, tier: c?.dataset.tier ?? null, idleFps: c?.dataset.idleFps ?? null, liveFps: c?.dataset.liveFps ?? null }; });
        if (mode === 'full' && w === 1440) {
          await page.locator('.quest-talk').click(); await page.waitForTimeout(900); await page.locator('.quest-talk').click(); await page.waitForTimeout(1300);
          await page.screenshot({ path: `${out}/shot-${tag}-talk.png` });
        }
        results.shots.push({ tag, state, errors }); console.log('shot', tag, JSON.stringify(state));
        await context.close();
      }
      await browser.close();
    }
  }
  if (what === 'intro' || what === 'all') {
    for (const mode of ['full', 'lite', 'reduced']) {
      const browser = await launch(mode);
      for (const [w, h] of SIZES) for (const locale of ['th', 'en']) {
      const { context, page, errors } = await openPage(browser, { w, h, locale, mode, fresh: true });
      const tag = `intro-${mode}-${w}x${h}-${locale}`;
      const steps = [];
      await page.waitForSelector('.intro-cutscene', { timeout: 8000 }).catch(() => {});
      await page.screenshot({ path: `${out}/${tag}-1-cutscene.png` });
      steps.push({ feature: await page.locator('.intro-cutscene').getAttribute('data-feature').catch(() => null) });
      while (await page.locator('.intro-cutscene .intro-next').isVisible().catch(() => false)) { await page.locator('.intro-cutscene .intro-next').click(); await page.waitForTimeout(250); }
      await page.screenshot({ path: `${out}/${tag}-2-coach.png` });
      steps.push({ coach: await page.locator('.intro-coach').innerText().catch(() => null) });
      await page.locator('.quest-list-item').nth(1).scrollIntoViewIfNeeded(); await page.locator('.quest-list-item').nth(1).click(); await page.waitForTimeout(600);
      steps.push({ next: await page.locator('.intro-cutscene').getAttribute('data-feature').catch(() => null) });
      await page.screenshot({ path: `${out}/${tag}-3-next.png` });
      while (await page.locator('.intro-cutscene .intro-next').isVisible().catch(() => false)) { await page.locator('.intro-cutscene .intro-next').click(); await page.waitForTimeout(250); }
      await page.screenshot({ path: `${out}/${tag}-4-talk.png` });
      results.intro.push({ tag, steps, errors }); console.log(tag, JSON.stringify(steps));
      await context.close();
      }
      await browser.close();
    }
  }
} finally { await new Promise(r => server.httpServer.close(r)); }
await writeFile(`${out}/probe-${what}.json`, JSON.stringify(results, null, 2));
console.log('done', out, results.first.length ? `first ${results.first.filter(r => r.pass).length}/${results.first.length}` : '');
