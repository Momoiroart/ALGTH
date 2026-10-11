import { openSignIn } from '../support/sign-in';
import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { test, expect, type Locator, type Page } from '@playwright/test';
import { authEn } from '../../apps/web/src/i18n/auth.en';
import { authTh } from '../../apps/web/src/i18n/auth.th';
import { contrast, themeColors } from '../../apps/web/src/features/shell/themeColors';
import { playgroundCopy } from '../../courses/luau/src/copy';
import { freshLearner } from '../support/learner';
import { runLocalSql, seedPassword } from '../support/local-db';
import { capture } from './support';

// Owner review pack for Claude's focus P3s (claude/focus-p3s, Relief's 3 Oct 13:38 P3s 4-5 and 16:54 P3s 3-5 and 9): the
// Luau player's symbol strip, pressed World-pane part and Run button show the theme's whole ring, not covered by the
// next key or part; the Run button and the revealed answer take the theme; the skip link is readable in every theme; a
// pressed colour swatch shows its focus ring 8px out, clear of its selection shadow, and the swatch before it keeps its
// ring over that shadow; the Home ticker's Pause button keeps its whole ring; and a new page opens at its top (Home after
// signing in, the Me page after a link) while Back keeps Home's scroll (16:54 P3 6, claude/focus-p3s-2); and on the phone
// each symbol key Tab reaches comes into the strip whole, with its ring, the page still, while a tap on a key the strip
// shows in part still types it (17:37 P3, claude/luau-strip-scroll). From platform/ (PowerShell):
//   $env:REVIEW_TOPIC = 'focus-p3s'; pnpm review focus-p3s.review.ts
// Then, from a clean checkout of the deck commit: node scripts/review/verify-focus-p3s-deck.mjs --pack <pack>
// --source <reviewed commit> [--merged-with <master>] [--capture "<run summary>"] [--typecheck-exit <code>].
// Run in a DB window only: real local sign-in as a fresh synthetic learner (slots 344-349) whose theme is set in its own
// profile row; the learner, its class and anything it saves (the hints it opens) are removed after the test.
const topic = 'focus-p3s';
type Theme = { color: string; mode: 'light' | 'dark' };
const SCOPE = 'Evidence scope: real local sign-in as a fresh synthetic learner, its theme set in its own profile row; the learner, its class and its saves are removed after the test. Each ring is measured at eight points around it, at the middle and the outer edge of the ring band: the colour under it (the topmost background there, every stop of a gradient counting), and anything painted over it (a later box with a fill there, or a later sibling\'s shadow). "Not clipped" means no ancestor that clips its content cuts the ring box.';
const THEMES = [
  { key: 'purple-dark', name: 'purple (the default), dark', theme: { color: '#663bc4', mode: 'dark' } },
  { key: 'ocean-dark', name: 'ocean, dark', theme: { color: '#126b83', mode: 'dark' } },
  { key: 'forest-light', name: 'forest, light', theme: { color: '#327451', mode: 'light' } },
] as const satisfies readonly { key: string; name: string; theme: Theme }[];
type Control = 'signin' | 'skip' | 'ticker' | 'back' | 'swatch' | 'neighbour' | 'strip' | 'eighth' | 'part' | 'run' | 'answer';
const NAMES: Record<Control, string> = {
  signin: 'Home, right after signing in from a sign-in page scrolled to its foot', back: 'Home after Back from the Me page',
  skip: 'the skip link (the first Tab)', ticker: 'the Home ticker\'s Pause button', swatch: 'the pressed colour swatch on the Me page',
  neighbour: 'the swatch just before the pressed one', strip: 'a key in the Luau symbol strip, with a key after it', eighth: 'the eighth symbol key, reached with Tab along the strip',
  part: 'the pressed part in the Luau World pane, with a part under it', run: 'the Luau Run code button', answer: 'the Luau answer, revealed after both hints',
};
/** Every control is measured in every theme; these are pictured. */
const PICTURED: Record<(typeof THEMES)[number]['key'], Control[]> = {
  'purple-dark': ['signin', 'skip', 'ticker', 'back', 'swatch', 'neighbour', 'strip', 'eighth', 'part', 'run', 'answer'], 'ocean-dark': ['strip', 'part', 'run'], 'forest-light': ['swatch', 'strip', 'run'],
};
const luauLesson = 'f1100000-0000-4000-8000-000000000001';
const devices = ['desktop', 'tablet', 'phone'];
const rgb = (hex: string) => `rgb(${[1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16)).join(', ')})`;
const hex = (color: string) => `#${(color.match(/[\d.]+/g) ?? []).slice(0, 3).map(part => Math.round(Number(part)).toString(16).padStart(2, '0')).join('')}`;
const ratio = (a: string, b: string) => Math.round(contrast(hex(a), hex(b)) * 100) / 100;

