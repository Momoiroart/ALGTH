import { openSignIn } from '../support/sign-in';
import { test as base, expect, type BrowserContext, type Locator, type Page, type TestInfo } from '@playwright/test';
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { authEn } from '../../apps/web/src/i18n/auth.en';
import { authTh } from '../../apps/web/src/i18n/auth.th';
import { classBrowserEn } from '../../apps/web/src/i18n/class-browser.en';
import { classBrowserTh } from '../../apps/web/src/i18n/class-browser.th';
import { en } from '../../apps/web/src/i18n/en';
import { th } from '../../apps/web/src/i18n/th';
import { familyEn } from '../../apps/web/src/i18n/family.en';
import { familyTh } from '../../apps/web/src/i18n/family.th';
import { opsEn } from '../../apps/web/src/i18n/ops.en';
import { opsTh } from '../../apps/web/src/i18n/ops.th';
import { payrollEn } from '../../apps/web/src/i18n/payroll.en';
import { payrollTh } from '../../apps/web/src/i18n/payroll.th';
import { reportsEn } from '../../apps/web/src/i18n/reports.en';
import { reportsTh } from '../../apps/web/src/i18n/reports.th';
import { studentEn } from '../../apps/web/src/i18n/student.en';
import { studentTh } from '../../apps/web/src/i18n/student.th';
import { workflowEn } from '../../apps/web/src/i18n/workflow.en';
import { workflowTh } from '../../apps/web/src/i18n/workflow.th';
import { preferenceKey } from '../../apps/web/src/features/operations/admin-v2/preference';
import {
  DEVICES, DEVICE_SIZES, HOSTED_ACCOUNTS, HOSTED_FIXTURE, KNOWN_LOAD_WRITES, LOCAL_ACCOUNTS, LOCAL_PASSWORD, LOGIN_CHOICES, ROLES, ROLE_NAMES,
  backendRequestAllowed, checkText, classifyHost, hostedTarget, isPosnTitle, isPrivateIdentifier, redact, sha256,
  type Account, type Device, type HostedTarget, type Role,
} from '../../scripts/review/hosted-deck';
import { capture } from './support';

// Hosted boss-preview review deck. Run ONLY with playwright.hosted-review.config.ts (see its header for the command).
// 1. '@hosted-public' (projects desktop/tablet/phone): signed-out pages in Thai and English, CSP, request hosts,
//    response headers, served assets and SPA refreshes.
// 2. '@hosted-owner' (project owner, one visible browser): admin, teacher, parent, student in turn. The Owner signs in
//    each role by hand while a review-only banner names the account; the harness never reads, fills, logs or captures
//    the password field and takes no screenshot until the role page is open (the banner is removed first). A dry run
//    (HOSTED_DRY_RUN=1, local demo only) fills the PUBLIC local demo accounts itself.
// Backend writes are answered by the harness with 403 (sign-in, token refresh and sign-out excepted); HOSTED_WRITES=1
// adds one POSN draft save. Hosted mode asserts the fixture of boss-preview-accounts.md; a dry run asserts structure.
// Each test writes checks/<project>.json into the pack; boss-preview-hosted.teardown.ts merges them into
// verification.json and writes accounts.html.

type Locale = 'th' | 'en';
const LOCALES: Locale[] = ['th', 'en'];
const copyFor = (locale: Locale) => locale === 'en'
  ? { auth: authEn, browser: classBrowserEn, shell: en, family: familyEn, ops: opsEn, payroll: payrollEn, reports: reportsEn, student: studentEn, workflow: workflowEn }
  : { auth: authTh, browser: classBrowserTh, shell: th, family: familyTh, ops: opsTh, payroll: payrollTh, reports: reportsTh, student: studentTh, workflow: workflowTh };
/** A label in the shot's language, with the English one beside a Thai label. */
const label = (locale: Locale, english: string, thai: string) => locale === 'en' ? english : `${thai} (${english})`;
const F = HOSTED_FIXTURE;
const BANNER_ID = 'hosted-review-signin-banner';
const SIGN_IN_WAIT = 10 * 60_000;
/** The opt-in POSN answer (HOSTED_WRITES=1): a plain draft text, never handed in, so nothing is marked or scored. */
const DRAFT_ANSWER = 'review-check 1';

const reviewDir = () => {
  const dir = process.env.REVIEW_DIR;
  if (!dir) throw new Error('Run with: pnpm exec playwright test --config playwright.hosted-review.config.ts');
  return dir;
};
const stripAnsi = (text: string) => text.replace(/\u001b\[[0-9;]*m/g, '');
const shortError = (error: unknown) => redact(stripAnsi(error instanceof Error ? error.message : String(error))).slice(0, 900);
const clean = (value: unknown) => value === undefined ? undefined : JSON.parse(redact(JSON.stringify(value ?? null)));

type CheckStatus = 'passed' | 'failed' | 'recorded' | 'skipped';
type CheckRecord = { name: string; status: CheckStatus; detail?: unknown; error?: string; at: string };
/** Every check of one test, written to checks/<project>.json when the test ends (pass or fail). */
class Recorder {
  started = false;
  target: HostedTarget | null = null;
  checks: CheckRecord[] = [];
  captures: unknown[] = [];
  data: Record<string, unknown> = {};
  start(target: HostedTarget) { this.started = true; this.target = target; }
  /** A soft check: a failure is recorded and the run continues (the test still fails at the end); fatal rethrows. */
  async check<T>(name: string, run: () => Promise<T>, options: { fatal?: boolean } = {}): Promise<T | undefined> {
    try {
      const detail = await run();
      this.checks.push({ name, status: 'passed', detail: clean(detail), at: new Date().toISOString() });
      return detail;
    } catch (error) {
      this.checks.push({ name, status: 'failed', error: shortError(error), at: new Date().toISOString() });
      if (options.fatal) throw error;
      return undefined;
    }
  }
  note(name: string, detail: unknown) { this.checks.push({ name, status: 'recorded', detail: clean(detail), at: new Date().toISOString() }); }
  skip(name: string, reason: string) { this.checks.push({ name, status: 'skipped', detail: reason, at: new Date().toISOString() }); }
  fail(name: string, detail: unknown) { this.checks.push({ name, status: 'failed', error: redact(JSON.stringify(detail)), at: new Date().toISOString() }); }
  get failures() { return this.checks.filter(check => check.status === 'failed'); }
  finish() {
    if (this.failures.length) throw new Error(`${this.failures.length} hosted review check(s) failed: ${this.failures.map(check => check.name).join('; ')}`);
  }
  write(info: TestInfo) {
    const dir = join(reviewDir(), 'checks');
    mkdirSync(dir, { recursive: true });
    const record = {
      schema: 1, project: info.project.name, test: info.title, mode: this.target?.mode, url: this.target?.url,
      status: info.status, durationMs: info.duration, errors: info.errors.map(error => shortError(error.message ?? error.value ?? '')),
      checks: this.checks, captures: this.captures, ...clean(this.data),
    };
    writeFileSync(join(dir, `${info.project.name}.json`), `${JSON.stringify(record, null, 2)}\n`, 'utf8');
  }
}

const test = base.extend<{ recorder: Recorder }>({
  // eslint-disable-next-line no-empty-pattern
  recorder: async ({}, use, info) => {
    const recorder = new Recorder();
    await use(recorder);
    if (recorder.started) recorder.write(info);
  },
});

function hostedRunOnly(info: TestInfo) {
  test.skip(basename(info.config.configFile ?? '') !== 'playwright.hosted-review.config.ts', 'Hosted deck: run with --config playwright.hosted-review.config.ts');
}

// ---------------------------------------------------------------- network observation and the write guard
type Observer = {
  allowWrites: boolean; hosts: Map<string, number>; blocked: string[]; consoleErrors: string[]; cspEvents: unknown[];
  cspConsole: string[]; pageErrors: string[]; failedRequests: string[]; httpErrors: string[];
  /** Status, method and path of every Auth response (never a body or query: a sign-in body holds the password). */
  auth: string[];
};
const safeUrl = (value: string) => { try { return new URL(value); } catch { return null; } };

async function observe(context: BrowserContext, page: Page, target: HostedTarget): Promise<Observer> {
  const obs: Observer = { allowWrites: false, hosts: new Map(), blocked: [], consoleErrors: [], cspEvents: [], cspConsole: [], pageErrors: [], failedRequests: [], httpErrors: [], auth: [] };
  const where = (value: string) => { const url = safeUrl(value); return url ? `${classifyHost(url.host, target)}:${redact(url.pathname)}` : redact(value).slice(0, 120); };
  await context.exposeBinding('__hostedReviewCsp', (_source, violation: unknown) => { obs.cspEvents.push(clean(violation)); });
  await context.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', event => {
      const report = (window as unknown as { __hostedReviewCsp?: (value: unknown) => void }).__hostedReviewCsp;
      // Netlify injects a "Powered by Netlify" badge (a srcdoc iframe with an inline script) into served HTML; the
      // site's CSP blocks that script, so the badge stays clipped to nothing. Mark that one case so it is recorded,
      // not counted as the app's violation.
      let netlifyBadge = false;
      try { netlifyBadge = location.href === 'about:srcdoc' && !!window.top?.document.querySelector('iframe#nl-badge-frame, iframe#nl-hud-frame'); } catch { netlifyBadge = false; }
      void report?.({ directive: event.effectiveDirective || event.violatedDirective, blockedURI: event.blockedURI,
        sourceFile: event.sourceFile, line: event.lineNumber, disposition: event.disposition, sample: event.sample,
        document: location.href === 'about:srcdoc' ? 'about:srcdoc' : 'page', netlifyBadge });
    }, true);
  });
  // Reads continue; any backend write the allow-list does not name is answered here and never reaches the backend.
  // The request body is never read (a sign-in body holds the password).
  await context.route('**/*', async route => {
    const request = route.request(), url = safeUrl(request.url());
    if (url && (url.protocol === 'http:' || url.protocol === 'https:') && classifyHost(url.host, target) === 'backend'
      && !backendRequestAllowed(request.method(), url, obs.allowWrites)) {
      obs.blocked.push(`${request.method()} ${redact(url.pathname)}`);
      return route.fulfill({ status: 403, contentType: 'application/json', body: JSON.stringify({ code: '42501', message: 'The hosted review harness blocks writes' }) });
    }
    return route.continue();
  });
  context.on('request', request => {
    const url = safeUrl(request.url());
    if (url && (url.protocol === 'http:' || url.protocol === 'https:')) obs.hosts.set(url.host, (obs.hosts.get(url.host) ?? 0) + 1);
  });
  // A request whose answer had already arrived (e.g. logout 204 with an unread body) is cancelled by the next
  // navigation; say so, so it is not read as a failed call.
  context.on('requestfailed', request => void request.response().catch(() => null).then(response => obs.failedRequests.push(
    `${request.method()} ${where(request.url())} ${request.failure()?.errorText ?? ''}${response ? ` (after a ${response.status()} response)` : ''}`.trim())));
  context.on('response', response => {
    const url = safeUrl(response.url());
    if (response.status() >= 400) obs.httpErrors.push(`${response.status()} ${response.request().method()} ${where(response.url())}`);
    if (url && classifyHost(url.host, target) === 'backend' && url.pathname.startsWith('/auth/v1/'))
      obs.auth.push(`${response.status()} ${response.request().method()} ${url.pathname}`);
  });
  page.on('console', message => {
    const text = redact(message.text());
    if (/^Refused to /.test(text)) obs.cspConsole.push(text.slice(0, 600));
    if (message.type() === 'error') obs.consoleErrors.push(text.slice(0, 600));
  });
  page.on('pageerror', error => obs.pageErrors.push(shortError(error)));
  return obs;
}

