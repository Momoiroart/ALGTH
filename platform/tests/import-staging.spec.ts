import { openSignIn } from './support/sign-in';
import { createHash } from 'node:crypto';
import { mkdir, utimes, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { importEn } from '../apps/web/src/features/operations/imports/copy.en';
import { importTh } from '../apps/web/src/features/operations/imports/copy.th';
import { normalizeTeachingFeedbackCsv, TEACHING_FEEDBACK_51_MAPPING } from '../scripts/import/normalize';
import { pinAdminLook } from './support/admin-look';
// The old admin look on purpose: Y3 made the new look the default (admin-default-home.spec.ts covers it).
test.beforeEach(({ page }) => pinAdminLook(page, 'off'));

// Real local synthetic Auth/role reads. Every import RPC, including mutations,
// is fulfilled here; a tripwire blocks all other backend writes. The worker,
// UTF-8 bytes, digest, chunking, mapping, UI and API adapter are real code.
type Locale = 'en' | 'th';
const batchId = 'fe910000-0000-4000-a000-000000000001';
const range = { from: '2021-10-14', to: '2026-09-25' };
const password = 'LocalDemo!2026';
const headers = Array.from({ length: 51 }, (_, i) => `Source ${i + 1}`);
function csv(records = 120) {
  const rows = Array.from({ length: records }, (_, index) => {
    const row = Array<string>(51).fill('');
    Object.assign(row, { 4: '25/9/2026, 18:38:28', 5: 'Synthetic Teacher', 6: 'SYNTHETIC-IMPORT', 7: 'Group', 8: '25/9, 13:30', 9: 'Synthetic Course', 10: '1/1', 11: 'M1L1', 12: 'Synthetic note '.repeat(165), 13: `Synthetic Pupil ${index + 1}`, 14: 'Present', 15: 'Private synthetic detail', 37: 'Thai', 38: index === 0 ? 'unclear' : '1:30' });
    return row;
  });
  return [headers, ...rows].map(row => row.map(value => `"${value.replaceAll('"', '""')}"`).join(',')).join('\r\n');
}
const source = csv();
const normalized = normalizeTeachingFeedbackCsv(source, TEACHING_FEEDBACK_51_MAPPING, { historyRange: range });
const resumedMapping = { ...TEACHING_FEEDBACK_51_MAPPING, teacher: 6, className: 5 };
const resumedRange = { from: '2026-09-01', to: '2026-09-30' };
// 18:30 UTC is already the next day in Bangkok.
const createdAt = '2026-09-28T18:30:00+00:00';
const literal = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
type MockRow = { record_no: number; raw_cells: string[]; proposal: unknown; problem_codes: string[]; disposition: 'pending' | 'skip'; revision: number; skip_reason: string | null };
function initialRows(): MockRow[] { return normalized.rows.map(row => ({ record_no: row.record, raw_cells: row.rawCells, proposal: row.value, problem_codes: row.problems, disposition: 'pending', revision: 1, skip_reason: null })); }

async function fixture(page: Page, locale: Locale, options: { actor?: 'admin' | 'teacher' | 'parent' | 'student'; initial?: 'empty' | 'staged' | 'partial' | 'partial-stage' | 'discarded' | 'purged'; unavailable?: boolean } = {}) {
  const actor = options.actor ?? 'admin';
  const partialStage = options.initial === 'partial-stage';
  const savedRows = partialStage ? normalizeTeachingFeedbackCsv(source, resumedMapping, { historyRange: resumedRange }).rows.slice(0, 5).map(row => ({ record_no: row.record, raw_cells: row.rawCells, proposal: row.value, problem_codes: row.problems, disposition: 'pending' as const, revision: 1, skip_reason: null })) : initialRows();
  const state = {
    exists: options.initial !== 'empty', status: options.initial === 'partial' ? 'uploading' : partialStage ? 'staging' : options.initial === 'discarded' || options.initial === 'purged' ? options.initial : 'staged',
    rows: options.initial === 'empty' || options.initial === 'partial' || options.initial === 'purged' ? [] as MockRow[] : savedRows,
    chunks: new Map<number, Buffer>(), revision: 1, digest: options.initial === 'partial' || options.initial === 'empty' ? null as string | null : createHash('sha256').update(source).digest('hex'),
    expectedHash: options.initial === 'empty' ? null as string | null : createHash('sha256').update(source).digest('hex'),
    mapping: partialStage ? resumedMapping : options.initial === 'staged' ? TEACHING_FEEDBACK_51_MAPPING : null as Record<string, number | null> | null,
    history: partialStage ? resumedRange : range,
    blocked: [] as string[], reads: [] as { name: string; args: Record<string, unknown> }[], writes: [] as { name: string; args: Record<string, unknown> }[],
    failReads: Boolean(options.unavailable), failAfterReview: false, retireOnResume: false, retireOnReview: false, retireOnStage: false, failNextBatchRead: false, holdChunk: false, releaseChunk: undefined as (() => void) | undefined,
  };
  if (options.initial === 'partial') state.chunks.set(0, Buffer.from(source).subarray(0, 262144));
  if (partialStage) { const bytes = Buffer.from(source); for (let offset = 0, chunk = 0; offset < bytes.length; offset += 262144, chunk++) state.chunks.set(chunk, bytes.subarray(offset, offset + 262144)); }
  const batch = () => ({ id: batchId, source_kind: 'teaching_feedback_csv', source_name: state.status === 'purged' ? '[purged]' : 'synthetic-feedback.csv', status: state.status, expected_bytes: Buffer.byteLength(source), source_bytes: Buffer.byteLength(source), received_bytes: state.chunks.size ? [...state.chunks.values()].reduce((n, b) => n + b.byteLength, 0) : state.status === 'staged' ? Buffer.byteLength(source) : 0, chunk_count: state.chunks.size, raw_count: state.status === 'purged' ? savedRows.length : state.rows.length, stage_count: state.status === 'purged' ? savedRows.length : state.rows.length, total_count: state.mapping ? normalized.rows.length : state.rows.length, problem_count: state.status === 'purged' ? savedRows.filter(row => row.problem_codes.length).length : state.rows.filter(row => row.problem_codes.length).length, skipped_count: state.rows.filter(row => row.disposition === 'skip').length, revision: state.revision, duplicate_of: null, source_sha256: state.digest, expected_source_sha256: state.expectedHash, headers: state.status === 'purged' ? null : state.mapping ? headers : [], column_map: state.status === 'purged' ? null : state.mapping ?? {}, parser_version: state.status === 'purged' ? null : 'teaching-feedback-v1', history_from: state.history.from, history_to: state.history.to, created_at: createdAt });
  await page.route('**/rest/v1/**', async route => {
    const request = route.request(); const url = new URL(request.url()); const name = url.pathname.split('/').at(-1)!;
    if (request.method() === 'GET' || request.method() === 'HEAD' || name === 'platform_health' || name === 'get_my_course_map') return route.continue();
    const reads = ['list_import_batches', 'get_import_batch', 'list_import_rows', 'get_import_row'];
    const writes = ['begin_import_upload', 'append_import_chunk', 'seal_import_upload', 'begin_import_stage', 'append_import_rows', 'finish_import_stage', 'set_import_disposition'];
    if (![...reads, ...writes].includes(name)) { state.blocked.push(request.method() + ' ' + url.pathname); return route.abort(); }
    const args = request.postDataJSON() as Record<string, any>;
    const ok = (json: unknown) => route.fulfill({ status: 200, json });
    const error = (code: string, message = 'Synthetic failure') => route.fulfill({ status: 400, json: { code, message } });
    if (reads.includes(name)) {
      state.reads.push({ name, args });
      if (state.failReads) return error(options.unavailable ? 'PGRST202' : 'PGRST000');
      if (name === 'list_import_batches') return ok({ items: state.exists ? [batch()] : [], next_cursor: null, total_count: state.exists ? 1 : 0 });
      if (name === 'get_import_batch') {
        if (state.failNextBatchRead) { state.failNextBatchRead = false; return error('PGRST000'); }
        if (state.retireOnResume) { state.retireOnResume = false; state.status = 'purged'; state.rows = []; state.mapping = null; }
        return ok(batch());
      }
      if (name === 'get_import_row') return ok(state.rows.find(row => row.record_no === args.p_record));
      let filtered = state.rows.filter(row => (!args.p_disposition || row.disposition === args.p_disposition) && (args.p_has_problems == null || (row.problem_codes.length > 0) === args.p_has_problems));
      const total = filtered.length;
      filtered = filtered.filter(row => row.record_no > Number(args.p_after_record));
      const items = filtered.slice(0, args.p_limit).map(({ record_no, problem_codes, disposition, revision }) => ({ record_no, problem_codes, disposition, revision }));
      return ok({ items, next_cursor: filtered.length > items.length ? items.at(-1)?.record_no : null, total_count: total });
    }
    state.writes.push({ name, args });
    if (name === 'begin_import_upload') {
      if (state.exists && partialStage) return ok(batch());
      state.exists = true; state.status = 'uploading'; state.expectedHash = args.p_expected_sha256; return ok(batch());
    }
    if (name === 'append_import_chunk') {
      if (state.holdChunk) await new Promise<void>(resolve => { state.releaseChunk = resolve; });
      const bytes = Buffer.from(args.p_base64, 'base64'); const old = state.chunks.get(args.p_chunk_no);
      if (old && !old.equals(bytes)) return error('22023');
      state.chunks.set(args.p_chunk_no, bytes); state.revision++; return ok(batch());
    }
    if (name === 'seal_import_upload') {
      const bytes = Buffer.concat([...state.chunks.entries()].sort((a, b) => a[0] - b[0]).map(([, value]) => value));
      state.digest = createHash('sha256').update(bytes).digest('hex');
      if (state.digest !== args.p_expected_sha256) return error('22023');
      state.status = 'sealed'; state.revision++; return ok(batch());
    }
    if (name === 'begin_import_stage') {
      if (state.retireOnStage) { state.retireOnStage = false; state.status = 'discarded'; state.failNextBatchRead = true; return error('55000', 'Import is retired'); }
      if (state.mapping && (!isDeepStrictEqual(state.mapping, args.p_column_map) || state.history.from !== args.p_history_from || state.history.to !== args.p_history_to)) return error('22023', 'Stage retry differs');
      state.mapping = args.p_column_map; state.history = { from: args.p_history_from, to: args.p_history_to }; state.status = 'staging'; state.revision++; return ok(batch());
    }
    if (name === 'append_import_rows') {
      if (!state.mapping) return error('55000');
      for (const row of args.p_rows) {
        const old = state.rows.find(existing => existing.record_no === row.record_no);
        if (old && (!isDeepStrictEqual(old.raw_cells, row.raw_cells) || !isDeepStrictEqual(old.proposal, row.proposal))) return error('22023');
        if (!old) state.rows.push({ ...row, disposition: 'pending', revision: 1, skip_reason: null });
      }
      state.status = 'staging'; state.revision++; return ok(batch());
    }
    if (name === 'finish_import_stage') { state.status = 'staged'; state.revision++; return ok(batch()); }
    if (state.retireOnReview) { state.retireOnReview = false; state.status = 'discarded'; return error('55000', 'Import is retired'); }
    const row = state.rows.find(row => row.record_no === args.p_record)!;
    if (row.revision !== args.p_expected_revision) return error('40001');
    row.disposition = args.p_disposition; row.skip_reason = args.p_reason; row.revision++; state.revision++;
    if (state.failAfterReview) state.failReads = true;
    return ok(row);
  });
  await page.route('**/functions/v1/**', route => { state.blocked.push('Edge ' + new URL(route.request().url()).pathname); return route.abort(); });
  await openSignIn(page); await page.locator('.language-switch select').selectOption(locale);
  if (actor !== 'student') await page.locator('.auth-kind button').nth(1).click();
  await page.locator('#login-identifier').fill(actor === 'student' ? 'demo.student.ready' : `demo.${actor}.a@example.test`);
  await page.locator('#login-password').fill(password); await page.locator('form .auth-primary').click();
  await page.waitForURL(actor === 'student' ? /\/learn$/ : actor === 'parent' ? /\/family$/ : actor === 'teacher' ? /\/teach$/ : /\/admin$/);
  await page.goto('/admin/imports');
  if (actor === 'admin') await expect(page.locator('.import-workspace')).toBeVisible();
  return state;
}

async function selectBatch(page: Page, locale: Locale) {
  const c = locale === 'en' ? importEn : importTh;
  await page.getByRole('combobox', { name: c.chooseBatch, exact: true }).selectOption(batchId);
  await expect(page.locator('.import-table tbody tr')).toHaveCount(50);
}
async function uploadSetup(page: Page, locale: Locale, content: string | { path: string } = source, unmapped = true) {
  const c = locale === 'en' ? importEn : importTh;
  // A path is a real file on disk, so choosing it twice gives the same name, size and modified time.
  // Each buffer becomes a new File stamped with the current time.
  await page.locator('#import-file').setInputFiles(typeof content === 'string' ? { name: 'synthetic-feedback.csv', mimeType: 'text/csv', buffer: Buffer.from(content) } : content.path);
  await expect(page.locator('.import-file-action')).toContainText(c.chooseFileButton);
  // The name comes from page state; the native input keeps the file, so its hover text and accessible value agree.
  await expect(page.locator('.import-file-name')).toHaveText('synthetic-feedback.csv');
  await expect(page.locator('#import-file')).toHaveValue(/synthetic-feedback\.csv$/);
  await expect(page.getByRole('button', { name: c.template, exact: true })).toBeVisible();
  if (unmapped) await expect(page.locator('.import-mapping select').first()).toHaveValue('');
  await page.getByRole('button', { name: c.template, exact: true }).click();
  await expect(page.locator('.import-section-heading').filter({ hasText: c.mapping })).toContainText('36/36');
  await page.getByRole('checkbox', { name: c.confirmMapping }).check();
}
// A real click opens the chooser. The browser fires no change for the path the input already holds, so this
// re-pick of the same path is only read again because opening the picker emptied the input.
async function dropAgain(page: Page, path: string) {
  // Playwright cannot drive an OS drop: send the dragenter a file drag starts with, then pick the same path.
  const dataTransfer = await page.evaluateHandle(() => { const data = new DataTransfer(); data.items.add(new File([''], 'drag.csv', { type: 'text/csv' })); return data; });
  await page.locator('#import-file').dispatchEvent('dragenter', { dataTransfer });
  await expect(page.locator('#import-file')).toHaveValue('');
  await page.locator('#import-file').setInputFiles(path);
}
async function chooseAgain(page: Page, path: string) {
  const chooser = page.waitForEvent('filechooser');
  await page.locator('#import-file').click();
  await expect(page.locator('#import-file')).toHaveValue('');
  await (await chooser).setFiles(path);
}
async function surface(page: Page, expectedContrastKind?: 'fieldError' | 'resumeNote' | 'filePicker' | 'viewButton') {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  // A full Axe partial scan of the 36 native mapping menus repeatedly hangs
  // this Windows browser gate. Check every rendered control in one DOM pass;
  // the focused assertions below also verify descriptions and focus targets.
  const sizes = await page.locator('.import-workspace').evaluate(workspace => {
    const visible = (element: Element) => {
      const box = element.getBoundingClientRect();
      return box.width > 0 && box.height > 0 && getComputedStyle(element).visibility !== 'hidden';
    };
    return {
      heights: [...workspace.querySelectorAll('button')].filter(visible).map(button => button.getBoundingClientRect().height),
      viewWidths: [...workspace.querySelectorAll('.import-table button')].filter(visible).map(button => button.getBoundingClientRect().width),
      unnamedButtons: [...workspace.querySelectorAll('button')].filter(visible).filter(button => !(button.getAttribute('aria-label') || button.textContent?.trim())).length,
      unlabeledControls: [...workspace.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('input, select, textarea')].filter(visible).filter(control => !(control.getAttribute('aria-label') || [...(control.labels ?? [])].some(label => label.textContent?.trim()))).length,
    };
  });
  expect(sizes.heights.every(height => height >= 44)).toBe(true);
  expect(sizes.viewWidths.every(width => width >= 44)).toBe(true);
  expect(sizes.unnamedButtons).toBe(0);
  expect(sizes.unlabeledControls).toBe(0);
  const contrast = await page.locator('.import-workspace').evaluate(workspace => {
    const channel = (value: number) => { const v = value / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    const lightness = (rgb: number[]) => 0.2126 * channel(rgb[0]) + 0.7152 * channel(rgb[1]) + 0.0722 * channel(rgb[2]);
    const numbers = (css: string) => (css.match(/[\d.]+/g) ?? []).map(Number);
    const background = (element: Element) => {
      for (let current: Element | null = element; current; current = current.parentElement) {
        const color = numbers(getComputedStyle(current).backgroundColor);
        if (color.length >= 3 && (color.length < 4 || color[3] > 0.99)) return color;
      }
      return [255, 255, 255];
    };
    const selectors = '.import-field-error, .import-file-action > span:first-child, .import-resume-note, .import-table button';
    return [...workspace.querySelectorAll(selectors)].filter(element => {
      const box = element.getBoundingClientRect();
      return box.width > 0 && box.height > 0 && getComputedStyle(element).visibility !== 'hidden';
    }).map(element => {
      const foreground = numbers(getComputedStyle(element).color);
      const bg = background(element);
      const values = [lightness(foreground), lightness(bg)].sort((a, b) => b - a);
      const kind = element.matches('.import-field-error') ? 'fieldError' : element.matches('.import-resume-note') ? 'resumeNote' : element.matches('.import-table button') ? 'viewButton' : 'filePicker';
      return { kind, ratio: (values[0] + 0.05) / (values[1] + 0.05) };
    });
  });
  if (expectedContrastKind) expect(contrast.some(item => item.kind === expectedContrastKind), `No visible ${expectedContrastKind} was checked`).toBe(true);
  expect(contrast.every(item => item.ratio >= 4.5), JSON.stringify(contrast.filter(item => item.ratio < 4.5))).toBe(true);
}
async function capture(page: Page, info: TestInfo, id: string, locale: Locale) {
  if (!process.env.REVIEW_DIR) return;
  const folder = join(process.env.REVIEW_DIR, info.project.name); await mkdir(folder, { recursive: true });
  await page.screenshot({ path: join(folder, `${id}-${locale}.png`), fullPage: false, animations: 'disabled' });
  await writeFile(join(folder, `${id}-${locale}.json`), JSON.stringify({ file: `${info.project.name}/${id}-${locale}.png`, locale, viewport: page.viewportSize(), fullPage: false, provenance: 'Actual local synthetic admin login, real browser CSV worker and import adapter; all import reads/writes intercepted with synthetic fixtures. No database mutation.', actualDatabaseMutation: false }, null, 2));
}

for (const locale of ['en', 'th'] as const) {
  const c = locale === 'en' ? importEn : importTh;
  test(`explicit mapping uses real worker bytes and stages bounded pages (${locale})`, async ({ page }, info) => {
    test.setTimeout(90_000); // This case checks both invalid form and full worker/chunk/page staging.
    const state = await fixture(page, locale, { initial: 'empty' });
    await expect(page.getByText(c.noBatches, { exact: true })).toBeVisible();
    await expect(page.getByText(c.stageOnly, { exact: true })).toBeVisible();
    await uploadSetup(page, locale); expect(state.writes.length).toBe(0);
    await page.getByLabel(c.from, { exact: true }).fill('');
    await page.getByRole('button', { name: c.stage, exact: true }).click();
    await expect(page.getByLabel(c.from, { exact: true })).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByLabel(c.from, { exact: true })).toBeFocused();
    await expect(page.getByLabel(c.from, { exact: true })).toHaveAccessibleDescription(c.dateRequired);
    await surface(page, 'fieldError');
    expect(state.writes.length).toBe(0);
    await page.getByLabel(c.from, { exact: true }).fill(range.from);
    await page.getByRole('checkbox', { name: c.confirmMapping }).check();
    await expect(page.getByLabel(c.from, { exact: true })).not.toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#import-validation-summary')).toHaveAttribute('role', 'status');
    await expect(page.locator('#import-validation-summary')).toBeEmpty();
    await surface(page); await page.locator('.import-upload').evaluate(el => el.scrollIntoView({ block: 'start' })); await capture(page, info, '01-explicit-mapping', locale);
    state.holdChunk = true;
    await page.getByRole('button', { name: c.stage, exact: true }).click();
    await expect.poll(() => Boolean(state.releaseChunk)).toBe(true);
    await expect(page.getByRole('button', { name: c.hideFile, exact: true })).toBeDisabled();
    await expect(page.getByRole('button', { name: c.pause, exact: true })).toBeVisible();
    expect(state.reads.filter(call => ['get_import_batch', 'list_import_rows'].includes(call.name))).toEqual([]);
    state.holdChunk = false; state.releaseChunk!();
    await expect(page.getByText(c.complete, { exact: true })).toBeVisible();
    await expect(page.locator('.import-upload').getByText(c.receipt, { exact: false })).toContainText(c.bytes);
    await expect(page.locator('.import-table tbody tr')).toHaveCount(50);
    expect(state.digest).toBe(createHash('sha256').update(source).digest('hex'));
    expect(Buffer.concat([...state.chunks.values()]).toString('utf8')).toBe(source);
    expect(state.chunks.size).toBeGreaterThan(1);
    const pages = state.writes.filter(call => call.name === 'append_import_rows');
    expect(pages.length).toBe(2); expect(pages.every(call => (call.args.p_rows as unknown[]).length <= 100)).toBe(true);
    const finish = state.writes.find(call => call.name === 'finish_import_stage')!.args;
    const start = state.writes.find(call => call.name === 'begin_import_stage')!.args;
    expect(start).toEqual(finish);
    expect(state.writes.find(call => call.name === 'begin_import_upload')!.args.p_expected_sha256).toBe(state.digest);
    expect(state.writes.findIndex(call => call.name === 'begin_import_stage')).toBeLessThan(state.writes.findIndex(call => call.name === 'append_import_rows'));
    expect(finish.p_column_map).toEqual(TEACHING_FEEDBACK_51_MAPPING); expect(finish.p_history_from).toBe(range.from); expect(finish.p_history_to).toBe(range.to);
    expect(state.reads.filter(call => call.name === 'list_import_rows').length).toBe(1);
    await page.locator('.import-review').scrollIntoViewIfNeeded(); await surface(page); await capture(page, info, '02-staged-review', locale);
    expect(state.blocked).toEqual([]);
  });

  test(`hidden pupil mapping opens and focuses its own field error (${locale})`, async ({ page }, info) => {
    const state = await fixture(page, locale, { initial: 'empty' });
    await uploadSetup(page, locale);
    // The live region is mounted empty, so the first failure is a content change that is announced.
    const summary = page.locator('#import-validation-summary');
    await expect(summary).toHaveAttribute('role', 'status');
    await expect(summary).toBeEmpty();
    const details = page.locator('.import-student-mapping');
    await details.locator('summary').click();
    const pupil = details.getByRole('combobox').first();
    await pupil.selectOption('');
    const core = page.getByRole('combobox', { name: c.fields.timestamp, exact: true });
    await core.selectOption('');
    await details.locator('summary').click();
    await page.getByRole('checkbox', { name: c.confirmMapping }).check();
    await page.getByRole('button', { name: c.stage, exact: true }).click();
    await expect(details).toHaveAttribute('open', '');
    await expect(core).toBeFocused();
    await expect(pupil).toHaveAttribute('aria-invalid', 'true');
    await expect(summary).toHaveText(c.validationSummary);
    await summary.locator('p').evaluate(node => node.setAttribute('data-announced', ''));
    await core.selectOption('4');
    await page.getByRole('checkbox', { name: c.confirmMapping }).check();
    await page.getByRole('button', { name: c.stage, exact: true }).click();
    await expect(pupil).toBeFocused();
    await expect(pupil).toHaveAttribute('aria-invalid', 'true');
    await expect(pupil).toHaveAccessibleDescription(c.mappingRequired);
    await expect(page.locator('.import-upload [role="alert"]')).toHaveCount(0);
    // The same summary text comes back in a new node, so the repeated failure is announced again.
    await expect(summary.locator('[data-announced]')).toHaveCount(0);
    await expect(summary).toHaveText(c.validationSummary);
    expect(state.writes).toHaveLength(0);
    await surface(page, 'fieldError');
    await details.scrollIntoViewIfNeeded(); await capture(page, info, '08-pupil-field-error', locale);
  });

  test(`file syntax and column limits explain the problem beside the picker (${locale})`, async ({ page }, info) => {
    const state = await fixture(page, locale, { initial: 'empty' });
    await page.locator('#import-file').setInputFiles({ name: 'synthetic-broken.csv', mimeType: 'text/csv', buffer: Buffer.from('"unclosed') });
    await expect(page.locator('#import-file')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#import-file-error')).toContainText(c.errors.invalid_csv);
    await expect(page.locator('#import-file-error')).toContainText(c.csvPosition.split('{record}')[0]);
    await expect(page.locator('#import-file')).toBeFocused();
    // The native input keeps the refused file too; opening the picker empties it, so it can be chosen again (chooseAgain).
    await expect(page.locator('#import-file')).toHaveValue(/synthetic-broken\.csv$/);
    await expect(page.locator('.import-file-name')).toHaveText('synthetic-broken.csv');
    await expect(page.locator('#import-file')).toHaveAccessibleDescription(new RegExp(literal(c.errors.invalid_csv)));
    await surface(page, 'fieldError');
    await capture(page, info, '10-file-syntax', locale);
    await page.locator('#import-file').setInputFiles({ name: 'synthetic-wide.csv', mimeType: 'text/csv', buffer: Buffer.from(Array.from({ length: 129 }, (_, i) => `H${i}`).join(',') + '\n' + Array(129).fill('x').join(',')) });
    await expect(page.locator('#import-file-error')).toContainText(c.errors.file_limits.replace('{columns}', '128'));
    await expect(page.locator('#import-file')).toHaveValue(/synthetic-wide\.csv$/);
    // The corrected file under the same name is read again and clears the file error.
    await page.locator('#import-file').setInputFiles({ name: 'synthetic-broken.csv', mimeType: 'text/csv', buffer: Buffer.from(source) });
    await expect(page.locator('#import-file-error')).toHaveCount(0);
    await expect(page.locator('#import-file')).not.toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByRole('button', { name: c.template, exact: true })).toBeVisible();
    expect(state.writes).toHaveLength(0);
  });

  test(`Pause announces saved progress without a red error (${locale})`, async ({ page }, info) => {
    const state = await fixture(page, locale, { initial: 'empty' });
    await uploadSetup(page, locale);
    state.holdChunk = true;
    await page.getByRole('button', { name: c.stage, exact: true }).click();
    await expect.poll(() => Boolean(state.releaseChunk)).toBe(true);
    await page.getByRole('button', { name: c.pause, exact: true }).click();
    state.holdChunk = false; state.releaseChunk?.();
    await expect(page.locator('.import-resume-note[role="status"]')).toHaveText(c.paused);
    await expect(page.locator('.import-resume-note[role="status"]')).toBeFocused();
    await expect(page.locator('.import-upload > .import-error')).toHaveCount(0);
    await surface(page, 'resumeNote');
    await capture(page, info, '11-paused', locale);
  });

  test(`choosing the same file again after Pause keeps the saved batch and mapping (${locale})`, async ({ page }, info) => {
    test.setTimeout(90_000); // Pause, read the same file again, then complete the resumed upload and staging.
    const state = await fixture(page, locale, { initial: 'empty' });
    const original = info.outputPath('synthetic-feedback.csv'); await writeFile(original, source);
    await uploadSetup(page, locale, { path: original });
    state.holdChunk = true;
    await page.getByRole('button', { name: c.stage, exact: true }).click();
    await expect.poll(() => Boolean(state.releaseChunk)).toBe(true);
    await page.getByRole('button', { name: c.pause, exact: true }).click();
    state.holdChunk = false; state.releaseChunk?.();
    await expect(page.locator('.import-resume-note[role="status"]')).toHaveText(c.paused);
    // A fresh upload, not Resume from the list: do what the paused note says and choose the same file again.
    await chooseAgain(page, original);
    // The note goes in the same render as any reset, so the checks below see the file read again.
    await expect(page.getByText(c.paused, { exact: true })).toHaveCount(0);
    const form = page.locator('.import-upload');
    await expect(form.locator('.import-section-heading').filter({ hasText: c.mapping })).toContainText('36/36');
    await expect(form.getByRole('button', { name: c.resume, exact: true })).toBeVisible();
    await expect(form.getByText(c.resumeHelp, { exact: true })).toBeVisible();
    await expect(page.getByRole('checkbox', { name: c.confirmMapping })).not.toBeChecked();
    await surface(page, 'resumeNote');
    await form.evaluate(el => el.scrollIntoView({ block: 'start' })); await capture(page, info, '13-same-file-after-pause', locale);
    // Dropping the same file again is read again too (the confirmation resets) and keeps the paused batch.
    await page.getByRole('checkbox', { name: c.confirmMapping }).check();
    await dropAgain(page, original);
    await expect(page.getByRole('checkbox', { name: c.confirmMapping })).not.toBeChecked();
    await expect(form.locator('.import-section-heading').filter({ hasText: c.mapping })).toContainText('36/36');
    await expect(form.getByRole('button', { name: c.resume, exact: true })).toBeVisible();
    await page.getByRole('checkbox', { name: c.confirmMapping }).check();
    await form.getByRole('button', { name: c.resume, exact: true }).click();
    await expect(page.getByText(c.complete, { exact: true })).toBeVisible();
    // upload() calls begin_import_upload unless it has resumeBatchId: one call (the paused attempt) means it resumed.
    expect(state.writes.filter(call => call.name === 'begin_import_upload')).toHaveLength(1);
    expect(Buffer.concat([...state.chunks.values()]).toString('utf8')).toBe(source);
    expect(state.rows).toHaveLength(120);
    expect(state.blocked).toEqual([]);
  });

  test(`after wrong file the next pick of a same-looking copy starts over (${locale})`, async ({ page }, info) => {
    test.setTimeout(90_000); // Pause, a refused resume, then a keyboard pick.
    const state = await fixture(page, locale, { initial: 'empty' });
    // A corrected copy with the same name, size and modified time (a ZIP export, 2-second FAT times) looks like the paused file.
    const copy = info.outputPath('synthetic-feedback.csv'); const time = new Date('2026-09-01T00:00:00Z');
    await writeFile(copy, source); await utimes(copy, time, time);
    await uploadSetup(page, locale, { path: copy });
    state.holdChunk = true;
    await page.getByRole('button', { name: c.stage, exact: true }).click();
    await expect.poll(() => Boolean(state.releaseChunk)).toBe(true);
    await page.getByRole('button', { name: c.pause, exact: true }).click();
    state.holdChunk = false; state.releaseChunk?.();
    await expect(page.locator('.import-resume-note[role="status"]')).toHaveText(c.paused);
    // 'Synthetic' and 'Corrected' have the same length: only the bytes differ.
    await writeFile(copy, source.replace('Synthetic Teacher', 'Corrected Teacher')); await utimes(copy, time, time);
    await chooseAgain(page, copy);
    // The paused note goes in the same render as any reset, so the checks below see the copy read again.
    await expect(page.getByText(c.paused, { exact: true })).toHaveCount(0);
    const form = page.locator('.import-upload');
    await expect(form.getByRole('button', { name: c.resume, exact: true })).toBeVisible();
    await page.getByRole('checkbox', { name: c.confirmMapping }).check();
    const writes = state.writes.length;
    await form.getByRole('button', { name: c.resume, exact: true }).click();
    // The paused batch's hash check refuses the copy before any write.
    await expect(page.locator('#import-file-error')).toContainText(c.errors.wrong_file);
    await expect(page.locator('#import-file')).toBeFocused();
    expect(state.writes).toHaveLength(writes);
    // From the focused picker, Enter sends a click, which empties the input before the chooser opens.
    const chooser = page.waitForEvent('filechooser');
    await page.keyboard.press('Enter');
    await expect(page.locator('#import-file')).toHaveValue('');
    await (await chooser).setFiles(copy);
    // The refused file is forgotten: no saved-batch receipt, an empty editable mapping and "Stage file".
    await expect(form.getByRole('button', { name: c.stage, exact: true })).toBeVisible();
    await expect(form.getByText(c.receipt, { exact: false })).toHaveCount(0);
    const teacher = page.getByRole('combobox', { name: c.fields.teacher, exact: true });
    await expect(teacher).toHaveValue('');
    await expect(teacher).toBeEnabled();
    await expect(page.locator('#import-file-error')).toHaveCount(0);
    expect(state.blocked).toEqual([]);
  });

  test(`server pagination and filters keep selected private detail and reason (${locale})`, async ({ page }, info) => {
    const state = await fixture(page, locale, { initial: 'staged' }); await selectBatch(page, locale);
    await page.getByRole('button', { name: `${c.view} ${c.row} 2`, exact: true }).click();
    await expect(page.getByRole('button', { name: `${c.selected} ${c.row} 2`, exact: true })).toBeVisible();
    await expect(page.locator('.import-detail h3')).toBeFocused();
    await expect(page.locator('.import-detail')).toContainText(c.issueText.duration_unrecognized);
    await expect(page.locator('.import-preview')).toContainText('1 / 1');
    await page.getByRole('button', { name: c.skip, exact: true }).click();
    await expect(page.locator('.import-detail .import-error')).toBeFocused();
    expect(state.writes.length).toBe(0);
    await page.locator('#import-skip-reason').fill('Synthetic duplicate reference');
    await page.locator('.import-row-list').getByRole('button', { name: c.next, exact: true }).click();
    await expect(page.locator('.import-table tbody tr').first()).toContainText('#52');
    expect(state.reads.filter(call => call.name === 'get_import_row').map(call => call.args.p_record)).toEqual([2]);
    await expect(page.locator('#import-skip-reason')).toHaveValue('Synthetic duplicate reference');
    await page.getByRole('combobox', { name: c.filter, exact: true }).selectOption('needs_review');
    await expect(page.locator('.import-table tbody tr')).toHaveCount(1);
    expect(state.reads.filter(call => call.name === 'list_import_rows').at(-1)!.args).toMatchObject({ p_has_problems: true, p_disposition: 'pending', p_after_record: 1, p_limit: 50 });
    await page.locator('.import-detail').getByRole('button', { name: c.skip, exact: true }).click();
    await expect(page.getByText(c.saved, { exact: true })).toBeVisible();
    await expect(page.locator('.import-table tbody tr')).toHaveCount(0);
    expect(state.writes.at(-1)!.args).toMatchObject({ p_record: 2, p_expected_revision: 1, p_disposition: 'skip', p_reason: 'Synthetic duplicate reference' });
    await page.locator('.import-detail').scrollIntoViewIfNeeded(); await surface(page); await capture(page, info, '03-private-row-skipped', locale);
    await page.getByRole('button', { name: c.reset, exact: true }).click();
    await expect(page.getByRole('button', { name: c.skip, exact: true })).toBeVisible();
    expect(state.writes.at(-1)!.args).toMatchObject({ p_expected_revision: 2, p_disposition: 'pending', p_reason: null });
    expect(state.blocked).toEqual([]);
  });

  test(`saved review survives a failed read and Retry never repeats mutation (${locale})`, async ({ page }, info) => {
    const state = await fixture(page, locale, { initial: 'staged' }); await selectBatch(page, locale);
    await page.getByRole('button', { name: `${c.view} ${c.row} 2`, exact: true }).click();
    await page.locator('#import-skip-reason').fill('Synthetic review decision'); state.failAfterReview = true;
    await page.getByRole('button', { name: c.skip, exact: true }).click();
    await expect(page.getByText(c.saved, { exact: true })).toBeVisible();
    await expect(page.locator('.import-review > .import-error')).toBeVisible();
    await expect(page.locator('.import-review > .import-error button')).toBeFocused();
    await expect(page.getByRole('button', { name: c.reset, exact: true })).toBeDisabled();
    expect(state.writes.filter(call => call.name === 'set_import_disposition')).toHaveLength(1);
    await page.locator('.import-detail form').evaluate((form: HTMLFormElement) => form.requestSubmit());
    expect(state.writes.filter(call => call.name === 'set_import_disposition')).toHaveLength(1);
    await page.locator('.import-review > .import-error').scrollIntoViewIfNeeded(); await capture(page, info, '04-read-retry', locale);
    state.failReads = false;
    await page.locator('.import-review > .import-error').getByRole('button', { name: c.retry, exact: true }).click();
    await expect(page.locator('.import-review > .import-error')).toHaveCount(0);
    await expect(page.getByRole('button', { name: c.reset, exact: true })).toBeEnabled();
    await expect(page.locator('.import-detail h3')).toBeFocused();
    expect(state.writes.filter(call => call.name === 'set_import_disposition')).toHaveLength(1);
    await expect(page.locator('.import-detail')).toContainText('Synthetic review decision');
    expect(state.blocked).toEqual([]);
  });

  test(`same file resumes a partial upload after wrong file rejection (${locale})`, async ({ page }, info) => {
    const state = await fixture(page, locale, { initial: 'partial' });
    await page.getByRole('combobox', { name: c.chooseBatch, exact: true }).selectOption(batchId);
    await page.locator('.import-review').getByRole('button', { name: c.resume, exact: true }).click();
    await uploadSetup(page, locale, source.replace('Synthetic Teacher', 'Different Teacher'));
    await page.locator('.import-upload').getByRole('button', { name: c.resume, exact: true }).click();
    await expect(page.locator('#import-file')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#import-file')).toBeFocused();
    await expect(page.locator('#import-file')).toHaveAccessibleDescription(new RegExp(c.errors.wrong_file));
    await surface(page, 'fieldError');
    expect(state.writes.length).toBe(0);
    expect(state.writes.filter(call => call.name === 'append_import_rows')).toHaveLength(0);
    await capture(page, info, '05-resume-file-check', locale);
    await uploadSetup(page, locale, source, false);
    await page.locator('.import-upload').getByRole('button', { name: c.resume, exact: true }).click();
    await expect(page.getByText(c.complete, { exact: true })).toBeVisible();
    expect(state.writes.filter(call => call.name === 'begin_import_upload')).toHaveLength(0);
    expect(state.digest).toBe(createHash('sha256').update(source).digest('hex'));
    expect(state.blocked).toEqual([]);
  });

  for (const stateName of ['discarded', 'purged'] as const) {
    test(`${stateName} batch explains why source rows cannot be reviewed or resumed (${locale})`, async ({ page }, info) => {
      const state = await fixture(page, locale, { initial: stateName });
      await page.getByRole('combobox', { name: c.chooseBatch, exact: true }).selectOption(batchId);
      await expect(page.locator('.import-review')).toContainText(stateName === 'discarded' ? c.discardedHelp : c.purgedHelp);
      if (stateName === 'purged') {
        // Named by its upload date (created_at, Bangkok time), not a repeat of the badge; the Thai calendar year is checked.
        const deletedName = locale === 'en' ? 'Deleted file \\(uploaded 29 Sept? 2026\\)' : 'ไฟล์ที่ลบแล้ว \\(อัปโหลดเมื่อ 29 ก\\.ย\\. 2569\\)';
        await expect(page.locator('.import-review h3')).toHaveText(new RegExp(`^${deletedName}$`));
        await expect(page.locator('.import-review .ops-badge')).toHaveText(c.state.purged);
        await expect(page.locator(`.import-batch-picker option[value="${batchId}"]`)).toHaveText(new RegExp(`^${deletedName} · ${literal(c.state.purged)}$`));
        await expect(page.locator('.import-batch-picker select')).not.toContainText('[purged]');
        expect(state.rows).toHaveLength(0);
      } else await expect(page.locator('.import-review h3')).toHaveText('synthetic-feedback.csv');
      await expect(page.locator('.import-review-grid')).toHaveCount(0);
      await expect(page.locator('.import-review').getByRole('button', { name: c.resume, exact: true })).toHaveCount(0);
      expect(state.writes).toHaveLength(0);
      await page.locator('.import-review').scrollIntoViewIfNeeded(); await capture(page, info, `09-${stateName}`, locale);
    });
  }

  test(`unavailable backend blocks submitted upload and keeps mapping (${locale})`, async ({ page }) => {
    const state = await fixture(page, locale, { initial: 'empty', unavailable: true });
    await expect(page.getByText(c.errors.not_installed, { exact: true })).toBeVisible();
    await uploadSetup(page, locale);
    await expect(page.getByRole('button', { name: c.stage, exact: true })).toBeDisabled();
    await expect(page.locator('#import-stage-disabled')).toHaveText(c.stageUnavailable);
    await page.locator('.import-upload').evaluate((form: HTMLFormElement) => form.requestSubmit());
    await expect(page.locator('.import-progress')).toHaveCount(0);
    expect(state.writes.length).toBe(0);
    await expect(page.locator('.import-mapping select').first()).toHaveValue('4');
    expect(state.blocked).toEqual([]);
  });

  test(`partial stage restores and locks original mapping and dates (${locale})`, async ({ page }, info) => {
    const state = await fixture(page, locale, { initial: 'partial-stage' });
    await page.getByRole('combobox', { name: c.chooseBatch, exact: true }).selectOption(batchId);
    await page.locator('.import-review').getByRole('button', { name: c.resume, exact: true }).click();
    await page.locator('#import-file').setInputFiles({ name: 'synthetic-feedback.csv', mimeType: 'text/csv', buffer: Buffer.from(source) });
    await expect(page.getByText(c.fixedSettings, { exact: true })).toBeVisible();
    await expect(page.getByRole('combobox', { name: c.fields.teacher, exact: true })).toHaveValue('6');
    await expect(page.getByRole('combobox', { name: c.fields.teacher, exact: true })).toBeDisabled();
    await expect(page.getByRole('combobox', { name: c.fields.className, exact: true })).toHaveValue('5');
    await expect(page.getByLabel(c.from, { exact: true })).toHaveValue(resumedRange.from);
    await expect(page.getByLabel(c.from, { exact: true })).toBeDisabled();
    await expect(page.getByLabel(c.to, { exact: true })).toHaveValue(resumedRange.to);
    await expect(page.getByRole('button', { name: c.template, exact: true })).toBeDisabled();
    await page.getByRole('checkbox', { name: c.confirmMapping }).check();
    await page.locator('.import-upload').evaluate(el => el.scrollIntoView({ block: 'start' }));
    await capture(page, info, '07-fixed-resume-settings', locale);
    await page.locator('.import-upload').getByRole('button', { name: c.resume, exact: true }).click();
    await expect(page.getByText(c.complete, { exact: true })).toBeVisible();
    expect(state.writes.filter(call => call.name === 'append_import_chunk').length).toBe(0);
    const start = state.writes.find(call => call.name === 'begin_import_stage')!.args;
    expect(start).toMatchObject({ p_column_map: resumedMapping, p_history_from: resumedRange.from, p_history_to: resumedRange.to, p_expected_records: 120 });
    expect(state.rows.length).toBe(120); expect(state.rows[0].proposal).toMatchObject({ source: { teacher: 'SYNTHETIC-IMPORT', className: 'Synthetic Teacher' } });
    expect(state.blocked).toEqual([]);
  });

  test(`narrow replacement file reports wrong file instead of focusing locked mapping (${locale})`, async ({ page }) => {
    const state = await fixture(page, locale, { initial: 'partial-stage' });
    await page.getByRole('combobox', { name: c.chooseBatch, exact: true }).selectOption(batchId);
    await page.locator('.import-review').getByRole('button', { name: c.resume, exact: true }).click();
    const narrow = [headers.slice(0, 10), Array(10).fill('synthetic')].map(row => row.join(',')).join('\r\n');
    await page.locator('#import-file').setInputFiles({ name: 'synthetic-narrow.csv', mimeType: 'text/csv', buffer: Buffer.from(narrow) });
    await page.getByRole('checkbox', { name: c.confirmMapping }).check();
    await page.locator('.import-upload').getByRole('button', { name: c.resume, exact: true }).click();
    await expect(page.locator('#import-file-error')).toContainText(c.errors.wrong_file);
    await expect(page.locator('#import-file')).toBeFocused();
    await expect(page.locator('.import-mapping select[aria-invalid="true"]')).toHaveCount(0);
    expect(state.writes).toHaveLength(0);
  });

  test(`retired resume shows terminal help without refilling pinned settings (${locale})`, async ({ page }, info) => {
    const state = await fixture(page, locale, { initial: 'partial-stage' });
    await page.getByRole('combobox', { name: c.chooseBatch, exact: true }).selectOption(batchId);
    await page.locator('.import-review').getByRole('button', { name: c.resume, exact: true }).click();
    await page.locator('#import-file').setInputFiles({ name: 'synthetic-feedback.csv', mimeType: 'text/csv', buffer: Buffer.from(source) });
    await expect(page.getByText(c.fixedSettings, { exact: true })).toBeVisible();
    await page.getByRole('checkbox', { name: c.confirmMapping }).check();
    state.retireOnResume = true;
    await page.locator('.import-upload').getByRole('button', { name: c.resume, exact: true }).click();
    await expect(page.locator('.import-upload')).toContainText(c.purgedHelp);
    await expect(page.locator('.import-review')).toContainText(c.purgedHelp);
    await expect(page.locator('.import-mapping select')).toHaveCount(0);
    await expect(page.locator('.import-upload').getByRole('button', { name: c.resume, exact: true })).toHaveCount(0);
    // The file is forgotten on the page and in the native input, so their text agrees and the same path fires change.
    await expect(page.locator('.import-file-name')).toHaveText(c.noFileChosen);
    await expect(page.locator('#import-file')).toHaveValue('');
    expect(state.writes.filter(call => call.name === 'begin_import_stage')).toHaveLength(0);
    expect(state.blocked).toEqual([]);
    await page.locator('.import-upload').scrollIntoViewIfNeeded(); await capture(page, info, '12-retired-resume', locale);
    // The page still holds the list's Resume snapshot. "Choose the original CSV again" starts over instead:
    // the purged receipt goes, and the mapping is empty, editable and staged fresh.
    const form = page.locator('.import-upload');
    await expect(form.getByText(c.receipt, { exact: false })).toBeVisible();
    await page.locator('#import-file').setInputFiles({ name: 'synthetic-feedback.csv', mimeType: 'text/csv', buffer: Buffer.from(source) });
    await expect(form.getByRole('button', { name: c.stage, exact: true })).toBeVisible();
    await expect(form.getByText(c.receipt, { exact: false })).toHaveCount(0);
    const teacher = page.getByRole('combobox', { name: c.fields.teacher, exact: true });
    await expect(teacher).toHaveValue('');
    await expect(teacher).toBeEnabled();
    await expect(form.getByText(c.fixedSettings, { exact: true })).toHaveCount(0);
    expect(state.writes.filter(call => call.name === 'begin_import_stage')).toHaveLength(0);
  });

  test(`retired mid-stage with a failed reload starts over instead of the stale resume (${locale})`, async ({ page }) => {
    const state = await fixture(page, locale, { initial: 'partial-stage' });
    await page.getByRole('combobox', { name: c.chooseBatch, exact: true }).selectOption(batchId);
    await page.locator('.import-review').getByRole('button', { name: c.resume, exact: true }).click();
    await page.locator('#import-file').setInputFiles({ name: 'synthetic-feedback.csv', mimeType: 'text/csv', buffer: Buffer.from(source) });
    await expect(page.getByText(c.fixedSettings, { exact: true })).toBeVisible();
    await page.getByRole('checkbox', { name: c.confirmMapping }).check();
    state.retireOnStage = true; // begin_import_stage answers 'Import is retired'; the next batch read fails.
    await page.locator('.import-upload').getByRole('button', { name: c.resume, exact: true }).click();
    await expect(page.locator('.import-upload > .import-error')).toHaveText(c.errors.retired);
    await expect(page.locator('.import-upload > .import-error')).toBeFocused();
    expect(state.failNextBatchRead).toBe(false);
    await expect(page.locator('.import-upload').getByText(c.resumeHelp, { exact: true })).toHaveCount(0);
    await expect(page.locator('.import-review')).toContainText(c.discardedHelp);
    await expect(page.locator('#import-file')).toHaveValue('');
    await page.locator('#import-file').setInputFiles({ name: 'synthetic-feedback.csv', mimeType: 'text/csv', buffer: Buffer.from(source) });
    // A fresh, unlocked file: no pinned note, an empty editable mapping and "Stage file", not "Resume".
    await expect(page.getByRole('button', { name: c.template, exact: true })).toBeEnabled();
    await expect(page.getByText(c.fixedSettings, { exact: true })).toHaveCount(0);
    const teacher = page.getByRole('combobox', { name: c.fields.teacher, exact: true });
    await expect(teacher).toBeEnabled();
    await expect(teacher).toHaveValue('');
    await expect(page.getByLabel(c.from, { exact: true })).toHaveValue(range.from);
    await expect(page.locator('.import-upload').getByRole('button', { name: c.resume, exact: true })).toHaveCount(0);
    await page.getByRole('checkbox', { name: c.confirmMapping }).check();
    await page.locator('.import-upload').getByRole('button', { name: c.stage, exact: true }).click();
    // The empty map is caught as field errors, never sent to the worker as a false CSV syntax problem.
    await expect(page.getByRole('combobox', { name: c.fields.timestamp, exact: true })).toBeFocused();
    await expect(page.locator('#import-validation-summary')).toHaveText(c.validationSummary);
    await expect(page.locator('#import-file-error')).toHaveCount(0);
    expect(state.writes.map(call => call.name)).toEqual(['begin_import_stage']);
    expect(state.blocked).toEqual([]);
  });

  test(`retired review refreshes terminal status without repeating disposition (${locale})`, async ({ page }) => {
    const state = await fixture(page, locale, { initial: 'staged' }); await selectBatch(page, locale);
    await page.getByRole('button', { name: `${c.view} ${c.row} 2`, exact: true }).click();
    await page.locator('#import-skip-reason').fill('Synthetic reason');
    state.retireOnReview = true;
    await page.getByRole('button', { name: c.skip, exact: true }).click();
    await expect(page.locator('.import-review')).toContainText(c.discardedHelp);
    await expect(page.locator('.import-review .import-resume-note')).toBeFocused();
    await expect(page.locator('.import-review-grid')).toHaveCount(0);
    expect(state.writes.filter(call => call.name === 'set_import_disposition')).toHaveLength(1);
    expect(state.blocked).toEqual([]);
  });

  test(`fresh file reselection restores pinned stage settings before resume (${locale})`, async ({ page }, info) => {
    test.setTimeout(90_000); // Includes rejected stage metadata, recovery, and complete resumed staging.
    const state = await fixture(page, locale, { initial: 'partial-stage' });
    await uploadSetup(page, locale);
    await page.getByRole('button', { name: c.stage, exact: true }).click();
    await expect(page.getByText(c.errors.settings_pinned, { exact: true })).toBeVisible();
    await surface(page, 'resumeNote');
    await expect(page.getByRole('combobox', { name: c.fields.teacher, exact: true })).toHaveValue('6');
    await expect(page.getByRole('combobox', { name: c.fields.className, exact: true })).toHaveValue('5');
    await expect(page.getByLabel(c.from, { exact: true })).toHaveValue(resumedRange.from);
    await expect(page.getByLabel(c.to, { exact: true })).toHaveValue(resumedRange.to);
    await expect(page.getByRole('checkbox', { name: c.confirmMapping })).not.toBeChecked();
    expect(state.writes.filter(call => call.name === 'append_import_rows')).toHaveLength(0);
    await page.getByRole('checkbox', { name: c.confirmMapping }).check();
    await page.locator('.import-upload').getByRole('button', { name: c.resume, exact: true }).click();
    await expect(page.getByText(c.complete, { exact: true })).toBeVisible();
    const starts = state.writes.filter(call => call.name === 'begin_import_stage');
    expect(starts).toHaveLength(2);
    expect(starts[0].args.p_column_map).toEqual(TEACHING_FEEDBACK_51_MAPPING);
    expect(starts[1].args).toMatchObject({ p_column_map: resumedMapping, p_history_from: resumedRange.from, p_history_to: resumedRange.to });
    expect(state.rows).toHaveLength(120);
    expect(state.blocked).toEqual([]);
    await page.locator('.import-upload').scrollIntoViewIfNeeded(); await capture(page, info, '10-pinned-recovery', locale);
  });

  test(`choosing the same file again keeps pinned settings locked; a corrected copy starts over (${locale})`, async ({ page }, info) => {
    const state = await fixture(page, locale, { initial: 'partial-stage' });
    const original = info.outputPath('synthetic-feedback.csv'); await writeFile(original, source);
    await uploadSetup(page, locale, { path: original });
    await page.getByRole('button', { name: c.stage, exact: true }).click();
    await expect(page.getByText(c.errors.settings_pinned, { exact: true })).toBeVisible();
    // A fresh upload, not Resume from the list: do what the alert says and choose the same file again.
    await chooseAgain(page, original);
    // The alert goes in the same render as any reset, so the checks below see the file read again.
    await expect(page.getByText(c.errors.settings_pinned, { exact: true })).toHaveCount(0);
    const form = page.locator('.import-upload');
    const teacher = page.getByRole('combobox', { name: c.fields.teacher, exact: true });
    await expect(teacher).toHaveValue('6');
    await expect(teacher).toBeDisabled();
    await expect(page.getByRole('combobox', { name: c.fields.className, exact: true })).toHaveValue('5');
    for (const [label, day] of [[c.from, resumedRange.from], [c.to, resumedRange.to]]) {
      await expect(page.getByLabel(label, { exact: true })).toHaveValue(day);
      await expect(page.getByLabel(label, { exact: true })).toBeDisabled();
    }
    await expect(form.getByText(c.fixedSettings, { exact: true })).toBeVisible();
    await expect(form.getByRole('button', { name: c.resume, exact: true })).toBeVisible();
    await surface(page, 'resumeNote');
    await form.evaluate(el => el.scrollIntoView({ block: 'start' })); await capture(page, info, '14-same-file-pinned', locale);
    // A corrected copy saved under the same name (same size, new modified time) is a new file: nothing stays locked.
    await writeFile(original, source.replace('Synthetic Teacher', 'Corrected Teacher'));
    // Guarantee a later modified time even on file systems with 2-second timestamps.
    await utimes(original, new Date(), new Date(Date.now() + 60_000));
    await chooseAgain(page, original);
    await expect(page.getByRole('button', { name: c.template, exact: true })).toBeEnabled();
    await expect(teacher).toBeEnabled();
    await expect(teacher).toHaveValue('');
    await expect(form.getByText(c.fixedSettings, { exact: true })).toHaveCount(0);
    await expect(form.getByRole('button', { name: c.stage, exact: true })).toBeVisible();
    expect(state.writes.map(call => call.name)).toEqual(['begin_import_upload', 'begin_import_stage']);
    expect(state.blocked).toEqual([]);
  });

  test(`wide layouts keep import review controls readable (${locale})`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'Desktop context covers the additional five viewport widths.');
    const state = await fixture(page, locale, { initial: 'staged' }); await selectBatch(page, locale);
    await page.getByRole('button', { name: `${c.view} ${c.row} 2`, exact: true }).click();
    const metrics: object[] = [];
    for (const viewport of [{ width: 1024, height: 768 }, { width: 1280, height: 720 }, { width: 1366, height: 768 }, { width: 1920, height: 1080 }, { width: 2560, height: 1440 }]) {
      await page.setViewportSize(viewport); await surface(page);
      const list = await page.locator('.import-table-wrap').boundingBox();
      expect(list!.height).toBeLessThanOrEqual(Math.min(viewport.height * .6, 680) + 2);
      metrics.push({ ...viewport, overflow: false, minButtonHeight: 44, listHeight: list!.height });
    }
    await page.locator('.import-review').evaluate(el => el.scrollIntoView({ block: 'start' }));
    await capture(page, info, '06-wide-review', locale);
    if (process.env.REVIEW_DIR) await writeFile(join(process.env.REVIEW_DIR, `widths-${locale}.json`), JSON.stringify(metrics, null, 2));
    expect(state.writes.length).toBe(0); expect(state.blocked).toEqual([]);
  });
}

for (const actor of ['student', 'parent', 'teacher'] as const) {
  test(`${actor} cannot open admin imports or call any import RPC`, async ({ page }) => {
    const state = await fixture(page, 'en', { actor, initial: 'empty' });
    // RoleGate renders a denial in place; it does not navigate away.
    await expect(page).toHaveURL(/\/admin\/imports$/);
    await expect(page.getByRole('heading', { name: 'This space is not available' })).toBeVisible();
    await expect(page.locator('.import-workspace')).toHaveCount(0);
    if (actor === 'teacher') { await page.goto('/teach/imports'); await expect(page).toHaveURL('/teach'); await expect(page.locator('.import-workspace')).toHaveCount(0); }
    expect(state.reads).toEqual([]); expect(state.writes).toEqual([]); expect(state.blocked).toEqual([]);
  });
}
