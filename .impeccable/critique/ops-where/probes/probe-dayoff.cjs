// Read-only probe: the day-off date box must stay on screen before and after a day off is added (r4 375 lost it). Port 5189 (ops style fix rerun).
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
    await p.locator('label.kit-wz-card:has(input[name$="-mode"])').nth(0).click(); await p.waitForTimeout(300);
    const look = () => p.evaluate(() => { const f = document.querySelector('.cw-days-off .kit-wz-field'); if (!f) return 'no field';
      const r = f.getBoundingClientRect(); const cs = getComputedStyle(f); const row = f.querySelector('.kit-wz-field-row');
      return `field ${Math.round(r.width)}x${Math.round(r.height)} display=${cs.display} flex=${cs.flex} ctype=${cs.containerType} row=${row ? Math.round(row.getBoundingClientRect().width) + 'x' + Math.round(row.getBoundingClientRect().height) : '-'} inline=${Math.round(document.querySelector('.cw-days-off .cw-inline').getBoundingClientRect().width)}`; });
    const before = await look();
    await p.locator('.cw-days-off input[type=date]').fill('2026-12-28', { force: true }); await p.waitForTimeout(150);
    const typed = await look();
    await p.locator('.cw-inline > .kit-wz-btn').click(); await p.waitForTimeout(250);
    const after = await look();
    const ok = /field (\d+)x(\d+)/.exec(after); if (!ok || +ok[1] < 200 || +ok[2] < 60) bad++;
    console.log(lang, name, '| before', before, '| typed', typed, '| after', after);
    if (process.env.DUMP) { await p.waitForTimeout(2000); console.log('after 2s', await look()); console.log(await p.evaluate(() => { const out = []; let e = document.querySelector('.cw-days-off .kit-wz-field'); while (e && e !== document.body) { const cs = getComputedStyle(e); out.push(`${e.tagName}.${String(e.className).slice(0, 40)} h=${Math.round(e.getBoundingClientRect().height)} oh=${e.offsetHeight} tf=${cs.transform} cv=${cs.contentVisibility} ct=${cs.containerType} ov=${cs.overflow} gtr=${cs.gridTemplateRows}`); e = e.parentElement; } return out.join(' || '); })); }
    if (process.env.DUMP0) console.log(await p.evaluate(() => { const f = document.querySelector('.cw-days-off .kit-wz-field');
      return f.outerHTML.slice(0, 1500) + '\n' + [f, ...f.querySelectorAll('*')].slice(0, 12).map(e => `${e.tagName}.${e.className} ${Math.round(e.getBoundingClientRect().height)} vis=${getComputedStyle(e).visibility} op=${getComputedStyle(e).opacity} disp=${getComputedStyle(e).display} style=${e.getAttribute('style')}`).join('\n'); }));
    await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('class-wizard-draft') || k.startsWith('sb-')) localStorage.removeItem(k); });
    await ctx.close();
  }
  console.log('views where the day-off box shrank or went:', bad); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
