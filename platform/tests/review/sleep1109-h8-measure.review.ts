import { test, expect, type Page } from '@playwright/test';
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { signIn, settle } from './calendar-review-helpers';

// Relief H8 measurement (10 Nov): Claude's H8 fixes the 10 C9c story-card defects (pack 0110 h8-defects.md). The picture
// run shows the cards; this run measures what a picture can hide, at six widths in EN and TH, light (and dark for item 8):
//  1  answer text clipped inside its card (text outside a clipping box), or spilling past the card;
//  2  every answer card fully on screen once scrolled to (py3 lists);
//  3  the focused answer not under a sticky bar (Tab to each answer, then ask what is on top);
//  6  the lesson title not cut (scrollHeight > clientHeight);
//  8  the program box: scrolls sideways (fine) vs clips (defect);
//  9  the action bar row: no button past the bar or the window;
//  10 the Thai "Done when" line has no learner name.
// Also: sideways page scroll. Problems get a picture in measure/. Run after the picture run (one live lane at a time).

const USER = 'demo.qa.all';
const BOARD = (l: number) => `f1600000-0000-4000-8000-00000000010${l}`;
const PY = (m: number, l: number) => `f1500000-0000-4000-8000-000000000${m}0${l}`;
const WIDTHS = [[1440, 900], [1366, 657], [1024, 768], [834, 1112], [390, 844], [360, 740]] as const;
const LESSONS: [string, string, number[]][] = [
  ...[1, 2, 3, 4].map(l => [`bl1-l${l}`, BOARD(l), [0, 1]] as [string, string, number[]]),
  ['py1-l1', PY(1, 1), [0, 1]], ['py1-l4', PY(1, 4), [0]],
  ...[1, 2, 3, 4, 5, 6].map(l => [`py3-${l === 6 ? 'final' : `l${l}`}`, PY(3, l), [0]] as [string, string, number[]]),
  ...[1, 2, 3, 4, 5].map(l => [`py4-l${l}`, PY(4, l), [0]] as [string, string, number[]]),
  ...[1, 2, 3, 4, 5, 6].map(l => [`py5-${l === 6 ? 'final' : `l${l}`}`, PY(5, l), [0]] as [string, string, number[]]),
];
const NEXT_TASK = '[data-testid="hkico-next-task"]';
// H8b gate: H8_OLD_PACK = an earlier measure pack. Every screen that had a picture there gets one here too (same name),
// so the Old | New deck can pair them, even when the problem is gone.
const OLD_SHOTS = new Set<string>(process.env.H8_OLD_PACK && existsSync(join(process.env.H8_OLD_PACK, 'measure.jsonl'))
  ? readFileSync(join(process.env.H8_OLD_PACK, 'measure.jsonl'), 'utf8').split(/\r?\n/).filter(Boolean)
    .map(l => (JSON.parse(l) as { shot?: string | null }).shot).filter((s): s is string => !!s)
  : []);

async function open(page: Page, id: string) {
  await page.goto(`/learn/lesson/${id}`, { timeout: 60_000 });
  await expect(page.locator('#main-content')).toBeVisible();
  await expect(page.locator('.data-state[data-loading]')).toHaveCount(0, { timeout: 30_000 });
  await settle(page).catch(() => undefined);
}
async function toStep(page: Page, index: number) {
  const items = page.locator('nav.py-map > ol > li');
  if (!await items.first().isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(200); }
  const counts = await items.locator('.py-map-count').allTextContents().catch(() => [] as string[]);
  let j = -1, off = 0, acc = 0;
  for (let i = 0; i < counts.length; i++) { const c = Number(counts[i]!.split('/').pop()) || 1; if (index < acc + c) { j = i; off = index - acc; break; } acc += c; }
  if (j < 0) return false;
  const pick = items.nth(j).locator('button.py-map-pick');
  if (!await pick.isVisible().catch(() => false)) return false;
  await pick.click({ timeout: 5_000 }).catch(() => undefined);
  await page.waitForTimeout(900);
  await settle(page).catch(() => undefined);
  for (let k = 0; k < 6; k++) {
    const q = Number(((await items.nth(j).locator('.py-map-count').textContent().catch(() => '')) ?? '').split('/')[0]);
    if (!q || q - 1 === off) break;
    if (q - 1 < off) {
      if (await page.locator(NEXT_TASK).first().getAttribute('aria-disabled').then(v => v === 'true', () => true)) break;
      await page.locator(NEXT_TASK).first().click({ timeout: 5_000 }).catch(() => undefined); await page.waitForTimeout(900);
    } else { await page.locator('.py-tasknav-prev').first().click({ timeout: 5_000 }).catch(() => undefined); await page.waitForTimeout(900); }
  }
  return true;
}
async function foldTray(page: Page) {
  const t = page.locator('.py-tray-toggle[aria-expanded="true"]').first();
  if (await t.isVisible().catch(() => false)) { await t.click({ timeout: 5_000 }).catch(() => undefined); await page.waitForTimeout(400); }
}

