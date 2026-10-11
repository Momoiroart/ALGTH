import { openSignIn, revealSignIn } from '../support/sign-in';
import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { test, expect, type BrowserContext, type Locator, type Page, type TestInfo } from '@playwright/test';
import { authEn } from '../../apps/web/src/i18n/auth.en';
import { authTh } from '../../apps/web/src/i18n/auth.th';
import { contrast, themeColors } from '../../apps/web/src/features/shell/themeColors';
import { capture } from './support';

// Owner review pack for Claude's app-wide focus ring (claude/focus-ring 2c7212e, Relief's 3 Oct 12:11 P3 4): every
// button, link and select takes the theme's primary for its ring, instead of the fixed #663bc4 (2.44:1 on the dark
// page). From platform/ (PowerShell):
//   $env:REVIEW_TOPIC = 'focus-ring-theme'; pnpm review focus-ring-theme.review.ts
// Then, from a clean checkout of the deck commit: node scripts/review/verify-focus-ring-deck.mjs --pack <pack>
// --source 2c7212e [--merged-with <master>] [--capture "<run summary>"] [--typecheck-exit <code>].
// Real local synthetic demo sign-ins: the student demo.student.ready, then the teacher demo.teacher.a@example.test for
// comparison. The student's theme (colour and light or dark) is a browser-only mock of the student_profiles read, so
// no setting is saved. Try again's failed load is a browser-only simulation, as in the auth-retry-theme pack. A guard
// lets through reads, the two sign-ins, token refresh and Sign out, and blocks every other write.
const topic = 'focus-ring-theme';
const password = 'LocalDemo!2026'; // the public local synthetic demo password (docs/REVIEW_DECK_STANDARD.md)
const student = 'demo.student.ready';
const teacher = 'demo.teacher.a@example.test';
const emails = [`${student}@students.algorithmics.invalid`, teacher];
const apiPort = '54321';
const readOnlyRpcs = ['platform_health', 'get_my_course_map', 'staff_password_pending', 'get_teaching_context', 'my_pay_summary'];
type Theme = { color: string; mode: 'light' | 'dark' };
const SCOPE = 'Evidence scope: real local synthetic demo sign-ins (demo.student.ready; demo.teacher.a@example.test for comparison); the student\'s theme is a browser-only mock of the student_profiles read (nothing saved); the failed load is a browser-only simulation. Other writes are blocked; no app data changes. Ring contrast is measured against the colour behind the ring: the nearest opaque background, or every stop of a gradient behind it.';
const THEMES = [
  { key: 'purple-dark', name: 'purple (the default), dark', theme: { color: '#663bc4', mode: 'dark' } },
  { key: 'ocean-dark', name: 'ocean, dark', theme: { color: '#126b83', mode: 'dark' } },
  { key: 'berry-light', name: 'berry, light', theme: { color: '#943a63', mode: 'light' } },
  { key: 'forest-light', name: 'forest, light', theme: { color: '#327451', mode: 'light' } },
] as const satisfies readonly { key: string; name: string; theme: Theme }[];
/** The controls measured in every theme (each reached with Tab), and the one pictured per theme. */
const CONTROLS = [
  { key: 'signout', name: 'Sign out in the top bar', selector: '.account-signout' },
  { key: 'menu', name: 'the first menu link', selector: '.app-navigation a' },
  { key: 'language', name: 'the language select', selector: '.language-switch select' },
  { key: 'main', name: 'the home page\'s main action (Keep building)', selector: 'a.primary-action' },
  { key: 'hero', name: 'the hero card\'s first action', selector: '.student-hero .student-actions a' },
] as const;
const PICTURED: Record<(typeof THEMES)[number]['key'], [(typeof CONTROLS)[number]['key'], (typeof CONTROLS)[number]['key']]> = {
  'purple-dark': ['signout', 'main'], 'ocean-dark': ['menu', 'hero'], 'berry-light': ['language', 'main'], 'forest-light': ['signout', 'hero'],
};

const origin = (info: TestInfo) => new URL(String(info.project.use.baseURL ?? `http://127.0.0.1:${process.env.PW_PORT || 5176}`)).origin;
const parse = (text: string | null) => { try { return JSON.parse(text || '{}') as unknown; } catch { return null; } };
const rgb = (hex: string) => `rgb(${[1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16)).join(', ')})`;
const hex = (color: string) => `#${(color.match(/[\d.]+/g) ?? []).slice(0, 3).map(part => Math.round(Number(part)).toString(16).padStart(2, '0')).join('')}`;

