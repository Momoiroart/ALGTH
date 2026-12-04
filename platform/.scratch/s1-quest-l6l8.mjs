// S1 Harbor baseline/candidate capture: /learn (Lobby) at the #7242 sizes, TH/EN, with 4 fictional courses
// (HKICO Python, Coding Knight, fastx POSN, Luau Lab) like the approved Harbor round 2 mock. Loopback only.
import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { preview } from 'vite';
const sha = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const out = `D:/ALGTH-Work/runs/Relief/quest-l6-l8/${process.env.TAG ?? sha.slice(0, 8)}`; await mkdir(out, { recursive: true });
const server = await preview({ root: 'apps/web', preview: { host: '127.0.0.1', port: 0 } });
const base = `http://127.0.0.1:${server.httpServer.address().port}`, backend = 'http://127.0.0.1:54329';
const id = n => `b0000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const [uid, org, cls] = [5, 1, 201].map(id);
const user = { id: uid, aud: 'authenticated', role: 'authenticated', email: 'fixture@example.test', app_metadata: {}, user_metadata: {} };
const exp = Math.floor(Date.now() / 1000) + 3600;
const token = [{ alg: 'HS256', typ: 'JWT' }, { sub: uid, aud: 'authenticated', role: 'authenticated', exp }].map(v => Buffer.from(JSON.stringify(v)).toString('base64url')).concat('synthetic').join('.');
const session = { access_token: token, refresh_token: 'fixture', token_type: 'bearer', expires_in: 3600, expires_at: exp, user };
const courses = [
  [9, "hkico-python", { en: "HKICO Python", th: "HKICO Python" }, [["hkico-py1-l1","posn-2026-09-v1"],["hkico-py1-l2","posn-2026-09-v1"]]],
  [10, "coding-knight", { en: "Coding Knight", th: "อัศวินนักโค้ด" }, [["ck-l1","ck-l1-2026-11-v2"],["ck-l2","ck-l2-2026-11-v1"],["ck-l3","ck-l3-2026-11-v1"],["ck-l4","coding-knight-plan-v1"],["ck-l5","coding-knight-guardians-v1"],["ck-l6","ck-l6-2026-11-v1"],["ck-l7","ck-l7-2026-11-v1"],["ck-l8","ck-l8-2026-11-v1"]]],
  [12, "posn", { en: "fastx POSN", th: "fastx POSN" }, [["posn-py1-l1","posn-2026-09-v1"],["posn-2560-q1","posn-2026-09-v1"]]],
  [13, "luau", { en: "Luau Foundations", th: "Luau Foundations" }, [["find-the-platform","luau-2026-09-v1"],["use-a-variable","luau-2026-09-v1"]]],
];
let n = 300;
const rows = courses.flatMap(([c, slug, title, lessons], ci) => lessons.map(([ls, ver], i) => ({ id: id(n++), slug: ls, title: { en: `${title.en} ${i + 1}`, th: `${title.th} ${i + 1}` }, content_version: ver, sort_order: i + 1, course_id: id(c), course_slug: slug, module_id: id(c + 100 + (slug === 'coding-knight' && i >= 5 ? 50 : 0)), class_id: cls, access_state: i < 1 || (process.env.OPEN && slug === 'coding-knight' && i >= 5) ? 'open' : 'locked', kind: 'grid', xp_reward: 50, status: ci === 1 && i === 0 ? 'started' : null })));
const errors = [];
let browser;
try {
  browser = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  for (const [w, h, locale, reduce] of [[1440, 900, 'en', false], [390, 844, 'th', 'lite']]) {
    const lite = reduce === 'lite'; const tag = `${w}-${locale}${lite ? '-lite' : reduce ? '-reduced' : ''}`;
    const context = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: reduce === true ? 'reduce' : 'no-preference', serviceWorkers: 'block' });
    const tables = { profiles: { id: uid, org_id: org, display_name: 'Synthetic Learner', locale, status: 'active', must_change_password: false }, user_roles: [{ role: 'student', org_id: org }], student_profiles: { user_id: uid, org_id: org, username: 'fixture', must_change_password: false, onboarding_complete: true, theme_mode: 'light', avatar: {}, world_name: 'Fixture Isles' }, courses: courses.map(([c, slug, title]) => ({ id: id(c), slug, title })), modules: [...courses.map(([c, , title]) => ({ id: id(c + 100), course_id: id(c), title: c === 10 ? { en: 'Coding Knight Island', th: 'เกาะ Coding Knight' } : title, sort_order: 1 })), { id: id(160), course_id: id(10), title: { en: 'Guardian Path', th: 'เส้นทางผู้พิทักษ์' }, sort_order: 2 }], classes: [{ id: cls, name: 'Fixture A', learning_platform: 'ours', status: 'active' }], class_courses: courses.map(([c]) => ({ class_id: cls, course_id: id(c) })), lesson_progress: [], predictions: null, notebook_entries: null };
    await context.route('**/*', route => {
      const r = route.request(), u = new URL(r.url());
      if (u.origin === base && r.method() === 'GET') return route.continue();
      if (u.origin !== backend) return route.abort();
      const headers = { 'access-control-allow-origin': base, 'access-control-allow-headers': r.headers()['access-control-request-headers'] || '*', 'access-control-allow-methods': 'GET,POST,PATCH,OPTIONS' };
      if (r.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
      const name = u.pathname.split('/').at(-1);
      const json = u.pathname === '/auth/v1/user' ? user : name === 'get_my_course_map' ? rows : name === 'platform_health' ? { status: 'ok', phase: 0 } : Object.hasOwn(tables, name) ? tables[name] : r.method() === 'GET' ? [] : {};
      return route.fulfill({ status: 200, headers, json });
    });
    await context.addInitScript(({ base, session, locale, lite }) => { if (location.origin === base) { localStorage.setItem('sb-127-auth-token', JSON.stringify(session)); localStorage.setItem('algorithmics.language', locale); localStorage.setItem('algth.tour.done', '1'); if (lite) localStorage.setItem('algth.lite', '1'); } }, { base, session, locale, lite });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(`${tag}: ${e.message}`));
    try {
      await page.goto(`${base}/learn/courses?course=${id(10)}&unit=${id(160)}&class=${cls}`);
      await page.waitForLoadState('networkidle'); await page.waitForTimeout(1800);
      // Never capture an unstyled page (a slow stylesheet once left 320 bare): wait for the app's own page colour.
      await page.waitForFunction(() => getComputedStyle(document.body).backgroundColor !== 'rgba(0, 0, 0, 0)' && document.styleSheets.length > 0, null, { timeout: 15000 });
      const skip = page.getByRole('button', { name: locale === 'en' ? 'Skip tour' : 'ข้ามคำแนะนำ', exact: true }); if (await skip.isVisible().catch(() => false)) { await skip.click(); await page.waitForTimeout(400); }
      const state = process.env.OPEN ? 'ready' : 'locked';
      for (const n of [1, 2, 3]) { await page.locator('.quest-list-item').nth(n - 1).click(); await page.waitForTimeout(250); await page.locator('.quest-card').scrollIntoViewIfNeeded(); await page.locator('.quest-card').screenshot({ path: `${out}/card-ck-l${5 + n}-${tag}-${state}.png` }); }
      if (w <= 390) await page.screenshot({ path: `${out}/modules-${tag}-full.png`, fullPage: true });
      const m = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth, h: document.documentElement.scrollHeight }));
      console.log(JSON.stringify({ tag, ...m }));
    } finally { await context.close(); }
  }
} finally { await browser?.close(); await new Promise(r => server.httpServer.close(r)); }
await writeFile(`${out}/errors.json`, JSON.stringify(errors, null, 1));
console.log(JSON.stringify({ sha, out, errors }));
