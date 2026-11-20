// GPT ops style fix (T1, OWNER APPROVAL 20 Nov 05:22): old vs new pixel sweep of every operations page.
// OLD = gate b44f4693 build (dist-old on 5188), NEW = gpt/t1-ops-where-1120 build (dist on 5189).
// Read-only: synthetic demo accounts only, no button pressed, no form sent. Every pair is taken back to back with the same
// frozen page clock, so a difference is the CSS change, not the data. Pairs that differ are saved (old + new) for opening.
const { chromium } = require('D:/prototype1/.worktrees/gpt-ops-where/platform/node_modules/@playwright/test');
const path = require('path');
const fs = require('fs');
const OLD = process.env.OLD || 'http://127.0.0.1:5188';
const NEW = process.env.NEW || 'http://127.0.0.1:5189';
const OUT = path.join(__dirname, process.env.OUT_DIR || 'shots');
const SIZES = [[1920, 1080, 2, '3840tv'], [2560, 1440, 1, '2560'], [1920, 1080, 1, '1920'], [1440, 900, 1, '1440'], [1366, 768, 1, '1366'],
  [768, 1024, 1, '768'], [390, 844, 1, '390'], [375, 812, 1, '375'],
  [1366, 657, 1, '1366x657'], [1280, 609, 1, '1280x609'], [1536, 753, 1, '1536x753'], [1242, 597, 1.1, '1366x657z110']];
const PASSWORD = 'LocalDemo!2026';
const ROLES = {
  admin: { email: 'demo.admin.a@example.test', look: 'on', pages: ['/admin', '/admin/today', '/admin/queue', '/admin/fees', '/admin/history',
    '/admin/classes', '/admin/classes#class-setup', '/admin/families', '/admin/calendar', '/admin/logs', '/admin/pay', '/admin/audit',
    '/admin/imports', '/admin/courses', '/admin/registrations', '/admin/class-database'] },
  'admin-classic': { email: 'demo.admin.a@example.test', look: 'off', pages: ['/admin/classes', '/admin/calendar', '/admin/logs', '/admin/pay',
    '/admin/audit', '/admin/imports', '/admin/courses', '/admin/registrations'] },
  teacher: { email: 'demo.teacher.a@example.test', pages: ['/teach', '/teach/classes', '/teach/calendar', '/teach/logs', '/teach/pay'] },
};
const slug = p => p.replace(/^\//, '').replace(/[/#]/g, '_') || 'home';

async function signIn(browser, base, email, lang) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: lang === 'th' ? 'th-TH' : 'en-GB', reducedMotion: 'reduce' });
  await ctx.addInitScript(l => { try { localStorage.setItem('algorithmics.language', l); } catch {} }, lang);
  const page = await ctx.newPage();
  await page.goto(`${base}/login`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#login-identifier', { state: 'attached' });
  if (!(await page.isVisible('#login-identifier'))) await page.click('[data-journey-sign-in]');
  await page.locator('.auth-kind button').nth(1).click();
  await page.waitForSelector('#login-identifier', { state: 'visible' });
  await page.fill('#login-identifier', email); await page.fill('#login-password', PASSWORD);
  await page.click('.auth-primary');
  await page.waitForURL(url => /^\/(admin|teach)/.test(url.pathname), { timeout: 20000 });
  await page.waitForLoadState('networkidle');
  const userId = await page.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('sb-') && k.endsWith('-auth-token')) { try { return JSON.parse(localStorage.getItem(k)).user.id; } catch {} } return null; });
  const state = await ctx.storageState();
  await ctx.close();
  return { state, userId };
}

async function view(ctx, base, route, frozen) {
  const p = await ctx.newPage();
  await p.clock.setFixedTime(frozen);
  await p.goto(`${base}${route}`, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => {});
  await p.waitForTimeout(900);
  const m = await p.evaluate(() => ({ url: location.pathname + location.hash, overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    h: document.documentElement.scrollHeight }));
  const png = await p.screenshot({ fullPage: true, animations: 'disabled' });
  await p.close();
  return { png, ...m };
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const report = [];
  const langs = (process.env.LANGS ?? 'en,th').split(',');
  const roles = (process.env.ROLES ?? Object.keys(ROLES).join(',')).split(',');
  for (const lang of langs) for (const role of roles) {
    const R = ROLES[role];
    const sign = { old: await signIn(browser, OLD, R.email, lang), new: await signIn(browser, NEW, R.email, lang) };
    for (const [w, h, scale, name] of SIZES) {
      if (process.env.ONLY && !process.env.ONLY.split(',').includes(name)) continue;
      const frozen = new Date();
      const ctxs = {};
      for (const side of ['old', 'new']) {
        const c = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale, locale: lang === 'th' ? 'th-TH' : 'en-GB',
          reducedMotion: 'reduce', storageState: sign[side].state });
        await c.addInitScript(([l, look, uid]) => { try {
          localStorage.setItem('algorithmics.language', l);
          if (look && uid) localStorage.setItem(`algorithmics:admin-workspace:v3:${uid}`, look);
        } catch {} }, [lang, R.look ?? null, sign[side].userId]);
        ctxs[side] = c;
      }
      for (const route of R.pages) {
        const o = await view(ctxs.old, OLD, route, frozen);
        const n = await view(ctxs.new, NEW, route, frozen);
        const same = o.png.equals(n.png);
        const tag = `${role}-${lang}-${name}-${slug(route)}`;
        if (!same) { fs.writeFileSync(path.join(OUT, `${tag}-old.png`), o.png); fs.writeFileSync(path.join(OUT, `${tag}-new.png`), n.png); }
        report.push({ tag, role, lang, size: name, route, same, oldUrl: o.url, newUrl: n.url, oldH: o.h, newH: n.h, overflowXNew: n.overflowX, overflowXOld: o.overflowX });
        console.log(`${same ? 'same' : 'DIFF'} ${tag}${o.url !== n.url ? ` url ${o.url} vs ${n.url}` : ''}${o.h !== n.h ? ` h ${o.h}->${n.h}` : ''}`);
      }
      for (const side of ['old', 'new']) { sign[side].state = await ctxs[side].storageState(); await ctxs[side].close(); }
    }
  }
  fs.writeFileSync(path.join(OUT, `report-${langs.join('_')}.json`), JSON.stringify(report, null, 2));
  console.log('pairs', report.length, 'diff', report.filter(r => !r.same).length);
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
