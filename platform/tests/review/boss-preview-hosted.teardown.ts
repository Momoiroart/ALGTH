import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';
import { buildPack } from './build-index';
import {
  DEVICE_SIZES, LOCAL_PASSWORD, OWNER_PRIVATE, evidenceLimits, hostedTarget, pngSize, redact, renderAccountsHtml, sha256,
  type CardSummary, type Device, type HostedTarget,
} from '../../scripts/review/hosted-deck';

// globalTeardown of playwright.hosted-review.config.ts: turns the pack's checks/*.json and manifest.jsonl into
// verification.json and accounts.html, builds index.html with build-index.ts, then verifies every image (unique,
// PNG, exact viewport size, linked from the index) and the account card at 375 and 1440 px (no sideways scroll).
// Local files only: the account card is opened from disk with every network request refused.
type CheckRecord = { name: string; status: string; detail?: unknown; error?: string };
type CheckFile = { project: string; test: string; status?: string; checks?: CheckRecord[]; servedAssets?: unknown; network?: unknown; roles?: unknown; [key: string]: unknown };
type Entry = { id: string; title: string; check: string; project: string; file: string };
const PLATFORM = fileURLToPath(new URL('../../', import.meta.url));
const HARNESS_FILES = ['playwright.hosted-review.config.ts', 'tests/review/boss-preview-hosted.review.ts', 'tests/review/boss-preview-hosted.teardown.ts',
  'scripts/review/hosted-deck.ts', 'tests/review/build-index.ts', 'tests/review/support.ts'];
const write = (path: string, text: string) => writeFileSync(path, text, 'utf8');

function readChecks(dir: string): CheckFile[] {
  const folder = join(dir, 'checks');
  if (!existsSync(folder)) return [];
  return readdirSync(folder).filter(name => name.endsWith('.json')).sort()
    .map(name => JSON.parse(readFileSync(join(folder, name), 'utf8')) as CheckFile);
}
function readManifest(dir: string): Entry[] {
  const path = join(dir, 'manifest.jsonl');
  return existsSync(path) ? readFileSync(path, 'utf8').split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line) as Entry) : [];
}
function inspectImages(dir: string, manifest: Entry[]) {
  const seen = new Set<string>();
  return manifest.map(entry => {
    const expected = DEVICE_SIZES[entry.project as Device] ?? null;
    const path = join(dir, entry.file), exists = existsSync(path);
    const bytes = exists ? readFileSync(path) : Buffer.alloc(0), size = pngSize(bytes);
    const duplicate = seen.has(entry.file); seen.add(entry.file);
    const ok = !!expected && exists && bytes.length > 0 && !!size && !duplicate && entry.file === `${entry.project}/${entry.id}.png`
      && size.width === expected.width && size.height === expected.height;
    return { id: entry.id, project: entry.project, file: entry.file, width: size?.width ?? null, height: size?.height ?? null,
      expected, bytes: bytes.length, sha256: exists ? sha256(bytes) : null, duplicate, ok };
  });
}
function summarize(tests: CheckFile[], images: ReturnType<typeof inspectImages>) {
  const checks = tests.flatMap(test => test.checks ?? []);
  const count = (status: string) => checks.filter(check => check.status === status).length;
  return { tests: tests.length, testsPassed: tests.filter(test => test.status === 'passed').length,
    checksPassed: count('passed'), checksFailed: count('failed'), checksRecorded: count('recorded'), checksSkipped: count('skipped'),
    failedChecks: checks.filter(check => check.status === 'failed').map(check => check.name),
    images: images.length, imagesOk: images.length > 0 && images.every(image => image.ok) };
}
function harnessIdentity() {
  const git = (...args: string[]) => { try { return execFileSync('git', args, { cwd: PLATFORM, encoding: 'utf8' }).trim(); } catch { return null; } };
  // gitBlob is independent of the checkout's line endings (core.autocrlf); sha256 is of the bytes as checked out.
  return {
    commit: git('rev-parse', 'HEAD'),
    uncommittedChanges: (git('status', '--porcelain', '--', ...HARNESS_FILES) ?? '') !== '',
    files: HARNESS_FILES.map(file => ({ file, gitBlob: git('hash-object', '--', file),
      sha256: existsSync(join(PLATFORM, file)) ? sha256(readFileSync(join(PLATFORM, file))) : null })),
  };
}
const headersFrom = (tests: CheckFile[]) => tests.find(test => test.project === 'desktop')?.checks?.find(check => check.name === 'response headers on /')?.detail ?? null;