function evidence(record: object) {
  const dir = process.env.REVIEW_DIR;
  if (!dir) throw new Error('Run review packs with: pnpm review');
  mkdirSync(dir, { recursive: true });
  appendFileSync(join(dir, 'focus-checks.jsonl'), `${JSON.stringify(record)}\n`);
}
const shownTheme = (page: Page) => page.evaluate(() => ({ mode: document.documentElement.dataset.theme ?? null, primary: document.documentElement.style.getPropertyValue('--color-primary').trim() || null }));
/** Tab from the top of the page until the control has the focus (a keyboard focus, so :focus-visible applies). */
async function tabTo(page: Page, control: Locator) {
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  for (let k = 0; k < 120 && !(await control.evaluate(element => element === document.activeElement)); k++) await page.keyboard.press('Tab');
  await expect(control).toBeFocused();
}
/**
 * The focused control's ring, measured at eight points around it, each at the middle and at the outer edge of the ring
 * band: what lies under it (the topmost opaque background there, with any see-through fills above it mixed in, and every
 * stop of a gradient); what is painted over it (a box painted later than the control, by position, z-index and then
 * document order, with a fill at that point, or a later sibling's box-shadow reaching it); whether an ancestor that clips
 * its content cuts the ring box; and the control's own text and fill.
 */
