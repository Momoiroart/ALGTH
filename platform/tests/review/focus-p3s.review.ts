import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { test, expect, type Locator, type Page } from '@playwright/test';
import { authEn } from '../../apps/web/src/i18n/auth.en';
import { authTh } from '../../apps/web/src/i18n/auth.th';
import { contrast, themeColors } from '../../apps/web/src/features/shell/themeColors';
import { freshLearner } from '../support/learner';
import { runLocalSql, seedPassword } from '../support/local-db';
import { capture } from './support';

// Owner review pack for Claude's focus P3s (claude/focus-p3s fff9759, Relief's 3 Oct 13:38 P3s 4-5): the Luau player's
// symbol strip and pressed World-pane part take the soft tint, so the theme's ring shows on them; the skip link is
// readable in every theme; a pressed colour swatch shows its focus ring 8px out, clear of its selection shadow; the Home
// ticker's Pause button keeps its whole ring. From platform/ (PowerShell):
//   $env:REVIEW_TOPIC = 'focus-p3s'; pnpm review focus-p3s.review.ts
// Then, from a clean checkout of the deck commit: node scripts/review/verify-focus-p3s-deck.mjs --pack <pack>
// --source fff9759 [--merged-with <master>] [--capture "<run summary>"] [--typecheck-exit <code>].
// Run in a DB window only: real local sign-in as a fresh synthetic learner (slots 344-349) whose theme is set in its own
// profile row; the learner, its class and anything it saves are removed after the test.
const topic = 'focus-p3s';
type Theme = { color: string; mode: 'light' | 'dark' };
const SCOPE = 'Evidence scope: real local sign-in as a fresh synthetic learner, its theme set in its own profile row; the learner, its class and its saves are removed after the test. Ring contrast is measured against what is really under the ring: at eight points in the middle of the ring band, the topmost background there (every stop of a gradient counts). "Not clipped" means no ancestor that clips its content cuts the ring box.';
const THEMES = [
  { key: 'purple-dark', name: 'purple (the default), dark', theme: { color: '#663bc4', mode: 'dark' } },
  { key: 'ocean-dark', name: 'ocean, dark', theme: { color: '#126b83', mode: 'dark' } },
  { key: 'forest-light', name: 'forest, light', theme: { color: '#327451', mode: 'light' } },
] as const satisfies readonly { key: string; name: string; theme: Theme }[];
type Control = 'skip' | 'ticker' | 'swatch' | 'strip' | 'part';
const NAMES: Record<Control, string> = {
  skip: 'the skip link (the first Tab)', ticker: 'the Home ticker\'s Pause button', swatch: 'the pressed colour swatch on the Me page',
  strip: 'a key in the Luau symbol strip', part: 'the pressed part in the Luau World pane',
};
/** Every control is measured in every theme; these are pictured. */
const PICTURED: Record<(typeof THEMES)[number]['key'], Control[]> = {
  'purple-dark': ['skip', 'ticker', 'swatch', 'strip', 'part'], 'ocean-dark': ['strip', 'part'], 'forest-light': ['skip', 'swatch', 'strip'],
};
const luauLesson = 'f1100000-0000-4000-8000-000000000001';
const devices = ['desktop', 'tablet', 'phone'];
const rgb = (hex: string) => `rgb(${[1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16)).join(', ')})`;
const hex = (color: string) => `#${(color.match(/[\d.]+/g) ?? []).slice(0, 3).map(part => Math.round(Number(part)).toString(16).padStart(2, '0')).join('')}`;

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
 * The focused control's ring; what is really under it (at eight points in the middle of the ring band: the topmost
 * opaque background there, with any see-through fills above it mixed in, and every stop of a gradient); whether an
 * ancestor that clips its content cuts the ring box; and the control's own text and fill.
 */
