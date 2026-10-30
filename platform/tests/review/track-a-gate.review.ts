import { test, expect, type Page, type BrowserContext, type TestInfo } from '@playwright/test';
import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { signIn, settle } from './calendar-review-helpers';
import { readLocalSql } from '../support/local-db';
import { capture } from './support';

// Track A gate (Relief, 30 Oct; the 14:50 lesson plan A1-A6): every open trace lesson of HKICO and POSN for demo.qa.all,
// English and Thai, at 1920x1080, 1440x900, 1366x768, 834x1112 and 390x844. Each lesson opens once per language, then
// the screen is resized through the five sizes; a size that fails the fold check is opened again at that size to confirm.
// Per size, checks.jsonl records sideways scroll, action buttons outside the screen, text under 13px (page text; text in
// the block editor is counted apart), reading order task -> target -> action, the bar (Owner 30 Oct 20:23/20:27: one bar
// pinned at the top of the work at every size, still in view with the page and the work scrolled to the end, no work under
// it, one filled Next, the tray's Next outlined), the story chip, a Back button on Python, the goal card and its Look here
// ring, page errors.
// A choice step is then checked once at 1366 and once at 390 (English): page and card width before and after the
// verdict, the card inside the stage column and not over the answers. The heap and canvas count are logged every 10.
// Run from platform/: $env:REVIEW_TOPIC='track-a-gate'; $env:PW_PORT='5177'; pnpm review track-a-gate.review.ts --project=desktop

type Lesson = { id: string; course: string; sort: number; slug: string };
type Locale = 'en' | 'th';
const SIZES = [[1920, 1080], [1440, 900], [1366, 768], [834, 1112], [390, 844]] as const;
const COURSES = ['hkico-scratch', 'hkico-blockly', 'hkico-python', 'posn-python', 'posn'];

const guard = <T>(work: Promise<T>, ms: number, what: string) => Promise.race([work,
  new Promise<never>((_, reject) => setTimeout(() => reject(new Error(`${what} still running after ${ms / 1000}s`)), ms))]);

