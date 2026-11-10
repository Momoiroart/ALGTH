import { test, expect, type Page } from '@playwright/test';
import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { signIn, settle } from './calendar-review-helpers';

// Relief C10b r2 gate (10 Nov): the student maps after Claude's C10b r2 (1bcbd91b). Measures the map signs (overlaps, inside
// the map), the "Pong is here" label on the current desert sign, and the sea-map button after one sign is marked: a desert
// stop says Set off / ออกเดินทาง with the arrow icon, a sea island keeps Set sail with the boat. The same spec runs on the Old
// build (Sleep1109 before the merge) for the Old | New pictures. Pictures and reads only; no data change.
// Run from platform/: $env:REVIEW_TOPIC='sleep1109-c10b-signs'; $env:REVIEW_DIR='<pack>'; $env:PW_PORT='5180';
//   npx playwright test -c playwright.sleep1109.config.ts tests/review/sleep1109-c10b-signs.review.ts --project=desktop --workers=1

const COURSES = [['python', 'd1000000-0000-4000-8000-000000000005'], ['blockly', 'd1000000-0000-4000-8000-000000000006'], ['scratch', 'd1000000-0000-4000-8000-000000000007']] as const;
const SIZES = [[1440, 900], [390, 844], [360, 780]] as const;
const PONG = { en: 'Pong is here', th: 'ป๋องอยู่ที่นี่' } as const;
const SET_OFF = { en: 'Set off', th: 'ออกเดินทาง' } as const;

type Box = { x: number; y: number; w: number; h: number };
const overlap = (a: Box, b: Box) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

async function measure(page: Page) {
  return page.evaluate(() => {
    const world = document.querySelector('.module-voyage-world')?.getBoundingClientRect();
    const signs = [...document.querySelectorAll<HTMLElement>('.module-voyage-markers > button')].map(el => {
      const r = el.getBoundingClientRect();
      return { desert: el.classList.contains('desert-sign'), state: el.dataset.signState ?? null, label: el.getAttribute('aria-label') ?? '', text: (el.textContent ?? '').replace(/\s+/g, ' ').trim(), x: r.x, y: r.y, w: r.width, h: r.height };
    });
    return { world: world ? { x: world.x, y: world.y, w: world.width, h: world.height } : null, signs };
  });
}