function evidence(record: object) {
  const dir = process.env.REVIEW_DIR;
  if (!dir) throw new Error('Run review packs with: pnpm review');
  mkdirSync(dir, { recursive: true });
  appendFileSync(join(dir, 'ring-checks.jsonl'), `${JSON.stringify(record)}\n`);
}

/** Reads continue; only the two sign-ins, token refresh and Sign out may write. Blocked writes are recorded. */
async function guardWrites(context: BrowserContext, app: string) {
  const blocked: string[] = [];
  await context.route('**/*', async route => {
    const request = route.request(), url = new URL(request.url()), method = request.method();
    const refuse = async (code: string) => { blocked.push(code); await route.fulfill({ status: 403, json: { message: 'Review guard: this pack only reads' } }); };
    if (url.origin === app) return ['GET', 'HEAD'].includes(method) ? route.continue() : refuse(`app_${method}`);
    if (!(url.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(url.hostname) && url.port === apiPort)) return refuse(`origin_${url.host}`);
    if (method === 'OPTIONS') return route.continue();
    if (url.pathname.startsWith('/auth/v1/')) {
      if (method === 'GET' && ['/auth/v1/user', '/auth/v1/settings'].includes(url.pathname)) return route.continue();
      if (method === 'POST' && url.pathname === '/auth/v1/token') {
        const grant = url.searchParams.get('grant_type'), body = parse(request.postData()) as { email?: unknown; password?: unknown } | null;
        if (grant === 'refresh_token' || (grant === 'password' && emails.includes(String(body?.email)) && body?.password === password)) return route.continue();
      }
      if (method === 'POST' && url.pathname === '/auth/v1/logout') return route.continue();
      return refuse(`auth_${method}_${url.pathname}`);
    }
    const rpc = /^\/rest\/v1\/rpc\/([a-z_]+)$/.exec(url.pathname)?.[1];
    if (rpc) {
      const body = parse(request.postData());
      const empty = !!body && typeof body === 'object' && !Array.isArray(body) && Object.keys(body).length === 0;
      return method === 'POST' && empty && readOnlyRpcs.includes(rpc) ? route.continue() : refuse(`rpc_${rpc}`);
    }
    if (url.pathname.startsWith('/rest/v1/') && ['GET', 'HEAD'].includes(method)) return route.continue();
    return refuse(`${method}_${url.pathname}`);
  });
  return blocked;
}
async function mockTheme(page: Page, theme: () => Theme) {
  await page.route(url => url.port === apiPort && url.pathname === '/rest/v1/student_profiles', async route => {
    if (route.request().method() !== 'GET') return route.fallback();
    const response = await route.fetch();
    const body = await response.json() as unknown;
    const set = (row: Record<string, unknown>) => ({ ...row, theme_color: theme().color, theme_mode: theme().mode });
    await route.fulfill({ response, json: Array.isArray(body) ? body.map(set) : body && typeof body === 'object' ? set(body as Record<string, unknown>) : body });
  });
}
const shownTheme = (page: Page) => page.evaluate(() => ({ mode: document.documentElement.dataset.theme ?? null, primary: document.documentElement.style.getPropertyValue('--color-primary').trim() || null }));
async function signIn(page: Page, copy: typeof authEn | typeof authTh, kind: 'student' | 'adult', identifier: string) {
  await revealSignIn(page);
  const choice = page.getByRole('button', { name: kind === 'student' ? copy.student : copy.adult, exact: true });
  await choice.click();
  await expect(choice).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#login-identifier').fill(identifier);
  await page.locator('#login-password').fill(password);
  await page.locator('form .auth-primary').click();
}

/** Tab from the top of the page until the control has the focus (a keyboard focus, so :focus-visible applies). */
async function tabTo(page: Page, control: Locator) {
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  for (let k = 0; k < 80 && !(await control.evaluate(element => element === document.activeElement)); k++) await page.keyboard.press('Tab');
  await expect(control).toBeFocused();
}
/**
 * The focused control's ring and what it sits on: the first ancestor with an opaque background colour, or with a
 * gradient (every colour stop counts, so the lowest contrast is reported).
 */
