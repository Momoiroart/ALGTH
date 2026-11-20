// Read-only probe: why the Weekly mode card shows a darker edge in phone/110% pictures (hover under the test pointer?). Port 5189 (ops style fix rerun).
const { chromium } = require('D:/prototype1/.worktrees/gpt-p4-finish/platform/node_modules/@playwright/test');
const src = require('fs').readFileSync(__dirname + '/capture.cjs', 'utf8');
const stubSrc = src.slice(src.indexOf('const SYN_COURSES'), src.indexOf('const clearDraft'));
const stub = new Function('return (function(){' + stubSrc + '; return stub; })()')();
const P = '.kit-wz-nav-main .kit-wz-btn[data-variant=primary]';
const SIZES = (process.env.SIZES ? JSON.parse(process.env.SIZES) : [[375, 812, 1, '375'], [390, 844, 1, '390'], [768, 1024, 1, '768'], [1440, 900, 1, '1440']]);
(async () => {
  const b = await chromium.launch(); let bad = 0;
  for (const lang of ['en', 'th']) for (const [w, h, z, name] of SIZES) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: z, locale: lang === 'th' ? 'th-TH' : 'en-GB' });
    await ctx.addInitScript(l => { try { localStorage.setItem('algorithmics.language', l); } catch {} }, lang);
    await stub(ctx); const p = await ctx.newPage();
    await p.goto('http://127.0.0.1:5189/login', { waitUntil: 'networkidle' });
    if (!(await p.isVisible('#login-identifier'))) await p.click('[data-journey-sign-in]');
    await p.locator('.auth-kind button').nth(1).click();
    await p.fill('#login-identifier', 'demo.admin.a@example.test'); await p.fill('#login-password', 'LocalDemo!2026'); await p.click('.auth-primary');
    await p.waitForURL(u => u.pathname.startsWith('/admin'), { timeout: 20000 }); await p.waitForLoadState('networkidle');
    if (!(await p.waitForSelector('.admin-v2-frame', { timeout: 8000 }).catch(() => null))) { await p.click('.admin-look-switch'); await p.waitForSelector('.admin-v2-frame'); }
    await p.goto('http://127.0.0.1:5189/admin/classes#class-setup', { waitUntil: 'networkidle', timeout: 60000 });
    await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('class-wizard-draft')) localStorage.removeItem(k); });
    await p.reload({ waitUntil: 'networkidle', timeout: 60000 });
    await p.locator('label.kit-wz-card:has(input[name$="-course"])').first().click();
    await p.click(P); await p.waitForSelector('.cw[data-step="1"]'); await p.waitForTimeout(400);
    await p.locator('label.kit-wz-card:has(input[name$="-mode"])').nth(2).click(); await p.waitForTimeout(300);
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(200);
    const edges = () => p.evaluate(() => [...document.querySelectorAll('label.kit-wz-card:has(input[name$="-mode"])')].map(e => getComputedStyle(e).borderTopColor + (e.matches(':hover') ? ' HOVER' : '')).join(' | '));
    console.log(lang, name, 'pointer left where clicked:', await edges());
    await p.mouse.move(1, 1); await p.waitForTimeout(250);
    console.log(lang, name, 'pointer moved away:      ', await edges());
    await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('class-wizard-draft') || k.startsWith('sb-')) localStorage.removeItem(k); });
    await ctx.close();
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