for (const locale of ['en', 'th'] as const) {
  test(`C10b signs ${locale}`, async ({ browser }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'sleep1109-c10b-signs');
    test.skip(info.project.name !== 'desktop', 'one project: this spec sets its own sizes');
    test.setTimeout(15 * 60_000);
    const dir = process.env.REVIEW_DIR!;
    mkdirSync(join(dir, 'desktop'), { recursive: true });
    const context = await browser.newContext({ baseURL: info.project.use.baseURL, locale: locale === 'th' ? 'th-TH' : 'en-GB' });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(String(e.message).slice(0, 200)));
    // Reads only: any write the map might start is answered in the browser and never reaches the database.
    const writes: string[] = [];
    await page.route('**/rest/v1/**', route => {
      const req = route.request();
      if (req.method() === 'GET' || req.method() === 'HEAD' || req.method() === 'OPTIONS' || /\/rpc\/(get_|platform_health|list_|my_)/.test(req.url())) return route.continue();
      writes.push(`${req.method()} ${new URL(req.url()).pathname.replace(/^\/rest\/v1\//, '')}`);
      return route.fulfill({ status: 204, body: '' });
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await signIn(page, locale, 'demo.qa.all');
    let n = locale === 'en' ? 0 : 30;
    const pages = [['all courses', '/learn/courses'], ...COURSES.map(([name, id]) => [`hkico-${name} map`, `/learn/courses?course=${id}`])] as const;
    for (const [what, url] of pages) {
      for (const [w, h] of SIZES) {
        await page.setViewportSize({ width: w, height: h });
        await page.goto(url, { timeout: 60_000 });
        await expect(page.locator('#main-content')).toBeVisible();
        await settle(page).catch(() => undefined);
        for (let i = 0; i < 3 && await page.locator('.page-tour').count().catch(() => 0); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(250); }
        const map = page.locator('.module-voyage').first();
        await map.scrollIntoViewIfNeeded({ timeout: 10_000 }).catch(() => undefined);
        await page.locator('.module-voyage-markers > button').first().waitFor({ timeout: 25_000 }).catch(() => undefined);
        await page.waitForTimeout(2500);
        const m = await measure(page);
        const problems: string[] = [];
        const pairs: string[] = [];
        for (let i = 0; i < m.signs.length; i++) for (let j = i + 1; j < m.signs.length; j++) {
          const a = m.signs[i]!, b = m.signs[j]!, o = overlap(a, b);
          if (o > 4) pairs.push(`${a.text.slice(0, 24)} × ${b.text.slice(0, 24)}: ${Math.round(o)}px² (${Math.round(100 * o / Math.min(a.w * a.h, b.w * b.h))}%)`);
        }
        if (pairs.length) problems.push(`signs overlap: ${pairs.join('; ')}`);
        if (m.world) for (const s of m.signs) {
          if (s.x < m.world.x - 1 || s.y < m.world.y - 1 || s.x + s.w > m.world.x + m.world.w + 1 || s.y + s.h > m.world.y + m.world.h + 1) problems.push(`sign outside the map: ${s.text.slice(0, 30)}`);
        }
        const desert = m.signs.filter(s => s.desert);
        const current = desert.filter(s => s.state === 'current');
        const pongLabels = desert.filter(s => s.label.endsWith(PONG[locale]));
        if (current.length !== pongLabels.length) problems.push(`current desert signs ${current.length} but "${PONG[locale]}" labels ${pongLabels.length}`);
        if (!m.signs.length) problems.push('no map signs drawn');
        n += 1;
        const nn = String(n).padStart(2, '0');
        const base = `desktop/${locale}-${nn}-${what.replace(/[^a-z0-9]+/gi, '-')}-${w}`;
        await map.screenshot({ path: join(dir, `${base}-map.png`), timeout: 30_000 }).catch(e => errors.push(`map shot: ${String(e).slice(0, 120)}`));
        // Mark one stop: a tap starts the trip, Back stops it and leaves the stop marked, so the sea-map button shows.
        const buttons: Array<Record<string, unknown>> = [];
        const tryMark = async (selector: string, kind: string) => {
          const sign = page.locator(selector).first();
          if (!await sign.count().catch(() => 0)) return;
          const label = await sign.getAttribute('aria-label');
          await sign.click({ timeout: 10_000 }).catch(e => errors.push(`tap ${kind}: ${String(e).slice(0, 100)}`));
          await page.locator('.module-voyage-back').click({ timeout: 5_000 }).catch(e => errors.push(`back ${kind}: ${String(e).slice(0, 100)}`));
          const sail = page.locator('.sea-map-sail').first();
          await sail.waitFor({ timeout: 8_000 }).catch(() => undefined);
          await page.waitForTimeout(900);
          const seen = await sail.count().catch(() => 0) ? {
            text: (await sail.textContent() ?? '').replace(/\s+/g, ' ').trim(),
            icon: await sail.locator('svg').first().getAttribute('data-icon').catch(() => null),
            svgClass: await sail.locator('svg').first().getAttribute('class').catch(() => null),
          } : null;
          buttons.push({ kind, label, seen });
          if (kind === 'desert') {
            if (!seen) problems.push('desert stop marked but no sea-map button');
            else {
              if (!seen.text.startsWith(SET_OFF[locale])) problems.push(`desert button says "${seen.text}", expected "${SET_OFF[locale]}"`);
              if (seen.icon !== 'set-off') problems.push(`desert button icon ${seen.icon ?? seen.svgClass}, expected set-off`);
            }
          } else if (seen && seen.icon === 'set-off') problems.push(`sea island button shows the desert arrow: "${seen.text}"`);
          await page.screenshot({ path: join(dir, `${base}-${kind}-marked.png`), timeout: 30_000 }).catch(e => errors.push(`shot: ${String(e).slice(0, 120)}`));
          const sailBox = await sail.boundingBox().catch(() => null);
          if (sailBox) {
            const clip = { x: Math.max(0, sailBox.x - 120), y: Math.max(0, sailBox.y - 90), width: Math.min(w, sailBox.width + 240), height: sailBox.height + 180 };
            clip.width = Math.min(clip.width, w - clip.x);
            await page.screenshot({ path: join(dir, `${base}-${kind}-button.png`), clip, timeout: 30_000 }).catch(() => undefined);
          }
        };
        if (w !== 360) {
          await tryMark('.module-voyage-markers > button.desert-sign', 'desert');
          if (what === 'all courses') {
            await page.goto(url, { timeout: 60_000 });
            await settle(page).catch(() => undefined);
            await map.scrollIntoViewIfNeeded({ timeout: 10_000 }).catch(() => undefined);
            await page.locator('.module-voyage-markers > button').first().waitFor({ timeout: 25_000 }).catch(() => undefined);
            await page.waitForTimeout(2000);
            await tryMark('.module-voyage-markers > button:not(.desert-sign)', 'sea');
          }
        }
        const ok = problems.length === 0 && errors.length === 0;
        appendFileSync(join(dir, 'checks.jsonl'), `${JSON.stringify({ gate: 'sleep1109-c10b-signs', id: `${locale}-${nn}`, what, size: `${w}x${h}`, locale, ok, problems, errors: [...errors], writes: [...writes], signs: m.signs.map(s => ({ desert: s.desert, state: s.state, text: s.text, label: s.label, box: [Math.round(s.x), Math.round(s.y), Math.round(s.w), Math.round(s.h)] })), world: m.world, buttons })}\n`);
        appendFileSync(join(dir, 'manifest.jsonl'), `${JSON.stringify({ id: `${locale}-${nn}`, title: `${nn} · ${what} · ${w}x${h} · ${locale === 'en' ? 'English' : 'ไทย'}`, check: `Signs ${m.signs.length} (${desert.length} desert); overlaps ${pairs.length}; buttons ${buttons.map(b => `${b.kind}: ${(b.seen as { text?: string } | null)?.text ?? 'none'} [${(b.seen as { icon?: string } | null)?.icon ?? '-'}]`).join(', ') || 'not tried'}${ok ? '' : `; PROBLEM ${[...problems, ...errors].join(' | ')}`}`, project: 'desktop', file: `${base}-map.png` })}\n`);
        errors.length = 0;
      }
    }
    await context.close();
  });
}