const ringFacts = (control: Locator) => control.evaluate((element: HTMLElement) => {
  const style = getComputedStyle(element);
  const colours = (value: string) => [...value.matchAll(/rgba?\(([^)]+)\)/g)].map(match => match[1].split(/[\s,/]+/).filter(Boolean).map(Number));
  const behind: string[] = []; let source = 'page';
  for (let node = element.parentElement; node; node = node.parentElement) {
    const css = getComputedStyle(node);
    const stops = css.backgroundImage.includes('gradient') ? colours(css.backgroundImage).filter(parts => parts.length < 4 || parts[3] > 0) : [];
    if (stops.length) { behind.push(...stops.map(parts => `rgb(${parts.slice(0, 3).join(', ')})`)); source = `${node.tagName.toLowerCase()}.${String(node.className).split(' ')[0]} gradient`; }
    const fill = colours(css.backgroundColor)[0];
    if (fill && (fill.length < 4 || fill[3] >= 1)) { behind.push(`rgb(${fill.slice(0, 3).join(', ')})`); if (!stops.length) source = `${node.tagName.toLowerCase()}.${String(node.className).split(' ')[0]}`; break; }
  }
  return { focusVisible: element.matches(':focus-visible'), ring: style.outlineColor, width: style.outlineWidth, style: style.outlineStyle, offset: style.outlineOffset, behind, source };
});
const lowest = (ring: string, behind: string[]) => Math.round(Math.min(...behind.map(colour => contrast(hex(ring), hex(colour)))) * 100) / 100;
const noSideScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