function networkSummary(obs: Observer, target: HostedTarget) {
  const hosts = [...obs.hosts.entries()].map(([host, requests]) => {
    const kind = classifyHost(host, target);
    return { kind, host: kind === 'backend' && !target.dryRun ? '<project>.supabase.co' : host, requests };
  });
  return {
    hosts, backendHosts: hosts.filter(host => host.kind === 'backend').length, otherHosts: hosts.filter(host => host.kind === 'other').map(host => host.host),
    cspViolationEvents: obs.cspEvents, cspConsoleMessages: obs.cspConsole, consoleErrors: obs.consoleErrors, pageErrors: obs.pageErrors,
    failedRequests: obs.failedRequests, httpErrors: obs.httpErrors, blockedWrites: obs.blocked, authResponses: obs.auth,
  };
}

async function networkChecks(recorder: Recorder, obs: Observer, target: HostedTarget, scope: string) {
  await recorder.check(`${scope}: no CSP violation`, async () => {
    // Only Netlify's injected badge script (inline, in its srcdoc iframe) is set aside; it is counted in the result.
    const injected = (event: unknown) => {
      const value = event as { document?: string; netlifyBadge?: boolean; blockedURI?: string; directive?: string };
      return value.document === 'about:srcdoc' && value.netlifyBadge === true && value.blockedURI === 'inline' && /^script-src/.test(value.directive ?? '');
    };
    const app = obs.cspEvents.filter(event => !injected(event));
    expect(app, 'securitypolicyviolation events from the app').toEqual([]);
    expect(obs.cspConsole, '"Refused to" console messages').toEqual([]);
    return { events: 0, consoleMessages: 0, netlifyBadgeScriptBlocked: obs.cspEvents.length - app.length };
  });
  await recorder.check(`${scope}: requests go only to the site and its one backend`, async () => {
    const hosts = [...obs.hosts.keys()];
    const other = hosts.filter(host => classifyHost(host, target) === 'other');
    expect(other, 'hosts that are neither the site nor its backend').toEqual([]);
    expect(hosts.filter(host => classifyHost(host, target) === 'backend').length, 'distinct backend hosts').toBeLessThanOrEqual(1);
    return { site: target.host, backend: target.dryRun ? hosts.find(host => classifyHost(host, target) === 'backend') ?? null : '<project>.supabase.co' };
  });
  await recorder.check(`${scope}: the app attempted no blocked write`, async () => {
    const known = (entry: string) => KNOWN_LOAD_WRITES.some(rpc => entry === `POST /rest/v1/rpc/${rpc}`);
    expect(obs.blocked.filter(entry => !known(entry)), 'backend writes answered by the harness').toEqual([]);
    return { blocked: 0, knownLoadWritesBlocked: obs.blocked.filter(known) };
  });
  recorder.data.network = networkSummary(obs, target);
}

// ---------------------------------------------------------------- page helpers
async function setLocale(page: Page, locale: Locale) {
  const select = page.locator('.language-switch select');
  if ((await select.inputValue()) !== locale) await select.selectOption(locale);
  await expect(page.locator('html')).toHaveAttribute('lang', locale);
}
async function settle(page: Page) {
  await page.evaluate(() => document.fonts.ready.then(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))));
}
/** Open a route and wait until the role gate has finished (loading text gone) and a page or refusal is shown. */
async function openPage(page: Page, path: string) {
  await page.goto(path);
  await routeSettled(page);
}
/** Y3 made the new admin look the default; the admin checks here are old-look checks. The hosted admin's id is known only
 * after sign-in, so the choice is stored from the signed-in session (supabase-js default key name), then /admin reloads. */
async function pinOldAdminLook(page: Page) {
  const userId = await page.evaluate(() => {
    const key = Object.keys(localStorage).find(name => /^sb-.+-auth-token$/.test(name));
    return key ? (JSON.parse(localStorage.getItem(key) ?? 'null')?.user?.id as string | undefined) ?? null : null;
  });
  expect(userId, 'the signed-in admin session').toBeTruthy();
  await page.evaluate(key => localStorage.setItem(key, 'off'), preferenceKey(userId!));
  await openPage(page, '/admin');
}
async function routeSettled(page: Page) {
  await expect(page.locator('#main-content')).toBeVisible();
  await expect(page.locator('.auth-state[role="status"]')).toHaveCount(0, { timeout: 30_000 });
  await page.waitForFunction(() => !!document.querySelector('.auth-state h1, .ops-page, .student-home, .family-page, .lesson-page, .data-state, .auth-card'), undefined, { timeout: 30_000 });
}
const pageLocale = async (page: Page): Promise<Locale> => (await page.locator('html').getAttribute('lang')) === 'en' ? 'en' : 'th';
/** Where a direct URL ended: the refusal heading, or which role space rendered. */
async function routeOutcome(page: Page, path: string) {
  await openPage(page, path);
  await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => undefined);
  const state = await page.evaluate(() => ({
    refusal: document.querySelector('.auth-state h1')?.textContent?.trim() ?? null,
    opsSpace: document.querySelector('.ops-page .eyebrow')?.textContent?.trim() ?? null,
    studentSpace: !!document.querySelector('.student-home'), familySpace: !!document.querySelector('.family-page'),
  }));
  return { opened: path, ended: new URL(page.url()).pathname, ...state };
}
/** A role is refused: the app's own refusal heading, and no other role's space. */
async function expectRefused(page: Page, path: string) {
  const outcome = await routeOutcome(page, path);
  expect(outcome.refusal, `${path} shows the app's refusal`).toBe(copyFor(await pageLocale(page)).auth.accessTitle);
  expect(outcome.opsSpace, `${path} renders no teacher/admin space`).toBeNull();
  expect(outcome.studentSpace || outcome.familySpace, `${path} renders no student/family space`).toBe(false);
  return outcome;
}

type Placement = { top: number; bottom: number; left: number; limit: number; ok: boolean };
/** Scrolls the key element into the visible area above any fixed bottom menu (phones) and measures it. */
async function placeAboveNavigation(focus: Locator, top = false): Promise<Placement> {
  // A fixed bottom menu counts only while it is shown (lesson pages hide it with display:none).
  await focus.evaluate((element, top) => {
    element.scrollIntoView({ block: 'start', inline: 'nearest', behavior: 'instant' });
    const nav = document.querySelector('.app-navigation'), menu = nav?.getBoundingClientRect();
    const navTop = nav && menu && menu.height > 0 && getComputedStyle(nav).position === 'fixed' ? menu.top : innerHeight;
    const limit = Math.min(innerHeight, navTop) - 8, box = element.getBoundingClientRect();
    const desiredTop = !top && box.height <= limit - 24 ? Math.max(12, (limit - box.height) / 2) : 12;
    window.scrollBy({ top: box.top - desiredTop, behavior: 'instant' });
  }, top);
  return focus.evaluate(element => {
    const nav = document.querySelector('.app-navigation'), menu = nav?.getBoundingClientRect();
    const navTop = nav && menu && menu.height > 0 && getComputedStyle(nav).position === 'fixed' ? menu.top : innerHeight;
    const limit = Math.min(innerHeight, navTop) - 8, box = element.getBoundingClientRect();
    const fits = box.height <= limit;
    const ok = box.top >= -1 && box.left >= -1 && box.left < innerWidth && (fits ? box.bottom <= limit + 1 : box.top <= 40);
    return { top: Math.round(box.top), bottom: Math.round(box.bottom), left: Math.round(box.left), limit: Math.round(limit), ok };
  });
}

type Shot = { id: string; title: string; check: string };
/** One viewport image at a device size, recorded like support.ts capture() (project = desktop|tablet|phone). */
async function captureAt(page: Page, recorder: Recorder, device: Device, shot: Shot, focus?: Locator, top = false) {
  const dir = reviewDir();
  await page.setViewportSize(DEVICE_SIZES[device]);
  await settle(page);
  expect(await page.locator(`#${BANNER_ID}`).count(), 'the review-only sign-in banner is removed before any capture').toBe(0);
  let placement: Placement | null = null;
  if (focus) {
    await focus.waitFor({ state: 'visible', timeout: 20_000 });
    await placeAboveNavigation(focus, top);
    await settle(page);
    placement = await placeAboveNavigation(focus, top);
    await settle(page);
  } else {
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  }
  const overflow = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth));
  mkdirSync(join(dir, device), { recursive: true });
  const file = `${device}/${shot.id}.png`;
  await page.screenshot({ path: join(dir, file), fullPage: false, animations: 'disabled' });
  appendFileSync(join(dir, 'manifest.jsonl'), `${JSON.stringify({ ...shot, project: device, file })}\n`);
  recorder.captures.push({ id: shot.id, device, file, overflow, placement });
  if (placement && !placement.ok) recorder.fail(`capture ${shot.id} ${device}: key content is not clear of the fixed menu`, placement);
  if (overflow > 1) recorder.fail(`capture ${shot.id} ${device}: the page scrolls sideways`, { overflow });
}

