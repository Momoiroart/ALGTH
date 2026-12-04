// Read-only probe: why does the CK banner fall back ~1-1.7 s after ready? Logs data-state / data-tier changes on the
// banner canvas, the canvas's render metrics just before removal, and rAF gaps while the banner probes. Synthetic login.
const { chromium } = await import('@playwright/test');
const base = process.env.BASE ?? 'http://127.0.0.1:5176';
const browser = await chromium.launch({ channel: 'msedge' });
const viewports = (process.env.VP ?? '390,1440').split(',').map(Number);
try {
  for (const width of viewports) {
    const viewport = { width, height: width < 800 ? 844 : 900 };
    const context = await browser.newContext({ viewport, hasTouch: width < 800, serviceWorkers: 'block' });
    await context.addInitScript(({ base }) => {
      if (location.origin !== base) return;
      localStorage.setItem('algorithmics.language', 'th'); localStorage.setItem('algth.tour.done', '1');
      window.__log = []; window.__gaps = [];
      const t0 = performance.now();
      const stamp = () => Math.round(performance.now() - t0);
      let lastRaf = 0;
      const rafLoop = now => { if (lastRaf) window.__gaps.push(Math.round(now - lastRaf)); lastRaf = now; requestAnimationFrame(rafLoop); };
      requestAnimationFrame(rafLoop);
      new MutationObserver(list => {
        for (const m of list) {
          const el = m.target;
          if (m.type === 'attributes' && el instanceof Element && (el.matches('.harbor-dispatch-art,.harbor-banner-scene,canvas.harbor-banner-canvas')))
            window.__log.push(`${stamp()} ${el.className} ${m.attributeName}=${el.getAttribute(m.attributeName)}`);
          if (m.type === 'childList') for (const n of m.removedNodes) if (n instanceof HTMLCanvasElement && n.matches('.harbor-banner-canvas'))
            window.__log.push(`${stamp()} removed canvas tier=${n.dataset.tier} renderMs=${n.dataset.renderMs} fps=${n.dataset.fps} tris=${n.dataset.tris}`);
        }
      }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-scene', 'data-state', 'data-tier'] });
    }, { base });
    const page = await context.newPage();
    const logs = [];
    page.on('console', m => logs.push(`${m.type()}: ${m.text()}`.slice(0, 300)));
    page.on('pageerror', e => logs.push(`pageerror: ${e.message}`));
    await page.goto(`${base}/login`); await page.waitForTimeout(600);
    await page.getByRole('button', { name: 'นักเรียน' }).first().click().catch(() => {});
    await page.locator('input[autocomplete=username], input[name=username]').first().fill('demo.student.ready');
    await page.locator('input[type=password]').first().fill('LocalDemo!2026');
    await page.getByRole('button', { name: 'เข้าสู่ระบบ', exact: true }).click();
    await page.waitForURL(/\/learn/); await page.locator('.harbor-sea').waitFor();
    await page.waitForFunction(() => document.querySelector('.harbor-sea')?.getAttribute('data-scene') !== 'loading', null, { timeout: 25000 }).catch(() => {});
    const seaCanvas = await page.evaluate(() => [...document.querySelectorAll('canvas')].map(c => `${c.className}|tier=${c.dataset.tier}|probe`));
    console.log(width, 'canvases before CK', JSON.stringify(seaCanvas));
    if (process.env.THROTTLE) { const cdp = await context.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.THROTTLE) }); }
    await page.evaluate(() => { window.__gaps.length = 0; window.__log.push('--- click CK'); });
    await page.locator('.harbor-island[data-course="coding-knight"]').click();
    await page.waitForFunction(() => document.querySelector('.harbor-dispatch-art')?.getAttribute('data-scene') !== 'loading', null, { timeout: 25000 }).catch(() => {});
    await page.evaluate(() => { window.__gaps.length = 0; window.__log.push('--- ready seen, gaps reset'); });
    if (process.env.TALK) { await page.waitForTimeout(300); await page.locator('.harbor-talk').click(); await page.evaluate(() => window.__log.push('--- talk clicked')); }
    await page.waitForTimeout(Number(process.env.WAIT ?? 3000));
    const result = await page.evaluate(() => {
      const g = [...window.__gaps]; const s = [...g].sort((a, b) => a - b);
      return { scene: document.querySelector('.harbor-dispatch-art')?.getAttribute('data-scene'), log: window.__log,
        gaps: g.slice(0, 90), p95: s[Math.floor(s.length * .95)], max: s[s.length - 1], n: g.length };
    });
    console.log(width, JSON.stringify({ ...result, gaps: result.gaps.join(",") }));
    console.log(width, 'console', JSON.stringify(logs.filter(l => !/^(debug|info)/.test(l)).slice(-10)));
    await context.close();
  }
} finally { await browser.close(); }
