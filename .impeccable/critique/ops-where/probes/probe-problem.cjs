// Read-only probe: press Next on an empty step 1, report focus + whether the first problem's words are on screen above the
// footer, and save the window exactly as the admin sees it after Next (shots/after-next-<lang>-<size>.png). Port 5189 (ops style fix rerun).
const { chromium } = require('D:/prototype1/.worktrees/gpt-p4-finish/platform/node_modules/@playwright/test');
const src = require('fs').readFileSync(__dirname + '/capture.cjs', 'utf8');
const stubSrc = src.slice(src.indexOf('const SYN_COURSES'), src.indexOf('const clearDraft'));
const stub = new Function('return (function(){' + stubSrc + '; return stub; })()')();
const P = '.kit-wz-nav-main .kit-wz-btn[data-variant=primary]';
(async () => {
  const b = await chromium.launch();
  for (const lang of ['en', 'th']) for (const [w, h, z, name] of [[375, 812, 1, '375'], [390, 844, 1, '390'], [768, 1024, 1, '768'], [1280, 609, 1, '1280x609'], [1366, 657, 1, '1366x657'], [1366, 657, 1.1, '1366x657z110'], [1440, 900, 1, '1440']]) {
    const ctx = await b.newContext({ viewport: { width: Math.round(w / z), height: Math.round(h / z) }, deviceScaleFactor: z, locale: lang === 'th' ? 'th-TH' : 'en-GB' });
    await ctx.addInitScript(l => { try { localStorage.setItem('algorithmics.language', l); } catch {} }, lang);
    await stub(ctx); const p = await ctx.newPage();
    await p.goto('http://127.0.0.1:5189/login', { waitUntil: 'networkidle' });
    if (!(await p.isVisible('#login-identifier'))) await p.click('[data-journey-sign-in]');
    await p.locator('.auth-kind button').nth(1).click();
    await p.fill('#login-identifier', 'demo.admin.a@example.test'); await p.fill('#login-password', 'LocalDemo!2026'); await p.click('.auth-primary');
    await p.waitForURL(u => u.pathname.startsWith('/admin'), { timeout: 20000 }); await p.waitForLoadState('networkidle');
    if (!(await p.waitForSelector('.admin-v2-frame', { timeout: 8000 }).catch(() => null))) { await p.click('.admin-look-switch'); await p.waitForSelector('.admin-v2-frame'); }
    await p.goto('http://127.0.0.1:5189/admin/classes#class-setup', { waitUntil: 'networkidle' });
    await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('class-wizard-draft')) localStorage.removeItem(k); });
    await p.reload({ waitUntil: 'networkidle' });
    await p.waitForSelector('label.kit-wz-card'); await p.waitForTimeout(400);
    await p.click(P); await p.waitForTimeout(600);
    const r = await p.evaluate(() => {
      const a = document.activeElement; const foot = document.querySelector('.kit-wz-nav')?.getBoundingClientRect();
      const vis = el => { if (!el) return null; const q = el.getBoundingClientRect(); return { top: Math.round(q.top), bottom: Math.round(q.bottom), inView: q.top >= 0 && q.bottom <= Math.min(innerHeight, foot ? foot.top : innerHeight) }; };
      const errs = [...document.querySelectorAll('.cw .kit-wz-problem, .cw .kit-wz-field-error')].map(e => ({ t: e.textContent.trim().slice(0, 40), ...vis(e) }));
      return { active: a ? a.tagName + (a.name ? '[' + a.name + ']' : '') + (a.id ? '#' + a.id : '') : null, activeBox: vis(a), invalid: [...document.querySelectorAll('.cw [aria-invalid="true"]')].map(e => e.tagName + '[' + (e.name || e.id) + ']'), errs, footTop: foot && Math.round(foot.top), ih: innerHeight };
    });
    await p.screenshot({ path: __dirname + `/shots/after-next-${lang}-${name}.png` });
    console.log(lang, name, 'focusInView', r.activeBox && r.activeBox.inView, 'firstWordsInView', r.errs[0] && r.errs[0].inView, JSON.stringify(r.errs[0]));
    await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('class-wizard-draft') || k.startsWith('sb-')) localStorage.removeItem(k); });
    await ctx.close();
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