/** strict: the hosted run checks the runbook fixture's names and counts. HOSTED_FIXTURE_MODE=owner-setup (the Owner's
 * own class and access layout, 2 Oct) keeps role access, refusals, CSP, hosts and captures asserted and records the
 * names and counts instead of asserting them. */
type RoleRun = { page: Page; recorder: Recorder; target: HostedTarget; hosted: boolean; strict: boolean; obs: Observer };
const FIXTURE_STRICT = process.env.HOSTED_FIXTURE_MODE !== 'owner-setup';
/** owner-setup only: HOSTED_ACCESS_RESET=1 after the Owner reran the access setup (4 Oct), so the map's layout is asserted. */
const ACCESS_RESET = !FIXTURE_STRICT && process.env.HOSTED_ACCESS_RESET === '1';
type Step = {
  id: string; title: (locale: Locale) => string; check: (locale: Locale) => string;
  focus?: (locale: Locale) => Locator;
  /** Put the focus element near the top of the screen instead of centring it (a heading with its list below). */
  top?: boolean;
  /** Assertions on the labels/state in this language, before its pictures. */
  before?: (locale: Locale) => Promise<unknown>;
};
/** Thai then English, each at PC, tablet and phone size (viewport images). */
async function shoot(run: RoleRun, step: Step) {
  for (const locale of LOCALES) {
    await run.recorder.check(`${step.id}-${locale}: language`, () => setLocale(run.page, locale));
    if (step.before) await run.recorder.check(`${step.id}-${locale}: page state`, () => step.before!(locale));
    for (const device of DEVICES)
      await run.recorder.check(`${step.id}-${locale}: ${device} capture`, () =>
        captureAt(run.page, run.recorder, device, { id: `${step.id}-${locale}`, title: step.title(locale), check: step.check(locale) }, step.focus?.(locale), step.top));
  }
  await run.page.setViewportSize(DEVICE_SIZES.desktop);
}

const signedInScope = (target: HostedTarget) => target.dryRun
  ? 'DRY RUN on the local demo (127.0.0.1:5175) with public local accounts filled by the harness; structure-only assertions; not hosted evidence. Tablet/phone images are the desktop context resized, without touch emulation.'
  : 'Hosted preview, fictional account signed in by the Owner (the harness never handles the password). PC image 1440×900; tablet/phone images are the same desktop context resized to 834×1112 and 390×844 without touch emulation. Not physical-device, load or payroll acceptance.';
const publicScope = (target: HostedTarget) => target.dryRun
  ? 'DRY RUN on the local demo (127.0.0.1:5175), signed out; Playwright tablet/phone emulation (viewport and touch); not hosted evidence.'
  : 'Hosted preview, signed out; tablet/phone images use Playwright mobile emulation (viewport and touch), not a physical device. Not load or security acceptance.';
const expected = (run: { hosted: boolean; strict?: boolean }, hosted: string, dry: string) => !run.hosted
  ? `${dry} (dry run: structure only; the local demo data differs from the hosted fixture)`
  : run.strict === false ? `${dry} (the Owner's own setup: its names and counts are recorded in verification.json, not checked against the runbook fixture)` : hosted;

// ---------------------------------------------------------------- 1. signed-out pages, per device project
test('hosted public pages', { tag: '@hosted-public' }, async ({ page, context, recorder }, info) => {
  hostedRunOnly(info);
  const target = hostedTarget(process.env);
  recorder.start(target);
  const obs = await observe(context, page, target);
  const scope = publicScope(target);
  for (const locale of LOCALES) {
    const c = copyFor(locale);
    await recorder.check(`${locale}: /login shows the sign-in card`, async () => {
      await openSignIn(page);
      await setLocale(page, locale);
      await expect(page.locator('.auth-card h1')).toHaveText(c.auth.login);
      await expect(page.locator('.auth-kind button')).toHaveText([c.auth.student, c.auth.adult]);
      await expect(page.locator('.auth-card h1')).toBeInViewport();
    }, { fatal: true });
    await capture(page, info, { id: `01-public-login-${locale}`, fullPage: false, title: label(locale, 'Sign-in page, signed out', 'หน้าเข้าสู่ระบบ ยังไม่ได้เข้าสู่ระบบ'),
      check: checkText({ location: `Signed out › /login › ${label(locale, authEn.login, authTh.login)}.`,
        inspect: 'The sign-in card, the two login choices and the language switch in the header.',
        expected: `Card heading “${c.auth.login}”, choices “${c.auth.student}” and “${c.auth.adult}”, readable without sideways scrolling; on a phone the card is on the first screen.`, scope }) });

    await recorder.check(`${locale}: signed-out deep links to /learn and /admin end on /login`, async () => {
      const ended: { opened: string; ended: string }[] = [];
      for (const path of ['/learn', '/admin']) {
        await page.goto(path);
        await expect(page).toHaveURL(/\/login$/);
        await expect(page.locator('.auth-card h1')).toHaveText(c.auth.login);
        ended.push({ opened: path, ended: new URL(page.url()).pathname });
      }
      return ended;
    });
    await capture(page, info, { id: `02-public-deep-link-${locale}`, fullPage: false, title: label(locale, 'A deep link while signed out returns to sign-in', 'ลิงก์ตรงขณะยังไม่ได้เข้าสู่ระบบกลับมาที่หน้าเข้าสู่ระบบ'),
      check: checkText({ location: 'Signed out › open /learn, then /admin directly (pictured: after /admin).',
        inspect: 'Where the browser ends up: no student or admin content is ever shown.',
        expected: `Both addresses end on /login with “${c.auth.login}” (asserted for both).`, scope }) });

    await recorder.check(`${locale}: /invite loads for a signed-out visitor`, async () => {
      await page.goto('/invite');
      await expect(page.getByRole('heading', { level: 1, name: c.family.acceptTitle })).toBeVisible();
      await expect(page.getByText(c.family.signInFirst)).toBeVisible();
      // Since the invite code hint (25 Oct) the link returns to /invite after sign-in, and the code box is shown first.
      await expect(page.locator('.family-accept a.family-accept-signin')).toHaveText(c.family.signIn);
      await expect(page.locator('.family-accept a.family-accept-signin')).toHaveAttribute('href', '/login?next=%2Finvite');
      await expect(page.locator('.family-accept form')).toHaveCount(0);
      await expect(page.locator('.family-accept h1')).toBeInViewport();
    });
    await capture(page, info, { id: `03-public-invite-${locale}`, fullPage: false, title: label(locale, 'Parent invitation page, signed out', 'หน้ารับคำเชิญผู้ปกครอง ยังไม่ได้เข้าสู่ระบบ'),
      check: checkText({ location: `Signed out › /invite › ${label(locale, familyEn.acceptTitle, familyTh.acceptTitle)}.`,
        inspect: 'The heading, the sign-in-first text, the invite code box and its Sign in link. Nothing is sent before signing in (no form).',
        expected: `“${c.family.acceptTitle}”, “${c.family.signInFirst}”, the code box and a “${c.family.signIn}” link to /login that returns to /invite.`, scope }) });
  }

  if (info.project.name === 'desktop') {
    const root = new URL('/', target.url).href;
    await recorder.check('response headers on /', async () => {
      const response = await page.request.get(root);
      expect(response.status()).toBe(200);
      const headers = response.headers();
      const names = ['content-security-policy', 'x-frame-options', 'referrer-policy', 'x-content-type-options', 'strict-transport-security', 'permissions-policy'];
      const values = Object.fromEntries(names.map(name => [name, headers[name] === undefined ? null : redact(headers[name])]));
      if (!target.dryRun) for (const name of names) expect(values[name], `hosted header ${name}`).not.toBeNull();
      const csp = headers['content-security-policy'] ?? '';
      const connect = /(?:^|;)\s*connect-src ([^;]*)/.exec(csp)?.[1].trim().split(/\s+/) ?? [];
      const backends = [...new Set(connect.map(source => safeUrl(source)?.host).filter((host): host is string => !!host && classifyHost(host, target) === 'backend'))];
      // The CSP must name exactly the backend the app really talks to (compared here, never recorded).
      const observed = [...obs.hosts.keys()].filter(host => classifyHost(host, target) === 'backend');
      const cspNamesObservedBackend = backends.length === 1 && observed.length === 1 && backends[0] === observed[0];
      if (!target.dryRun) {
        expect(backends.length, 'backend hosts named by connect-src').toBe(1);
        expect(cspNamesObservedBackend, 'connect-src names the backend the pages called').toBe(true);
      }
      return { headers: values, asserted: !target.dryRun, cspConnectBackendHosts: backends.length, cspNamesObservedBackend };
    });
    await recorder.check('served index assets (names, bytes, sha256)', async () => {
      const response = await page.request.get(root);
      const html = await response.text();
      const tags = html.match(/<(script|link)\b[^>]*>/gi) ?? [];
      const attr = (tag: string, name: string) => new RegExp(`\\b${name}="([^"]+)"`, 'i').exec(tag)?.[1] ?? null;
      const assets = tags.flatMap(tag => {
        const isScript = /^<script/i.test(tag), rel = attr(tag, 'rel');
        const path = isScript ? attr(tag, 'src') : rel === 'stylesheet' || rel === 'modulepreload' ? attr(tag, 'href') : null;
        return path ? [{ kind: isScript ? 'script' : rel!, path }] : [];
      });
      expect(assets.some(asset => asset.kind === 'script' && /\/assets\/index-[A-Za-z0-9_-]+\.js$/.test(asset.path)), 'entry script').toBe(true);
      expect(assets.some(asset => asset.kind === 'stylesheet'), 'stylesheet').toBe(true);
      const served = [];
      for (const asset of assets) {
        const file = await page.request.get(new URL(asset.path, target.url).href);
        const bytes = await file.body();
        expect(file.status(), asset.path).toBe(200);
        served.push({ ...asset, status: file.status(), bytes: bytes.length, sha256: sha256(bytes), contentType: file.headers()['content-type'] ?? null });
      }
      recorder.data.servedAssets = served;
      return { assets: served.length };
    });
    await recorder.check('refreshing app routes serves the app (SPA rewrite)', async () => {
      const routes = ['/login', '/invite', '/learn', '/learn/courses', '/teach/logs', '/admin/pay', '/family'];
      const results = [];
      for (const path of routes) {
        const response = await page.request.get(new URL(path, target.url).href);
        const body = await response.text();
        expect(response.status(), path).toBe(200);
        expect(body, `${path} returns the app shell`).toContain('<div id="root">');
        results.push({ path, status: response.status() });
      }
      return results;
    });
  }
  await networkChecks(recorder, obs, target, 'public pages');
  recorder.finish();
});