const facts = (control: Locator) => control.evaluate((element: HTMLElement) => {
  const style = getComputedStyle(element);
  const colours = (value: string) => [...value.matchAll(/rgba?\(([^)]+)\)/g)].map(match => match[1].split(/[\s,/]+/).filter(Boolean).map(Number));
  const name = (node: Element) => `${node.tagName.toLowerCase()}${typeof node.className === 'string' && node.className ? `.${node.className.split(' ')[0]}` : ''}`;
  const width = parseFloat(style.outlineWidth) || 0, out = (parseFloat(style.outlineOffset) || 0) + width;
  const box = element.getBoundingClientRect();
  const around = (d: number): [number, number][] => [
    ...[0.25, 0.5, 0.75].flatMap(at => [[box.left + box.width * at, box.top - d], [box.left + box.width * at, box.bottom + d]] as [number, number][]),
    [box.left - d, box.top + box.height / 2], [box.right + d, box.top + box.height / 2],
  ];
  const points = [...around(out - width / 2), ...around(out - 0.5)].filter(([x, y]) => x >= 0 && y >= 0 && x < innerWidth && y < innerHeight);
  const chain = (node: Element) => { const list: Element[] = []; for (let at: Element | null = node; at; at = at.parentElement) list.push(at); return list; };
  const mine = chain(element);
  const layered = (node: Element) => { const css = getComputedStyle(node); return css.position !== 'static' || Number(css.opacity) < 1 || css.transform !== 'none' || css.filter !== 'none' || (css.maskImage || 'none') !== 'none'; };
  const z = (node: Element) => { const value = getComputedStyle(node).zIndex; return value === 'auto' ? 0 : Number(value); };
  /** Whether `other`'s branch paints after the control's, under their nearest common ancestor. */
  const paintsLater = (other: Element) => {
    const theirs = chain(other); const common = theirs.find(node => mine.includes(node));
    if (!common) return null;
    const a = mine[mine.indexOf(common) - 1], b = theirs[theirs.indexOf(common) - 1];
    if (!a || !b) return null;
    const later = layered(a) !== layered(b) ? layered(b) : layered(a) && z(a) !== z(b) ? z(b) > z(a) : !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    return later ? { branch: b, path: theirs.slice(0, theirs.indexOf(common)) } : null;
  };
  const filled = (node: Element) => { const css = getComputedStyle(node); const fill = colours(css.backgroundColor)[0]; return css.backgroundImage.includes('gradient') || !!(fill && (fill.length < 4 || fill[3] > 0)); };
  const behind = new Set<string>(); const sources = new Set<string>(); const coveredBy = new Set<string>();
  for (const [x, y] of points) {
    const stack = document.elementsFromPoint(x, y).filter(node => node !== element && !element.contains(node));
    // Over the ring: the topmost box there, if it is painted after the control and has a fill there.
    const top = stack[0];
    if (top && !mine.includes(top)) { const later = paintsLater(top); if (later && later.path.some(filled)) coveredBy.add(name(later.branch)); }
    // Under the ring: the topmost opaque background there.
    const above: number[][] = []; let found = false;
    for (const node of stack) {
      const css = getComputedStyle(node);
      const stops = css.backgroundImage.includes('gradient') ? colours(css.backgroundImage).filter(parts => parts.length < 4 || parts[3] > 0) : [];
      const fill = colours(css.backgroundColor)[0];
      const base = stops.length ? stops : fill && (fill.length < 4 || fill[3] >= 1) ? [fill] : null;
      if (!base) { if (fill && fill.length === 4 && fill[3] > 0) above.push(fill); continue; }
      for (const stop of base) {
        let [r, g, b] = stop;
        for (const layer of [...above].reverse()) { const a = layer[3]; r = layer[0] * a + r * (1 - a); g = layer[1] * a + g * (1 - a); b = layer[2] * a + b * (1 - a); }
        behind.add(`rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`);
      }
      sources.add(`${name(node)}${stops.length ? ' gradient' : ''}`);
      found = true;
      break;
    }
    if (!found) { behind.add('rgb(255, 255, 255)'); sources.add('canvas'); }
  }
  // A later sibling's box-shadow (not hit by elementsFromPoint): its reach around its box, round if the box is round.
  for (const sibling of [...(element.parentElement?.children ?? [])]) {
    if (sibling === element || !paintsLater(sibling)) continue;
    const reach = Math.max(0, ...[...getComputedStyle(sibling).boxShadow.matchAll(/(-?[\d.]+)px (-?[\d.]+)px ([\d.]+)px (-?[\d.]+)px/g)].map(m => Math.abs(Number(m[1])) + Math.abs(Number(m[2])) + Number(m[3]) + Number(m[4])));
    if (!reach) continue;
    const rect = sibling.getBoundingClientRect(); const round = parseFloat(getComputedStyle(sibling).borderTopLeftRadius) >= rect.width / 2 - 0.5;
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    const inside = ([x, y]: [number, number]) => round ? Math.hypot(x - cx, y - cy) <= rect.width / 2 + reach
      : x >= rect.left - reach && x <= rect.right + reach && y >= rect.top - reach && y <= rect.bottom + reach;
    if (points.some(inside)) coveredBy.add(`${name(sibling)} (its shadow)`);
  }
  const ring = { left: box.left - out, top: box.top - out, right: box.right + out, bottom: box.bottom + out };
  const cuts = (rect: { left: number; top: number; right: number; bottom: number }) => ring.left < rect.left - 0.5 || ring.top < rect.top - 0.5 || ring.right > rect.right + 0.5 || ring.bottom > rect.bottom + 0.5;
  const clippedBy: string[] = [];
  if (style.position === 'fixed') { if (cuts({ left: 0, top: 0, right: innerWidth, bottom: innerHeight })) clippedBy.push('the window'); }
  else for (let node = element.parentElement; node && node !== document.body; node = node.parentElement) {
    const css = getComputedStyle(node);
    if (css.overflowX === 'visible' && css.overflowY === 'visible') continue;
    if (cuts(node.getBoundingClientRect())) clippedBy.push(name(node));
  }
  return { focusVisible: element.matches(':focus-visible'), ring: style.outlineColor, width: style.outlineWidth, style: style.outlineStyle, offset: style.outlineOffset,
    behind: [...behind], source: [...sources].join(' + '), coveredBy: [...coveredBy], clippedBy, text: style.color, fill: style.backgroundColor, shadow: style.boxShadow };
});
const lowest = (ring: string, behind: string[]) => Math.round(Math.min(...behind.map(colour => contrast(hex(ring), hex(colour)))) * 100) / 100;
type Measured = Awaited<ReturnType<typeof facts>> & { lowest: number };