/** Static measures: clipping, spills, title, program boxes, the bar, sideways scroll, Done when. */
const measure = (page: Page) => page.evaluate(() => {
  const out: string[] = [];
  const W = innerWidth;
  const clipsX = (s: CSSStyleDeclaration) => s.overflowX !== 'visible';
  const clipsY = (s: CSSStyleDeclaration) => s.overflowY !== 'visible';
  const lis = [...document.querySelectorAll('.py-choice > ul > li')] as HTMLElement[];
  lis.forEach((li, i) => {
    const walker = document.createTreeWalker(li, NodeFilter.SHOW_TEXT);
    const bad = new Set<string>();
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent?.trim()) continue;
      const host = n.parentElement!;
      if (host.closest('.trace-sr')) continue;
      const range = document.createRange(); range.selectNodeContents(n);
      for (const r of range.getClientRects()) {
        if (r.width < 1) continue;
        for (let el: HTMLElement | null = host; el && li.contains(el); el = el.parentElement) {
          const s = getComputedStyle(el), b = el.getBoundingClientRect();
          const scrolls = (v: string) => v === 'auto' || v === 'scroll';
          if (clipsX(s) && (r.left < b.left - 1 || r.right > b.right + 1)) bad.add(scrolls(s.overflowX) ? `scrolls sideways in ${el.className || el.tagName}` : `text clipped sideways by ${el.className || el.tagName}`);
          if (clipsY(s) && (r.top < b.top - 1 || r.bottom > b.bottom + 1)) bad.add(scrolls(s.overflowY) ? `scrolls down in ${el.className || el.tagName}` : `text clipped below by ${el.className || el.tagName}`);
        }
        const lb = li.getBoundingClientRect();
        if (r.right > lb.right + 1 || r.left < lb.left - 1) bad.add(`text spills past the card by ${Math.round(Math.max(r.right - lb.right, lb.left - r.left))}px`);
      }
    }
    for (const b of bad) if (!/^scrolls/.test(b)) out.push(`card ${'ABCDE'[i] ?? i + 1}: ${b}`);
  });
  const h1 = document.querySelector('.py-player h1, header h1') as HTMLElement | null;
  if (h1 && h1.scrollHeight > h1.clientHeight + 2 && getComputedStyle(h1).overflowY !== 'visible') out.push(`title cut: ${h1.scrollHeight} > ${h1.clientHeight}px`);
  for (const c of document.querySelectorAll('.py-player .py-code, .py-option-program pre, .py-program')) {
    const el = c as HTMLElement; const s = getComputedStyle(el);
    if (el.getBoundingClientRect().width < 1) continue;
    if (el.scrollWidth > el.clientWidth + 1 && s.overflowX !== 'auto' && s.overflowX !== 'scroll') out.push(`program box clips sideways (${el.className.split(' ')[0]} ${el.scrollWidth}>${el.clientWidth})`);
    if (el.scrollHeight > el.clientHeight + 1 && s.overflowY !== 'auto' && s.overflowY !== 'scroll' && s.overflowY !== 'visible') out.push(`program box clips below (${el.className.split(' ')[0]})`);
  }
  for (const bar of document.querySelectorAll('.py-bar')) {
    const bb = (bar as HTMLElement).getBoundingClientRect();
    if (bb.width < 1) continue;
    for (const btn of bar.querySelectorAll('button, a')) {
      const r = (btn as HTMLElement).getBoundingClientRect();
      if (r.width < 1) continue;
      if (r.right > Math.min(bb.right, W) + 1 || r.left < Math.max(bb.left, 0) - 1) out.push(`bar button "${(btn.textContent ?? '').trim().slice(0, 24)}" past the ${r.right > W ? 'window' : 'bar'} (${Math.round(r.left)}-${Math.round(r.right)} vs ${Math.round(bb.left)}-${Math.round(bb.right)})`);
      if ((btn as HTMLElement).scrollWidth > (btn as HTMLElement).clientWidth + 1) out.push(`bar button "${(btn.textContent ?? '').trim().slice(0, 24)}" text wider than the button`);
    }
  }
  const sx = document.documentElement.scrollWidth - W;
  if (sx > 0) out.push(`sideways page scroll ${sx}px`);
  const done = [...document.querySelectorAll('.py-player p, .py-player li, .py-player dd, .py-player div')].map(e => (e as HTMLElement).innerText ?? '').find(t => /^(Done when|เสร็จเมื่อ)/.test(t.trim()));
  return { problems: out, cards: lis.length, done: done?.trim().split('\n')[0]?.slice(0, 120) ?? null,
    tiles: document.querySelector('.py-choice')?.getAttribute('data-tiles'), lines: document.querySelector('.py-choice')?.getAttribute('data-lines') };
});