// ---------------------------------------------------------------- 2. the Owner's signed-in run
const removeBanner = (page: Page) => page.evaluate(id => document.getElementById(id)?.remove(), BANNER_ID).catch(() => undefined);
async function showBanner(page: Page, account: Account, retry: string | null) {
  const names = ROLE_NAMES[account.role], choice = LOGIN_CHOICES[account.choice];
  const field = account.choice === 'student' ? { en: 'username', th: 'ชื่อผู้ใช้' } : { en: 'email', th: 'อีเมล' };
  const lines = [
    'REVIEW-ONLY BANNER — not part of the app · แถบสำหรับการตรวจเท่านั้น ไม่ใช่ส่วนของแอป',
    ...(isPrivateIdentifier(account) ? [
      `Sign in as ${names.en.toUpperCase()}: choose “${choice.en}”, then your own teacher email.`,
      `เข้าสู่ระบบในฐานะ${names.th}: เลือก “${choice.th}” แล้วใช้อีเมลครูของคุณเอง`,
    ] : [
      `Sign in as ${names.en.toUpperCase()}: choose “${choice.en}”, then ${field.en} ${account.identifier}.`,
      `เข้าสู่ระบบในฐานะ${names.th}: เลือก “${choice.th}” แล้วใช้${field.th} ${account.identifier}`,
    ]),
    'The Owner types the password. The harness never reads, fills, records or photographs it, and takes no screenshot on this page. Waiting up to 10 minutes.',
    'เจ้าของเป็นผู้พิมพ์รหัสผ่านเอง ระบบตรวจจะไม่อ่าน ไม่กรอก ไม่บันทึก และไม่ถ่ายภาพรหัสผ่าน และไม่ถ่ายภาพหน้าจอในหน้านี้ รอได้นานสุด 10 นาที',
    ...(retry ? [retry] : []),
  ];
  await page.evaluate(({ id, lines }) => {
    if (document.getElementById(id)) return;
    const box = document.createElement('aside');
    box.id = id; box.setAttribute('role', 'note'); box.setAttribute('aria-label', 'Review-only sign-in instructions');
    // Top left, below the header: at 1440×900 the sign-in card starts near x=930, so the banner never covers it,
    // and clicks pass through it (pointer-events:none).
    box.style.cssText = 'position:fixed;z-index:2147483647;top:88px;left:16px;width:min(560px,calc(100vw - 32px));max-height:calc(100vh - 120px);overflow:auto;pointer-events:none;background:#fff8db;color:#1f1300;border:3px dashed #b45309;border-radius:14px;padding:12px 16px;font:15px/1.5 system-ui,"Noto Sans Thai",sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.25)';
    lines.forEach((text, index) => {
      const line = document.createElement(index === 0 ? 'strong' : 'p');
      line.textContent = text; line.style.cssText = index === 0 ? 'display:block;margin:0 0 6px;letter-spacing:.02em' : 'margin:4px 0';
      box.append(line);
    });
    document.body.append(box);
  }, { id: BANNER_ID, lines });
}
/** Shows the banner (again after any reload) until a sign-in leaves /login: hosted up to 10 minutes. */
async function waitForOwnerSignIn(page: Page, account: Account, retry: string | null, limit: number) {
  const deadline = Date.now() + limit;
  while (Date.now() < deadline) {
    if (new URL(page.url()).pathname !== '/login') return;
    await showBanner(page, account, retry).catch(() => undefined);
    try {
      await page.waitForURL(url => url.pathname !== '/login', { timeout: Math.max(1_000, Math.min(5_000, deadline - Date.now())) });
      return;
    } catch { /* still on the sign-in page */ }
  }
  throw new Error(`No ${account.role} sign-in within 10 minutes`);
}
/** The app's own Sign out (top bar); the sign-in page must follow and no Auth session may stay stored. */
async function signOut(run: RoleRun, role: Role) {
  const { page, recorder } = run;
  let logout: Promise<number | null> = Promise.resolve(null);
  const done = await recorder.check(`${role}: Sign out returns to the sign-in page`, async () => {
    await page.setViewportSize(DEVICE_SIZES.desktop);
    await removeBanner(page);
    const button = page.locator('.app-topbar .account-signout');
    await expect(button).toBeVisible();
    logout = page.waitForResponse(response => safeUrl(response.url())?.pathname === '/auth/v1/logout', { timeout: 20_000 })
      .then(response => response.status(), () => null);
    await button.click();
    await page.waitForURL(url => url.pathname === '/login', { timeout: 30_000 });
    // The sign-in page opens on the journey scene; its form is in the page but shown only when the sheet opens.
    await expect(page.locator('#login-identifier')).toBeAttached();
    const stored = await page.evaluate(() => Object.keys(localStorage).filter(key => /^sb-.+-auth-token$/.test(key)).length);
    expect(stored, 'stored Auth sessions after Sign out').toBe(0);
    return { ended: '/login', storedSessions: stored };
  });
  // The app clears the local session even when the logout call fails (auth-js), so the server's answer is checked on
  // its own: without it the refresh token may still be valid on Auth.
  await recorder.check(`${role}: the logout request reached Auth`, async () => {
    const status = await logout;
    expect(status, 'logout response status').not.toBeNull();
    expect(status! < 300, `logout answered ${status}`).toBe(true);
    return { logoutStatus: status };
  });
  if (done === undefined) {
    // Never carry one role's session into the next role's sign-in.
    await page.evaluate(() => { for (const key of Object.keys(localStorage)) if (/^sb-.+-auth-token$/.test(key)) localStorage.removeItem(key); }).catch(() => undefined);
    await page.context().clearCookies();
    recorder.note(`${role}: local session cleared after a failed Sign out`, 'The stored session was removed from this browser only.');
  }
}
/** One sign-in per role (a second try only when the first landed in another space). */
async function signIn(run: RoleRun, role: Role) {
  const { page, recorder, target } = run;
  const account = (target.dryRun ? LOCAL_ACCOUNTS : HOSTED_ACCOUNTS)[role];
  let retry: string | null = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    const landed = await recorder.check(`${role}: sign-in${attempt > 1 ? ' (second try)' : ''}`, async () => {
      await page.setViewportSize(DEVICE_SIZES.desktop);
      await openSignIn(page);
      await expect(page.locator('.auth-card')).toBeVisible();
      if (target.dryRun) {
        // Dry run only (local demo; hostedTarget refuses any other URL). The Owner's path is rehearsed (the same
        // banner and wait), while the harness types the PUBLIC local synthetic account through the banner.
        const waiting = waitForOwnerSignIn(page, account, retry, 30_000);
        waiting.catch(() => undefined);
        await expect(page.locator(`#${BANNER_ID}`)).toContainText(account.identifier);
        await page.locator('.auth-kind button').nth(account.choice === 'student' ? 0 : 1).click();
        await page.locator('#login-identifier').fill(account.identifier);
        await page.locator('#login-password').fill(LOCAL_PASSWORD);
        await page.locator('form .auth-primary').click();
        await waiting;
      } else {
        await waitForOwnerSignIn(page, account, retry, SIGN_IN_WAIT);
      }
      await removeBanner(page);
      await routeSettled(page);
      return new URL(page.url()).pathname;
    }, { fatal: false });
    await removeBanner(page);
    if (landed === undefined) {
      // Never leave a typed (possibly wrong) password on a page: a later failure snapshot or capture could hold it.
      await page.goto('about:blank').catch(() => undefined);
      return false;
    }
    // An account with several roles lands in its first role's space; the role's own home must still open.
    // The new admin look replaces /admin with /admin/today.
    const home = landed === account.home || (role === 'admin' && landed === '/admin/today') || await recorder.check(`${role}: ${account.home} opens for this account (landed on ${landed})`, async () => {
      const outcome = await routeOutcome(page, account.home);
      expect(outcome.refusal, 'the role home is refused: another account is signed in').toBeNull();
      // Before pinOldAdminLook the admin still has the new look, whose /admin opens /admin/today.
      expect(role === 'admin' ? [account.home, '/admin/today'] : [account.home]).toContain(outcome.ended);
      return outcome;
    });
    if (home) {
      if (role === 'admin') await pinOldAdminLook(page);
      recorder.note(`${role}: signed in`, { account: account.identifier, landed,
        by: target.dryRun ? 'harness, typing the public local demo account while the review-only banner was up (rehearsal of the Owner path)' : 'Owner, typed by hand' });
      return true;
    }
    retry = `The last sign-in opened ${landed}, not ${account.home}. It was signed out; please sign in as ${ROLE_NAMES[role].en}. · การเข้าสู่ระบบครั้งก่อนเปิด ${landed} ระบบออกจากระบบแล้ว กรุณาเข้าสู่ระบบในฐานะ${ROLE_NAMES[role].th}`;
    await signOut(run, role);
  }
  return false;
}