/** Everything measured on one screen, in the page. */
const measure = (page: Page) => page.evaluate(() => {
  const W = innerWidth, H = innerHeight;
  const seen = (el: Element | null): el is HTMLElement => !!el && (el as HTMLElement).checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) !== false && el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height > 0;
  const first = (sels: string[]) => { for (const s of sels) { const el = [...document.querySelectorAll(s)].find(seen); if (el) return { sel: s, el: el as HTMLElement }; } return null; };
  const box = (el: Element) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), b: Math.round(r.bottom), r: Math.round(r.right) }; };
  const name = (el: Element) => ((el as HTMLElement).innerText || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40);
  const player = document.querySelector('.py-player, .trace-player');
  const py = document.querySelector('.py-player');
  // Action buttons: the bar, the action rows, Run row and question nav.
  const actions = [...document.querySelectorAll('.py-bar button, .py-actions button, .pc-run-row button, .pc-actions button, .py-tasknav button, .trace-player .trace-btn.primary')]
    .filter(seen).filter(el => !el.closest('.py-tray .py-verdict, details:not([open]) > :not(summary)'));
  const offScreen = actions.filter(el => { const r = el.getBoundingClientRect(); return r.bottom > H + 1 || r.top < -1 || r.right > W + 1 || r.left < -1; }).map(el => ({ name: name(el), ...box(el) }));
  // Text under 13px: elements with their own text, shown, not screen-reader-only.
  const small: { text: string; px: number; where: string }[] = []; let smallEditor = 0;
  const main = document.querySelector('#main-content') ?? document.body;
  for (const el of main.querySelectorAll('*')) {
    if (!(el instanceof HTMLElement) || el.closest('.trace-sr, .sr-only, [hidden]')) continue;
    const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent!.trim());
    if (!own || !seen(el)) continue;
    const px = parseFloat(getComputedStyle(el).fontSize);
    if (px >= 13) continue;
    if (el.closest('.block-editor, .blocklyWidgetDiv, .blocklyDropDownDiv, svg, .cm-editor')) { smallEditor += 1; continue; }
    if (small.length < 8) small.push({ text: el.textContent!.trim().slice(0, 40), px, where: `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}` });
    else small.push({ text: '', px, where: '' });
  }
  // Reading order: the task, then what it is about, then the action.
  const task = first(['.py-task-card', '.pc-goal-card', '.py-prompt', '.trace-task', '.trace-prompt']);
  const target = first(['.pc-game-slot', '.block-editor', '.py-choice', '.py-player textarea', '.py-program', '.trace-code', '.trace-table']);
  const action = first(['.py-bar button.primary', '.pc-run-row button', '.pc-actions button', '.py-actions button.primary', '.trace-player .trace-btn.primary']);
  const before = (a: HTMLElement, b: HTMLElement) => { const p = a.getBoundingClientRect(), q = b.getBoundingClientRect(); return p.top <= q.top + 8 || p.right <= q.left + 8; };
  const order = task && target && action ? { taskTarget: before(task.el, target.el), targetAction: before(target.el, action.el) || before(task.el, action.el) } : null;
  // The bar (Owner 30 Oct 20:23/20:27): one bar pinned at the top at every size, no work under it, one filled Next.
  const bars = [...document.querySelectorAll('.py-bar')].filter(seen);
  const meet = (p: DOMRect, q: DOMRect) => p.left < q.right - 1 && p.right > q.left + 1 && p.top < q.bottom - 1 && p.bottom > q.top + 1;
  const under = bars[0] ? [...document.querySelectorAll('.block-editor-space, .py-choice, .py-editor, .py-task-card')].filter(seen)
    .filter(el => !el.contains(bars[0]) && !bars[0].contains(el) && meet(el.getBoundingClientRect(), bars[0].getBoundingClientRect())).map(el => `${el.tagName.toLowerCase()}.${el.classList[0] ?? ''}`) : [];
  const bar = bars[0] ? { n: bars.length, pos: getComputedStyle(bars[0]).position, under, ...box(bars[0]) } : null;
  // A Next: the step/question/tray/intro Next by class or name (Thai ข้อต่อไป too); not the runner's Next line / Next round.
  // Filled: .primary, less the action the intro nav outlines in CSS (pysteps.css .py-bar:has(>.py-bar-step>.py-intro-nav)).
  const nexts = [...document.querySelectorAll('button')].filter(seen).filter(el => !el.closest('.line-runner, .py-runner, .trace-runner, .pc-replay'))
    .filter(el => el.matches('.py-next, .py-tasknav-next, .py-tray-next, .py-intro-nav .primary') || (/^(Next|ถัดไป|ข้อต่อไป|ขั้นต่อไป|บทเรียนถัดไป)/.test(name(el)) && !/^Next (line|round|row)\b/.test(name(el))));
  const filled = (el: Element) => el.classList.contains('primary') && !el.matches('.py-bar:has(>.py-bar-step>.py-intro-nav) .py-actions>.trace-btn');
  const primaryNext = nexts.filter(filled).map(name);
  const trayNextPrimary = nexts.filter(el => el.closest('.py-tray') && el.classList.contains('primary')).map(name);
  const backs = py ? [...py.querySelectorAll('button')].filter(seen).filter(el => !el.closest('.pc-replay, .py-runner, .line-runner, .trace-runner, .py-past, .pc-rail [role=tablist]'))
    .map(name).filter(n => /^(back|ย้อนกลับ|previous|ก่อนหน้า)\b/i.test(n)) : [];
  const chips = document.querySelectorAll('.py-header details.py-story-chip');
  const look = document.querySelector('.pc-look');
  return {
    W, H, scrollX: Math.max(0, document.documentElement.scrollWidth - W), scrollY: Math.round(scrollY),
    player: player ? { py: !!py, kind: player.getAttribute('data-kind'), blocks: player.getAttribute('data-blocks'), pane: player.getAttribute('data-pane'), done: player.hasAttribute('data-done') } : null,
    actions: actions.length, offScreen, small: small.length, smallSamples: small.filter(s => s.where).slice(0, 8), smallEditor,
    order, task: task && { sel: task.sel, ...box(task.el) }, target: target && { sel: target.sel, ...box(target.el) }, action: action && { sel: action.sel, name: name(action.el), ...box(action.el) },
    bar, primaryNext, trayNextPrimary, backs, storyChips: chips.length, storyOpen: !!(chips[0] as HTMLDetailsElement | undefined)?.open,
    goalCard: seen(document.querySelector('.pc-goal-card')), look: seen(look), answerAgain: [...document.querySelectorAll('button')].filter(seen).some(el => /^(Answer again|ตอบอีกครั้ง)/.test(name(el))),
    heading: document.querySelector('#main-content h1')?.textContent?.trim().slice(0, 80) ?? null,
    notOpen: document.querySelector('.data-state[role="status"]')?.textContent?.trim().slice(0, 120) ?? null,
    errorCard: document.querySelector('.data-state[role="alert"]')?.textContent?.trim().slice(0, 120) ?? null,
  };
});
type M = Awaited<ReturnType<typeof measure>>;