for (const locale of ['th', 'en'] as const) test(`focus rings in every theme: the Luau player, the skip link, the swatches and the ticker: ${locale}`, async ({ page }, info) => {
  test.skip(process.env.REVIEW_TOPIC !== topic, 'Run with REVIEW_TOPIC=focus-p3s and only this review file');
  test.setTimeout(600_000);
  const copy = locale === 'en' ? authEn : authTh;
  const language = locale === 'en' ? 'English' : 'Thai';
  const learner = freshLearner(344 + (locale === 'en' ? 0 : 3) + devices.indexOf(info.project.name));
  page.on('dialog', dialog => void dialog.accept());
  try {
    let step = 1;
    const n = () => String(step++).padStart(2, '0');
    let signedIn = false;
    const scroll: Record<string, number> = {};
    let tap: { key: number; symbol: string; shown: number; at: number[]; typed: number; stripScroll: number } | null = null;
    for (const variant of THEMES) {
      runLocalSql(`update public.student_profiles set theme_mode='${variant.theme.mode}', theme_color='${variant.theme.color}' where user_id='${learner.id}';`);
      if (signedIn) await page.goto('/learn');
      else {
        await openSignIn(page);
        await page.locator('.language-switch select').selectOption(locale);
        const choice = page.getByRole('button', { name: copy.student, exact: true });
        await choice.click();
        await expect(choice).toHaveAttribute('aria-pressed', 'true');
        await page.locator('#login-identifier').fill(learner.username);
        await page.locator('#login-password').fill(seedPassword);
        // Relief's 16:54 P3 6: sign in from a sign-in page scrolled to its foot (Enter in the password box, so nothing
        // scrolls it back first). Home opens at its top.
        const loginScroll = await page.evaluate(() => { window.scrollTo(0, document.documentElement.scrollHeight); return Math.round(window.scrollY); });
        await page.locator('#login-password').press('Enter');
        await page.waitForURL(url => url.pathname === '/learn', { timeout: 30_000 });
        // Measured once Home has loaded: while it shows "Opening your space…" it is too short to keep any scroll. Relief's
        // control on master (no ScrollToTop) kept 68px on PC and tablet here; the phone's short page clamps it to 0.
        await expect(page.locator('.ticker-toggle')).toBeVisible({ timeout: 30_000 });
        await page.waitForTimeout(500);
        scroll.loginScroll = loginScroll;
        scroll.homeAfterSignIn = await page.evaluate(() => Math.round(window.scrollY));
        scroll.heroTop = await page.locator('.student-hero').evaluate(element => Math.round(element.getBoundingClientRect().top));
        expect.soft(loginScroll, 'the sign-in page was scrolled down').toBeGreaterThan(0);
        expect.soft([scroll.homeAfterSignIn, scroll.heroTop >= 0], 'Home opens at its top, its hero whole').toEqual([0, true]);
        signedIn = true;
      }
      await page.waitForURL(url => url.pathname === '/learn', { timeout: 30_000 });
      const primary = themeColors(variant.theme.color, variant.theme.mode === 'dark').primary;
      await expect.poll(() => shownTheme(page)).toEqual({ mode: variant.theme.mode, primary });
      const measured: Partial<Record<Control, Measured>> = {};
      const notes: Partial<Record<Control, string>> = {};
      const measure = async (key: Control, target: Locator) => {
        await tabTo(page, target);
        const found = await facts(target);
        expect.soft(found.focusVisible, `${variant.key} ${key}: a keyboard focus`).toBe(true);
        expect.soft(found.ring, `${variant.key} ${key}: the ring takes the theme's primary`).toBe(rgb(primary));
        expect.soft([found.width, found.style], `${variant.key} ${key}: a 3px solid ring`).toEqual(['3px', 'solid']);
        expect.soft(found.behind.length, `${variant.key} ${key}: something measured under the ring`).toBeGreaterThan(0);
        const low = lowest(found.ring, found.behind);
        expect.soft(low, `${variant.key} ${key}: the ring against what it sits on (${found.source})`).toBeGreaterThanOrEqual(3);
        expect.soft(found.clippedBy, `${variant.key} ${key}: no ancestor clips the ring`).toEqual([]);
        expect.soft(found.coveredBy, `${variant.key} ${key}: nothing is painted over the ring`).toEqual([]);
        measured[key] = { ...found, lowest: low };
        return measured[key]!;
      };
      const picture = async (key: Control, target: Locator | null, expected: string, focused = true) => {
        if (!PICTURED[variant.key].includes(key)) return;
        if (target && focused) await expect(target).toBeFocused();
        if (target) await target.scrollIntoViewIfNeeded();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'no sideways scroll').toBe(true);
        const m = measured[key];
        const ringText = m ? ` The ring is the theme's primary (${primary}), 3px, ${m.offset} out, ${m.lowest}:1 or more against what it sits on (${m.source}; 3:1 is required); nothing clips it and nothing is painted over it.` : '';
        await capture(page, info, { id: `${n()}-${variant.key}-${key}-${locale}`, fullPage: false,
          title: `${language}: ${NAMES[key]}${target && focused ? ' focused' : ''}, ${variant.name}`,
          check: `Location: signed in as a learner with the ${variant.name} theme. Inspect: ${NAMES[key]}${target && focused ? ', reached with Tab' : ''}. Expected: ${expected}${ringText}${notes[key] ? ` ${notes[key]}` : ''} ${SCOPE}` });
      };

      // Tab along a row of controls (the strip's keys, the World pane's parts): each shows its whole ring in the primary.
      const sweeps: Record<string, { n: number; lowest: number; coveredBy: string[]; clippedBy: string[]; edgeCut: boolean; pageMoved: number }[]> = {};
      const sweep = async (name: string, items: Locator, each?: (k: number) => Promise<void>) => {
        const count = await items.count(); const found: (typeof sweeps)[string] = [];
        if (!(await items.nth(0).evaluate(element => element === document.activeElement))) await tabTo(page, items.nth(0));
        const pageAt = () => page.evaluate(() => Math.round(window.scrollX * 10 + window.scrollY));
        const still = await pageAt();
        for (let k = 0; k < count; k++) {
          if (k) await page.keyboard.press('Tab');
          await expect(items.nth(k)).toBeFocused();
          // The page stays where it is while Tab walks along a row (Claude's 17:41 scene).
          const pageMoved = (await pageAt()) - still;
          expect.soft(pageMoved, `${variant.key} ${name} ${k + 1}: the page does not move`).toBe(0);
          const f = await facts(items.nth(k)); const low = lowest(f.ring, f.behind);
          expect.soft(f.ring, `${variant.key} ${name} ${k + 1}: the ring takes the theme's primary`).toBe(rgb(primary));
          expect.soft(low, `${variant.key} ${name} ${k + 1}: the ring against what it sits on (${f.source})`).toBeGreaterThanOrEqual(3);
          expect.soft(f.coveredBy, `${variant.key} ${name} ${k + 1}: nothing is painted over the ring`).toEqual([]);
          // A ring cut only at the side edge of a row that scrolls sideways (the phone's strip) is named for the record;
          // since 5b02ad5 a key Tab reaches comes in whole with its ring, so any cut fails.
          const flush = f.clippedBy.length > 0 && await items.nth(k).evaluate((element: HTMLElement) => {
            const style = getComputedStyle(element); const out = (parseFloat(style.outlineOffset) || 0) + (parseFloat(style.outlineWidth) || 0);
            for (let node = element.parentElement; node && node !== document.body; node = node.parentElement) {
              if (node.scrollWidth <= node.clientWidth || !/auto|scroll/.test(getComputedStyle(node).overflowX)) continue;
              const a = element.getBoundingClientRect(), b = node.getBoundingClientRect();
              const sideways = a.left - out < b.left - 0.5 || a.right + out > b.right + 0.5;
              const withinRow = a.top - out >= b.top - 0.5 && a.bottom + out <= b.bottom + 0.5;
              return sideways && withinRow;
            }
            return false;
          });
          expect.soft(f.clippedBy, `${variant.key} ${name} ${k + 1}: no ancestor clips the ring${flush ? ' (at the strip\'s edge)' : ''}`).toEqual([]);
          found.push({ n: k + 1, lowest: low, coveredBy: f.coveredBy, clippedBy: f.clippedBy, edgeCut: flush, pageMoved });
          await each?.(k);
        }
        sweeps[name] = found;
      };

      await picture('signin', null, `Home, loaded, at its top: the top bar, the greeting and the hero whole, though the sign-in page was scrolled ${scroll.loginScroll}px down when the learner signed in. Before this change Home kept 68px of that scroll on PC and tablet (Relief's control on master), with the top bar out of sight.`);

      // The skip link: the first Tab on a page shows it, readable on the theme's surface.
      const skip = page.locator('.skip-link');
      const sk = await measure('skip', skip);
      const skipText = ratio(sk.text, sk.fill);
      expect.soft(skipText, `${variant.key} skip link text`).toBeGreaterThanOrEqual(4.5);
      await picture('skip', skip, `"${await skip.textContent()}" readable on the theme's surface (text ${skipText}:1; it was 1.14:1 in dark themes).`);

      // The Home ticker's Pause button: its whole ring shows (only the moving window clips now).
      const ticker = page.locator('.ticker-toggle');
      await measure('ticker', ticker);
      await picture('ticker', ticker, 'the whole ring around the Pause button, not cut by the ticker\'s box.');

      // Relief's 16:54 P3 6: a link opens the Me page at its top, and Back to Home keeps Home's scroll. The link is clicked in
      // the page (no scrolling to it first), so Home's scroll stays as set.
      if (variant.key === 'purple-dark') {
        await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
        scroll.homeScroll = await page.evaluate(() => { window.scrollTo(0, Math.min(400, document.documentElement.scrollHeight - innerHeight)); return Math.round(window.scrollY); });
        await page.locator('.app-navigation a[href$="/learn/me"]').evaluate((link: HTMLElement) => link.click());
        await page.waitForURL(url => url.pathname === '/learn/me', { timeout: 30_000 });
        await expect(page.locator('.color-choices button').first()).toBeVisible({ timeout: 30_000 });
        scroll.meAfterLink = await page.evaluate(() => Math.round(window.scrollY));
        await page.goBack();
        await page.waitForURL(url => url.pathname === '/learn', { timeout: 30_000 });
        await expect(page.locator('.student-hero')).toBeVisible({ timeout: 30_000 });
        for (let k = 0; k < 25 && (await page.evaluate(() => Math.round(window.scrollY))) !== scroll.homeScroll; k++) await page.waitForTimeout(200);
        scroll.homeAfterBack = await page.evaluate(() => Math.round(window.scrollY));
        expect.soft(scroll.homeScroll, 'Home was scrolled down before the link').toBeGreaterThan(0);
        expect.soft([scroll.meAfterLink, scroll.homeAfterBack], 'the Me page opens at its top; Back keeps Home\'s scroll').toEqual([0, scroll.homeScroll]);
        await picture('back', null, `Home where it was, ${scroll.homeScroll}px down, after the link to the Me page (which opened at its top) and Back.`);
      }

      // The Me page: the pressed swatch shows its selection as a shadow ring, and its focus ring 8px out; the swatch
      // before it keeps its whole ring over the pressed one's shadow (Relief's 16:54 P3 9).
      await page.goto('/learn/me');
      const swatch = page.locator('.color-choices button[aria-pressed=true]').filter({ visible: true }).first();
      await expect(swatch).toBeVisible({ timeout: 30_000 });
      const sw = await measure('swatch', swatch);
      expect.soft(sw.shadow, `${variant.key} swatch selection shadow`).not.toBe('none');
      expect.soft(sw.offset, `${variant.key} swatch ring offset`).toBe('8px');
      await picture('swatch', swatch, 'the selection\'s shadow ring around the swatch and, 8px out, the focus ring: both visible, with a gap between them.');
      const before = swatch.locator('xpath=./preceding-sibling::button[1]');
      expect(await before.count(), `${variant.key}: a swatch before the pressed one`).toBe(1);
      await measure('neighbour', before);
      await picture('neighbour', before, 'the whole ring around this swatch, drawn over the pressed swatch\'s shadow next to it (the shadow used to cover a piece of it).');

      // A Luau lesson: a key in the symbol strip (one with a key after it), the pressed part in the World pane (one with a
      // part under it) and Run code, then the answer after both hints.
      await page.goto(`/learn/lesson/${luauLesson}`);
      await expect(page.locator('.cm-content')).toBeVisible({ timeout: 45_000 });
      const tabs = page.locator('.luau-tabs');
      if (await tabs.isVisible()) await tabs.locator('button').nth(0).click();
      const key = page.locator('.code-keys button').first();
      await expect(key).toBeVisible();
      await measure('strip', key);
      await picture('strip', key, 'the whole ring around the key, on the strip\'s soft tint, drawn over the next key (in dark themes it was 2.1-2.2:1 on a fixed light strip and cut to 1px; then the next key covered its right side).');
      const keys = page.locator('.code-keys button');
      await sweep('strip', keys, async k => {
        if (k !== 7) return;
        const e = await facts(keys.nth(7)); measured.eighth = { ...e, lowest: lowest(e.ring, e.behind) };
        await picture('eighth', keys.nth(7), 'the eighth key whole, with its whole ring, inside the strip. On the phone the strip is wider than its box: Tab scrolls it just enough to bring the key in, ring and all, and the page does not move (the key was left 16px past the edge, its ring cut).');
      });
      if (info.project.name === 'phone') {
        // The phone at 375 px too, then a tap (touch) on a key the strip shows only in part: the tap focuses it first,
        // which scrolls the strip between the press and the release, and the key must still type its symbol.
        const size = page.viewportSize()!;
        await page.setViewportSize({ width: 375, height: size.height });
        await keys.first().evaluate((element: HTMLElement) => { element.parentElement!.scrollLeft = 0; });
        await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
        await sweep('strip375', keys);
        await page.setViewportSize(size);
        if (variant.key === 'purple-dark') {
          const strip = page.locator('.code-keys');
          await strip.evaluate((element: HTMLElement) => { element.scrollLeft = 0; });
          await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
          const target = await strip.evaluate((element: HTMLElement) => {
            const box = element.getBoundingClientRect(); const list = [...element.querySelectorAll('button')];
            const k = list.findIndex(key => key.getBoundingClientRect().right > box.right + 0.5);
            const rect = list[k].getBoundingClientRect();
            return { k, x: Math.round(box.right - 4), y: Math.round(rect.top + rect.height / 2), shown: Math.round(box.right - rect.left) };
          });
          const symbols = ['    ', '(', ')', '.', '=', '"', ':', '[', ']', '\n'];
          const typedCount = async () => (await page.locator('.cm-content').evaluate(element => element.textContent ?? '')).split(symbols[target.k]).length - 1;
          const before = await typedCount();
          await page.touchscreen.tap(target.x, target.y);
          await page.waitForTimeout(400);
          tap = { key: target.k + 1, symbol: symbols[target.k], shown: target.shown, at: [target.x, target.y], typed: (await typedCount()) - before,
            stripScroll: await strip.evaluate((element: HTMLElement) => Math.round(element.scrollLeft)) };
          expect.soft(tap.typed, `a tap on key ${tap.key}, shown ${tap.shown}px of 44, types its symbol once`).toBe(1);
          // And the strip stays where it was: only the keyboard's focus scrolls a key in (Claude's 21:03 scene 2).
          expect.soft(tap.stripScroll, 'a tap does not move the strip').toBe(0);
        }
      }
      const run = page.locator('.luau-editor-actions > button:first-child, .luau-mobile-run').filter({ visible: true }).first();
      const ru = await measure('run', run);
      const runText = ratio(ru.text, ru.fill);
      expect.soft(ru.fill, `${variant.key} Run takes the theme's primary`).toBe(rgb(primary));
      expect.soft(runText, `${variant.key} Run's label`).toBeGreaterThanOrEqual(4.5);
      notes.run = `Its fill is the theme's primary, its label ${runText}:1 on it (it was a fixed #663bc4).`;
      await picture('run', run, 'the whole ring around Run code, which takes the theme\'s colour.');
      if (await tabs.isVisible()) await tabs.locator('button').nth(1).click();
      const part = page.locator('.luau-inspector button[aria-pressed=true]');
      await expect(part).toBeVisible({ timeout: 30_000 });
      expect(await part.locator('xpath=./following-sibling::button').count(), `${variant.key}: a part under the pressed one`).toBeGreaterThan(0);
      await measure('part', part);
      await picture('part', part, 'the whole ring around the pressed part, on the soft tint and the theme\'s primary, drawn over the part under it (that part used to cover its bottom side).');
      await sweep('parts', page.locator('.luau-inspector button'));
      if (await tabs.isVisible()) await tabs.locator('button').nth(2).click();
      // Hints and the revealed answer are saved, so a later theme finds them already open.
      const guide = page.locator('.luau-guide-pane');
      const answer = guide.locator('pre[tabindex="0"]');
      const luau = playgroundCopy[locale];
      if (!(await answer.isVisible())) {
        const hint = guide.getByRole('button', { name: new RegExp(`^${luau.hint} \\(\\d+/\\d+\\)$`) });
        for (let k = 0; k < 4 && (await hint.isEnabled()); k++) await hint.click();
        await guide.getByRole('button', { name: luau.answer, exact: true }).click();
      }
      await expect(answer).toBeVisible({ timeout: 15_000 });
      const shown = await answer.evaluate((element: HTMLElement) => ({ text: getComputedStyle(element).color, fill: getComputedStyle(element).backgroundColor }));
      const answerText = ratio(shown.text, shown.fill);
      expect.soft(answerText, `${variant.key} the answer's text`).toBeGreaterThanOrEqual(4.5);
      notes.answer = `Its code is ${answerText}:1 on its box (it was 1.01:1 in dark themes).`;
      await picture('answer', answer, 'the revealed answer\'s code, easy to read on the theme\'s colours.', false);
      evidence({ project: info.project.name, locale, step: variant.key, theme: variant.theme, primary, skipText, runText, answerText, sweeps, ...(variant.key === 'purple-dark' ? { scroll, tap } : {}),
        controls: Object.fromEntries(Object.entries(measured).map(([k, m]) => [k, { ring: m.ring, offset: m.offset, lowest: m.lowest, behind: m.behind, source: m.source, coveredBy: m.coveredBy, clippedBy: m.clippedBy }])) });
    }
    await page.getByRole('button', { name: copy.signOut, exact: true }).click();
    await page.waitForURL(url => url.pathname === '/login', { timeout: 30_000 });
    // Soft checks let one run report every ring that fails; the run counts as passed only with none.
    evidence({ project: info.project.name, locale, step: 'run', status: info.errors.length ? 'failed' : 'passed', errors: info.errors.length });
  } finally { learner.remove(); }
});
