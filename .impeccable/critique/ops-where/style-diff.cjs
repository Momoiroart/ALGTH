// Which elements change style when the ops-page element defaults lose their class weight? Old (5188) vs new (5189), same
// pages and sizes as sweep.cjs; buttons, fields and headings only (the only elements those defaults touch). Read-only.
const { chromium } = require('D:/prototype1/.worktrees/gpt-ops-where/platform/node_modules/@playwright/test');
const fs = require('fs');
const path = require('path');
const OLD = 'http://127.0.0.1:5188', NEW = 'http://127.0.0.1:5189';
const PASSWORD = 'LocalDemo!2026';
const SIZES = (process.env.SIZES || '1440x900,390x844').split(',').map(s => s.split('x').map(Number));
const ROLES = {
  admin: { email: 'demo.admin.a@example.test', look: 'on', pages: ['/admin', '/admin/today', '/admin/queue', '/admin/fees', '/admin/history',
    '/admin/classes', '/admin/classes#class-setup', '/admin/families', '/admin/calendar', '/admin/logs', '/admin/pay', '/admin/audit',
    '/admin/imports', '/admin/courses', '/admin/registrations', '/admin/class-database'] },
  'admin-classic': { email: 'demo.admin.a@example.test', look: 'off', pages: ['/admin/classes', '/admin/calendar', '/admin/logs', '/admin/pay',
    '/admin/audit', '/admin/imports', '/admin/courses', '/admin/registrations'] },
  teacher: { email: 'demo.teacher.a@example.test', pages: ['/teach', '/teach/classes', '/teach/calendar', '/teach/logs', '/teach/pay'] },
};
const PROPS = ['margin-top', 'margin-bottom', 'margin-left', 'margin-right', 'padding-top', 'padding-left', 'padding-right', 'padding-bottom', 'font-size', 'line-height',
  'border-top-width', 'border-top-color', 'border-top-left-radius', 'background-color', 'color', 'min-height', 'width', 'height', 'font-weight'];
async function signIn(browser, base, email) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-GB', reducedMotion: 'reduce' });
  await ctx.addInitScript(() => { try { localStorage.setItem('algorithmics.language', 'en'); } catch {} });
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
async function styles(ctx, base, route, frozen) {
  const p = await ctx.newPage();
  await p.clock.setFixedTime(frozen);
  await p.goto(`${base}${route}`, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => {});
  await p.waitForTimeout(900);
  const out = await p.evaluate(PROPS => [...document.querySelectorAll('.ops-page :is(h1,h2,h3,button,select,input,textarea)')].map(el => {
    const cs = getComputedStyle(el);
    const anc = []; for (let e = el.parentElement; e && anc.length < 3 && !e.classList.contains('ops-page'); e = e.parentElement) if (e.className && typeof e.className === 'string') anc.push(e.className.split(' ')[0]);
    return { id: `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : ''}${el.type ? `[${el.type}]` : ''}`,
      in: anc.join(' < '), text: (el.textContent || el.getAttribute('aria-label') || el.placeholder || '').trim().slice(0, 30), s: PROPS.map(k => cs.getPropertyValue(k)) };
  }), PROPS);
  await p.close();
  return out;
}
(async () => {
  const browser = await chromium.launch();
  const found = new Map();
  for (const role of Object.keys(ROLES)) {
    const R = ROLES[role];
    const sign = { old: await signIn(browser, OLD, R.email), new: await signIn(browser, NEW, R.email) };
    for (const [w, h] of SIZES) {
      const frozen = new Date();
      const ctxs = {};
      for (const side of ['old', 'new']) {
        const c = await browser.newContext({ viewport: { width: w, height: h }, locale: 'en-GB', reducedMotion: 'reduce', storageState: sign[side].state });
        await c.addInitScript(([look, uid]) => { try { localStorage.setItem('algorithmics.language', 'en'); if (look && uid) localStorage.setItem(`algorithmics:admin-workspace:v3:${uid}`, look); } catch {} }, [R.look ?? null, sign[side].userId]);
        ctxs[side] = c;
      }
      for (const route of R.pages) {
        const o = await styles(ctxs.old, OLD, route, frozen), n = await styles(ctxs.new, NEW, route, frozen);
        if (o.length !== n.length) console.log(`COUNT ${role} ${w} ${route} ${o.length} vs ${n.length}`);
        for (let i = 0; i < Math.min(o.length, n.length); i++) {
          if (o[i].id !== n[i].id) continue;
          const ch = PROPS.map((k, j) => o[i].s[j] !== n[i].s[j] ? `${k}: ${o[i].s[j]} -> ${n[i].s[j]}` : null).filter(Boolean);
          if (!ch.length) continue;
          const key = `${o[i].id} | in ${o[i].in} | ${ch.filter(c => !/^(width|height)/.test(c)).join('; ')}`;
          if (!found.has(key)) found.set(key, { where: new Set(), text: o[i].text, all: ch });
          found.get(key).where.add(`${role} ${w} ${route}`);
        }
      }
      for (const side of ['old', 'new']) { sign[side].state = await ctxs[side].storageState(); await ctxs[side].close(); }
    }
  }
  const rows = [...found].map(([k, v]) => `${k}\n   "${v.text}" @ ${[...v.where].slice(0, 4).join(', ')}${v.where.size > 4 ? ` +${v.where.size - 4}` : ''}`);
  fs.writeFileSync(path.join(__dirname, 'style-diff.txt'), rows.join('\n'));
  console.log(rows.join('\n')); console.log('changed element kinds', rows.length);
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
