import { openSignIn, revealSignIn } from '../support/sign-in';
import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { test, expect, type Page } from '@playwright/test';
import { authEn } from '../../apps/web/src/i18n/auth.en';
import { authTh } from '../../apps/web/src/i18n/auth.th';
import { workflowEn } from '../../apps/web/src/i18n/workflow.en';
import { workflowTh } from '../../apps/web/src/i18n/workflow.th';
import { capture } from './support';

// QA defect evidence for d4b1c29's offline Sign out notice (not an Owner deck). From platform/, PowerShell:
//   $env:REVIEW_TOPIC = 'auth-signout-expired-token'; $env:REVIEW_DIR = 'C:/prototype1/review/qa/<YYYY-MM-DD_HHMM>_auth-signout-expired-token'
//   pnpm review auth-signout-expired.review.ts --project=desktop
// Case: Sign out while the server cannot be reached AND this device's access token has already expired (a laptop that
// slept past the token's hour, or an outage longer than it). Real local demo teacher sign-in; the unreachable server is
// a browser-only mock (every request to the local API aborted) and the expiry is simulated by moving the stored
// session's expires_at 60 s into the past (browser storage only). Token values are never read out or logged.
// It records what the app says, whether this browser still stores the sign-in, and whether the teacher comes back
// signed in by itself once the server is reachable again. A real Sign out at the end ends the demo teacher's sessions.
const topic = 'auth-signout-expired-token';
const password = 'LocalDemo!2026'; // the public local synthetic demo password (docs/REVIEW_DECK_STANDARD.md)
const teacher = 'demo.teacher.a@example.test';
const apiPort = '54321';
type Locale = 'th' | 'en';

/** As in auth-signout.review.ts: reads continue; only the teacher's own sign-in, token refresh and Sign out may write. */
async function guardWrites(page: Page, app: string) {
  const blocked: string[] = [];
  const readOnlyRpcs = ['platform_health', 'staff_password_pending', 'get_teaching_context', 'my_pay_summary'];
  const parse = (text: string | null) => { try { return JSON.parse(text || '{}') as Record<string, unknown>; } catch { return null; } };
  await page.context().route('**/*', async route => {
    const request = route.request(), url = new URL(request.url()), method = request.method();
    const refuse = async (code: string) => { blocked.push(code); await route.fulfill({ status: 403, json: { message: 'Review guard: this check only reads' } }); };
    if (url.origin === app) return ['GET', 'HEAD'].includes(method) ? route.continue() : refuse(`app_${method}`);
    if (!(url.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(url.hostname) && url.port === apiPort)) return refuse(`origin_${url.host}`);
    if (method === 'OPTIONS' || (['GET', 'HEAD'].includes(method) && (url.pathname.startsWith('/rest/v1/') || ['/auth/v1/user', '/auth/v1/settings'].includes(url.pathname)))) return route.continue();
    if (method === 'POST' && url.pathname === '/auth/v1/token') {
      const grant = url.searchParams.get('grant_type'), body = parse(request.postData());
      if (grant === 'refresh_token' || (grant === 'password' && body?.email === teacher && body?.password === password)) return route.continue();
    }
    if (method === 'POST' && url.pathname === '/auth/v1/logout') return route.continue();
    const rpc = /^\/rest\/v1\/rpc\/([a-z_]+)$/.exec(url.pathname)?.[1], body = parse(request.postData());
    if (method === 'POST' && rpc && readOnlyRpcs.includes(rpc) && body && !Array.isArray(body) && Object.keys(body).length === 0) return route.continue();
    return refuse(`${method}_${url.pathname}`);
  });
  return blocked;
}

function evidence(record: object) {
  const dir = process.env.REVIEW_DIR;
  if (!dir) throw new Error('Run review packs with: pnpm review');
  mkdirSync(dir, { recursive: true });
  appendFileSync(join(dir, 'repro.jsonl'), `${JSON.stringify(record)}\n`);
}

async function signInTeacher(page: Page, locale: Locale) {
  await revealSignIn(page);
  const copy = locale === 'en' ? authEn : authTh, work = locale === 'en' ? workflowEn : workflowTh;
  await page.getByRole('button', { name: copy.adult, exact: true }).click();
  await page.locator('#login-identifier').fill(teacher);
  await page.locator('#login-password').fill(password);
  await page.locator('form .auth-primary').click();
  await page.waitForURL(url => url.pathname === '/teach', { timeout: 30_000 });
  await expect(page.getByRole('heading', { level: 1, name: work.teacherTitle, exact: true })).toBeVisible();
}

