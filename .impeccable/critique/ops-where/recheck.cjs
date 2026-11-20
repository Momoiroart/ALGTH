// Retake of sweep pairs whose difference may be timing, not CSS: the old side caught still loading, or the page caught at
// another scroll position (the wizard moves focus to its title on open). Each side waits 2.5 s after load, drops focus and
// goes back to the top before the picture. Read-only, same accounts and storage as sweep.cjs.
// Usage: node recheck.cjs admin-en-1366x657-admin admin-en-768-admin_classes_class-setup ...
const { chromium } = require('D:/prototype1/.worktrees/gpt-ops-where/platform/node_modules/@playwright/test');
const path = require('path');
const fs = require('fs');
// Same lists as sweep.cjs.
const SIZES = [[1920, 1080, 2, '3840tv'], [2560, 1440, 1, '2560'], [1920, 1080, 1, '1920'], [1440, 900, 1, '1440'], [1366, 768, 1, '1366'],
  [768, 1024, 1, '768'], [390, 844, 1, '390'], [375, 812, 1, '375'],
  [1366, 657, 1, '1366x657'], [1280, 609, 1, '1280x609'], [1536, 753, 1, '1536x753'], [1242, 597, 1.1, '1366x657z110']];
const ROLES = {
  admin: { email: 'demo.admin.a@example.test', look: 'on', pages: ['/admin', '/admin/today', '/admin/queue', '/admin/fees', '/admin/history',
    '/admin/classes', '/admin/classes#class-setup', '/admin/families', '/admin/calendar', '/admin/logs', '/admin/pay', '/admin/audit',
    '/admin/imports', '/admin/courses', '/admin/registrations', '/admin/class-database'] },
  'admin-classic': { email: 'demo.admin.a@example.test', look: 'off', pages: ['/admin/classes', '/admin/calendar', '/admin/logs', '/admin/pay',
    '/admin/audit', '/admin/imports', '/admin/courses', '/admin/registrations'] },
  teacher: { email: 'demo.teacher.a@example.test', pages: ['/teach', '/teach/classes', '/teach/calendar', '/teach/logs', '/teach/pay'] },
};
const OLD = 'http://127.0.0.1:5188', NEW = 'http://127.0.0.1:5189', PASSWORD = 'LocalDemo!2026';
const OUT = path.join(__dirname, 'recheck');
const slug = p => p.replace(/^\//, '').replace(/[/#]/g, '_') || 'home';

async function signIn(browser, base, email, lang) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: lang === 'th' ? 'th-TH' : 'en-GB', reducedMotion: 'reduce' });
  await ctx.addInitScript(l => { try { localStorage.setItem('algorithmics.language', l); } catch {} }, lang);
  const page = await ctx.newPage();
  await page.goto(`${base}/login`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#login-identifier', { state: 'attached' });
  if (!(await page.isVisible('#login-identifier'))) await page.click('[data-journey-sign-in]');
  await page.locator('.auth-kind button').nth(1).click();
  await page.fill('#login-identifier', email); await page.fill('#login-password', PASSWORD);
  await page.click('.auth-primary');
  await page.waitForURL(url => /^\/(admin|teach)/.test(url.pathname), { timeout: 20000 });
  await page.waitForLoadState('networkidle');
  const userId = await page.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('sb-') && k.endsWith('-auth-token')) { try { return JSON.parse(localStorage.getItem(k)).user.id; } catch {} } return null; });
  const state = await ctx.storageState(); await ctx.close();
  return { state, userId };
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const signs = new Map();
  for (const tag of process.argv.slice(2)) {
    const role = Object.keys(ROLES).sort((a, b) => b.length - a.length).find(r => tag.startsWith(`${r}-`));
    const [lang, size, ...rest] = tag.slice(role.length + 1).split('-');
    const R = ROLES[role];
    const route = R.pages.find(p => slug(p) === rest.join('-'));
    const [w, h, scale] = SIZES.find(s => s[3] === size);
    const frozen = new Date();
    const files = {};
    for (const [side, base] of [['old', OLD], ['new', NEW]]) {
      const key = `${side} ${role} ${lang}`;
      if (!signs.has(key)) signs.set(key, await signIn(browser, base, R.email, lang));
      const sign = signs.get(key);
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale, locale: lang === 'th' ? 'th-TH' : 'en-GB', reducedMotion: 'reduce', storageState: sign.state });
      await ctx.addInitScript(([l, look, uid]) => { try { localStorage.setItem('algorithmics.language', l); if (look && uid) localStorage.setItem(`algorithmics:admin-workspace:v3:${uid}`, look); } catch {} }, [lang, R.look ?? null, sign.userId]);
      const p = await ctx.newPage();
      await p.clock.setFixedTime(frozen);
      await p.goto(`${base}${route}`, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => {});
      await p.waitForTimeout(2500);
      await p.evaluate(() => { document.activeElement?.blur?.(); scrollTo(0, 0); });
      await p.waitForTimeout(400);
      files[side] = path.join(OUT, `${tag}-${side}.png`);
      await p.screenshot({ path: files[side], fullPage: true, animations: 'disabled' });
      sign.state = await ctx.storageState(); await ctx.close();
    }
    console.log(tag, fs.readFileSync(files.old).equals(fs.readFileSync(files.new)) ? 'same bytes' : 'differ');
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
