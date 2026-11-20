// Read-only probe: on step 2, for each mode, list boxes whose text is wider than the box (cut text). Port 5189 (ops style fix rerun).
const { chromium } = require('D:/prototype1/.worktrees/gpt-p4-finish/platform/node_modules/@playwright/test');
const src = require('fs').readFileSync(__dirname + '/capture.cjs', 'utf8');
const stubSrc = src.slice(src.indexOf('const SYN_COURSES'), src.indexOf('const clearDraft'));
const stub = new Function('return (function(){' + stubSrc + '; return stub; })()')();
const P = '.kit-wz-nav-main .kit-wz-btn[data-variant=primary]';
const SIZES = (process.env.SIZES ? JSON.parse(process.env.SIZES) : [[1242, 597, 1.1, '1366x657z110'], [1280, 609, 1, '1280x609'], [1366, 657, 1, '1366x657'], [1440, 900, 1, '1440'], [768, 1024, 1, '768'], [375, 812, 1, '375']]);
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
    for (let m = 0; m < 4; m++) {
      await p.locator('label.kit-wz-card:has(input[name$="-mode"])').nth(m).click(); await p.waitForTimeout(300);
      const cut = await p.evaluate(() => [...document.querySelectorAll('.cw input:not([type=radio]):not([type=checkbox]):not([type=date]), .cw select')].filter(e => e.offsetParent && e.value)
        .map(e => { const cs = getComputedStyle(e); const c = document.createElement('canvas').getContext('2d'); c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
          const text = e.tagName === 'SELECT' ? e.options[e.selectedIndex]?.text ?? '' : e.value;
          const room = e.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - (e.tagName === 'SELECT' ? 24 : 0);
          return { text, need: Math.ceil(c.measureText(text).width), room: Math.floor(room) }; }).filter(x => x.need > x.room));
      const fw = await p.evaluate(() => [...document.querySelectorAll('.cw .kit-wz-field:has(> .kit-wz-field-row)')].filter(e => e.offsetParent).map(e => Math.round(e.clientWidth) + (e.querySelector('.kit-wz-field-row > .kit-wz-btn').getBoundingClientRect().top > e.querySelector('.kit-wz-field-row > .kit-wz-box').getBoundingClientRect().top + 4 ? 'S' : 'R')).join(','));
      if (m === 0) console.log(lang, name, 'date fields', fw);
      if (cut.length) { bad++; console.log(lang, name, 'mode', m, JSON.stringify(cut)); }
    }
    await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('class-wizard-draft') || k.startsWith('sb-')) localStorage.removeItem(k); });
    await ctx.close();
  }
  console.log('views with cut text:', bad); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