/** Whether this browser still stores a sign-in: presence facts only, never the tokens themselves. */
const stored = (page: Page) => page.evaluate(() => {
  const key = Object.keys(localStorage).find(name => /^sb-.*-auth-token$/.test(name));
  const session = key ? JSON.parse(localStorage.getItem(key) || 'null') as { refresh_token?: unknown; expires_at?: number; user?: { email?: string } } | null : null;
  return { kept: !!session, hasRefreshToken: typeof session?.refresh_token === 'string' && session.refresh_token.length > 0,
    accessTokenExpired: !!session?.expires_at && session.expires_at * 1000 < Date.now(), email: session?.user?.email ?? null };
});

for (const locale of ['en', 'th'] as const) test(`sign out with an expired token while the server is unreachable: ${locale}`, async ({ page, context }, info) => {
  test.skip(process.env.REVIEW_TOPIC !== topic, 'Run with REVIEW_TOPIC=auth-signout-expired-token and only this review file');
  test.skip(info.project.name !== 'desktop', 'One viewport is enough for this defect evidence');
  test.setTimeout(300_000);
  const copy = locale === 'en' ? authEn : authTh;
  const language = locale === 'en' ? 'English' : 'Thai';
  // Every auth request after the Sign out press, so a password sign-in could not go unnoticed.
  const authRequests: string[] = [];
  let watching = false;
  context.on('request', request => {
    const url = new URL(request.url());
    if (watching && url.port === apiPort && url.pathname.startsWith('/auth/v1/')) authRequests.push(`${request.method()} ${url.pathname}${url.searchParams.get('grant_type') ? `?grant_type=${url.searchParams.get('grant_type')}` : ''}`);
  });

  const guard = { blocked: await guardWrites(page, new URL(String(info.project.use.baseURL ?? `http://127.0.0.1:${process.env.PW_PORT || 5176}`)).origin) };
  await openSignIn(page);
  await page.locator('.language-switch select').selectOption(locale);
  await signInTeacher(page, locale);

  // The server cannot be reached from this browser: every request to the local API is aborted and recorded.
  const aborted: string[] = [];
  const isApi = (url: URL) => url.port === apiPort;
  await page.route(isApi, async route => {
    const url = new URL(route.request().url());
    aborted.push(`${route.request().method()} ${url.pathname}${url.searchParams.get('grant_type') ? `?grant_type=${url.searchParams.get('grant_type')}` : ''}`);
    await route.abort('failed');
  });
  // This device's access token has expired: its stored expiry moves 60 s into the past (browser storage only).
  await page.evaluate(() => {
    const key = Object.keys(localStorage).find(name => /^sb-.*-auth-token$/.test(name));
    if (!key) throw new Error('no stored sign-in');
    const session = JSON.parse(localStorage.getItem(key)!) as { expires_at: number };
    session.expires_at = Math.floor(Date.now() / 1000) - 60;
    localStorage.setItem(key, JSON.stringify(session));
  });
  const beforeSignOut = await stored(page);

  watching = true;
  await page.getByRole('button', { name: copy.signOut, exact: true }).click();
  // Either outcome is recorded: the sign-in page (with or without the notice) or "We could not connect" on the home.
  const retryAlert = page.getByRole('alert').filter({ hasText: copy.network });
  await Promise.race([
    page.waitForURL(url => url.pathname === '/login', { timeout: 30_000 }).then(() => 'login', () => null),
    retryAlert.waitFor({ timeout: 30_000 }).then(() => 'retry', () => null),
  ]);
  await page.waitForTimeout(500);
  const notice = page.locator('.auth-card').getByRole('status');
  const afterSignOut = { path: new URL(page.url()).pathname, notice: (await notice.count()) ? await notice.textContent() : null,
    retryAlert: (await retryAlert.count()) ? await retryAlert.textContent() : null, storage: await stored(page) };
  const defect = afterSignOut.path === '/login' && afterSignOut.notice === copy.signedOutOffline && afterSignOut.storage.kept;
  evidence({ locale, step: 'sign-out', beforeSignOut, afterSignOut, abortedRequests: [...aborted], defect });
  await capture(page, info, { id: `01-notice-while-sign-in-kept-${locale}`, fullPage: false,
    title: `${language}: “signed out on this device”, while the browser still keeps the sign-in`,
    check: `Location: Teacher (demo.teacher.a@example.test) → teacher home → the server becomes unreachable and this device's access token has expired → top-bar “${copy.signOut}”. Inspect: the box under “${copy.login}”, and what the browser stores. Expected: the app does not say this device is signed out unless it is (otherwise “${copy.network}”). Observed: path ${afterSignOut.path}; notice: ${afterSignOut.notice ? `“${afterSignOut.notice}”` : 'none'}; the browser still stores the sign-in: ${afterSignOut.storage.kept ? `yes (${afterSignOut.storage.email}, refresh token present: ${afterSignOut.storage.hasRefreshToken})` : 'no'}; requests tried while unreachable: ${aborted.join(', ') || 'none'}. Evidence scope: real local demo sign-in; the unreachable server (aborted requests) and the expired token (stored expiry moved 60 s back) are browser-only simulations.` });
  expect(afterSignOut.path === '/login' || afterSignOut.retryAlert !== null, 'Sign out ended on the sign-in page or said "We could not connect"').toBe(true);

  // The server is reachable again. Nobody types a password: does the sign-in come back by itself?
  await page.unroute(isApi);
  const started = Date.now();
  let back = false;
  if (defect) {
    try { await page.waitForURL(url => url.pathname === '/teach', { timeout: 150_000 }); back = true; } catch { back = false; }
  }
  const seconds = Math.round((Date.now() - started) / 1000);
  const passwordSignIns = authRequests.filter(entry => entry.includes('grant_type=password')).length;
  evidence({ locale, step: 'server reachable again', signedInAgainByItself: back, seconds, authRequestsAfterSignOutPress: [...authRequests], passwordSignIns, storage: await stored(page) });
  if (back) {
    await expect(page.getByRole('button', { name: copy.signOut, exact: true })).toBeVisible();
    await capture(page, info, { id: `02-signed-in-again-by-itself-${locale}`, fullPage: false,
      title: `${language}: the teacher is signed in again by itself`,
      check: `Location: the same tab, left alone after the server became reachable again (mock removed). Inspect: the page. Expected: still signed out, as the notice of picture 01 said. Observed: after about ${seconds} s the app is back on the teacher home as demo.teacher.a, with no password typed (password sign-ins after the Sign out press: ${passwordSignIns}; auth requests: ${authRequests.join(', ')}). Evidence scope: real local demo session and token refresh; nothing mocked at this point.` });
  }

  // Clean up: an ordinary Sign out with the server reachable ends the demo teacher's sessions. A sign-in still stored
  // on the sign-in page comes back with a reload first (that is the app opening again on this device).
  let reopenedSignedIn = false;
  if (new URL(page.url()).pathname === '/login' && (await stored(page)).kept) {
    await page.reload();
    reopenedSignedIn = await page.waitForURL(url => url.pathname === '/teach', { timeout: 30_000 }).then(() => true, () => false);
  }
  // auth-js keeps a failed refresh for about 60 s, so right after the server is back a Sign out can still say
  // "We could not connect" (the honest 'retry' outcome). Press again until it signs out, and record how long it took.
  const cleanupStarted = Date.now();
  let cleanupPresses = 0;
  while (new URL(page.url()).pathname !== '/login' && cleanupPresses < 4) {
    cleanupPresses++;
    await page.getByRole('button', { name: copy.signOut, exact: true }).click();
    const signedOut = await page.waitForURL(url => url.pathname === '/login', { timeout: 30_000 }).then(() => true, () => false);
    if (!signedOut) await page.waitForTimeout(5_000);
  }
  evidence({ locale, step: 'cleanup', reopenedSignedIn, cleanupPresses, cleanupSeconds: Math.round((Date.now() - cleanupStarted) / 1000),
    path: new URL(page.url()).pathname, storage: await stored(page), blocked: guard.blocked });
  expect(passwordSignIns, 'no password sign-in after the Sign out press').toBe(0);
  expect(guard.blocked, 'no write other than sign-in, refresh and Sign out was attempted').toEqual([]);
  expect((await stored(page)).kept, 'the cleanup Sign out cleared this browser').toBe(false);
});
