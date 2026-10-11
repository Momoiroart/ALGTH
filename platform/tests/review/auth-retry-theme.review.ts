import { openSignIn } from '../support/sign-in';
import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { test, expect, type BrowserContext, type Page, type Route, type TestInfo } from '@playwright/test';
import { authEn } from '../../apps/web/src/i18n/auth.en';
import { authTh } from '../../apps/web/src/i18n/auth.th';
import { contrast, themeColors } from '../../apps/web/src/features/shell/themeColors';
import { capture } from './support';

// Owner review pack for Claude's sign-in P3s (claude/auth-p3s-7 0bf6526, Relief's 2 Oct 22:29 P3s on 973eb92): Try
// again's focus ring takes the theme's primary colour, and a dark-theme student's page stays dark while Try again tries
// and after a failed try. From platform/ (PowerShell):
//   $env:REVIEW_TOPIC = 'auth-retry-theme'; pnpm review auth-retry-theme.review.ts
// Then, from a clean checkout of the deck commit: node scripts/review/verify-auth-retry-theme-deck.mjs --pack <pack>
// --source 0bf6526 [--merged-with <master>] [--capture "<run summary>"] [--typecheck-exit <code>].
// Real local synthetic demo sign-in as the student demo.student.ready (public local demo password). The student's theme
// (colour and light or dark) is a browser-only mock of the student_profiles read, so no setting is saved. The failed
// load is a browser-only simulation: this browser's stored sign-in is marked expired and the token refresh and the
// profile reads are aborted (or held, then aborted); the stored sign-in is put back from the page's own copy, so token
// values never leave the page. A guard lets through reads, the student's own sign-in, token refresh and Sign out, and
// blocks every other write, so no app data changes.
const topic = 'auth-retry-theme';
const password = 'LocalDemo!2026'; // the public local synthetic demo password (docs/REVIEW_DECK_STANDARD.md)
const student = 'demo.student.ready';
const studentEmail = `${student}@students.algorithmics.invalid`;
const apiPort = '54321';
const readOnlyRpcs = ['platform_health', 'get_my_course_map'];
type Theme = { color: string; mode: 'light' | 'dark' };
const SCOPE = 'Evidence scope: real local synthetic demo sign-in (demo.student.ready); the theme is a browser-only mock of the student_profiles read (nothing saved); the failed load is a browser-only simulation (the stored sign-in marked expired in this browser, the token refresh and the profile reads aborted or held). Other writes are blocked; no app data changes.';
const VARIANTS = [
  { id: '01-ring-purple-light', name: 'purple (the default), light', theme: { color: '#663bc4', mode: 'light' } },
  { id: '02-ring-purple-dark', name: 'purple (the default), dark', theme: { color: '#663bc4', mode: 'dark' } },
  { id: '03-ring-ocean-light', name: 'ocean, light', theme: { color: '#126b83', mode: 'light' } },
  { id: '04-ring-ocean-dark', name: 'ocean, dark', theme: { color: '#126b83', mode: 'dark' } },
] as const satisfies readonly { id: string; name: string; theme: Theme }[];
/** themeColors' pages, behind the view (it has no background of its own). */
const PAGE = { light: '#f7f8fc', dark: '#151b2b' };

const origin = (info: TestInfo) => new URL(String(info.project.use.baseURL ?? `http://127.0.0.1:${process.env.PW_PORT || 5176}`)).origin;
const parse = (text: string | null) => { try { return JSON.parse(text || '{}') as unknown; } catch { return null; } };
const rgb = (hex: string) => `rgb(${[1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16)).join(', ')})`;
const hex = (color: string) => `#${(color.match(/\d+/g) ?? []).slice(0, 3).map(part => Number(part).toString(16).padStart(2, '0')).join('')}`;

/** One JSON line of evidence in the pack (verification.json is built from these). */
function evidence(record: object) {
  const dir = process.env.REVIEW_DIR;
  if (!dir) throw new Error('Run review packs with: pnpm review');
  mkdirSync(dir, { recursive: true });
  appendFileSync(join(dir, 'theme-checks.jsonl'), `${JSON.stringify(record)}\n`);
}

/** Reads continue; only the student's own sign-in, token refresh and Sign out may write. Blocked writes are recorded. */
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
        if (grant === 'refresh_token' || (grant === 'password' && body?.email === studentEmail && body?.password === password)) return route.continue();
      }
      if (method === 'POST' && url.pathname === '/auth/v1/logout') return route.continue();
      return refuse(`auth_${method}_${url.pathname}`);
    }
    // The home's read-only calls (as auth-signout.review.ts allows them): an empty body, a known read.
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

/** The theme the student_profiles read answers with (browser-only): the real row, with this colour and mode. */
async function mockTheme(page: Page, theme: () => Theme) {
  await page.route(url => url.port === apiPort && url.pathname === '/rest/v1/student_profiles', async route => {
    if (route.request().method() !== 'GET') return route.fallback();
    const response = await route.fetch();
    const body = await response.json() as unknown;
    const set = (row: Record<string, unknown>) => ({ ...row, theme_color: theme().color, theme_mode: theme().mode });
    await route.fulfill({ response, json: Array.isArray(body) ? body.map(set) : body && typeof body === 'object' ? set(body as Record<string, unknown>) : body });
  });
}

