// Read-only probe: reach the done screen (Create answered in the browser, as in capture.cjs) and sample the first done
// button's opacity every frame from the click on Create. demo.admin.a, port 5187.
const { chromium } = require('D:/prototype1/.worktrees/gpt-p4-finish/platform/node_modules/@playwright/test');
const src = require('fs').readFileSync(__dirname + '/capture.cjs', 'utf8');
const stubSrc = src.slice(src.indexOf('const SYN_COURSES'), src.indexOf('const clearDraft'));
const stub = new Function('return (function(){' + stubSrc + '; return stub; })()')();
const P = '.kit-wz-nav-main .kit-wz-btn[data-variant=primary]';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-GB' });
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
  await p.locator('label.kit-wz-card:has(input[name$="-course"])').first().click();
  for (const s of [1, 2, 3]) { await p.click(P); await p.waitForSelector(`.cw[data-step="${s}"]`); await p.waitForTimeout(400); }
  await p.evaluate(() => { window.__log = []; const t0 = performance.now();
    const tick = () => { const el = document.querySelector('.kit-wz-done-actions .kit-wz-btn');
      if (el) { const cs = getComputedStyle(el); window.__log.push([Math.round(performance.now() - t0), cs.opacity, cs.transitionProperty.slice(0, 50), cs.transitionDuration.slice(0, 30), el.matches(':hover'), el.matches(':disabled'), el.getAttribute('aria-disabled')]); }
      if (performance.now() - t0 < 1500) requestAnimationFrame(tick); };
    requestAnimationFrame(tick); });
  await p.click(P); await p.waitForSelector('.cw-done'); await p.waitForTimeout(1600);
  const log = await p.evaluate(() => window.__log);
  const seen = new Set(); for (const r of log) { const k = r.slice(1).join('|'); if (!seen.has(k)) { seen.add(k); console.log(JSON.stringify(r)); } }
  console.log('last', JSON.stringify(log[log.length - 1]));
  await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('class-wizard-draft') || k.startsWith('sb-')) localStorage.removeItem(k); });
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
