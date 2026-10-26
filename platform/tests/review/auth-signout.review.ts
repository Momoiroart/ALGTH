import { openSignIn, revealSignIn } from '../support/sign-in';
import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { test, expect, type BrowserContext, type Page, type TestInfo } from '@playwright/test';
import { authEn } from '../../apps/web/src/i18n/auth.en';
import { authTh } from '../../apps/web/src/i18n/auth.th';
import { en } from '../../apps/web/src/i18n/en';
import { th } from '../../apps/web/src/i18n/th';
import { workflowEn } from '../../apps/web/src/i18n/workflow.en';
import { workflowTh } from '../../apps/web/src/i18n/workflow.th';
import { capture } from './support';
import { pinAdminLook } from '../support/admin-look';

// Owner review pack for the offline Sign out notice (d4b1c29, Relief 2 Oct 01:00 P3 #2). From platform/:
//   PowerShell: $env:REVIEW_TOPIC = 'auth-signout-notice'; pnpm review auth-signout.review.ts
// Five viewport images x Thai/English x PC/tablet/phone = 30 images, never stitched (fullPage false).
// Real local synthetic demo sign-ins on the review config's own server (http://127.0.0.1:5176/login). The failing
// POST /auth/v1/logout is a browser-only mock (page.route abort): the pictures prove the message and its layout, not
// server behavior. A context-wide guard lets through reads, the demo account's own sign-in/refresh and Sign out, and
// blocks every other write, so no app data changes. No SQL, fixtures or database commands.
// Accounts (public local demo, password LocalDemo!2026): choice "Student" demo.student.ready; choice "Parent, teacher
// or admin" demo.parent.a@example.test, demo.teacher.a@example.test, demo.admin.a@example.test. The second test signs
// each role in on PC and phone for the pack's account card (no pictures, no sign-out) and records it as evidence.
// Then, from a clean checkout of the deck commit: node scripts/review/verify-auth-signout-deck.mjs --pack <pack folder>
// --source <reviewed commit> --typecheck-exit <code> (pictures, evidence, accounts.html, verification.json).
const topic = 'auth-signout-notice';
const password = 'LocalDemo!2026'; // the public local synthetic demo password (docs/REVIEW_DECK_STANDARD.md)
const teacher = 'demo.teacher.a@example.test';
const apiPort = '54321';
const readOnlyRpcs = ['platform_health', 'staff_password_pending', 'get_teaching_context', 'my_pay_summary', 'get_my_course_map'];
const scope = 'Evidence scope: real local synthetic demo sign-in (demo.teacher.a@example.test); the /auth/v1/logout failure is a browser-only mock (the request is aborted in this browser), so this proves the message and layout, not server behavior. Other writes are blocked; no app data changes.';
type Locale = 'th' | 'en';
type Copy = typeof authEn | typeof authTh;
type Failure = { tab: string; phase: string; request: string };
/** `labels` names the pages (tab 1, tab 2) and `phase` the step, so every failed backend answer says where it came from. */
type Guard = { blocked: string[]; failedResponses: Failure[]; labels: Map<Page, string>; phase: string };

const origin = (info: TestInfo) => new URL(String(info.project.use.baseURL ?? `http://127.0.0.1:${process.env.PW_PORT || 5176}`)).origin;
const parse = (text: string | null) => { try { return JSON.parse(text || '{}') as unknown; } catch { return null; } };

/** One JSON line of evidence in the pack (the deck's verification.json is built from these). */
function evidence(name: string, record: object) {
  const dir = process.env.REVIEW_DIR;
  if (!dir) throw new Error('Run review packs with: pnpm review');
  mkdirSync(dir, { recursive: true });
  appendFileSync(join(dir, name), `${JSON.stringify(record)}\n`);
}