/** Every answer card scrolled to by the keyboard (Tab focus) and by scrollIntoView: is it fully in view and on top? */
const reach = (page: Page) => page.evaluate(async () => {
  const out: string[] = [];
  const lis = [...document.querySelectorAll('.py-choice > ul > li')] as HTMLElement[];
  const vis = (li: HTMLElement) => {
    const r = li.getBoundingClientRect();
    const pts = [[r.left + r.width / 2, r.top + 4], [r.left + r.width / 2, r.top + r.height / 2], [r.left + r.width / 2, r.bottom - 4]];
    const hits = pts.map(([x, y]) => (y < 0 || y > innerHeight || x < 0 || x > innerWidth) ? 'off screen' : (() => { const h = document.elementFromPoint(x, y); return h && !li.contains(h) ? `${h.tagName.toLowerCase()}.${h.className.toString().split(' ').slice(0, 2).join('.')}` : null; })());
    return hits.filter(Boolean) as string[];
  };
  for (const [i, li] of lis.entries()) {
    const input = li.querySelector('input') as HTMLInputElement | null;
    if (input && !input.disabled) {
      input.focus({ preventScroll: false });
      await new Promise(r => setTimeout(r, 120));
      const r = li.getBoundingClientRect();
      if (r.height < innerHeight) { const h = vis(li); if (h.length) out.push(`card ${'ABCDE'[i]} after focus: covered by ${[...new Set(h)].join(', ')}`); }
    }
    li.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior });
    await new Promise(r => setTimeout(r, 80));
    if (li.getBoundingClientRect().height < innerHeight) { const h = vis(li); if (h.length) out.push(`card ${'ABCDE'[i]} centred: covered by ${[...new Set(h)].join(', ')}`); }
  }
  (document.activeElement as HTMLElement | null)?.blur();
  scrollTo(0, 0);
  return out;
});

for (const locale of ['en', 'th'] as const) {
  test(`H8 measure, six widths, ${locale}`, async ({ browser }, info) => {
    test.skip(process.env.REVIEW_TOPIC !== 'sleep1109-h8-measure');
    test.skip(info.project.name !== 'desktop', 'one project: this spec sets its own sizes');
    test.setTimeout(60 * 60_000);
    const dir = process.env.REVIEW_DIR!;
    mkdirSync(join(dir, 'measure'), { recursive: true });
    const log = (r: object) => appendFileSync(join(dir, 'measure.jsonl'), `${JSON.stringify(r)}\n`);
    for (const scheme of ['light', 'dark'] as const) {
      const context = await browser.newContext({ baseURL: info.project.use.baseURL, locale: locale === 'th' ? 'th-TH' : 'en-GB', colorScheme: scheme });
      const page = await context.newPage();
      await page.setViewportSize({ width: 1440, height: 900 });
      await signIn(page, locale, USER);
      const list = scheme === 'dark' ? LESSONS.filter(([k]) => k === 'py5-l1' || k === 'py5-final') : LESSONS;
      for (const [key, id, steps] of list) {
        try {
          await page.setViewportSize({ width: 1440, height: 900 });
          await open(page, id);
          for (const s of steps) {
            if (!await toStep(page, s)) { log({ key, locale, scheme, step: s + 1, unverified: 'step not reachable from the map' }); continue; }
            for (const [w, h] of WIDTHS) {
              await page.setViewportSize({ width: w, height: h });
              await page.waitForTimeout(350);
              await foldTray(page);
              const m = await measure(page);
              const r = await reach(page);
              const problems = [...m.problems, ...r];
              if (locale === 'th' && m.done && /demo|QA|นักเรียน/i.test(m.done.replace(/^เสร็จเมื่อ:?/, '').slice(0, 40)) && /\{|demo/i.test(m.done)) problems.push(`Done when names the learner: ${m.done}`);
              const name = `measure/${locale}-${scheme}-${key}-s${s + 1}-${w}.png`;
              const shot = problems.length || scheme === 'dark' || OLD_SHOTS.has(name) ? name : null;
              if (shot) await page.screenshot({ path: join(dir, shot) }).catch(() => undefined);
              log({ key, locale, scheme, step: s + 1, size: `${w}x${h}`, ok: problems.length === 0, problems, cards: m.cards, tiles: m.tiles, lines: m.lines, done: m.done, shot });
            }
          }
        } catch (e) { log({ key, locale, scheme, skipped: String(e).slice(0, 200) }); }
      }
      await context.close();
    }
    expect(true).toBe(true);
  });
}