const facts = (control: Locator) => control.evaluate((element: HTMLElement) => {
  const style = getComputedStyle(element);
  const colours = (value: string) => [...value.matchAll(/rgba?\(([^)]+)\)/g)].map(match => match[1].split(/[\s,/]+/).filter(Boolean).map(Number));
  const name = (node: Element) => `${node.tagName.toLowerCase()}${typeof node.className === 'string' && node.className ? `.${node.className.split(' ')[0]}` : ''}`;
  const out = (parseFloat(style.outlineOffset) || 0) + (parseFloat(style.outlineWidth) || 0);
  const mid = out - (parseFloat(style.outlineWidth) || 0) / 2;
  const box = element.getBoundingClientRect();
  const points: [number, number][] = [
    ...[0.25, 0.5, 0.75].flatMap(at => [[box.left + box.width * at, box.top - mid], [box.left + box.width * at, box.bottom + mid]] as [number, number][]),
    [box.left - mid, box.top + box.height / 2], [box.right + mid, box.top + box.height / 2],
  ];
  const behind = new Set<string>(); const sources = new Set<string>();
  for (const [x, y] of points) {
    if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
    const above: number[][] = [];
    let found = false;
    for (const node of document.elementsFromPoint(x, y)) {
      if (node === element || element.contains(node)) continue;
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
    behind: [...behind], source: [...sources].join(' + '), clippedBy, text: style.color, fill: style.backgroundColor, shadow: style.boxShadow };
});
const lowest = (ring: string, behind: string[]) => Math.round(Math.min(...behind.map(colour => contrast(hex(ring), hex(colour)))) * 100) / 100;
type Measured = Awaited<ReturnType<typeof facts>> & { lowest: number };