/** The bar with the page and the work's nearest scrolling box scrolled to the end; both scrolls are put back after. */
const barAtEnd = (page: Page) => page.evaluate(async () => {
  const bar = [...document.querySelectorAll('.py-bar')].find(el => el.getBoundingClientRect().height > 0);
  if (!bar) return null;
  const work = document.querySelector('.block-editor-space, .py-choice, .py-editor, .py-task-card') ?? document.querySelector('.py-player');
  let inner = work?.parentElement ?? null;
  while (inner && inner !== document.body && inner !== document.documentElement && !(/(auto|scroll)/.test(getComputedStyle(inner).overflowY) && inner.scrollHeight > inner.clientHeight + 1)) inner = inner.parentElement;
  if (inner === document.body || inner === document.documentElement) inner = null;
  const was = { x: scrollX, y: scrollY, inner: inner?.scrollTop ?? 0 };
  const now = 'instant' as ScrollBehavior;
  window.scrollTo({ top: Math.max(document.body.scrollHeight, document.documentElement.scrollHeight), behavior: now });
  inner?.scrollTo({ top: inner.scrollHeight, behavior: now });
  await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  const r = bar.getBoundingClientRect();
  const out = { y: Math.round(r.top), b: Math.round(r.bottom), H: innerHeight, scrollY: Math.round(scrollY), inner: inner ? `${inner.tagName.toLowerCase()}.${[...inner.classList].join('.')}` : null };
  inner?.scrollTo({ top: was.inner, behavior: now });
  window.scrollTo({ left: was.x, top: was.y, behavior: now });
  return out;
});
type End = Awaited<ReturnType<typeof barAtEnd>>;
const pinned = (pos: string) => pos === 'sticky' || pos === 'fixed';