/** The page's theme as ThemeSync set it. */
const shownTheme = (page: Page) => page.evaluate(() => ({ mode: document.documentElement.dataset.theme ?? null, primary: document.documentElement.style.getPropertyValue('--color-primary').trim() || null }));

/** Keeps a copy of the stored sign-in in the page, then marks it expired (browser storage only; tokens stay in the page). */
const expireStoredSignIn = (page: Page) => page.evaluate(() => {
  const key = Object.keys(localStorage).find(name => /^sb-.*-auth-token$/.test(name));
  if (!key) throw new Error('no stored sign-in');
  (window as unknown as { __reliefKept: [string, string] }).__reliefKept = [key, localStorage.getItem(key)!];
  const session = JSON.parse(localStorage.getItem(key)!) as { expires_at: number };
  session.expires_at = Math.floor(Date.now() / 1000) - 60;
  localStorage.setItem(key, JSON.stringify(session));
});
/** Puts the stored sign-in back from the page's copy. */
const restoreStoredSignIn = (page: Page) => page.evaluate(() => {
  const kept = (window as unknown as { __reliefKept?: [string, string] }).__reliefKept;
  if (!kept) throw new Error('no copy kept');
  localStorage.setItem(kept[0], kept[1]);
});

const isToken = (url: URL) => url.port === apiPort && url.pathname === '/auth/v1/token';
const isSpaceRead = (url: URL) => url.port === apiPort && /^\/rest\/v1\/(profiles|user_roles)$/.test(url.pathname);

/** Try again's focus ring and what it sits on: the first opaque background above the view. */
const ringFacts = (page: Page) => page.locator('.auth-state .auth-retry').evaluate((button: HTMLElement) => {
  const style = getComputedStyle(button);
  const opaque = (value: string) => { const parts = (value.match(/[\d.]+/g) ?? []).map(Number); return parts.length >= 3 && (parts.length < 4 || parts[3] >= 1); };
  let behind = 'rgb(255, 255, 255)';
  for (let element = button.parentElement; element; element = element.parentElement) { const color = getComputedStyle(element).backgroundColor; if (opaque(color)) { behind = color; break; } }
  return { focusVisible: button.matches(':focus-visible'), focused: document.activeElement === button, outlineColor: style.outlineColor, outlineStyle: style.outlineStyle,
    outlineWidth: style.outlineWidth, outlineOffset: style.outlineOffset, behind, busy: button.getAttribute('aria-busy'), disabled: button.hasAttribute('disabled') };
});

/** Tab from the top of the page until Try again has the focus (a keyboard focus, so :focus-visible applies). */
async function tabToTryAgain(page: Page, copy: typeof authEn | typeof authTh) {
  const tryAgain = page.getByRole('button', { name: copy.retry, exact: true });
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  for (let k = 0; k < 40 && !(await tryAgain.evaluate(button => button === document.activeElement)); k++) await page.keyboard.press('Tab');
  await expect(tryAgain).toBeFocused();
  return tryAgain;
}