for (const locale of ['th', 'en'] as const) test(`focus rings in every theme: the Luau player, the skip link, the swatch and the ticker: ${locale}`, async ({ page }, info) => {
  test.skip(process.env.REVIEW_TOPIC !== topic, 'Run with REVIEW_TOPIC=focus-p3s and only this review file');
  test.setTimeout(600_000);
  const copy = locale === 'en' ? authEn : authTh;
  const language = locale === 'en' ? 'English' : 'Thai';
  const learner = freshLearner(344 + (locale === 'en' ? 0 : 3) + devices.indexOf(info.project.name));
  try {
    let step = 1;
    const n = () => String(step++).padStart(2, '0');
    let signedIn = false;
    for (const variant of THEMES) {
      runLocalSql(`update public.student_profiles set theme_mode='${variant.theme.mode}', theme_color='${variant.theme.color}' where user_id='${learner.id}';`);
      if (signedIn) await page.goto('/learn');
      else {
        await page.goto('/login');
        await page.locator('.language-switch select').selectOption(locale);
        const choice = page.getByRole('button', { name: copy.student, exact: true });
        await choice.click();
        await expect(choice).toHaveAttribute('aria-pressed', 'true');
        await page.locator('#login-identifier').fill(learner.username);
        await page.locator('#login-password').fill(seedPassword);
        await page.locator('form .auth-primary').click();
        signedIn = true;
      }
      await page.waitForURL(url => url.pathname === '/learn', { timeout: 30_000 });
      const primary = themeColors(variant.theme.color, variant.theme.mode === 'dark').primary;
      await expect.poll(() => shownTheme(page)).toEqual({ mode: variant.theme.mode, primary });
      const measured: Partial<Record<Control, Measured>> = {};
      const measure = async (key: Control, target: Locator) => {
        await tabTo(page, target);
        const found = await facts(target);
        expect(found.focusVisible, `${variant.key} ${key}: a keyboard focus`).toBe(true);
        expect(found.ring, `${variant.key} ${key}: the ring takes the theme's primary`).toBe(rgb(primary));
        expect([found.width, found.style], `${variant.key} ${key}: a 3px solid ring`).toEqual(['3px', 'solid']);
        expect(found.behind.length, `${variant.key} ${key}: something measured under the ring`).toBeGreaterThan(0);
        const low = lowest(found.ring, found.behind);
        expect(low, `${variant.key} ${key}: the ring against what it sits on (${found.source})`).toBeGreaterThanOrEqual(3);
        expect(found.clippedBy, `${variant.key} ${key}: no ancestor clips the ring`).toEqual([]);
        measured[key] = { ...found, lowest: low };
        return measured[key]!;
      };
      const picture = async (key: Control, target: Locator, expected: string) => {
        if (!PICTURED[variant.key].includes(key)) return;
        await expect(target).toBeFocused();
        await target.scrollIntoViewIfNeeded();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'no sideways scroll').toBe(true);
        const m = measured[key]!;
        await capture(page, info, { id: `${n()}-${variant.key}-${key}-${locale}`, fullPage: false,
          title: `${language}: ${NAMES[key]} focused, ${variant.name}`,
          check: `Location: signed in as a learner with the ${variant.name} theme. Inspect: ${NAMES[key]}, reached with Tab. Expected: ${expected} The ring is the theme's primary (${primary}), 3px, ${m.offset} out, ${m.lowest}:1 or more against what it sits on (${m.source}; 3:1 is required), and nothing clips it. ${SCOPE}` });
      };

      // The skip link: the first Tab on a page shows it, readable on the theme's surface.
      const skip = page.locator('.skip-link');
      const sk = await measure('skip', skip);
      const skipText = Math.round(contrast(hex(sk.text), hex(sk.fill)) * 100) / 100;
      expect(skipText, `${variant.key} skip link text`).toBeGreaterThanOrEqual(4.5);
      await picture('skip', skip, `"${await skip.textContent()}" readable on the theme's surface (text ${skipText}:1; it was 1.14:1 in dark themes).`);

      // The Home ticker's Pause button: its whole ring shows (only the moving window clips now).
      const ticker = page.locator('.ticker-toggle');
      await measure('ticker', ticker);
      await picture('ticker', ticker, 'the whole ring around the Pause button, not cut by the ticker\'s box.');

      // The Me page: the pressed swatch shows its selection as a shadow ring, and its focus ring 8px out.
      await page.goto('/learn/me');
      const swatch = page.locator('.color-choices button[aria-pressed=true]').filter({ visible: true }).first();
      await expect(swatch).toBeVisible({ timeout: 30_000 });
      const sw = await measure('swatch', swatch);
      expect(sw.shadow, `${variant.key} swatch selection shadow`).not.toBe('none');
      expect(sw.offset, `${variant.key} swatch ring offset`).toBe('8px');
      await picture('swatch', swatch, 'the selection\'s shadow ring around the swatch and, 8px out, the focus ring: both visible, with a gap between them.');

      // A Luau lesson: a key in the symbol strip, and the pressed part in the World pane.
      await page.goto(`/learn/lesson/${luauLesson}`);
      await expect(page.locator('.cm-content')).toBeVisible({ timeout: 45_000 });
      const tabs = page.locator('.luau-tabs');
      if (await tabs.isVisible()) await tabs.locator('button').nth(0).click();
      const key = page.locator('.code-keys button').first();
      await expect(key).toBeVisible();
      await measure('strip', key);
      await picture('strip', key, 'the whole ring around the key, on the strip\'s soft tint (in dark themes it was 2.1-2.2:1 on a fixed light strip, and cut to 1px).');
      if (await tabs.isVisible()) await tabs.locator('button').nth(1).click();
      const part = page.locator('.luau-inspector button[aria-pressed=true]');
      await expect(part).toBeVisible({ timeout: 30_000 });
      await measure('part', part);
      await picture('part', part, 'the ring around the pressed part, which now takes the soft tint and the theme\'s primary (it was a fixed light fill).');
      evidence({ project: info.project.name, locale, step: variant.key, theme: variant.theme, primary, skipText,
        controls: Object.fromEntries(Object.entries(measured).map(([k, m]) => [k, { ring: m.ring, offset: m.offset, lowest: m.lowest, behind: m.behind, source: m.source, clippedBy: m.clippedBy }])) });
    }
    await page.getByRole('button', { name: copy.signOut, exact: true }).click();
    await page.waitForURL(url => url.pathname === '/login', { timeout: 30_000 });
    evidence({ project: info.project.name, locale, step: 'run', status: 'passed' });
  } finally { learner.remove(); }
});