// ------------------------------------------------ admin
async function adminChecks(run: RoleRun) {
  const { page, recorder, target, hosted } = run;
  const scope = signedInScope(target);
  await recorder.check('admin: /admin overview is the landing page', async () => {
    await expect(page.locator('.ops-home h1')).toBeVisible();
    const name = (await page.locator('.ops-home header .eyebrow').innerText()).trim();
    if (hosted) expect(name).toBe(F.admin);
    return { displayName: name };
  });

  await openPage(page, '/admin/classes');
  const rows = page.locator('.class-browser-row');
  const previewRow = rows.filter({ has: page.locator('.class-browser-identity strong', { hasText: /^preview01$/ }) });
  await recorder.check('admin: Classes lists the preview class', async () => {
    await expect(rows.first()).toBeVisible();
    if (hosted) {
      await expect(previewRow).toHaveCount(1);
      await expect(previewRow).toContainText(F.className);
      await expect(previewRow).toContainText(F.teacher);
    }
    return { rowsOnPage: await rows.count(), range: (await page.locator('.class-browser-results-heading [role="status"]').innerText()).trim() };
  });
  await shoot(run, { id: '10-admin-classes',
    title: locale => label(locale, 'Admin › Classes: class list', 'ผู้ดูแล › ชั้นเรียน: รายการชั้นเรียน'),
    focus: () => page.locator('.class-browser-results'),
    before: async locale => {
      const c = copyFor(locale);
      await expect(page.locator('.ops-class-browser h2').first()).toHaveText(c.browser.title);
      if (hosted) await expect(previewRow).toContainText(c.browser.pupils(1));
    },
    check: locale => { const c = copyFor(locale); return checkText({
      location: `Admin › ${label(locale, en.nav.classes, th.nav.classes)} (/admin/classes) › ${c.browser.title}.`,
      inspect: 'The class rows: code, class name, teacher, pupils, status and where pupils learn.',
      expected: expected(run, `One row ${F.classCode} (${F.className}), teacher ${F.teacher}, ${c.browser.pupils(1)}, ${c.browser.statuses.active}, ${c.ops.platformOurs}.`, 'At least one class row with code/name, teacher and status'),
      scope }); } });

  await openPage(page, '/admin/logs');
  const reviewHeading = (locale: Locale) => page.getByRole('heading', { level: 2, name: copyFor(locale).ops.reviewQueue, exact: true });
  await recorder.check('admin: Class logs review queue', async () => {
    await expect(page.locator('.ops-workspace')).toBeVisible();
    const waiting = await page.locator('.ops-review').count();
    if (hosted) expect(waiting, 'the fixture report is already approved, so nothing waits for review').toBe(0);
    return { waitingForReview: waiting };
  });
  await shoot(run, { id: '11-admin-logs',
    title: locale => label(locale, 'Admin › Class logs: waiting for review', 'ผู้ดูแล › บันทึกการสอน: รอตรวจ'),
    focus: locale => reviewHeading(locale),
    before: async locale => { await expect(reviewHeading(locale)).toBeVisible(); if (hosted) await expect(page.getByText(copyFor(locale).ops.noReview, { exact: true })).toBeVisible(); },
    check: locale => { const c = copyFor(locale); return checkText({
      location: `Admin › ${label(locale, opsEn.tabs.logs, opsTh.tabs.logs)} (/admin/logs) › ${c.ops.reviewQueue}.`,
      inspect: 'The review queue under its heading.',
      expected: expected(run, `“${c.ops.noReview}”: the fixture report was approved during setup (its approved state is in step 13).`, 'The queue heading with the local reports waiting, or the empty text'),
      scope }); } });

  await openPage(page, '/admin/pay');
  const panel = page.locator('.payroll-export');
  const payroll = await recorder.check('admin: Payroll export panel renders (not downloaded)', async () => {
    await expect(panel.locator('#payroll-title')).toBeVisible();
    const button = panel.locator('button.payroll-download');
    const disabled = await button.isDisabled();
    const alert = panel.locator('#payroll-error[role="alert"]');
    const alertText = (await alert.count()) ? (await alert.innerText()).trim() : '';
    const summary = await panel.locator('.payroll-export-summary > div').evaluateAll(cells => cells.map(cell => cell.textContent?.replace(/\s+/g, ' ').trim() ?? ''));
    const period = (await panel.locator('.payroll-period').count()) ? (await panel.locator('.payroll-period').innerText()).replace(/\s+/g, ' ').trim() : '';
    const empty = await panel.locator('p[role="status"]').filter({ hasText: copyFor(await pageLocale(page)).payroll.empty }).count() > 0;
    const state = alertText && disabled ? 'blocked' : !alertText && !disabled ? 'download-enabled' : alertText ? 'alert-with-enabled-download'
      : empty ? 'empty' : 'disabled-without-alert';
    if (hosted) {
      expect(['blocked', 'download-enabled'], 'payroll panel state for the unpriced fixture').toContain(state);
      if (state === 'download-enabled') expect([payrollEn.unpriced, payrollTh.unpriced].some(word => summary.join(' ').includes(`${word}: `)), 'the known limitation shows the unpriced count').toBe(true);
    }
    return { state, period, alert: alertText, summary, downloadDisabled: disabled };
  });
  if (payroll) recorder.note('admin: payroll result', payroll.state === 'blocked'
    ? 'Export is blocked for the unpriced fixture: the release includes the payroll guard. Nothing was downloaded.'
    : payroll.state === 'download-enabled' ? 'Known limitation: the download stays enabled for an unpriced report (release without the payroll guard). Nothing was downloaded; not payroll acceptance.'
      : payroll.state === 'empty' ? 'No approved report in the default pay-period dates, so the download is disabled. Nothing was downloaded.'
        : `Unexpected panel state ${payroll.state}. Nothing was downloaded.`);
  await shoot(run, { id: '12-admin-payroll',
    title: locale => label(locale, 'Admin › Income & pay: Payroll export (not downloaded)', 'ผู้ดูแล › รายได้และค่าสอน: ส่งออกไฟล์ค่าแรงครู (ไม่ได้ดาวน์โหลด)'),
    focus: () => panel,
    before: async locale => { await expect(panel.locator('#payroll-title')).toHaveText(copyFor(locale).payroll.title); },
    check: locale => { const c = copyFor(locale); return checkText({
      location: `Admin › ${label(locale, opsEn.tabs.pay, opsTh.tabs.pay)} (/admin/pay) › ${c.payroll.title}.`,
      inspect: `The dates (current pay period), the red alert or summary counts, and the “${c.payroll.download}” button. The harness never presses it.`,
      expected: expected(run, `Either the red alert that export is blocked with the button disabled (release with the payroll guard), or the known limitation: Not payable 1, Unpriced 1, total 0 and an enabled button (release without it). This run: ${payroll?.state ?? 'unknown'}.`, 'The panel with its dates, summary or alert, and the download button'),
      scope }); } });

  const groups = page.locator('.report-groups details.report-group');
  const group = hosted ? groups.filter({ has: page.locator('summary', { hasText: F.className }) }) : groups.first();
  const reports = await recorder.check('admin: Reports by class shows the approved report', async () => {
    const count = await groups.count();
    if (!hosted && count === 0) return { groups: 0 };
    await expect(group).toHaveCount(1);
    if (!(await group.evaluate(element => (element as HTMLDetailsElement).open))) await group.locator('summary').click();
    const items = group.locator('article.report-item');
    await expect(items.first()).toBeVisible();
    const statuses = await items.locator('header .ops-badge').evaluateAll(badges => badges.map(badge => badge.getAttribute('data-status')));
    if (hosted) expect(statuses, 'report states in the preview class').toContain('approved');
    return { groups: count, statuses };
  });
  if (reports && reports.groups > 0) await shoot(run, { id: '13-admin-reports',
    title: locale => label(locale, 'Admin › Income & pay: Reports by class', 'ผู้ดูแล › รายได้และค่าสอน: รายงานแยกตามชั้นเรียน'),
    focus: () => group.locator('article.report-item').first(),
    before: async locale => {
      const c = copyFor(locale);
      if (hosted) {
        const approved = group.locator('article.report-item').filter({ has: page.locator('.ops-badge[data-status="approved"]') }).first();
        await expect(approved.locator('.ops-badge')).toHaveText(c.ops.logStatus.approved);
        // Recorded pay lists every reason ("Not payable: …, No confirmed rate"); the unpriced one must be among them.
        await expect(approved).toContainText(`${c.ops.notPayable}: `);
        await expect(approved).toContainText(c.ops.reasons['no-rate']);
      }
    },
    check: locale => { const c = copyFor(locale); return checkText({
      location: `Admin › ${label(locale, opsEn.tabs.pay, opsTh.tabs.pay)} › ${c.reports.reports} › ${hosted ? F.className : 'first class group'} (opened).`,
      inspect: `The report card: status badge, author, attendance, ${c.reports.recordedAmount}.`,
      expected: expected(run, `${c.ops.logStatus.approved}; ${c.reports.recordedAmount}: “${c.ops.notPayable}: ${c.ops.reasons['no-rate']}” (unpriced fixture, no invented amount).`, 'A report card with its status badge and recorded pay'),
      scope }); } });
  else recorder.skip('13-admin-reports', 'No report group in this dataset');

  const direct = await recorder.check('admin: direct /learn and /teach (recorded)', async () => [await routeOutcome(page, '/learn'), await routeOutcome(page, '/teach')]);
  await shoot(run, { id: '14-admin-direct-teach',
    title: locale => label(locale, 'Admin opens /teach directly', 'ผู้ดูแลเปิด /teach โดยตรง'),
    focus: () => page.locator('.auth-state, .ops-page').first(),
    check: locale => { const c = copyFor(locale); return checkText({
      location: 'Admin › type /teach in the address bar (also /learn, recorded in verification.json).',
      inspect: 'Which space the app shows to an admin for another role\'s address.',
      expected: expected(run, `The app's refusal “${c.auth.accessTitle}” with the switcher to the admin's own space (the preview admin has no teacher or student role). Recorded: ${JSON.stringify(direct?.map(item => ({ opened: item.opened, refusal: !!item.refusal })) ?? [])}.`,
        'Recorded only: the local demo admin also teaches, so /teach may open the teacher space'),
      scope }); } });
}