function summaryAside(target: HostedTarget, summary: ReturnType<typeof summarize>) {
  const mode = target.dryRun ? '<b>DRY RUN of the harness on the local demo</b> (structure-only checks; not hosted evidence)' : `<b>Hosted preview</b> ${target.url}`;
  const release = target.releaseSha ? ` · release <code>${target.releaseSha}</code>` : '';
  return `<aside id="hosted-deck-summary" class="check">${mode}${release} · tests ${summary.testsPassed}/${summary.tests} passed · checks ${summary.checksPassed} passed, ${summary.checksFailed} failed, ${summary.checksSkipped} skipped · ${summary.images} viewport images${summary.imagesOk ? ', each at its stated size' : ' (an image check failed: see verification.json)'} · <a href="accounts.html">Live URL and accounts</a> · <a href="verification.json">Verification</a></aside>`;
}

async function checkAccountCard(dir: string) {
  const browser = await chromium.launch(process.env.PW_EXECUTABLE ? { executablePath: process.env.PW_EXECUTABLE } : { channel: 'msedge' });
  const results = [];
  try {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    await context.route('**/*', route => route.request().url().startsWith('file:') ? route.continue() : route.abort());
    const page = await context.newPage();
    for (const width of [375, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(pathToFileURL(join(dir, 'accounts.html')).href);
      const state = await page.evaluate(({ owner, local }) => ({
        overflow: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
        hostedCards: document.querySelectorAll('.card:not(.local)').length, localCards: document.querySelectorAll('.card.local').length,
        ownerPrivate: [...document.querySelectorAll('.card:not(.local) .value')].filter(node => node.textContent === owner).length,
        localPasswordsInHostedCards: [...document.querySelectorAll('.card:not(.local)')].filter(node => node.textContent?.includes(local)).length,
      }), { owner: OWNER_PRIVATE, local: LOCAL_PASSWORD });
      const screenshot = `accounts-${width}.png`;
      await page.screenshot({ path: join(dir, screenshot), fullPage: true });
      results.push({ width, ...state, screenshot,
        ok: state.overflow <= 1 && state.hostedCards === 4 && state.localCards === 4 && state.ownerPrivate === 4 && state.localPasswordsInHostedCards === 0 });
    }
    await context.close();
  } finally { await browser.close(); }
  return results;
}

export default async function teardown() {
  const dir = process.env.REVIEW_DIR;
  if (!dir || !existsSync(dir)) return;
  const target = hostedTarget(process.env);
  const pack = basename(dir), generatedAt = new Date().toISOString();
  const tests = readChecks(dir), manifest = readManifest(dir), images = inspectImages(dir, manifest);
  const summary = summarize(tests, images);
  const verification: Record<string, unknown> = {
    schema: 1, pack, mode: target.mode, hostedUrl: target.url, releaseSha: target.releaseSha, hostedWrites: target.writes, generatedAt,
    harness: harnessIdentity(),
    servedAssets: tests.find(test => test.project === 'desktop')?.servedAssets ?? null,
    responseHeaders: headersFrom(tests),
    summary, tests, images, evidenceLimits: evidenceLimits(target),
  };
  const save = () => write(join(dir, 'verification.json'), `${redact(JSON.stringify(verification, null, 2))}\n`);
  save();
  const card: CardSummary = { tests: summary.tests, testsPassed: summary.testsPassed, checksPassed: summary.checksPassed,
    checksFailed: summary.checksFailed, images: summary.images, imagesOk: summary.imagesOk };
  write(join(dir, 'accounts.html'), renderAccountsHtml({ target, pack, generatedAt, summary: card }));
  buildPack(dir);
  const indexPath = join(dir, 'index.html');
  if (existsSync(indexPath)) {
    const index = readFileSync(indexPath, 'utf8');
    write(indexPath, index.replace('<h1>', `${summaryAside(target, summary)}<h1>`));
  }
  const index = existsSync(indexPath) ? readFileSync(indexPath, 'utf8') : '';
  const unlinked = manifest.filter(entry => !index.includes(`href="${entry.file}"`) || !index.includes(`src="${entry.file}"`)).map(entry => entry.file);
  verification.index = { exists: !!index, accountsLinked: index.includes('href="accounts.html"'), verificationLinked: index.includes('href="verification.json"'), unlinkedImages: unlinked };
  try { verification.accountCard = await checkAccountCard(dir); }
  catch (error) { verification.accountCard = { error: redact(error instanceof Error ? error.message : String(error)).slice(0, 400) }; }
  save();
  console.log(`[hosted deck] ${pack}: ${target.mode}; tests ${summary.testsPassed}/${summary.tests} passed; checks ${summary.checksPassed} passed, `
    + `${summary.checksFailed} failed; ${summary.images} images${summary.imagesOk ? ' at their stated sizes' : ' (image check failed)'}; `
    + `index links ${unlinked.length ? `missing ${unlinked.length}` : 'ok'}.`);
}