for (const locale of ['th', 'en'] as const) test(`focus rings in the student's theme, Try again and a teacher page: ${locale}`, async ({ page, context }, info) => {
  test.skip(process.env.REVIEW_TOPIC !== topic, 'Run with REVIEW_TOPIC=focus-ring-theme and only this review file');
  test.setTimeout(420_000);
  const copy = locale === 'en' ? authEn : authTh;
  const language = locale === 'en' ? 'English' : 'Thai';
  const blocked = await guardWrites(context, origin(info));
  let theme: Theme = THEMES[0].theme;
  await mockTheme(page, () => theme);
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await signIn(page, copy, 'student', student);
  await page.waitForURL(url => url.pathname === '/learn', { timeout: 30_000 });
  let step = 1;
  const n = () => String(step++).padStart(2, '0');

  for (const variant of THEMES) {
    theme = variant.theme;
    await page.reload();
    await page.waitForURL(url => url.pathname === '/learn', { timeout: 30_000 });
    const dark = variant.theme.mode === 'dark';
    const primary = themeColors(variant.theme.color, dark).primary;
    await expect.poll(() => shownTheme(page)).toEqual({ mode: variant.theme.mode, primary });
    await expect(page.locator(CONTROLS[3].selector).first()).toBeVisible({ timeout: 30_000 });
    // Every control, measured in this theme.
    const measured: Record<string, { ring: string; behind: string[]; lowest: number; source: string }> = {};
    for (const control of CONTROLS) {
      const target = page.locator(control.selector).filter({ visible: true }).first();
      await tabTo(page, target);
      const facts = await ringFacts(target);
      expect(facts.focusVisible, `${variant.key} ${control.key}: a keyboard focus`).toBe(true);
      expect(facts.ring, `${variant.key} ${control.key}: the ring takes the theme's primary`).toBe(rgb(primary));
      expect([facts.width, facts.style], `${variant.key} ${control.key}: a 3px solid ring`).toEqual(['3px', 'solid']);
      const low = lowest(facts.ring, facts.behind);
      expect(low, `${variant.key} ${control.key}: the ring against what it sits on (${facts.source})`).toBeGreaterThanOrEqual(3);
      measured[control.key] = { ring: facts.ring, behind: facts.behind, lowest: low, source: facts.source };
    }
    evidence({ project: info.project.name, locale, step: variant.key, theme: variant.theme, primary, controls: measured });
    for (const key of PICTURED[variant.key]) {
      const control = CONTROLS.find(item => item.key === key)!;
      const target = page.locator(control.selector).filter({ visible: true }).first();
      await tabTo(page, target);
      await target.scrollIntoViewIfNeeded();
      expect(await noSideScroll(page)).toBe(true);
      const facts = measured[key];
      await capture(page, info, { id: `${n()}-${variant.key}-${key}-${locale}`, fullPage: false,
        title: `${language}: ${control.name} focused, ${variant.name}`,
        check: `Location: the student's home (/learn) with the ${variant.name} theme. Inspect: the focus ring around ${control.name}, reached with Tab. Expected: a 3px ring in the theme's primary (${primary}), 4px outside the control, at ${facts.lowest}:1 or more against what it sits on (${facts.source}); 3:1 is required. The other four controls measured in this theme: ${CONTROLS.filter(item => item.key !== key).map(item => `${item.key} ${measured[item.key].lowest}:1`).join(', ')}. ${SCOPE}` });
    }
  }

  // Try again in the dark ocean theme: the ring is now app.css's, in the theme's primary.
  theme = THEMES[1].theme;
  await page.reload();
  await page.waitForURL(url => url.pathname === '/learn', { timeout: 30_000 });
  const ocean = themeColors(THEMES[1].theme.color, true).primary;
  await expect.poll(() => shownTheme(page)).toEqual({ mode: 'dark', primary: ocean });
  await page.evaluate(() => {
    const key = Object.keys(localStorage).find(name => /^sb-.*-auth-token$/.test(name));
    if (!key) throw new Error('no stored sign-in');
    (window as unknown as { __reliefKept: [string, string] }).__reliefKept = [key, localStorage.getItem(key)!];
    const session = JSON.parse(localStorage.getItem(key)!) as { expires_at: number };
    session.expires_at = Math.floor(Date.now() / 1000) - 60;
    localStorage.setItem(key, JSON.stringify(session));
  });
  const isToken = (url: URL) => url.port === apiPort && url.pathname === '/auth/v1/token';
  const isSpaceRead = (url: URL) => url.port === apiPort && /^\/rest\/v1\/(profiles|user_roles)$/.test(url.pathname);
  await page.route(isToken, route => route.abort('failed'));
  await page.route(isSpaceRead, route => route.abort('failed'));
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(page.getByRole('alert').filter({ hasText: copy.network })).toBeVisible({ timeout: 45_000 });
  const tryAgain = page.getByRole('button', { name: copy.retry, exact: true });
  await tabTo(page, tryAgain);
  const retry = await ringFacts(tryAgain);
  expect(retry.ring).toBe(rgb(ocean));
  const retryLow = lowest(retry.ring, retry.behind);
  expect(retryLow).toBeGreaterThanOrEqual(3);
  evidence({ project: info.project.name, locale, step: 'try-again', theme: THEMES[1].theme, primary: ocean, ring: retry.ring, behind: retry.behind, lowest: retryLow, source: retry.source });
  await capture(page, info, { id: `${n()}-try-again-ocean-dark-${locale}`, fullPage: false,
    title: `${language}: Try again focused, ocean, dark`,
    check: `Location: the student's space could not be opened (Try again's view), dark ocean theme. Inspect: the ring around "${copy.retry}", reached with Tab. Expected: app.css's ring in the theme's primary (${ocean}); auth.css no longer has its own; ${retryLow}:1 against the page (3:1 required). ${SCOPE}` });
  await page.evaluate(() => {
    const kept = (window as unknown as { __reliefKept?: [string, string] }).__reliefKept;
    if (kept) localStorage.setItem(kept[0], kept[1]);
  });
  await page.unroute(isToken); await page.unroute(isSpaceRead);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: copy.retry, exact: true })).toHaveCount(0, { timeout: 30_000 });
  await page.getByRole('button', { name: copy.signOut, exact: true }).click();
  await page.waitForURL(url => url.pathname === '/login', { timeout: 30_000 });

  // A teacher page for comparison: staff have no theme, so the ring is the default purple, as before.
  await signIn(page, copy, 'adult', teacher);
  await page.waitForURL(url => url.pathname === '/teach', { timeout: 30_000 });
  const purple = themeColors('#663bc4', false).primary;
  await expect.poll(() => shownTheme(page)).toEqual({ mode: 'light', primary: purple });
  const staffLink = page.locator('.app-navigation a').filter({ visible: true }).first();
  await tabTo(page, staffLink);
  const staff = await ringFacts(staffLink);
  expect(staff.ring).toBe(rgb('#663bc4'));
  const staffLow = lowest(staff.ring, staff.behind);
  expect(staffLow).toBeGreaterThanOrEqual(3);
  evidence({ project: info.project.name, locale, step: 'teacher', ring: staff.ring, behind: staff.behind, lowest: staffLow, source: staff.source });
  await capture(page, info, { id: `${n()}-teacher-menu-${locale}`, fullPage: false,
    title: `${language}: a teacher's menu link focused`,
    check: `Location: the teacher home (/teach), signed in as demo.teacher.a@example.test. Inspect: the ring around the first menu link, reached with Tab. Expected: the default purple #663bc4, as before (staff have no theme), ${staffLow}:1 against what it sits on. ${SCOPE}` });
  await page.getByRole('button', { name: copy.signOut, exact: true }).click();
  await page.waitForURL(url => url.pathname === '/login', { timeout: 30_000 });
  evidence({ project: info.project.name, locale, step: 'run', status: 'passed', blockedOperations: blocked });
});