for (const locale of ['th', 'en'] as const) test(`Try again in the student's theme, and the theme through a try: ${locale}`, async ({ page, context }, info) => {
  test.skip(process.env.REVIEW_TOPIC !== topic, 'Run with REVIEW_TOPIC=auth-retry-theme and only this review file');
  test.setTimeout(300_000);
  const copy = locale === 'en' ? authEn : authTh;
  const language = locale === 'en' ? 'English' : 'Thai';
  const blocked = await guardWrites(context, origin(info));
  let theme: Theme = VARIANTS[0].theme;
  await mockTheme(page, () => theme);

  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  const choice = page.getByRole('button', { name: copy.student, exact: true });
  await choice.click();
  await expect(choice).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#login-identifier').fill(student);
  await page.locator('#login-password').fill(password);
  await page.locator('form .auth-primary').click();
  await page.waitForURL(url => url.pathname === '/learn', { timeout: 30_000 });

  for (const variant of VARIANTS) {
    // The student's theme (the read answered with this colour and mode), on a fresh page.
    theme = variant.theme;
    await page.reload();
    await page.waitForURL(url => url.pathname === '/learn', { timeout: 30_000 });
    const dark = variant.theme.mode === 'dark';
    const primary = themeColors(variant.theme.color, dark).primary;
    await expect.poll(() => shownTheme(page)).toEqual({ mode: variant.theme.mode, primary });

    // The space cannot be opened: on the next focus the stored sign-in needs a refresh that gets no answer.
    await expireStoredSignIn(page);
    await page.route(isToken, route => route.abort('failed'));
    await page.route(isSpaceRead, route => route.abort('failed'));
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(page.getByRole('alert').filter({ hasText: copy.network })).toBeVisible({ timeout: 30_000 });
    await tabToTryAgain(page, copy);
    const ring = await ringFacts(page);
    const ringContrast = Math.round(contrast(hex(ring.outlineColor), hex(ring.behind)) * 100) / 100;
    expect(ring.focusVisible, 'a keyboard focus').toBe(true);
    expect(ring.outlineColor, 'the ring takes the theme\'s primary colour').toBe(rgb(primary));
    expect(hex(ring.behind), 'the ring sits on the page').toBe(PAGE[variant.theme.mode]);
    expect(ringContrast, 'the ring against the page').toBeGreaterThanOrEqual(3);
    expect(await shownTheme(page), 'the page keeps the student\'s theme').toEqual({ mode: variant.theme.mode, primary });
    evidence({ project: info.project.name, locale, step: variant.id, theme: variant.theme, primary, ring: ring.outlineColor, ringStyle: `${ring.outlineWidth} ${ring.outlineStyle}, offset ${ring.outlineOffset}`, behind: ring.behind, ringContrast, shown: await shownTheme(page) });
    await capture(page, info, { id: `${variant.id}-${locale}`, fullPage: false,
      title: `${language}: Try again focused by the keyboard, ${variant.name}`,
      check: `Location: the student signed in with the ${variant.name} theme, then the space could not be opened (Try again's view). Inspect: the focus ring around "${copy.retry}", reached with Tab. Expected: "${copy.network}"; the ring in the theme's primary colour (${primary}, the same as the button), ${ring.outlineWidth} ${ring.outlineStyle} ${ring.outlineOffset} outside the button, on the ${variant.theme.mode} page (measured ${ringContrast}:1 against it, at least 3:1 required); the page stays ${variant.theme.mode}. ${SCOPE}` });

    if (variant.id !== '04-ring-ocean-dark') {
      await restoreStoredSignIn(page);
      await page.unroute(isToken); await page.unroute(isSpaceRead);
      continue;
    }

    // 05. Try again, pressed with Enter: the stored sign-in is back, but the profile reads are held. The page stays dark.
    await restoreStoredSignIn(page);
    await page.unroute(isToken); await page.unroute(isSpaceRead);
    let release: () => void = () => {};
    const held = new Promise<void>(resolve => { release = resolve; });
    await page.route(isSpaceRead, async (route: Route) => { await held; await route.abort('failed'); });
    const tryAgain = page.getByRole('button', { name: copy.retry, exact: true });
    await page.keyboard.press('Enter');
    await expect(tryAgain).toHaveAttribute('aria-busy', 'true');
    await expect(tryAgain).toBeFocused();
    const trying = await shownTheme(page);
    expect(trying, 'the page stays dark while Try again tries').toEqual({ mode: 'dark', primary });
    const busy = await ringFacts(page);
    expect(busy.disabled, 'Try again is never disabled').toBe(false);
    evidence({ project: info.project.name, locale, step: '05-trying-dark', theme: variant.theme, shown: trying, busy: busy.busy, focused: busy.focused });
    await capture(page, info, { id: `05-trying-dark-${locale}`, fullPage: false,
      title: `${language}: Try again tries, on the dark ocean page`,
      check: `Location: the same view; "${copy.retry}" pressed with Enter while the profile reads are held. Inspect: the button and the page. Expected: the button keeps its colours and shows a spinner (aria-busy), keeps the focus, and the page stays dark ocean (before 0bf6526 it turned light while the space loaded). ${SCOPE}` });

    // 06. The try fails: the failed-try line, the focus still on Try again, the page still dark.
    release();
    await expect(page.getByRole('alert').filter({ hasText: copy.signOutRetry })).toBeVisible({ timeout: 30_000 });
    await expect(tryAgain).not.toHaveAttribute('aria-busy', 'true');
    await expect(tryAgain).toBeFocused();
    const failed = await shownTheme(page);
    expect(failed, 'the page stays dark after a failed try').toEqual({ mode: 'dark', primary });
    evidence({ project: info.project.name, locale, step: '06-failed-try-dark', theme: variant.theme, shown: failed, focused: true, line: copy.signOutRetry });
    await capture(page, info, { id: `06-failed-try-dark-${locale}`, fullPage: false,
      title: `${language}: the try failed; the page stays dark`,
      check: `Location: the same view after the held reads failed. Inspect: the message, the button's focus and the page. Expected: "${copy.signOutRetry}", the focus ring still on "${copy.retry}", and the page still dark ocean (before 0bf6526 it stayed light after a failed try). ${SCOPE}` });

    // Back to normal: the reads answer, Try again opens the space, still dark; then Sign out ends the session.
    await page.unroute(isSpaceRead);
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: copy.retry, exact: true })).toHaveCount(0, { timeout: 30_000 });
    expect(await shownTheme(page), 'the opened space is dark ocean').toEqual({ mode: 'dark', primary });
  }
  await page.getByRole('button', { name: copy.signOut, exact: true }).click();
  await page.waitForURL(url => url.pathname === '/login', { timeout: 30_000 });
  expect(await shownTheme(page), 'signed out: the default light theme').toEqual({ mode: 'light', primary: themeColors('#663bc4', false).primary });
  evidence({ project: info.project.name, locale, step: 'run', status: 'passed', blockedOperations: blocked });
});
