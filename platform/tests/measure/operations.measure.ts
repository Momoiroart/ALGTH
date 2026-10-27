import { performance } from 'node:perf_hooks';
import { test, expect, type Page } from '@playwright/test';
import { opsEn } from '../../apps/web/src/i18n/ops.en';
import { loginPayroll } from '../support/payroll-export';
import { APP_ORIGIN, assertLocalDemo, emptyMeasurementDiagnostics, installMeasurement, measurementIdentity, measurementTools,
  type FixtureClasses, type MeasureProject, type MeasureRole, type MeasurementDiagnostics, type Report, type Sample } from '../support/ops-measurement';
import { pinAdminLook } from '../support/admin-look';

// Actual local reads are never mocked. Fixture rows exercise the real loadOpsData/UI client only, not RLS/capacity.
// Cold = fresh document/query cache after sign-in; static assets and local backend caches can already be warm.
// Warm = admin branch/search or teacher class selection, Income & pay, then Classes in the same document.
// Timings include the read-only redirect guard, body drain and UI readiness; they are not concurrent-user capacity.
// Public demo Auth bookkeeping is intentionally real. Storage state, screenshots, traces and videos are not saved.
const viewports: { project: MeasureProject; viewport: { width: number; height: number }; isMobile: boolean; hasTouch: boolean }[] = [
  { project: 'desktop', viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false },
  { project: 'phone', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
];
const fixtureSizes: FixtureClasses[] = [0, 500, 501, 1000];
// TeacherAccounts owns a nested .ops-workspace; readiness belongs to OperationsPage's direct child fieldset.
const ROOT_WORKSPACE = '.ops-page > fieldset.ops-workspace';
type Counts = { classCount: number; resultCount: number };
type FailureStep = 'login' | 'initial-drain' | 'cold-ui' | 'cold-close' | 'fixture-count' |
  'warm-ui' | 'warm-close' | 'warm-count' | 'build';
type UiCheckpoint = 'none' | 'cold-begin' | 'cold-navigation' | 'workspace-visible' | 'workspace-ready' | 'workspace-enabled' |
  'admin-browser' | 'admin-total-read' | 'admin-total-parse' | 'admin-range-read' | 'admin-range-parse' | 'admin-rows' |
  'teacher-picker' | 'teacher-heading' | 'teacher-no-classes' | 'admin-branch-count' | 'warm-navigation';
type Language = 'en' | 'th' | 'unavailable' | 'unexpected';
type ClassifiedError = 'strict-locator' | 'wrong-locator' | 'missing-matcher' | 'timeout' | 'other';
const uiCheckpoints: readonly UiCheckpoint[] = ['none', 'cold-begin', 'cold-navigation', 'workspace-visible', 'workspace-ready', 'workspace-enabled',
  'admin-browser', 'admin-total-read', 'admin-total-parse', 'admin-range-read', 'admin-range-parse', 'admin-rows',
  'teacher-picker', 'teacher-heading', 'teacher-no-classes', 'admin-branch-count', 'warm-navigation'];
const failureSteps: readonly FailureStep[] = ['login', 'initial-drain', 'cold-ui', 'cold-close', 'fixture-count',
  'warm-ui', 'warm-close', 'warm-count', 'build'];
function failureBreadcrumb(step: FailureStep, role: MeasureRole, project: MeasureProject, sample: 1 | 2,
  count: FixtureClasses | null, diagnostics: MeasurementDiagnostics, checkpoint: UiCheckpoint, language: Language,
  classifiedError: ClassifiedError, workspaceCount: number) {
  if (!failureSteps.includes(step) || !['admin', 'teacher'].includes(role) || !['desktop', 'phone'].includes(project) ||
      ![1, 2].includes(sample) || ![null, 0, 500, 501, 1000].includes(count) || !uiCheckpoints.includes(checkpoint) ||
      !['en', 'th', 'unavailable', 'unexpected'].includes(language) ||
      !['strict-locator', 'wrong-locator', 'missing-matcher', 'timeout', 'other'].includes(classifiedError)) return new Error('Operations measurement failed');
  const number = (value: number) => Number.isSafeInteger(value) && value >= 0 ? value : 0;
  // Every label is a fixed enum and every diagnostic is a count. Never interpolate the caught exception.
  return new Error(`Operations measurement failed: step=${step}; uiCheck=${checkpoint}; language=${language}; errorKind=${classifiedError}; ` +
    `workspaceCount=${number(workspaceCount)}; role=${role}; project=${project}; sample=${sample}; ` +
    `fixture=${count === null ? 'actual' : count}; forbidden=${number(diagnostics.forbiddenAttempts)}; ` +
    `routePending=${number(diagnostics.routePromises)}; measuredPending=${number(diagnostics.measuredRequests)}; ` +
    `collectorPending=${number(diagnostics.collectorPending)}; internal=${number(diagnostics.internalFailures)}; pageErrors=${number(diagnostics.pageErrors)}; ` +
    `refusalAdminContext=${number(diagnostics.refusals['admin-context-rpc'])}; refusalRpcRole=${number(diagnostics.refusals['rpc-role'])}; ` +
    `refusalRpcShape=${number(diagnostics.refusals['rpc-shape'])}; refusalUnknownRpc=${number(diagnostics.refusals['unknown-rpc'])}; ` +
    `refusalRestShape=${number(diagnostics.refusals['rest-shape'])}; refusalAuthShape=${number(diagnostics.refusals['auth-shape'])}; ` +
    `refusalOtherOrigin=${number(diagnostics.refusals['other-origin'])}; refusalRedirect=${number(diagnostics.refusals.redirect)}; ` +
    `refusalUnexpectedPath=${number(diagnostics.refusals['unexpected-path'])}`);
}
function classifyCaughtError(error: unknown): ClassifiedError {
  // Read only for fixed Boolean classification; never forward, serialize or print message/name/stack.
  const message = error instanceof Error ? error.message : '';
  if (message.includes('strict mode violation')) return 'strict-locator';
  if (message.includes('can be only used with Locator object')) return 'wrong-locator';
  if (message.includes('is not a function') || message.includes('Invalid Chai property') || message.includes('Unknown matcher')) return 'missing-matcher';
  if ((error instanceof Error && error.name === 'TimeoutError') || /\b(?:Timeout|Timed out|timeout)\b/.test(message)) return 'timeout';
  return 'other';
}

function validCount(text: string | null) {
  if (text === null || !/^\d+$/.test(text.trim())) throw new Error('Class count unavailable');
  const value = Number(text.trim()); if (!Number.isSafeInteger(value)) throw new Error('Class count unavailable'); return value;
}
async function classCounts(page: Page, role: MeasureRole, check: (value: UiCheckpoint) => void): Promise<Counts> {
  const workspace = page.locator(ROOT_WORKSPACE);
  check('workspace-visible');
  await expect(workspace).toBeVisible();
  check('workspace-ready');
  await expect(workspace).toHaveAttribute('aria-busy', 'false');
  check('workspace-enabled');
  await expect(workspace).toBeEnabled();
  if (role === 'admin') {
    check('admin-browser');
    await expect(page.locator('.ops-class-browser')).toBeVisible();
    check('admin-total-read');
    const total = await page.locator('.class-browser-branches button').first().locator('strong').textContent();
    check('admin-total-parse'); const classCount = validCount(total);
    check('admin-range-read');
    const range = await page.locator('.class-browser-results-heading > p').textContent();
    check('admin-range-parse');
    const match = /\bof (\d+) classes$/.exec(range?.trim() ?? '');
    if (!match) throw new Error('Class result count unavailable');
    const resultCount = validCount(match[1]);
    check('admin-rows');
    await expect(page.locator('.class-browser-row')).toHaveCount(Math.min(resultCount, 25));
    return { classCount, resultCount };
  }
  // Teacher has no branch/search browser; count rendered class options, not rows fetched under RLS.
  const picker = workspace.locator(':scope > label.ops-field > select');
  check('teacher-picker');
  if (await picker.count()) {
    await expect(picker).toBeVisible();
    const classCount = await picker.locator('option').count();
    check('teacher-heading');
    await expect(page.locator('.ops-class-heading')).toBeVisible();
    return { classCount, resultCount: classCount };
  }
  check('teacher-no-classes'); await expect(workspace.getByText(opsEn.noClasses, { exact: true })).toBeVisible();
  return { classCount: 0, resultCount: 0 };
}
async function warmControls(page: Page, role: MeasureRole, count: FixtureClasses | null, check: (value: UiCheckpoint) => void) {
  if (role === 'admin') {
    const branches = page.locator('.class-browser-branches button');
    check('admin-branch-count'); const branchCount = validCount(await branches.nth(1).locator('strong').textContent());
    await branches.nth(1).click();
    const filtered = await classCounts(page, role, check);
    expect(filtered.resultCount).toBe(branchCount);
    if (count !== null) expect(branchCount).toBe(Math.ceil(count / 4));
    // Reserved fixture query; an actual local case uses a query that deliberately matches no class.
    await page.locator('.class-browser-search input').fill(count === null ? 'qa-measure-no-match-190000' : 'qa-measure-000001');
    const searched = await classCounts(page, role, check);
    expect(searched.resultCount).toBe(count === null || count === 0 ? 0 : 1);
    await page.locator('.class-browser-search input').fill('');
    await branches.first().click();
  } else {
    const picker = page.locator(`${ROOT_WORKSPACE} > label.ops-field > select`);
    if (await picker.count()) {
      const options = await picker.locator('option').count();
      if (options > 1) await picker.selectOption({ index: 1 });
      await classCounts(page, role, check);
    }
  }
  // Reports may auto-read teaching_log_evidence. Income & pay has only the explicitly allowed teacher summary RPC.
  const base = role === 'admin' ? '/admin' : '/teach', segment = role === 'admin' ? 'pay' : 'income';
  // Teachers have the school look: their pages are in the side menu, not the tab strip.
  const tabs = role === 'admin' ? '.ops-tabs' : '.app-navigation';
  check('warm-navigation');
  await page.locator(`${tabs} a[href="${base}/${segment}"]`).click();
  await expect(page.locator(`${tabs} a[href="${base}/${segment}"]`)).toHaveAttribute('aria-current', 'page');
  await expect(page.locator(ROOT_WORKSPACE)).toHaveAttribute('aria-busy', 'false');
  if (role === 'admin') await expect(page.locator('.payroll-export')).toBeVisible();
  // Visible summary proves the teacher RPC has settled; no amount or report values are read.
  else await expect(page.locator('.pay-visual:not(.pay-visual-admin)')).toBeVisible();
  await page.locator(`${tabs} a[href="${base}/classes"]`).click();
  await expect(page.locator(`${tabs} a[href="${base}/classes"]`)).toHaveAttribute('aria-current', 'page');
}

test('sequential read-only local operations measurements', async ({ browser }) => {
  test.setTimeout(15 * 60_000);
  const identity = await measurementIdentity(), tools = await measurementTools();
  await assertLocalDemo();
  const samples: Sample[] = [];
  const cases: { role: MeasureRole; count: FixtureClasses | null; sample: 1 | 2 }[] = [
    ...(['admin', 'teacher'] as const).flatMap(role => ([1, 2] as const).map(sample => ({ role, count: null, sample }))),
    ...fixtureSizes.map(count => ({ role: 'admin' as const, count, sample: 1 as const })),
  ];
  for (const view of viewports) for (const item of cases) {
    const context = await browser.newContext({ baseURL: APP_ORIGIN, viewport: view.viewport, isMobile: view.isMobile,
      hasTouch: view.hasTouch, serviceWorkers: 'block', acceptDownloads: false });
    await pinAdminLook(context, 'off'); // the old admin look on purpose (Y3 made the new look the default)
    let step: FailureStep = 'login';
    let checkpoint: UiCheckpoint = 'none', language: Language = 'unavailable';
    let workspaceCount = 0, measurePage: Page | null = null;
    const check = (value: UiCheckpoint) => { checkpoint = value; };
    let diagnostics = emptyMeasurementDiagnostics;
    try {
      const measurement = await installMeasurement(context, tools, item.role, item.count), page = await context.newPage();
      measurePage = page;
      diagnostics = measurement.diagnostics;
      await loginPayroll(page, 'en', item.role);
      // Sign-in lands on SchoolOverview, which preloads OpsData; it is not the Classes workspace.
      step = 'initial-drain';
      await measurement.drain();
      const metadata = { role: item.role, mode: item.count === null ? 'actual-local-small-readonly' as const : 'browser-fixture-readonly' as const,
        project: view.project, viewport: view.viewport, sample: item.sample, fixtureClasses: item.count, forbiddenAttempts: 0 as const };
      step = 'cold-ui'; check('cold-begin'); await measurement.begin();
      // Full navigation reconstructs QueryClient; prior sign-in reads are deliberately outside this phase.
      check('cold-navigation');
      await page.goto(item.role === 'admin' ? '/admin/classes' : '/teach/classes');
      language = await page.locator('.language-switch select').evaluateAll(elements => {
        if (elements.length !== 1 || !(elements[0] instanceof HTMLSelectElement)) return 'unavailable' as const;
        const value = elements[0].value;
        return value === 'en' || value === 'th' ? value : 'unexpected' as const;
      });
      workspaceCount = await page.locator(ROOT_WORKSPACE).count();
      const coldCounts = await classCounts(page, item.role, check), coldReady = performance.now();
      step = 'cold-close';
      const cold = await measurement.close(coldReady);
      step = 'fixture-count';
      expect(cold.requests).toBeGreaterThan(0);
      if (item.count !== null) {
        expect(coldCounts).toEqual({ classCount: item.count, resultCount: item.count });
        const classes = cold.tableCounts.find(row => row.kind === 'table' && row.key === 'classes');
        expect(classes?.requests).toBe(Math.floor(item.count / 500) + 1);
        expect(classes?.rows).toBe(item.count);
        for (const contextRead of cold.tableCounts.filter(row => row.kind === 'rpc' && row.key === 'get_teaching_context')) {
          expect(contextRead.rows).toBe(0);
        }
        expect(cold.httpErrors).toBe(0); expect(cold.failedRequests).toBe(0);
      }
      samples.push({ ...metadata, phase: 'cold-classes', ...coldCounts, ...cold });
      step = 'warm-ui'; await measurement.begin();
      await warmControls(page, item.role, item.count, check);
      const warmCounts = await classCounts(page, item.role, check), warmReady = performance.now();
      step = 'warm-close';
      const warm = await measurement.close(warmReady);
      step = 'warm-count';
      expect(warmCounts).toEqual(coldCounts);
      // Client-only navigation retains OpsData. The first teacher Income visit may read its summary once.
      expect(warm.tableCounts.filter(row => row.kind === 'table' || row.key === 'get_teaching_context')).toEqual([]);
      expect(warm.tableCounts.every(row => row.kind === 'rpc' && row.key === 'my_pay_summary' && item.role === 'teacher')).toBe(true);
      expect(warm.requests).toBeLessThanOrEqual(item.role === 'teacher' ? 1 : 0);
      samples.push({ ...metadata, phase: 'warm-navigation', ...warmCounts, ...warm });
      step = 'build';
      measurement.assertSafeBuild();
    } catch (error: unknown) {
      // Playwright call logs can contain a fetched row or token-bearing URL; replace them with a fixed public failure.
      if (measurePage) workspaceCount = await measurePage.locator(ROOT_WORKSPACE).count().catch(() => workspaceCount);
      throw failureBreadcrumb(step, item.role, view.project, item.sample, item.count, diagnostics(), checkpoint, language,
        classifyCaughtError(error), workspaceCount);
    } finally { await context.close(); }
  }
  expect(samples).toHaveLength(32);
  // A second exact fingerprint/source check binds completion to the same runtime HEAD/build without a new sign-in.
  const finalIdentity = await measurementIdentity();
  expect(finalIdentity.source).toEqual(identity.source); expect(finalIdentity.build).toEqual(identity.build);
  const report: Report = { schema: 1, measuredAt: new Date().toISOString(), source: identity.source, build: identity.build, samples };
  const safe = tools.validateMeasurementReport(report);
  await tools.writeMeasurementReport({ reviewRoot: identity.reviewRoot, pack: identity.pack, report: safe });
});
