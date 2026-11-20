// Read-only probe (gate 3fc9418e item 1): on step 2, Next with a problem (late = intensive 2 a day at 22:00; pasttime = one day today
// 06:00 with the clock at 10:30) must bring the marked box AND its words between the top of the screen and the footer, and
// focus the box; the footer count button must do the same from the top of the page. Port 5189 (ops style fix rerun).
const { chromium } = require('D:/prototype1/.worktrees/gpt-p4-finish/platform/node_modules/@playwright/test');
const src = require('fs').readFileSync(__dirname + '/capture.cjs', 'utf8');
const stubSrc = src.slice(src.indexOf('const SYN_COURSES'), src.indexOf('const clearDraft'));
const stub = new Function('return (function(){' + stubSrc + '; return stub; })()')();
const P = '.kit-wz-nav-main .kit-wz-btn[data-variant=primary]';
const SIZES = (process.env.SIZES ? JSON.parse(process.env.SIZES) : [[375, 812, 1, '375'], [390, 844, 1, '390'], [1242, 597, 1.1, '1366x657z110'], [1440, 900, 1, '1440']]);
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
    const look = () => p.evaluate(() => {
      const box = document.querySelector('.cw [aria-invalid="true"]'); if (!box) return { ok: false, why: 'no marked box' };
      const ids = (box.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
      const words = ids.map(id => document.getElementById(id)).filter(Boolean).pop();
      const foot = document.querySelector('.kit-wz-nav').getBoundingClientRect().top;
      const b = box.getBoundingClientRect(), w = words ? words.getBoundingClientRect() : b;
      const inView = r => r.top >= 0 && r.bottom <= foot + 1;
      return { ok: inView(b) && inView(w) && document.activeElement === box, box: `${Math.round(b.top)}-${Math.round(b.bottom)}`, words: words ? `${Math.round(w.top)}-${Math.round(w.bottom)} "${words.textContent.trim().slice(0, 30)}"` : 'none', foot: Math.round(foot), focus: document.activeElement === box };
    });
    const top = () => p.evaluate(() => scrollTo(0, 0));
    // late
    await p.locator('label.kit-wz-card:has(input[name$="-mode"])').nth(2).click(); await p.waitForTimeout(250);
    await p.locator('label.kit-wz-chip:has(input[name$="-perday"][value="2"])').click(); await p.waitForTimeout(200);
    await p.selectOption('select[name$="-time"]', '22:00'); await p.waitForTimeout(250);
    await top(); await p.click(P); await p.waitForTimeout(500);
    const late = await look();
    await top(); await p.waitForTimeout(150); await p.click('.cw-fix-jump'); await p.waitForTimeout(500);
    const lateJump = await look();
    await p.selectOption('select[name$="-time"]', '10:00'); await p.waitForTimeout(250);
    // pasttime
    await p.clock.setFixedTime(new Date(`${new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10)}T10:30:00+07:00`));
    await p.locator('label.kit-wz-card:has(input[name$="-mode"])').nth(1).click(); await p.waitForTimeout(250);
    await p.locator('input.kit-wz-date-native').first().fill(new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10), { force: true }); await p.waitForTimeout(150);
    await p.selectOption('select[name$="-time"]', '06:00'); await p.waitForTimeout(150);
    await top(); await p.click(P); await p.waitForTimeout(500);
    const past = await look();
    await top(); await p.waitForTimeout(150); await p.click('.cw-fix-jump'); await p.waitForTimeout(500);
    const pastJump = await look();
    for (const [k, r] of [['late Next', late], ['late count', lateJump], ['pasttime Next', past], ['pasttime count', pastJump]]) { if (!r.ok) bad++; console.log(lang, name, k, r.ok ? 'OK ' : 'BAD', JSON.stringify(r)); }
    await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('class-wizard-draft') || k.startsWith('sb-')) localStorage.removeItem(k); });
    await ctx.close();
  }
  console.log('checks failed:', bad); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