// ------------------------------------------------ teacher
async function teacherChecks(run: RoleRun) {
  const { page, recorder, target, hosted, strict } = run;
  const scope = signedInScope(target);
  await recorder.check('teacher: /teach overview is the landing page; no income task on a hosted backend', async () => {
    await expect(page.locator('.ops-home h1')).toBeVisible();
    const name = (await page.locator('.ops-home header .eyebrow').innerText()).trim();
    const incomeTask = await page.locator('.school-today-jumps a[href="/teach/income"]').count();
    if (hosted) { if (strict) expect(name).toBe(F.teacher); expect(incomeTask, 'income task on the hosted teacher home').toBe(0); }
    return { displayName: name, incomeTask };
  });

  await openPage(page, '/teach/classes');
  const picker = page.locator('.teacher-class-switch').first(); // M5b: class buttons, or the drop-down past 12 classes
  const roster = page.locator('#accounts table.ops-grid');
  await recorder.check('teacher: Classes shows the preview class and its pupil', async () => {
    await expect(page.locator('.ops-workspace').first()).toBeVisible();
    const options = (await picker.count()) ? await picker.locator('option, button').allInnerTexts() : [];
    const incomeTab = await page.locator('.app-navigation a[href="/teach/income"]').count();
    const pupils = (await roster.count()) ? await roster.locator('tbody th[scope="row"]').evaluateAll(cells => cells.map(cell => cell.firstChild?.textContent?.trim() ?? '')) : [];
    if (hosted) {
      if (strict) {
        expect(options.some(option => option.includes(F.classCode)), 'class picker lists preview01').toBe(true);
        await expect(page.locator('.ops-class-heading h2')).toHaveText(F.className);
        expect(pupils, 'roster').toContain(F.student);
      } else {
        expect(options.length, 'the teacher has a class').toBeGreaterThan(0);
      }
      expect(incomeTab, 'Income & pay tab on a hosted backend').toBe(0);
    } else {
      expect(options.length + pupils.length, 'a class or roster is shown').toBeGreaterThan(0);
    }
    return { classes: options.length, pupils: pupils.length, incomeTab };
  });
  if (await roster.count()) await shoot(run, { id: '20-teacher-classes',
    title: locale => label(locale, 'Teacher › Classes: class and roster', 'ครู › ชั้นเรียน: ชั้นเรียนและรายชื่อนักเรียน'),
    focus: () => page.locator('.ops-class-heading'),
    before: async locale => { await expect(page.locator('.app-navigation a[aria-current="page"]')).toHaveText(copyFor(locale).ops.tabs.classes); },
    check: locale => { const c = copyFor(locale); return checkText({
      location: `Teacher › ${label(locale, en.nav.classes, th.nav.classes)} (/teach/classes).`,
      inspect: `The class name and facts, then the roster row (${c.ops.student} / ${c.ops.account}) and the tabs above.`,
      expected: expected(run, `${F.className} with code ${F.classCode}; roster row ${F.student} (preview.student, ${c.ops.activated}); tabs ${c.ops.tabs.classes}, ${c.ops.tabs.calendar}, ${c.ops.tabs.logs} and no ${c.ops.tabs.pay} on the hosted site.`, 'The selected class with its roster'),
      scope }); } });
  else recorder.skip('20-teacher-classes', 'No class in this dataset');

  await openPage(page, '/teach/logs');
  const myLogs = (locale: Locale) => page.getByRole('heading', { level: 2, name: copyFor(locale).ops.myLogs, exact: true });
  const approved = page.locator('ul.ops-sessions li[data-status="approved"]').filter({ hasText: strict ? F.className : /./ });
  const logs = await recorder.check('teacher: Class logs › My logs shows the approved report', async () => {
    await expect(page.locator('ul.ops-sessions').last()).toBeAttached();
    const statuses = await page.locator('ul.ops-sessions li[data-status]').evaluateAll(items => items.map(item => item.getAttribute('data-status')));
    if (strict) await expect(approved).toHaveCount(1);
    else if (hosted) expect(await approved.count(), 'approved reports').toBeGreaterThan(0);
    return { reports: statuses.length, approved: statuses.filter(status => status === 'approved').length };
  });
  await shoot(run, { id: '21-teacher-logs',
    title: locale => label(locale, 'Teacher › Class logs: My logs', 'ครู › บันทึกการสอน: บันทึกของฉัน'),
    focus: locale => myLogs(locale), top: true,
    before: async locale => { await expect(myLogs(locale)).toBeVisible(); if (hosted) await expect(approved.first().locator('.ops-badge')).toHaveText(copyFor(locale).ops.logStatus.approved); },
    check: locale => { const c = copyFor(locale); return checkText({
      location: `Teacher › ${label(locale, opsEn.tabs.logs, opsTh.tabs.logs)} (/teach/logs) › ${c.ops.myLogs}.`,
      inspect: 'The report row: class, meeting time, attendance and its status badge.',
      expected: expected(run, `One ${F.className} report with the badge “${c.ops.logStatus.approved}” under the heading.`,
        `The My logs heading and the local report rows with status badges (this run: ${logs?.reports ?? 0} reports, ${logs?.approved ?? 0} approved)`),
      scope }); } });

  await recorder.check('teacher: /teach/income', async () => {
    const outcome = await routeOutcome(page, '/teach/income');
    if (hosted) expect(outcome.ended, 'hosted: My income is hidden and the address returns to /teach').toBe('/teach');
    return outcome;
  });
  await recorder.check('teacher: direct /admin is refused', () => expectRefused(page, '/admin'));
  await shoot(run, { id: '22-teacher-admin-refused',
    title: locale => label(locale, 'Teacher opens /admin directly: refused', 'ครูเปิด /admin โดยตรง: เข้าไม่ได้'),
    focus: () => page.locator('.auth-state'),
    before: async locale => { await expect(page.locator('.auth-state h1')).toHaveText(copyFor(locale).auth.accessTitle); await expect(page.locator('.ops-page')).toHaveCount(0); },
    check: locale => { const c = copyFor(locale); return checkText({
      location: 'Teacher › type /admin in the address bar.',
      inspect: 'The refusal card and the space switcher; no admin page content.',
      expected: `“${c.auth.accessTitle}” with “${c.auth.accessBody}” and a link back to the teacher space; nothing from the admin pages.`,
      scope }); } });
}

// ------------------------------------------------ parent
async function parentChecks(run: RoleRun) {
  const { page, recorder, target, hosted } = run;
  const scope = signedInScope(target);
  const hero = page.locator('.family-child-hero');
  // Family redesign (Relief): the status band sits beside the child card in .family-top; the glance tiles (next class,
  // attendance, streak or learning days, teacher's word) follow; course names are h4 under #family-learning.
  const glance = page.locator('.family-glance .family-glance-tile');
  await recorder.check('parent: /family shows one child and the learning summary', async () => {
    await expect(hero.locator('h2')).not.toBeEmpty({ timeout: 30_000 });
    await expect(page.locator('.family-top .family-status')).toBeVisible();
    await expect(glance.first()).toBeVisible();
    const children = (await page.locator('.family-child-picker button').count()) || 1;
    const child = (await hero.locator('h2').innerText()).trim();
    const courses = await page.locator('#family-courses .family-course h4').allInnerTexts();
    if (hosted) {
      expect(children, 'linked children').toBe(1);
      expect(child).toBe(F.student);
      await expect(glance).toHaveCount(4);
    }
    return { children, child, courses, glanceTiles: await glance.count() };
  });
  await shoot(run, { id: '30-parent-family',
    title: locale => label(locale, 'Parent › My family: child and learning summary', 'ผู้ปกครอง › ครอบครัวของฉัน: บุตรหลานและสรุปการเรียน'),
    focus: () => page.locator('.family-child-hero'),
    before: async locale => {
      const c = copyFor(locale);
      await expect(page.locator('.family-heading h1')).toHaveText(c.family.title);
      if (hosted) await expect(page.locator('#family-courses .family-course').filter({ has: page.locator('h4', { hasText: F.luauCourse[locale] }) })).toContainText(c.family.courseCount(1, F.luauOpen));
    },
    check: locale => { const c = copyFor(locale); return checkText({
      location: `Parent › ${label(locale, en.nav.family, th.nav.family)} (/family).`,
      inspect: `The child card (name, world, class, minutes learned) with the status band beside it, then the “${c.family.glanceLabel}” tiles; ${c.family.courses} further down.`,
      expected: expected(run, `Only ${F.student} (no child switcher), class ${F.className}; ${c.family.courses}: Luau Lab “${c.family.courseCount(1, F.luauOpen)}” (lesson 1 completed in setup).`, 'One linked child with the summary cards'),
      scope }); } });

  const calendar = page.locator('#family-calendar');
  await recorder.check('parent: class calendar', async () => {
    // The family page opens the calendar on Week; Month (the second view button) shows the grid and this month's list.
    await calendar.locator('.sched-view button').last().click();
    await expect(calendar.locator('.sched-view button').last()).toHaveAttribute('aria-pressed', 'true');
    await expect(calendar.locator('.fam-calendar-grid')).toBeVisible({ timeout: 30_000 });
    // Loaded: the month's list, or the note that it has no class.
    await expect(calendar.locator('.fam-calendar-list, .fam-calendar-empty').first()).toBeVisible({ timeout: 30_000 });
    const meetings = await calendar.locator('.fam-calendar-list li').evaluateAll(items => items.map(item => ({
      cls: item.querySelector('.fam-calendar-list-text strong')?.textContent?.trim() ?? '', status: item.querySelector('.fam-calendar-list-status')?.textContent?.trim() ?? '' })));
    const next = (await page.locator('#family-next').innerText()).replace(/\s+/g, ' ').trim();
    if (hosted) expect(meetings.filter(meeting => meeting.cls === F.className).length, 'preview01 meetings this month').toBeGreaterThanOrEqual(1);
    return { meetingsThisMonth: meetings.length, statuses: meetings.map(meeting => meeting.status), nextClassCard: next };
  });
  await shoot(run, { id: '31-parent-calendar',
    title: locale => label(locale, 'Parent › My family: class calendar', 'ผู้ปกครอง › ครอบครัวของฉัน: ปฏิทินชั้นเรียน'),
    focus: () => calendar,
    before: async locale => {
      const c = copyFor(locale);
      if ((await calendar.locator('.sched-view button').last().getAttribute('aria-pressed')) !== 'true') {
        await calendar.locator('.sched-view button').last().click();
      }
      await expect(page.locator('#family-calendar-title')).toHaveText(c.family.calendar);
      await expect(calendar.locator('.sched-view button[aria-pressed="true"]')).toHaveText(c.family.viewMonth);
    },
    check: locale => { const c = copyFor(locale); return checkText({
      location: `Parent › ${label(locale, en.nav.family, th.nav.family)} › ${c.family.calendar} › ${c.family.viewMonth}.`,
      inspect: `This month's grid (the card opens on ${c.family.viewWeek}; ${c.family.viewMonth} was chosen) and the list “${c.family.monthList}” below it.`,
      expected: expected(run, `The ended fictional meeting (“${c.family.statusDone}”) and the later one (“${c.family.statusScheduled}” while it is still ahead) for ${F.className}.`, 'The month grid and any local meetings this month'),
      scope }); } });

  await recorder.check('parent: direct /admin and /teach are refused', async () => [await expectRefused(page, '/admin'), await expectRefused(page, '/teach')]);
  await shoot(run, { id: '32-parent-refused',
    title: locale => label(locale, 'Parent opens /teach directly: refused', 'ผู้ปกครองเปิด /teach โดยตรง: เข้าไม่ได้'),
    focus: () => page.locator('.auth-state'),
    before: async locale => { await expect(page.locator('.auth-state h1')).toHaveText(copyFor(locale).auth.accessTitle); await expect(page.locator('.ops-page')).toHaveCount(0); },
    check: locale => { const c = copyFor(locale); return checkText({
      location: 'Parent › type /teach in the address bar (/admin was checked the same way).',
      inspect: 'The refusal card; no teacher or admin page content.',
      expected: `“${c.auth.accessTitle}” for both /admin and /teach (asserted); a link back to the family space.`,
      scope }); } });
}

