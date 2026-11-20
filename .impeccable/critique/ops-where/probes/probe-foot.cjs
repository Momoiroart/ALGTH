// Read-only probe: the step-2 footer (status names the plan) must be no taller than the step-3 footer (plain status). Port 5189 (ops style fix rerun).
const { chromium } = require('D:/prototype1/.worktrees/gpt-p4-finish/platform/node_modules/@playwright/test');
const src = require('fs').readFileSync(__dirname + '/capture.cjs', 'utf8');
const stubSrc = src.slice(src.indexOf('const SYN_COURSES'), src.indexOf('const clearDraft'));
const stub = new Function('return (function(){' + stubSrc + '; return stub; })()')();
const P = '.kit-wz-nav-main .kit-wz-btn[data-variant=primary]';
const SIZES = (process.env.SIZES ? JSON.parse(process.env.SIZES) : [[1242, 597, 1.1, '1366x657z110'], [1280, 609, 1, '1280x609'], [1366, 657, 1, '1366x657'], [1536, 753, 1, '1536x753'], [1440, 900, 1, '1440'], [768, 1024, 1, '768'], [390, 844, 1, '390'], [375, 812, 1, '375']]);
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
    const foot = () => p.evaluate(() => { const n = document.querySelector('.kit-wz-nav'); const st = n.querySelector('[role=status]');
      const lh = st ? parseFloat(getComputedStyle(st).lineHeight) : 1;
      return { h: Math.round(n.getBoundingClientRect().height), lines: st ? Math.round(st.getBoundingClientRect().height / lh) : 0, text: st ? st.textContent.trim() : '' }; });
    const two = await foot();
    await p.click(P); await p.waitForSelector('.cw[data-step="2"]'); await p.waitForTimeout(400);
    const three = await foot();
    const ok = two.h <= three.h + 1; if (!ok) bad++;
    console.log(lang, name, ok ? 'OK ' : 'TALLER', `step2 ${two.h}px ${two.lines}L "${two.text}" | step3 ${three.h}px ${three.lines}L`);
    await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('class-wizard-draft') || k.startsWith('sb-')) localStorage.removeItem(k); });
    await ctx.close();
  }
  console.log('views where the step-2 footer is taller:', bad); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