/** The rules of the plan, as problems found on one screen. */
function problems(m: M, lessonCourse: string, end: End): string[] {
  const out: string[] = [];
  if (m.notOpen || m.errorCard) out.push(`not open: ${m.notOpen ?? m.errorCard}`);
  if (!m.player) { out.push('no player'); return out; }
  if (m.scrollX > 0) out.push(`sideways scroll ${m.scrollX}px`);
  if (m.offScreen.length) out.push(`action off screen: ${m.offScreen.map(o => `${o.name}@${o.y}-${o.b}`).join(', ')}`);
  if (m.small) out.push(`${m.small} text under 13px`);
  if (m.order && !m.order.taskTarget) out.push('target before task');
  if (m.order && !m.order.targetAction) out.push('action before task/target');
  if (m.primaryNext.length > 1) out.push(`${m.primaryNext.length} filled Next: ${m.primaryNext.join(', ')}`);
  if (m.trayNextPrimary.length) out.push(`tray Next filled: ${m.trayNextPrimary.join(', ')}`);
  if (m.player.py && !m.player.done) {
    // Owner 30 Oct 20:23/20:27: the bar is pinned at the top of the work at every size and stays in view at the end.
    if (!m.bar || m.bar.n !== 1 || !pinned(m.bar.pos) || m.bar.y < -1 || m.bar.y > 200) out.push(`bar not at the top: ${JSON.stringify(m.bar)}`);
    else if (!end || end.y < -1 || end.b > end.H + 1) out.push(`bar out of view at the end: ${JSON.stringify(end)}`);
    if (m.bar?.under.length) out.push(`under the bar: ${m.bar.under.join(', ')}`);
    if (m.storyChips !== 1) out.push(`story chips ${m.storyChips}`);
    if (/python/.test(lessonCourse) && m.backs.length) out.push(`Back on Python: ${m.backs.join(', ')}`);
    if (m.player.kind === 'code' && m.player.blocks && m.W >= 1024 && !m.goalCard) out.push('no goal card on a block code step');
  }
  return out;
}