// ------------------------------------------------ student
/** One lesson stop of a unit's path, with the unit address it was read on. */
type Tile = { tag: string; state: string; lesson: string; title: string; unit: string };
const unitPath = (page: Page) => page.locator('.course-map-unit .lesson-path');
async function unitTiles(page: Page, unit: string): Promise<Tile[]> {
  return (await unitPath(page).locator('.lesson-tile').evaluateAll(nodes => nodes.map(node => ({
    tag: node.tagName.toLowerCase(), state: node.getAttribute('data-state') ?? '',
    lesson: node.tagName === 'A' ? node.getAttribute('href') ?? '' : '', title: node.querySelector('.lesson-title')?.textContent?.trim() ?? '' })))).map(tile => ({ ...tile, unit }));
}
// Island redesign (Relief): /learn/courses lists the courses, a course lists its units and only a unit shows its counts
// and lesson path, so the map is read unit by unit through the same ?course=&unit= addresses the app's links use.
type MapRead = { courses: string[]; units: { unit: string; counts: string[] }[]; tiles: Tile[] };
async function readMap(page: Page, options: { allUnits?: boolean } = {}): Promise<MapRead> {
  await openPage(page, '/learn/courses');
  const courseLinks = page.locator('.course-map-main a[href^="/learn/courses?"][href*="course="]');
  await expect(courseLinks.first()).toBeVisible({ timeout: 30_000 });
  const courses = [...new Set(await courseLinks.evaluateAll(links => links.map(link => link.getAttribute('href') ?? '')))];
  const read: MapRead = { courses, units: [], tiles: [] };
  // Dry run (else branch): open Luau (or first course) and its first unit. Strict/ACCESS_RESET: visit every unit of each course.
  const pickedCourse = courses.find(c => /course=d1000000-0000-4000-8000-000000000001/.test(c)) ?? courses[0];
  const targetCourses: string[] = options.allUnits ? courses : (pickedCourse ? [pickedCourse] : []);
  for (const course of targetCourses) {
    await openPage(page, course);
    const choices = page.locator('.module-island-choices button.module-island-choice[data-module-id]');
    await expect(choices.first()).toBeAttached({ timeout: 30_000 });
    const allUnitIds = await choices.evaluateAll(nodes => nodes.map(node => node.getAttribute('data-module-id') ?? ''));
    const unitIds = options.allUnits ? allUnitIds : allUnitIds.slice(0, 1);
    for (const id of unitIds) {
      const query = new URLSearchParams(course.split('?')[1]); query.set('unit', id);
      const unit = `/learn/courses?${query.toString()}`;
      await openPage(page, unit);
      await expect(page.locator('.course-map-unit .course-map-counts dd').first()).toBeVisible({ timeout: 30_000 });
      await expect(unitPath(page).locator('.lesson-tile').first()).toBeAttached();
      read.units.push({ unit, counts: await page.locator('.course-map-unit .course-map-counts dd').allInnerTexts() });
      read.tiles.push(...await unitTiles(page, unit));
    }
  }
  return read;
}
const isPlayable = (tile: Tile) => tile.tag === 'a' && tile.lesson.startsWith('/learn/lesson/');
/** A locked stop is a button that only explains the lock (LessonJourney), never a lesson link. */
const isLocked = (tile: Tile) => tile.tag === 'button' && tile.state === 'locked' && !tile.lesson;
function mapCounts(tiles: Tile[]) {
  const luau = tiles.filter(tile => !isPosnTitle(tile.title)), posn = tiles.filter(tile => isPosnTitle(tile.title));
  return { total: tiles.length, luauPlayable: luau.filter(isPlayable).length, luauLocked: luau.filter(isLocked).length,
    posnPlayable: posn.filter(isPlayable).length, posnLocked: posn.filter(isLocked).length,
    firstLocked: tiles.find(isLocked)?.title ?? null, states: [...new Set(tiles.map(tile => tile.state))] };
}