/** Reads continue; only the named account's sign-in, token refresh and (when allowed) Sign out may write. */
async function guardWrites(context: BrowserContext, app: string, email: string, allowSignOut: boolean): Promise<Guard> {
  const guard: Guard = { blocked: [], failedResponses: [], labels: new Map(), phase: 'sign-in' };
  await context.route('**/*', async route => {
    const request = route.request(), url = new URL(request.url()), method = request.method();
    const refuse = async (code: string) => { guard.blocked.push(code); await route.fulfill({ status: 403, json: { message: 'Review guard: this pack only reads' } }); };
    if (url.origin === app) return ['GET', 'HEAD'].includes(method) ? route.continue() : refuse(`app_${method}`);
    if (!(url.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(url.hostname) && url.port === apiPort)) return refuse(`origin_${url.host}`);
    if (method === 'OPTIONS') return route.continue();
    if (url.pathname.startsWith('/auth/v1/')) {
      if (method === 'GET' && ['/auth/v1/user', '/auth/v1/settings'].includes(url.pathname)) return route.continue();
      if (method === 'POST' && url.pathname === '/auth/v1/token') {
        const grant = url.searchParams.get('grant_type'), body = parse(request.postData()) as { email?: unknown; password?: unknown } | null;
        if (grant === 'refresh_token' || (grant === 'password' && body?.email === email && body?.password === password)) return route.continue();
      }
      if (allowSignOut && method === 'POST' && url.pathname === '/auth/v1/logout') return route.continue();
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
  context.on('response', response => {
    const url = new URL(response.url());
    if (url.port !== apiPort || response.status() < 400) return;
    let tab = 'unknown';
    try { tab = guard.labels.get(response.frame().page()) ?? 'unknown'; } catch { /* a request without a frame */ }
    guard.failedResponses.push({ tab, phase: guard.phase, request: `${response.request().method()} ${url.pathname} ${response.status()}` });
  });
  return guard;
}

async function signIn(page: Page, copy: Copy, kind: 'student' | 'adult', identifier: string) {
  await revealSignIn(page);
  const choice = page.getByRole('button', { name: kind === 'student' ? copy.student : copy.adult, exact: true });
  await choice.click();
  await expect(choice).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#login-identifier').fill(identifier);
  await page.locator('#login-password').fill(password);
  const submit = page.locator('form .auth-primary');
  await expect(submit).toHaveText(copy.signIn);
  await submit.click();
}

async function teacherHome(page: Page, locale: Locale) {
  const copy = locale === 'en' ? authEn : authTh, shell = locale === 'en' ? en : th, work = locale === 'en' ? workflowEn : workflowTh;
  await page.waitForURL(url => url.pathname === '/teach', { timeout: 30_000 });
  await expect(page.getByRole('heading', { level: 1, name: work.teacherTitle, exact: true })).toBeVisible();
  await expect(page.getByRole('navigation', { name: shell.nav.main })).toBeVisible();
  await expect(page.getByRole('button', { name: copy.signOut, exact: true })).toBeVisible();
}

/** The sign-in page itself: its heading, the chosen language, no account controls, no "We could not connect". */
async function signInPage(page: Page, locale: Locale) {
  const copy = locale === 'en' ? authEn : authTh;
  await page.waitForURL(url => url.pathname === '/login', { timeout: 30_000 });
  await expect(page.locator('.auth-card h1')).toHaveText(copy.login);
  await expect(page.locator('html')).toHaveAttribute('lang', locale);
  await expect(page.locator('.account-signout')).toHaveCount(0);
  await expect(page.getByText(copy.network, { exact: true })).toHaveCount(0);
}

const storedSessions = (page: Page) => page.evaluate(() => Object.keys(localStorage).filter(key => /^sb-.*-auth-token$/.test(key)));

/** Where the notice is and how it reads: on screen, not covered, its role, colours, contrast and size. */
function noticeFacts(page: Page) {
  return page.locator('.auth-card .auth-notice').evaluate((notice: HTMLElement) => {
    const box = notice.getBoundingClientRect(), style = getComputedStyle(notice);
    const rgba = (value: string) => { const match = /rgba?\(([^)]+)\)/.exec(value); if (!match) return null; const [r, g, b, a = 1] = match[1].split(/[\s,/]+/).filter(Boolean).map(Number); return { r, g, b, a }; };
    let background: { r: number; g: number; b: number; a: number } | null = null;
    for (let element: Element | null = notice; element && !background; element = element.parentElement) { const color = rgba(getComputedStyle(element).backgroundColor); if (color && color.a >= 1) background = color; }
    const foreground = rgba(style.color);
    const luminance = ({ r, g, b }: { r: number; g: number; b: number }) => { const f = (v: number) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const contrast = foreground && background ? (Math.max(luminance(foreground), luminance(background)) + 0.05) / (Math.min(luminance(foreground), luminance(background)) + 0.05) : 0;
    const points = [[box.left + 4, box.top + 4], [box.right - 4, box.top + 4], [box.left + 4, box.bottom - 4], [box.right - 4, box.bottom - 4], [box.left + box.width / 2, box.top + box.height / 2]];
    const uncovered = points.every(([x, y]) => { const hit = document.elementFromPoint(x, y); return !!hit && (hit === notice || notice.contains(hit)); });
    const fixedOverlaps = [...document.querySelectorAll('body *')].filter(element => {
      const position = getComputedStyle(element).position; if (position !== 'fixed' && position !== 'sticky') return false;
      if (element.contains(notice)) return false;
      const rect = element.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 && rect.left < box.right && rect.right > box.left && rect.top < box.bottom && rect.bottom > box.top;
    }).map(element => `${element.tagName.toLowerCase()}.${String(element.className)}`);
    const card = notice.closest('.auth-card')!, heading = card.querySelector('h1')!.getBoundingClientRect();
    return {
      box: { top: Math.round(box.top), bottom: Math.round(box.bottom), left: Math.round(box.left), right: Math.round(box.right), width: Math.round(box.width), height: Math.round(box.height) },
      viewport: { width: innerWidth, height: innerHeight, scrollY: Math.round(scrollY) },
      inViewport: box.top >= 0 && box.left >= 0 && box.bottom <= innerHeight && box.right <= innerWidth,
      belowHeading: box.top >= heading.bottom,
      uncovered, fixedOverlaps,
      role: notice.getAttribute('role'), tag: notice.tagName.toLowerCase(), className: notice.className,
      color: style.color, background: background ? `rgb(${background.r}, ${background.g}, ${background.b})` : null, contrast: Math.round(contrast * 100) / 100,
      fontSize: style.fontSize, lineHeight: style.lineHeight, fontWeight: style.fontWeight,
      clipped: notice.scrollWidth > notice.clientWidth + 1 || notice.scrollHeight > notice.clientHeight + 1,
      pageOverflowX: document.documentElement.scrollWidth - innerWidth,
    };
  });
}

for (const locale of ['th', 'en'] as const) test(`offline sign-out notice: ${locale}`, async ({ page, context }, info) => {
  test.skip(process.env.REVIEW_TOPIC !== topic, 'Run with REVIEW_TOPIC=auth-signout-notice and only this review file');
  test.setTimeout(420_000);
  const copy = locale === 'en' ? authEn : authTh, work = locale === 'en' ? workflowEn : workflowTh;
  const language = locale === 'en' ? 'English' : 'Thai';
  const guard = await guardWrites(context, origin(info), teacher, true);
  guard.labels.set(page, 'tab 1');

  // Sign in as the teacher through the app's own form, in the chosen language.
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await signIn(page, copy, 'adult', teacher);
  await teacherHome(page, locale);

  // 01. Sign out while POST /auth/v1/logout fails in this browser only (the request never reaches the server).
  const isLogout = (url: URL) => url.pathname === '/auth/v1/logout';
  const logoutAttempts: string[] = [];
  guard.phase = '01 offline sign-out';
  await page.route(isLogout, async route => {
    logoutAttempts.push(route.request().method());
    if (route.request().method() === 'POST') await route.abort('failed'); else await route.continue();
  });
  // ffc0035 (Relief's 12:15 P3 #1): the sign-in form must not move once /login shows. Every frame from the first one
  // with the sign-in button records its top, through the spoken twin's 250 ms delay.
  await page.evaluate(() => {
    const w = window as unknown as { reviewSignInTops: number[] };
    w.reviewSignInTops = [];
    const tick = () => {
      const button = document.querySelector('.auth-card .auth-primary');
      if (button) w.reviewSignInTops.push(Math.round(button.getBoundingClientRect().top + window.scrollY));
      if (w.reviewSignInTops.length < 90) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await page.getByRole('button', { name: copy.signOut, exact: true }).click();
  await signInPage(page, locale);
  // Two parts since ffc0035: the copy the eye sees, at once and aria-hidden, and a visually hidden status twin that
  // speaks the same text a moment later.
  const visible = page.locator('.auth-card .auth-notice');
  await expect(visible).toHaveText(copy.signedOutOffline);
  await expect(visible).toHaveAttribute('aria-hidden', 'true');
  const notice = page.locator('.auth-card').getByRole('status');
  await expect(notice).toHaveCount(1);
  await expect(notice).toHaveText(copy.signedOutOffline);
  await expect(notice).toHaveClass(/(^|\s)auth-sr-only(\s|$)/);
  const twin = await notice.evaluate((element: HTMLElement) => { const box = element.getBoundingClientRect(), style = getComputedStyle(element); return { width: box.width, height: box.height, display: style.display, visibility: style.visibility, position: style.position }; });
  expect(twin.width <= 1 && twin.height <= 1, 'the spoken twin takes no visible space').toBe(true);
  expect([twin.display, twin.visibility], 'the spoken twin is not removed from the accessibility tree').toEqual([expect.not.stringMatching(/^none$/), 'visible']);
  await expect.poll(() => page.evaluate(() => (window as unknown as { reviewSignInTops: number[] }).reviewSignInTops.length), { timeout: 10_000 }).toBeGreaterThanOrEqual(30);
  const tops = await page.evaluate(() => (window as unknown as { reviewSignInTops: number[] }).reviewSignInTops);
  expect(Math.max(...tops) - Math.min(...tops), `the sign-in button never moves once /login shows (${tops.length} frames)`).toBeLessThanOrEqual(1);
  expect(logoutAttempts.filter(method => method === 'POST'), 'exactly one Sign out request, aborted in the browser').toHaveLength(1);
  expect(await storedSessions(page), 'this browser keeps no stored sign-in').toEqual([]);
  const facts = await noticeFacts(page);
  expect(facts.role, 'the visible copy is not the live region (its twin speaks)').toBeNull();
  expect(facts.belowHeading, 'the notice sits under the "Welcome back" heading').toBe(true);
  expect(facts.inViewport, 'the whole notice is on the first screen, without scrolling').toBe(true);
  expect(facts.uncovered, 'nothing is drawn over the notice').toBe(true);
  expect(facts.fixedOverlaps, 'no fixed or sticky bar overlaps the notice').toEqual([]);
  expect(facts.clipped, 'the text is not cut off').toBe(false);
  expect(facts.pageOverflowX, 'no sideways scrolling').toBeLessThanOrEqual(1);
  expect(parseFloat(facts.fontSize)).toBeGreaterThanOrEqual(14);
  expect(facts.contrast, 'WCAG AA contrast for 14px text').toBeGreaterThanOrEqual(4.5);
  expect(facts.color, 'not the red error colour').not.toBe('rgb(156, 38, 61)');
  evidence('notice-checks.jsonl', { project: info.project.name, locale, step: '01-offline-notice', text: copy.signedOutOffline, logoutAttempts, storedSessions: [], facts, twin, signInButtonTops: { frames: tops.length, min: Math.min(...tops), max: Math.max(...tops) },
    intendedByAuthNoticeRule: { color: 'rgb(61, 53, 80)', lineHeight: '1.6 (22.4px at 14px)' } });
  await capture(page, info, { id: `01-offline-notice-${locale}`, fullPage: false,
    title: `${language}: sign-in page after a Sign out that could not reach the server`,
    check: `Location: Teacher (choice “${copy.adult}”, demo.teacher.a@example.test) → teacher home → top-bar “${copy.signOut}”, while the sign-out request fails. Inspect: the box under “${copy.login}”. Expected: exactly “${copy.signedOutOffline}” in a calm lilac box (not the red error style), there from the first frame so the form below never moves (checked frame by frame), with its screen-reader twin (role=status, visually hidden) speaking the same words a moment later; fully on the first screen and not covered by the header or the scene; no “${copy.network}” error and no account controls; this browser keeps no stored sign-in. ${scope}` });
  await page.unroute(isLogout);
  // The same document from here to step 04 (no reload), so step 04 checks the very state that showed this notice.
  await page.evaluate(() => { (window as unknown as { reviewSameDocument?: boolean }).reviewSameDocument = true; });

  // 02. Sign in again in the same tab: the notice ends at this sign-in.
  guard.phase = '02 sign in again';
  await signIn(page, copy, 'adult', teacher);
  await teacherHome(page, locale);
  await expect(page.locator('.auth-notice:not(:empty)')).toHaveCount(0);
  await expect(page.getByText(copy.signedOutOffline)).toHaveCount(0);
  await capture(page, info, { id: `02-signed-in-again-${locale}`, fullPage: false,
    title: `${language}: signed in again, the notice is gone`,
    check: `Location: the same tab → choice “${copy.adult}” → sign in again as the teacher. Inspect: the teacher home (“${work.teacherTitle}”). Expected: the home opens as usual with the menu and “${copy.signOut}”; the notice is nowhere on the page. Evidence scope: real local demo sign-in; reads only (other writes blocked).` });

  // 03. An ordinary Sign out from a second tab of the same browser, with the server reachable: no notice.
  const second = await context.newPage();
  guard.labels.set(second, 'tab 2');
  try {
    guard.phase = '03 second tab';
    await second.goto('/teach');
    await teacherHome(second, locale);
    guard.phase = '03 ordinary sign-out';
    await second.getByRole('button', { name: copy.signOut, exact: true }).click();
    await signInPage(second, locale);
    await expect(second.locator('.auth-notice:not(:empty)')).toHaveCount(0);
    await expect(second.locator('.auth-card [role="status"]:not(:empty)')).toHaveCount(0);
    expect(await storedSessions(second)).toEqual([]);
    await capture(second, info, { id: `03-ordinary-signout-${locale}`, fullPage: false,
      title: `${language}: an ordinary Sign out shows no notice`,
      check: `Location: a second tab of the same browser, signed in as the teacher → top-bar “${copy.signOut}” with the server reachable. Inspect: the sign-in page. Expected: the ordinary sign-in page (“${copy.login}”) with no notice box and no error. Evidence scope: real local demo sign-out, not mocked (the app's usual Sign out).` });

    // 04. The first tab follows that sign-out by itself (no focus, no reload) and must not bring back the notice of 01.
    await signInPage(page, locale);
    expect(await page.evaluate(() => (window as unknown as { reviewSameDocument?: boolean }).reviewSameDocument), 'the first tab was never reloaded').toBe(true);
    await expect(page.locator('.auth-notice:not(:empty)')).toHaveCount(0);
    await expect(page.getByText(copy.signedOutOffline)).toHaveCount(0);
    await capture(page, info, { id: `04-first-tab-no-stale-notice-${locale}`, fullPage: false,
      title: `${language}: the first tab after that sign-out, no old notice`,
      check: `Location: the first tab (the one that showed picture 01 and signed in again in 02), still open after the second tab signed out. Inspect: the sign-in page it returns to by itself. Expected: no notice: the notice of picture 01 ended at the sign-in of picture 02 and does not come back. Evidence scope: real local demo session following the sign-out of the other tab (shared browser storage), no mock.` });
  } finally { await second.close(); }

  // 05. A Sign out that cannot finish (68e84f6): the access token has expired and the server is unreachable, so auth-js
  // can neither refresh nor send /logout and keeps the session. The account controls say so ("Please try again in a
  // minute": auth-js keeps a failed refresh for about 60 s) and the person is not shown as signed out.
  guard.phase = '05 sign in for the failed sign-out';
  await signIn(page, copy, 'adult', teacher);
  await teacherHome(page, locale);
  const isApi = (url: URL) => url.port === apiPort;
  await page.evaluate(() => {
    const key = Object.keys(localStorage).find(name => /^sb-.*-auth-token$/.test(name))!;
    const session = JSON.parse(localStorage.getItem(key)!) as { expires_at: number };
    session.expires_at = Math.floor(Date.now() / 1000) - 60;
    localStorage.setItem(key, JSON.stringify(session));
  });
  guard.phase = '05 failed sign-out';
  await page.route(isApi, route => route.abort('failed'));
  await page.getByRole('button', { name: copy.signOut, exact: true }).click();
  const retry = page.getByRole('alert').filter({ hasText: copy.signOutRetry });
  await expect(retry).toBeVisible({ timeout: 45_000 });
  expect(new URL(page.url()).pathname, 'this device stays signed in, on the teacher home').toBe('/teach');
  await expect(page.getByRole('button', { name: copy.signOut, exact: true })).toBeVisible();
  expect((await storedSessions(page)).length, 'the sign-in is still stored on this device').toBe(1);
  await expect(page.locator('.auth-notice:not(:empty)')).toHaveCount(0);
  await retry.scrollIntoViewIfNeeded();
  await capture(page, info, { id: `05-failed-signout-${locale}`, fullPage: false,
    title: `${language}: a Sign out that could not finish, still signed in`,
    check: `Location: Teacher (choice “${copy.adult}”, demo.teacher.a@example.test) → teacher home → the access token has expired and the server is unreachable → top-bar “${copy.signOut}”. Inspect: the message at the account controls, and the page behind it. Expected: exactly “${copy.signOutRetry}”, the teacher home and its “${copy.signOut}” button still shown, and no “signed out” notice: this device was not signed out, and the app says so. Evidence scope: real local demo sign-in; the unreachable server (every API request aborted in this browser) and the expired token (stored expiry moved 60 s back) are browser-only simulations.` });
  evidence('notice-checks.jsonl', { project: info.project.name, locale, step: '05-failed-signout', text: copy.signOutRetry, path: '/teach', stored: true });
  // The server is back. auth-js keeps the failed refresh for about 60 s, so press Sign out again until it finishes.
  await page.unroute(isApi);
  guard.phase = '05 sign out after the server is back';
  let presses = 0;
  while (new URL(page.url()).pathname !== '/login' && presses < 4) {
    presses++;
    await page.getByRole('button', { name: copy.signOut, exact: true }).click();
    const done = await page.waitForURL(url => url.pathname === '/login', { timeout: 30_000 }).then(() => true, () => false);
    if (!done) await page.waitForTimeout(5_000);
  }
  await signInPage(page, locale);
  expect(await storedSessions(page), 'the final Sign out cleared this browser').toEqual([]);
  evidence('notice-checks.jsonl', { project: info.project.name, locale, step: '05-cleanup', presses });

  expect(guard.blocked, 'no write other than sign-in, refresh and Sign out was attempted').toEqual([]);
  // Only one kind of failed answer is expected, and only after the ordinary Sign out: tab 1 still shows the teacher home
  // for a moment after tab 2 ended the session, and a read it makes then goes out without a session (401). That is the
  // multi-tab setup of this pack, not the change under review; it is recorded, everything else must answer.
  const afterSignOut = (failure: Failure) => failure.tab === 'tab 1' && ['03 ordinary sign-out', '05 sign out after the server is back'].includes(failure.phase) && /^(GET|HEAD|POST) \/rest\/v1\/\S+ 401$/.test(failure.request);
  expect(guard.failedResponses.filter(failure => !afterSignOut(failure)), 'every backend read answered without an HTTP error').toEqual([]);
  evidence('notice-checks.jsonl', { project: info.project.name, locale, step: 'run', status: 'passed', blockedOperations: guard.blocked.length,
    failedResponses: guard.failedResponses.length, toleratedAfterOrdinarySignOut: guard.failedResponses.filter(afterSignOut) });
});

// 06-07 (claude/auth-p3s-4 9ea3352: Relief's 03:38 later defects and its 15:37 round). The sign-in form names a
// connection problem, also when the password was accepted but the person's space could not be read; the view of a space
// that could not be opened keeps Try again focused through a failed try and says each failed try anew.
for (const locale of ['th', 'en'] as const) test(`sign-in and opening failures: ${locale}`, async ({ page, context }, info) => {
  test.skip(process.env.REVIEW_TOPIC !== topic, 'Run with REVIEW_TOPIC=auth-signout-notice and only this review file');
  test.setTimeout(300_000);
  const copy = locale === 'en' ? authEn : authTh;
  const language = locale === 'en' ? 'English' : 'Thai';
  const guard = await guardWrites(context, origin(info), teacher, true);
  guard.labels.set(page, 'tab 1');
  const isToken = (url: URL) => url.port === apiPort && url.pathname === '/auth/v1/token';
  const isSpaceRead = (url: URL) => url.port === apiPort && /^\/rest\/v1\/(profiles|user_roles)$/.test(url.pathname);
  const formError = page.locator('.auth-card [role="alert"]');
  const failureScope = 'Evidence scope: real local synthetic demo sign-in (demo.teacher.a@example.test); the unreachable server is a browser-only simulation (those requests are aborted in this browser), so no server or account state changes.';

  // 06. No answer to Sign in: the form says it could not connect, not that the password is wrong.
  guard.phase = '06 sign-in, network down';
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await page.route(isToken, route => route.abort('failed'));
  await signIn(page, copy, 'adult', teacher);
  await expect(formError).toHaveText(copy.network, { timeout: 30_000 });
  expect(new URL(page.url()).pathname).toBe('/login');
  evidence('failure-checks.jsonl', { project: info.project.name, locale, step: '06-signin-network', text: copy.network, path: '/login' });
  await capture(page, info, { id: `06-signin-network-${locale}`, fullPage: false,
    title: `${language}: Sign in while the server cannot be reached`,
    check: `Location: sign-in page, choice “${copy.adult}”, demo.teacher.a@example.test with the right password, while the sign-in request gets no answer. Inspect: the line under the form. Expected: exactly “${copy.network}”, not “${copy.invalid}” (the password was never checked); still the sign-in page. ${failureScope}` });
  await page.unroute(isToken);

  // 06b. The password is accepted, but the person's space cannot be read: the form still says it could not connect.
  guard.phase = '06b sign-in, space read fails';
  await page.route(isSpaceRead, route => route.abort('failed'));
  await page.locator('form .auth-primary').click();
  await expect(formError).toHaveText(copy.network, { timeout: 30_000 });
  expect(new URL(page.url()).pathname).toBe('/login');
  evidence('failure-checks.jsonl', { project: info.project.name, locale, step: '06b-signin-half', text: copy.network, path: '/login' });
  await capture(page, info, { id: `06b-signin-half-${locale}`, fullPage: false,
    title: `${language}: the password is accepted, but the account cannot be opened`,
    check: `Location: the same form submitted again; the sign-in is accepted, but the reads of the person's profile and roles get no answer. Inspect: the line under the form. Expected: “${copy.network}” under the form (before 9ea3352 the button went back to “${copy.signIn}” with no message). ${failureScope}` });
  await page.unroute(isSpaceRead);
  // This tab holds a session now: sign out through the app before the next step. Since a1d17c4 that Sign out also
  // clears the attempt's line on this same page (Relief's 17:00 P3 #1), so no fresh /login is needed.
  const signedIn = await page.getByRole('button', { name: copy.signOut, exact: true }).isVisible();
  evidence('failure-checks.jsonl', { project: info.project.name, locale, step: '06b-signout-shown', signOutShownOnLogin: signedIn });
  expect(signedIn, 'the half-done sign-in offers Sign out on the sign-in page').toBe(true);
  await page.getByRole('button', { name: copy.signOut, exact: true }).click();
  await expect(page.getByRole('button', { name: copy.signOut, exact: true })).toHaveCount(0, { timeout: 15_000 });
  expect(new URL(page.url()).pathname).toBe('/login');
  await expect(formError).toHaveCount(0);
  evidence('failure-checks.jsonl', { project: info.project.name, locale, step: '06b-signout-clears', cleared: true, path: '/login' });
  await signInPage(page, locale);
  expect(await storedSessions(page), 'the half-done sign-in is signed out').toEqual([]);

  // 07a. Signed in, but the person's space cannot be opened (reload while its reads get no answer).
  guard.phase = '07 sign in for the space failure';
  await signIn(page, copy, 'adult', teacher);
  await teacherHome(page, locale);
  guard.phase = '07a space cannot be opened';
  await page.route(isSpaceRead, route => route.abort('failed'));
  await page.reload();
  const tryAgain = page.getByRole('button', { name: copy.retry, exact: true });
  await expect(tryAgain).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole('alert').filter({ hasText: copy.network })).toBeVisible();
  // a1d17c4 (Relief's 17:00 P3 #2): Try again is the view's one action, in the primary colours; WCAG text contrast.
  const retryContrast = await tryAgain.evaluate((button) => {
    const channels = (value: string) => (value.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
    const luminance = (rgb: number[]) => {
      const [r, g, b] = rgb.map(v => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const style = getComputedStyle(button);
    const [light, dark] = [luminance(channels(style.color)), luminance(channels(style.backgroundColor))].sort((a, b) => b - a);
    return Math.round(((light + 0.05) / (dark + 0.05)) * 100) / 100;
  });
  expect(retryContrast, 'Try again text contrast').toBeGreaterThanOrEqual(4.5);
  evidence('failure-checks.jsonl', { project: info.project.name, locale, step: '07a-space-failed', text: copy.network, path: new URL(page.url()).pathname, retryContrast });
  await capture(page, info, { id: `07a-space-failed-${locale}`, fullPage: false,
    title: `${language}: the teacher's space could not be opened`,
    check: `Location: teacher signed in, then the page reloaded while the profile and role reads get no answer. Inspect: the message and the button in the page's centre. Expected: “${copy.network}” and the button “${copy.retry}” in the primary colours, white on purple (measured text contrast ${retryContrast}:1, at least 4.5:1 required). ${failureScope}` });

  // 07b. A failed Try again, pressed with the keyboard: the button keeps the focus, and the failure is said anew.
  guard.phase = '07b a failed Try again';
  await tryAgain.focus();
  await page.keyboard.press('Enter');
  const failedAgain = page.getByRole('alert').filter({ hasText: copy.signOutRetry });
  await expect(failedAgain).toBeVisible({ timeout: 30_000 });
  await expect(tryAgain).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('alert').filter({ hasText: copy.signOutRetry })).toBeVisible({ timeout: 30_000 });
  await expect(tryAgain).toBeFocused();
  evidence('failure-checks.jsonl', { project: info.project.name, locale, step: '07b-space-retry-failed', text: copy.signOutRetry, focusedAfterTwoTries: true });
  await capture(page, info, { id: `07b-space-retry-failed-${locale}`, fullPage: false,
    title: `${language}: Try again failed twice; the focus stays on it`,
    check: `Location: the same view; “${copy.retry}” focused and pressed twice with Enter while the reads still get no answer. Inspect: the message and the focus ring on the button. Expected: “${copy.signOutRetry}” (said again after each failed try) and the focus ring still on “${copy.retry}” (checked after each press). ${failureScope}` });

  // Back to normal: the reads answer again; reload, then sign out through the app.
  await page.unroute(isSpaceRead);
  guard.phase = '07 sign out after the server is back';
  await page.reload();
  await teacherHome(page, locale);
  await page.getByRole('button', { name: copy.signOut, exact: true }).click();
  await signInPage(page, locale);
  expect(await storedSessions(page), 'the final Sign out cleared this browser').toEqual([]);
  expect(guard.blocked, 'no write other than sign-in, refresh and Sign out was attempted').toEqual([]);
  const afterSignOut = (failure: Failure) => failure.phase === '07 sign out after the server is back' && /^(GET|HEAD|POST) \/rest\/v1\/\S+ 401$/.test(failure.request);
  expect(guard.failedResponses.filter(failure => !afterSignOut(failure)), 'every backend read answered without an HTTP error').toEqual([]);
  evidence('failure-checks.jsonl', { project: info.project.name, locale, step: 'run', status: 'passed', blockedOperations: guard.blocked.length, failedResponses: guard.failedResponses.length });
});

// The account card: every advertised public demo role signs in on this server (PC and phone, as in the accepted payroll
// pack). Reads only; no pictures; each role in its own browser context, closed without a Sign out.
const roles = [
  { role: 'student', kind: 'student', identifier: 'demo.student.ready', home: '/learn' },
  { role: 'parent', kind: 'adult', identifier: 'demo.parent.a@example.test', home: '/family' },
  { role: 'teacher', kind: 'adult', identifier: 'demo.teacher.a@example.test', home: '/teach' },
  { role: 'admin', kind: 'adult', identifier: 'demo.admin.a@example.test', home: '/admin' },
] as const;

test('account card: the four public demo roles sign in on this server', async ({ browser }, info) => {
  test.skip(process.env.REVIEW_TOPIC !== topic, 'Run with REVIEW_TOPIC=auth-signout-notice and only this review file');
  test.skip(info.project.name === 'tablet', 'PC and phone, as in the accepted payroll account checks');
  test.setTimeout(240_000);
  const use = info.project.use, app = origin(info);
  for (const actor of roles) {
    const context = await browser.newContext({ baseURL: app, viewport: use.viewport ?? null, isMobile: use.isMobile, hasTouch: use.hasTouch, reducedMotion: 'reduce' });
    await pinAdminLook(context, 'off'); // the old admin look on purpose (Y3 made the new look the default)
    try {
      const email = actor.kind === 'student' ? `${actor.identifier}@students.algorithmics.invalid` : actor.identifier;
      const guard = await guardWrites(context, app, email, false);
      const page = await context.newPage();
      guard.labels.set(page, actor.role); guard.phase = 'role sign-in';
      await openSignIn(page);
      await page.locator('.language-switch select').selectOption('en');
      await signIn(page, authEn, actor.kind, actor.identifier);
      await page.waitForURL(url => url.pathname === actor.home, { timeout: 30_000 });
      let inspected: string;
      if (actor.role === 'student') { await expect(page.locator('.student-home .student-hero h1')).toBeVisible(); inspected = 'student home (hero), no lesson opened'; }
      else if (actor.role === 'parent') { await expect(page.locator('.family-child-hero h2')).not.toBeEmpty(); await expect(page.locator('#family-calendar .fam-calendar-grid')).toBeVisible(); inspected = 'linked child and calendar'; }
      else if (actor.role === 'teacher') { await expect(page.getByRole('heading', { level: 1, name: workflowEn.teacherTitle, exact: true })).toBeVisible(); inspected = 'teacher home'; }
      else { await expect(page.getByRole('heading', { level: 1, name: workflowEn.adminTitle, exact: true })).toBeVisible(); inspected = 'admin home'; }
      await expect(page.getByRole('button', { name: authEn.signOut, exact: true })).toBeVisible();
      await page.waitForLoadState('networkidle', { timeout: 20_000 });
      expect(guard.blocked, `${actor.role}: no write attempted`).toEqual([]);
      expect(guard.failedResponses, `${actor.role}: reads answered without HTTP errors`).toEqual([]);
      evidence('role-checks.jsonl', { role: actor.role, identifier: actor.identifier, choice: actor.kind === 'student' ? authEn.student : authEn.adult, device: info.project.name,
        viewport: use.viewport, status: 'verified', finalPath: new URL(page.url()).pathname, inspected, blockedOperations: 0, failedResponses: 0 });
    } finally { await context.close(); }
  }
});