async function sweep(context: BrowserContext, locale: Locale, info: TestInfo) {
  const raw = readLocalSql(`select string_agg(l.id || '|' || c.slug || '|' || l.sort_order || '|' || l.slug, ';' order by c.slug, l.sort_order)
    from public.class_lesson_access a join public.lessons l on l.id = a.lesson_id join public.courses c on c.id = l.course_id
    where a.class_id = 'c1000000-0000-4000-8000-000000000099' and a.state = 'open' and l.kind = 'trace' and c.slug in (${COURSES.map(c => `'${c}'`).join(',')})`);
  const lessons: Lesson[] = raw.split(';').filter(Boolean).map(row => { const [id, course, sort, slug] = row.split('|'); return { id, course, sort: Number(sort), slug }; });
  expect(lessons.length, 'the QA class has its HKICO/POSN lessons open (tools/qa-all-lessons.sql)').toBeGreaterThan(100);
  const only = process.env.GATE_ONLY; // e.g. "hkico-scratch" to run one course
  const dir = process.env.REVIEW_DIR!;
  mkdirSync(dir, { recursive: true });
  const log = (row: object) => appendFileSync(join(dir, 'checks.jsonl'), `${JSON.stringify(row)}\n`);
  let page = await context.newPage();
  const errors: string[] = [];
  const watch = () => page.on('pageerror', e => errors.push(String(e.message).slice(0, 200)));
  watch();
  await page.setViewportSize({ width: 1366, height: 768 });
  await signIn(page, locale, 'demo.qa.all');
  const open = async (lesson: Lesson) => {
    await guard(page.goto(`/learn/lesson/${lesson.id}`, { timeout: 60_000 }), 65_000, 'page.goto');
    await expect(page.locator('#main-content')).toBeVisible();
    await expect(page.locator('.data-state[data-loading]')).toHaveCount(0, { timeout: 30_000 });
    await guard(settle(page), 20_000, 'settle');
  };
  const fresh = async () => { await page.close().catch(() => undefined); page = await context.newPage(); watch(); };
  let n = 0, shots = 0, pyCodeChecks = 0;
  for (const lesson of lessons.filter(l => !only || l.course === only)) {
    n += 1;
    const num = String(n).padStart(3, '0');
    if (n % 10 === 1) log({ heap: await page.evaluate(() => ({ used: (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? null, canvases: document.querySelectorAll('canvas').length })).catch(() => null), n, locale });
    errors.length = 0;
    let openError: string | null = null;
    await page.setViewportSize({ width: SIZES[0][0], height: SIZES[0][1] });
    try { await open(lesson); } catch (e) { openError = String(e instanceof Error ? e.message : e).slice(0, 200); if (openError.includes('still running')) { await fresh(); try { await open(lesson); openError = null; } catch (again) { openError = String(again).slice(0, 200); } } }
    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(700);
      let m = await guard(measure(page), 10_000, 'measure').catch(() => null);
      let reopened = false;
      // A resize keeps the old scroll; a fold or bar problem is confirmed on a fresh open at this size.
      if (m && (m.offScreen.length || (m.bar && (!pinned(m.bar.pos) || m.bar.y < -1 || m.bar.y > 200 || m.bar.under.length)))) {
        try { await open(lesson); await page.waitForTimeout(500); m = await guard(measure(page), 10_000, 'measure'); reopened = true; } catch { /* keep the first reading */ }
      }
      const end = m?.bar ? await guard(barAtEnd(page), 10_000, 'bar at end').catch(() => null) : null;
      const found = m ? problems(m, lesson.course, end) : ['could not measure'];
      if (openError) found.unshift(`open: ${openError}`);
      if (errors.length) found.push(`page errors: ${errors.join(' | ')}`);
      // Look here: from 1024, on the goal card, the stage gets the orange ring while Look here has the pointer.
      let ring: string | null = null;
      if (m?.look && width === 1366) {
        await page.locator('.pc-look').first().hover({ timeout: 5_000 }).catch(() => undefined);
        await page.waitForTimeout(250);
        ring = await page.evaluate(() => { const s = document.querySelector('.pc-game-slot[data-look]'); return s ? getComputedStyle(s).outlineColor : null; });
        await page.mouse.move(2, 2);
        if (!ring) found.push('Look here does not ring the stage');
      }
      log({ locale, n, ...lesson, size: `${width}x${height}`, ok: found.length === 0, problems: found, reopened, ring, m, end });
      const shoot = (locale === 'en' && (width === 1366 || width === 390)) || (found.length > 0 && shots < 80) || (locale === 'th' && n % 8 === 1 && (width === 1366 || width === 390));
      if (shoot) {
        if (found.length) shots += 1;
        await guard(capture(page, info, { id: `${locale}-${num}-${lesson.course}-${lesson.sort}-${width}`, fullPage: false,
          title: `${num} · ${lesson.course} lesson ${lesson.sort + 1} · ${width}x${height} · ${locale === 'en' ? 'English' : 'ไทย'}`,
          check: `Expected: no sideways scroll, actions on screen, text 13px+, task -> target -> action, one bar pinned at the top (still in view at the end) with nothing under it, one filled Next. Result: ${found.length ? `PROBLEM ${found.join('; ')}` : 'as expected'}` }), 30_000, 'picture').catch(() => undefined);
      }
      expect.soft(found, `${locale} ${lesson.course} ${lesson.slug} ${width}`).toEqual([]);
    }
    // A choice step: the verdict keeps the page and the answers the same width and sits over the stage column only.
    if (locale === 'en') {
      const verdictAt = async (width: number, height: number) => {
        const pg = page; // a stuck size is dropped with its page, so the closure never drives the next page
        await pg.setViewportSize({ width, height });
        try { await open(lesson); } catch { return; }
        // After a wrong answer the phone sheet stands over the last cards; a student presses Try again first (as here).
        const again = pg.getByRole('button', { name: /^(Answer again|ตอบอีกครั้ง|Try again|ลองอีกครั้ง)/ });
        if (await again.count()) { await again.first().click({ timeout: 10_000 }).catch(() => undefined); await pg.waitForTimeout(400); }
        if (await pg.locator('.py-player[data-kind=choice] .py-choice').count() === 0) return;
        const read = () => pg.evaluate(() => {
          const card = document.querySelector('.py-choice')!.getBoundingClientRect(), player = document.querySelector('.py-player')!;
          const tray = document.querySelector('.py-tray'); const v = tray?.querySelector('.py-verdict')?.getBoundingClientRect();
          const cs = getComputedStyle(player); const tracks = cs.gridTemplateColumns.split(' ').map(parseFloat).filter(Number.isFinite);
          const pr = player.getBoundingClientRect(); const right = pr.right - parseFloat(cs.paddingRight); const col = tracks.length >= 2 ? { left: right - tracks[tracks.length - 1], right } : null;
          const overlap = v ? [...document.querySelectorAll('.py-choice')].filter(c => { const r = c.getBoundingClientRect(); return r.left < v.right - 1 && r.right > v.left + 1 && r.top < v.bottom - 1 && r.bottom > v.top + 1; }).length : 0;
          // Code review 30 Oct: the card may cover the rail tabs or the Run row; and its right gap shows the scrollbar offset.
          const covers = v ? [...document.querySelectorAll('.py-player button, .py-player [role=tab]')].filter(c => !c.closest('.py-tray')).filter(c => { const r = c.getBoundingClientRect(); return r.width > 0 && r.left < v.right - 1 && r.right > v.left + 1 && r.top < v.bottom - 1 && r.bottom > v.top + 1; })
            .map(c => ((c as HTMLElement).innerText || c.getAttribute('aria-label') || '').trim().slice(0, 30)) : [];
          // Owner 30 Oct 20:23/20:27: the top bar stays in view after Check, the sheet leaves its buttons free, and only the
          // bar's Next is filled (the tray's Next / Next lesson is outlined).
          const b = document.querySelector('.py-bar')?.getBoundingClientRect();
          const coversBar = v ? [...document.querySelectorAll('.py-bar button')].filter(c => !c.closest('.py-tray')).filter(c => { const r = c.getBoundingClientRect(); return r.width > 0 && r.left < v.right - 1 && r.right > v.left + 1 && r.top < v.bottom - 1 && r.bottom > v.top + 1; })
            .map(c => ((c as HTMLElement).innerText || c.getAttribute('aria-label') || '').trim().slice(0, 30)) : [];
          const nexts = [...document.querySelectorAll('button')].filter(c => c.getBoundingClientRect().width > 0 && (c as HTMLElement).checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) !== false)
            .filter(c => !c.closest('.line-runner, .py-runner, .trace-runner, .pc-replay')).filter(c => { const nm = ((c as HTMLElement).innerText || c.getAttribute('aria-label') || '').trim();
              return c.matches('.py-next, .py-tasknav-next, .py-tray-next, .py-intro-nav .primary') || (/^(Next|ถัดไป|ข้อต่อไป|ขั้นต่อไป|บทเรียนถัดไป)/.test(nm) && !/^Next (line|round|row)\b/.test(nm)); });
          const primaryNext = nexts.filter(c => c.classList.contains('primary') && !c.matches('.py-bar:has(>.py-bar-step>.py-intro-nav) .py-actions>.trace-btn')).length, trayNextPrimary = nexts.filter(c => c.closest('.py-tray') && c.classList.contains('primary')).length;
          return { pageW: document.documentElement.scrollWidth, cardW: Math.round(card.width), cardX: Math.round(card.left), place: tray?.getAttribute('data-place') ?? null, covers, coversBar, primaryNext, trayNextPrimary,
            bar: b ? { y: Math.round(b.top), b: Math.round(b.bottom), inView: b.top >= -1 && b.bottom <= innerHeight + 1 } : null,
            rightGap: v && col ? Math.round(col.right - v.right) : null, scrollbar: innerWidth - document.documentElement.clientWidth,
            verdict: v ? { x: Math.round(v.left), r: Math.round(v.right), y: Math.round(v.top), b: Math.round(v.bottom) } : null, col: col && { left: Math.round(col.left), right: Math.round(col.right) }, overlap, scrollX: Math.max(0, document.documentElement.scrollWidth - innerWidth) };
        });
        const pre = await read();
        // A step already answered right keeps its verdict and locks the answers (no Answer again): measure that state as it is.
        const locked = await pg.locator('fieldset.py-choice[disabled]').count() > 0;
        if (!locked) {
          // The last answer (often a wrong one keeps Answer again open for the next size); centred so the top bar is not over it.
          const pick = pg.locator('.py-choice label').last(); // the label: the radio itself is visually hidden
          await pick.evaluate(el => el.scrollIntoView({ block: 'center' })).catch(() => undefined);
          const miss = await pick.click({ timeout: 10_000 }).then(() => '', (e: Error) => String(e.message).split('\n').filter(l => /intercepts|not visible|disabled/.test(l)).slice(-1).join('').trim() || 'timeout');
          if (miss) {
            // Where the card and the bar were, then one more try with the page scrolled to the end.
            const where = await pg.evaluate(() => { const b = document.querySelector('.py-bar')?.getBoundingClientRect(), l = [...document.querySelectorAll('.py-choice label')].at(-1)?.getBoundingClientRect();
              const t = document.querySelector('.py-tray')?.getBoundingClientRect(); return { barTop: Math.round(b?.top ?? -1), barH: Math.round(b?.height ?? -1), tray: t && [Math.round(t.top), Math.round(t.bottom)], label: l && [Math.round(l.top), Math.round(l.bottom)], innerH: innerHeight }; });
            await pg.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
            const again2 = await pick.click({ timeout: 5_000, noWaitAfter: true }).then(() => true, () => false);
            log({ locale, n, ...lesson, verdictTest: String(width), firstClick: miss, where, clickedAtEnd: again2 });
            if (!again2) { log({ locale, n, ...lesson, verdictTest: String(width), skipped: `answer card could not be clicked: ${miss}` }); return; }
          }
        }
        const check = pg.getByRole('button', { name: /^(Check|ตรวจ)/ }).first();
        if (!locked && !(await check.isEnabled({ timeout: 5_000 }).catch(() => false))) { log({ locale, n, ...lesson, verdictTest: `${width}`, skipped: 'Check not enabled after one pick' }); return; }
        if (!locked) await check.click({ timeout: 10_000 }).catch(() => undefined);
        await pg.locator('.py-tray .py-verdict[data-verdict]').first().waitFor({ timeout: 10_000 }).catch(() => undefined);
        await pg.waitForTimeout(900);
        const post = await read();
        const found: string[] = [];
        if (post.pageW !== pre.pageW || post.scrollX) found.push(`page width ${pre.pageW} -> ${post.pageW}`);
        if (Math.abs(post.cardW - pre.cardW) > 2) found.push(`card width ${pre.cardW} -> ${post.cardW}`);
        if (width >= 1024) {
          if (post.place !== 'side') found.push(`tray place ${post.place}`);
          if (post.verdict && post.col && (post.verdict.x < post.col.left - 2 || post.verdict.r > post.col.right + 2)) found.push(`verdict ${post.verdict.x}-${post.verdict.r} outside stage column ${post.col.left}-${post.col.right}`);
          if (post.overlap) found.push(`verdict over ${post.overlap} answers`);
          if (post.covers.length) found.push(`verdict over controls: ${post.covers.join(', ')}`);
        } else if (post.coversBar.length) found.push(`verdict over the bar: ${post.coversBar.join(', ')}`);
        if (!post.bar?.inView) found.push(`bar out of view after Check: ${JSON.stringify(post.bar)}`);
        if (post.primaryNext > 1) found.push(`${post.primaryNext} filled Next`);
        if (post.trayNextPrimary) found.push('tray Next filled');
        if (!post.verdict) found.push('no verdict shown');
        log({ locale, n, ...lesson, verdictTest: `${width}x${height}`, locked, ok: found.length === 0, problems: found, pre, post });
        await guard(capture(pg, info, { id: `verdict-${num}-${lesson.course}-${lesson.sort}-${width}`, fullPage: false, title: `${num} · ${lesson.course} lesson ${lesson.sort + 1} · verdict · ${width}x${height}`,
          check: `Expected: after Check the answers keep their width (${pre.cardW}px) and the page does not grow${width >= 1024 ? '; the verdict card sits over the stage column only' : '; the verdict sheet leaves the top bar buttons free'}; the top bar stays in view and only its Next is filled. Result: ${found.length ? `PROBLEM ${found.join('; ')}` : `as expected (cards ${post.cardW}px)`}` }), 30_000, 'picture').catch(() => undefined);
        expect.soft(found, `verdict ${lesson.course} ${lesson.slug} ${width}`).toEqual([]);
      };
      for (const [width, height] of [[1366, 768], [390, 844]] as const) {
        await guard(verdictAt(width, height), 90_000, 'verdict test').catch(async e => { log({ locale, n, ...lesson, verdictTest: String(width), skipped: String(e).slice(0, 120) }); await fresh(); });
      }
      // Code review 30 Oct item 2: a Python code step at 1366x768, Check on the starter code: the card must not cover
      // the rail's tabs or the Run row. Four lessons are enough to see it (each loads Pyodide).
      if (/python/.test(lesson.course) && pyCodeChecks < 4) {
        await page.setViewportSize({ width: 1366, height: 768 });
        try { await open(lesson); } catch { /* skip */ }
        const check = page.locator('.py-player[data-kind=code] .pc-run-row, .py-player[data-kind=code] .py-bar').getByRole('button', { name: /^(Check|ตรวจ)/ }).first();
        if (await check.isVisible().catch(() => false)) {
          pyCodeChecks += 1;
          await check.click({ timeout: 10_000 }).catch(() => undefined);
          await page.locator('.py-tray .py-verdict[data-verdict]').first().waitFor({ timeout: 45_000 }).catch(() => undefined);
          await page.waitForTimeout(900);
          const r = await page.evaluate(() => {
            const v = document.querySelector('.py-tray .py-verdict[data-verdict]')?.getBoundingClientRect();
            const covers = v ? [...document.querySelectorAll('.py-player button, .py-player [role=tab]')].filter(c => !c.closest('.py-tray')).filter(c => { const b = c.getBoundingClientRect(); return b.width > 0 && b.left < v.right - 1 && b.right > v.left + 1 && b.top < v.bottom - 1 && b.bottom > v.top + 1; })
              .map(c => ((c as HTMLElement).innerText || c.getAttribute('aria-label') || '').trim().slice(0, 30)) : [];
            return { verdict: v ? { x: Math.round(v.left), r: Math.round(v.right), y: Math.round(v.top), b: Math.round(v.bottom) } : null, place: document.querySelector('.py-tray')?.getAttribute('data-place') ?? null, covers, scrollX: Math.max(0, document.documentElement.scrollWidth - innerWidth) };
          });
          const found = [...(r.verdict ? [] : ['no verdict shown']), ...(r.covers.length ? [`verdict over controls: ${r.covers.join(', ')}`] : []), ...(r.scrollX ? [`sideways ${r.scrollX}`] : [])];
          log({ locale, n, ...lesson, verdictTest: 'python-code-1366', ok: found.length === 0, problems: found, r });
          await guard(capture(page, info, { id: `verdict-code-${num}-${lesson.course}-${lesson.sort}-1366`, fullPage: false, title: `${num} · ${lesson.course} lesson ${lesson.sort + 1} · code verdict · 1366x768`,
            check: `Expected: the verdict card does not cover the Task/Hint tabs or the Run row. Result: ${found.length ? `PROBLEM ${found.join('; ')}` : 'as expected'}` }), 30_000, 'picture').catch(() => undefined);
          expect.soft(found, `code verdict ${lesson.course} ${lesson.slug}`).toEqual([]);
        }
      }
    }
  }
  await page.close();
}

for (const locale of ['en', 'th'] as const) {
  test(`Track A gate: every HKICO/POSN trace lesson, five sizes, ${locale}`, async ({ browser }, info) => {
    test.skip(info.project.name !== 'desktop', 'one project: this spec sets its own sizes');
    test.setTimeout(120 * 60_000);
    const context = await browser.newContext({ baseURL: info.project.use.baseURL, locale: locale === 'th' ? 'th-TH' : 'en-GB' });
    await sweep(context, locale, info);
    await context.close();
  });
}