async function studentChecks(run: RoleRun) {
  const { page, recorder, target, hosted, strict, obs } = run;
  const scope = signedInScope(target);
  // /learn is the lobby now (the hero card moved to /learn/world): greeting in the top bar, three tiles beside it.
  const greeting = page.locator('.student-home .student-lobby h1.lobby-greeting');
  await recorder.check('student: /learn home', async () => {
    await expect(greeting).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('.student-lobby .lobby-tiles .lobby-tile')).toHaveCount(3);
    if (strict) await expect(greeting).toContainText(F.student);
    return { greeting: (await greeting.innerText()).trim() };
  });
  await shoot(run, { id: '40-student-home',
    title: locale => label(locale, 'Student › Home', 'นักเรียน › หน้าแรก'),
    focus: () => page.locator('.student-lobby .lobby-hud'),
    before: async locale => {
      const c = copyFor(locale);
      await expect(page.locator('.app-navigation a[href="/learn"]')).toContainText(c.shell.nav.home);
      await expect(page.locator('.student-lobby .lobby-tile-world')).toContainText(c.student.myWorld);
    },
    check: locale => { const c = copyFor(locale); return checkText({
      location: `Student › ${label(locale, en.nav.home, th.nav.home)} (/learn).`,
      inspect: `The top bar: the explorer and the greeting, then three tiles (level and XP bar, “${c.student.thisWeek}”, “${c.student.myWorld}”); the lesson stops and the “${c.student.nextQuest}” card below.`,
      expected: expected(run, `${c.student.hello(F.student)}; the first lesson stop below shows a tick (completed in setup); on a phone the bottom menu covers nothing important.`, 'The greeting, the three tiles and the lobby below'),
      scope }); } });

  const counts = page.locator('.course-map-unit .course-map-counts');
  let read: MapRead | undefined;
  const map = await recorder.check('student: course map (playable vs locked, by the tiles\' own link/lock state)', async () => {
    read = await readMap(page, { allUnits: strict || ACCESS_RESET });
    const tiles = read.tiles;
    const summary = mapCounts(tiles);
    // Each unit has its own Total/Learning/Completed/Locked counts; their sums stand for the old map-wide counts.
    const shown = [0, 1, 2, 3].map(index => read!.units.reduce((sum, unit) => sum + Number(unit.counts[index] ?? 0), 0));
    const lessonOne = tiles.find(tile => tile.title === F.lessonOne.en || tile.title === F.lessonOne.th);
    if (strict) {
      expect({ luauPlayable: summary.luauPlayable, luauLocked: summary.luauLocked, posnPlayable: summary.posnPlayable, posnLocked: summary.posnLocked, total: summary.total },
        `Luau ${F.luauOpen} open / ${F.luauLocked} locked, POSN ${F.posnOpen} open`).toEqual({ luauPlayable: F.luauOpen, luauLocked: F.luauLocked, posnPlayable: F.posnOpen, posnLocked: 0, total: F.total });
      expect([shown[0], shown[3]], 'the units\' own Total and Locked counts, summed').toEqual([F.total, F.luauLocked]);
      expect(lessonOne?.state, 'lesson 1 Find the missing platform is completed').toMatch(/^(completed|mastered)$/);
    } else if (ACCESS_RESET) {
      // The Owner's class, after the runbook's access setup (section 3): the layout is the runbook's, the names are the Owner's.
      expect({ luauPlayable: summary.luauPlayable, luauLocked: summary.luauLocked, posnPlayable: summary.posnPlayable, posnLocked: summary.posnLocked, total: summary.total },
        `after the access setup: Luau ${F.luauOpen} open / ${F.luauLocked} locked, POSN ${F.posnOpen} open`).toEqual({ luauPlayable: F.luauOpen, luauLocked: F.luauLocked, posnPlayable: F.posnOpen, posnLocked: 0, total: F.total });
      expect(summary.firstLocked, 'first locked lesson').toMatch(new RegExp(`^(${F.firstLocked.en}|${F.firstLocked.th})$`));
    } else {
      expect(read.courses.length, 'course choices').toBeGreaterThan(0);
      expect(read.units[0]?.counts.length, 'the first unit shows its four counts').toBe(4);
      expect(summary.total, 'lesson tiles in first unit').toBeGreaterThan(0);
    }
    return { ...summary, courses: read.courses.length, units: read.units.length, shownCounts: shown, lessonOneState: lessonOne?.state ?? null };
  });
  // The picture is one unit: the one holding lesson 1 (Luau's first), else the first unit read.
  const lessonOneUnit = read?.tiles.find(tile => tile.title === F.lessonOne.en || tile.title === F.lessonOne.th)?.unit ?? read?.units[0]?.unit;
  if (lessonOneUnit) {
    await openPage(page, lessonOneUnit);
    await shoot(run, { id: '41-student-map',
      title: locale => label(locale, 'Student › Learn: My lessons (a unit\'s counts and path)', 'นักเรียน › บทเรียน: บทเรียนของฉัน (จำนวนบทและเส้นทางของหน่วย)'),
      focus: () => page.locator('.course-map-unit'), top: true,
      before: async locale => {
        const c = copyFor(locale);
        await expect(page.locator('.student-home h1')).toHaveText(c.student.myLessons);
        await expect(counts.locator('dd')).toHaveCount(4);
        if (strict) await expect(unitPath(page).locator('.lesson-tile').filter({ has: page.locator('.lesson-title', { hasText: F.lessonOne[locale] }) }).locator('.trail-stop-state')).toHaveText(new RegExp(`${c.student.stateMastered}|${c.student.stateCompleted}`));
      },
      check: locale => { const c = copyFor(locale); return checkText({
        location: `Student › ${label(locale, en.nav.learn, th.nav.learn)} (/learn/courses) › ${F.luauCourse[locale]} › first unit.`,
        inspect: `The unit's counts (${c.student.countTotal}, ${c.student.countLearning}, ${c.student.countCompleted}, ${c.student.countLocked}), then “${c.student.pathTitle}” with its lesson stops.`,
        expected: expected(run, `The counts match this unit's stops; “${F.lessonOne[locale]}” shows ${c.student.stateMastered}/${c.student.stateCompleted}. Across every unit (asserted before the pictures): ${F.total} lessons, Luau 1–5 and ${F.posnOpen} POSN open, Luau 6–18 locked (${F.luauLocked}).`,
          `A unit's counts and lesson path (this run: ${map ? `${map.total} stops in ${map.units} units of ${map.courses} courses` : 'not read'})`),
        scope }); } });
  } else recorder.skip('41-student-map', 'The course map was not read');

  // The first locked stop, on its own unit's page (Luau lesson 6 may sit in a later unit than lesson 1).
  const firstLocked = read?.tiles.find(isLocked);
  const lockedTile = unitPath(page).locator('.lesson-tile[data-state="locked"]').first();
  if (map && firstLocked) {
    await openPage(page, firstLocked.unit);
    await shoot(run, { id: '42-student-locked',
      title: locale => label(locale, 'Student › My lessons: the first locked lesson', 'นักเรียน › บทเรียนของฉัน: บทแรกที่ยังล็อกอยู่'),
      focus: () => lockedTile,
      before: async locale => {
        const c = copyFor(locale);
        await expect(lockedTile.locator('.trail-stop-state')).toHaveText(c.student.stateLocked);
        expect(await lockedTile.evaluate(node => node.tagName), 'a locked stop is a button, not a lesson link').toBe('BUTTON');
        await expect(page.locator('.course-map-unit .locked-note')).toHaveText(c.student.lockedNote);
        if (strict) await expect(lockedTile.locator('.lesson-title')).toHaveText(F.firstLocked[locale]);
      },
      check: locale => { const c = copyFor(locale); return checkText({
        location: `Student › ${label(locale, en.nav.learn, th.nav.learn)} › ${F.luauCourse[locale]} › its unit › first stop marked ${c.student.stateLocked}.`,
        inspect: `The locked stop: lock icon, no lesson link (a tap only explains the lock), and “${c.student.lockedNote}” above the path.`,
        expected: expected(run, `“${F.firstLocked[locale]}” (Luau lesson 6) is the first locked stop, ${c.student.stateLocked}.`, 'The first locked stop of the local demo'),
        scope }); } });
  } else recorder.skip('42-student-locked', 'No locked lesson in this dataset');

  // A locked lesson's address: the lesson row is not readable for the student, so the page says it is not open.
  const lockedTitles = map ? (read?.tiles ?? []).filter(isLocked).map(tile => tile.title) : [];
  if (hosted || lockedTitles.includes(F.firstLocked.en) || lockedTitles.includes(F.firstLocked.th)) {
    const direct = await recorder.check('student: a locked lesson opened by its address is refused', async () => {
      await openPage(page, `/learn/lesson/${F.lockedLessonId}`);
      await expect(page.getByText(copyFor(await pageLocale(page)).student.notOpen, { exact: true })).toBeVisible({ timeout: 30_000 });
      await expect(page.locator('.lesson-page')).toHaveCount(0);
      return { opened: `/learn/lesson/${F.lockedLessonId}`, lessonPlayer: false };
    });
    if (direct) await shoot(run, { id: '43-student-locked-direct',
      title: locale => label(locale, 'Student opens a locked lesson by its address', 'นักเรียนเปิดบทที่ล็อกอยู่ด้วยที่อยู่โดยตรง'),
      focus: () => page.locator('.data-state'),
      before: async locale => { await expect(page.getByText(copyFor(locale).student.notOpen, { exact: true })).toBeVisible(); },
      check: locale => { const c = copyFor(locale); return checkText({
        location: `Student › address /learn/lesson/<${F.firstLocked.en}>.`,
        inspect: 'The message instead of a lesson; no code, editor or answer box.',
        expected: `“${c.student.notOpen}” with a link back to ${c.student.myLessons}.`,
        scope }); } });
  } else recorder.skip('43-student-locked-direct', 'Choose with if is not locked for this local student');

  await recorder.check('student: direct /admin, /teach and /family are refused', async () =>
    [await expectRefused(page, '/admin'), await expectRefused(page, '/teach'), await expectRefused(page, '/family')]);
  await shoot(run, { id: '44-student-refused',
    title: locale => label(locale, 'Student opens /family directly: refused', 'นักเรียนเปิด /family โดยตรง: เข้าไม่ได้'),
    focus: () => page.locator('.auth-state'),
    before: async locale => { await expect(page.locator('.auth-state h1')).toHaveText(copyFor(locale).auth.accessTitle); },
    check: locale => { const c = copyFor(locale); return checkText({
      location: 'Student › type /family in the address bar (/admin and /teach were checked the same way).',
      inspect: 'The refusal card; no family, teacher or admin content.',
      expected: `“${c.auth.accessTitle}” for /admin, /teach and /family (asserted).`,
      scope }); } });

  if (!target.writes) { recorder.skip('45-student-posn-saved', 'HOSTED_WRITES is off: no lesson was opened and nothing was saved'); return; }
  // Opt-in (hosted only): open one POSN lesson, type a draft answer, reload and find it again. Writes are allowed only
  // in this block, and only the lesson page's own draft save and time counter.
  obs.allowWrites = true;
  try {
    const saved = await recorder.check('student: a POSN answer is saved and still there after a reload (HOSTED_WRITES=1)', async () => {
      await page.setViewportSize(DEVICE_SIZES.desktop);
      await setLocale(page, 'en');
      if (!read?.tiles.some(tile => isPosnTitle(tile.title) && isPlayable(tile))) read = await readMap(page, { allUnits: true });
      const posnStop = read.tiles.filter(isPlayable).find(tile => isPosnTitle(tile.title));
      expect(posnStop, 'at least one playable POSN lesson stop was found').toBeTruthy();
      await openPage(page, posnStop!.unit);
      const posn = unitPath(page).locator('a.lesson-tile').filter({ has: page.locator('.lesson-title', { hasText: /^POSN / }) });
      await expect(posn.first()).toBeVisible({ timeout: 30_000 });
      const tile = posn.last(), title = (await tile.locator('.lesson-title').innerText()).trim();
      await tile.click();
      await page.waitForURL(/\/learn\/lesson\//);
      const box = page.locator('.trace-answer textarea');
      await expect(box).toBeVisible({ timeout: 30_000 });
      const draftSaved = page.waitForResponse(response => response.url().includes('/rest/v1/rpc/save_lesson_draft')
        && (response.request().postData() ?? '').includes(DRAFT_ANSWER), { timeout: 30_000 });
      await box.fill(DRAFT_ANSWER);
      expect((await draftSaved).ok(), 'draft save accepted').toBe(true);
      await expect(page.locator('.lesson-header .save-notice')).toHaveText(studentEn.saved);
      // The page also keeps a local copy: remove it so the reload can only show the server's copy.
      await page.evaluate(() => { for (const key of Object.keys(localStorage)) if (key.startsWith('algorithmics.draft.')) localStorage.removeItem(key); });
      await page.reload();
      await expect(page.locator('.trace-answer textarea')).toHaveValue(DRAFT_ANSWER, { timeout: 30_000 });
      return { lesson: title, answer: DRAFT_ANSWER };
    });
    if (saved) await shoot(run, { id: '45-student-posn-saved',
      title: locale => label(locale, 'Student › POSN lesson: the answer after a reload', 'นักเรียน › บทเรียน สอวน.: คำตอบหลังโหลดหน้าใหม่'),
      focus: () => page.locator('.trace-answer'),
      before: async () => { await expect(page.locator('.trace-answer textarea')).toHaveValue(DRAFT_ANSWER); },
      check: () => checkText({
        location: `Student › ${saved.lesson} › answer box (HOSTED_WRITES=1 only).`,
        inspect: 'The answer box after the reload, and the Saved notice in the lesson header.',
        expected: `The draft answer “${DRAFT_ANSWER}” is still there (the local copy was removed first, so it came from the server). Not handed in: nothing marked or scored.`,
        scope }) });
    // The account is the one handed to the boss: empty the answer box again and wait for that save to be accepted.
    if (saved) await recorder.check('student: the review draft is cleared again (HOSTED_WRITES=1)', async () => {
      const box = page.locator('.trace-answer textarea');
      const cleared = page.waitForResponse(response => response.url().includes('/rest/v1/rpc/save_lesson_draft')
        && !(response.request().postData() ?? '').includes(DRAFT_ANSWER), { timeout: 30_000 });
      await box.fill('');
      expect((await cleared).ok(), 'empty draft save accepted').toBe(true);
      await expect(box).toHaveValue('');
      return { lesson: saved.lesson, answer: '' };
    });
    await openPage(page, '/learn');
  } finally { obs.allowWrites = false; }
}

const ROLE_CHECKS: Record<Role, (run: RoleRun) => Promise<void>> = { admin: adminChecks, teacher: teacherChecks, parent: parentChecks, student: studentChecks };

test('owner signed-in role checks', { tag: '@hosted-owner' }, async ({ page, context, recorder }, info) => {
  hostedRunOnly(info);
  const target = hostedTarget(process.env);
  recorder.start(target);
  // Up to 10 minutes for each sign-in, plus the checks and captures.
  test.setTimeout(target.dryRun ? 20 * 60_000 : 4 * SIGN_IN_WAIT + 40 * 60_000);
  // The config turns off Playwright's failure page snapshot (it would hold a typed password); refuse to run without it.
  expect(process.env.PLAYWRIGHT_NO_COPY_PROMPT, 'failure page snapshots are off').toBe('1');
  const obs = await observe(context, page, target);
  const run: RoleRun = { page, recorder, target, hosted: !target.dryRun, strict: !target.dryRun && FIXTURE_STRICT, obs };
  const roles: Record<string, unknown> = {};
  // HOSTED_ROLES=teacher,student runs only those roles (a follow-up for roles a run could not check).
  const wanted = (process.env.HOSTED_ROLES ?? '').split(',').map(value => value.trim()).filter(Boolean);
  for (const role of ROLES) {
    if (wanted.length && !wanted.includes(role)) { recorder.skip(`${role}: role checks`, 'Not in HOSTED_ROLES for this run'); continue; }
    const signedIn = await signIn(run, role);
    roles[role] = { signedIn };
    if (!signedIn) continue;
    try { await ROLE_CHECKS[role](run); }
    catch (error) { recorder.fail(`${role}: the role checks stopped early`, { error: shortError(error) }); }
    await signOut(run, role);
  }
  recorder.data.roles = roles;
  await page.goto('about:blank').catch(() => undefined);
  await networkChecks(recorder, obs, target, 'signed-in run');
  recorder.finish();
});
