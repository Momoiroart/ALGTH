import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { capture } from './support';
import { revealSignIn } from '../support/sign-in';
import { mockIslandWorld, reads, SCOPE } from './island-world-r7-mocks';

const BASE = process.env.GATE_URL || 'http://127.0.0.1:5231';
if (!['127.0.0.1', 'localhost'].includes(new URL(BASE).hostname)) throw new Error('Loopback only');
const LESSON = reads.get_my_course_map.find(row => row.slug === 'find-the-platform')!.id;
const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex');
async function tab(page: Page, index: number) {
  const tabs = page.locator('.luau-tabs'); if (await tabs.isVisible()) await tabs.locator('button').nth(index).click();
}
async function shot(page: Page, info: TestInfo, locale: string, id: string, title: string, check: string) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await capture(page, info, { id: `${id}-${locale}`, title: `${title} / ${locale}`, fullPage: false, check: `${check} ${SCOPE}` });
}
async function properties(page: Page, part: string, key: string, value: string) {
  await page.locator('.luau-inspector button').filter({ hasText: new RegExp(`^${part}$`) }).click();
  const property = page.locator('.luau-inspector dl > div').filter({ has: page.locator('dt', { hasText: new RegExp(`^${key}$`) }) });
  await expect(property.locator('dd')).toHaveText(value);
}
async function run(page: Page, code: string) {
  await tab(page, 0); const editor = page.locator('.cm-content'); await editor.click();
  await page.keyboard.press('ControlOrMeta+A'); await page.keyboard.insertText(code);
  const recorded = page.waitForResponse(response => new URL(response.url()).pathname === '/rest/v1/rpc/record_lesson_run' && response.request().method() === 'POST');
  const mobileRun = page.locator('.luau-mobile-run');
  const runButton = await mobileRun.isVisible() ? mobileRun : page.locator('.luau-editor-actions > button').first();
  await Promise.all([recorded, runButton.click({ timeout: 10000 })]);
  await tab(page, 1);
  // Replay can finish while the responsive World tab becomes visible; stable properties below verify its result.
  await expect(page.locator('.luau-replay')).toBeHidden({ timeout: 20000 });
  await page.waitForTimeout(700); // actual tween completion, no paused clock or synthetic scene mutation
}
function accounts(dir: string) {
  const rows = [ ['Student / Sign in now', 'demo.student.ready', 'Authored Luau world, run/replay/reset, synthetic 400-XP upgrades.'],
    ['Parent, teacher or admin / Parent', 'demo.parent.a@example.test', 'Family: unavailable in mocked pack.'],
    ['Parent, teacher or admin / Teacher', 'demo.teacher.a@example.test', 'Studio/calendar: unavailable in mocked pack.'],
    ['Parent, teacher or admin / Admin', 'demo.admin.a@example.test', 'Operations: unavailable in mocked pack.'] ];
  writeFileSync(join(dir, 'accounts.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Luau authored world accounts</title><style>body{font:16px/1.6 system-ui;max-width:760px;margin:auto;padding:20px;overflow-wrap:anywhere}article{padding:12px 0;border-bottom:1px solid #ccc}</style><h1>Luau authored world</h1><p><a href="index.html">Numbered review</a> / <a href="${BASE}/login">${BASE}/login</a></p><p>${SCOPE} Real authentication, adult flows, persistence/RLS, physical and hosted UNVERIFIED.</p>${rows.map(([role,user,inspect])=>`<article><h2>${role}</h2><p>${user}<br>Password: LocalDemo!2026</p><p>${inspect}</p></article>`).join('')}`);
}
for (const locale of ['en', 'th'] as const) test(`authored Luau ${locale}`, async ({ page, context }, info) => {
  test.skip(process.env.REVIEW_TOPIC !== 'luau-world-r12'); test.setTimeout(120000);
  page.setDefaultTimeout(10000);
  const dir = process.env.REVIEW_DIR!; mkdirSync(join(dir, info.project.name), { recursive: true }); accounts(dir);
  const mock = await mockIslandWorld(context, locale); let xp = 0;
  // Installed after the generic mock: only synthetic XP reads are overridden; all writes stay blocked/mocked.
  await context.route('**/rest/v1/xp_ledger?**', route => route.fulfill({ status: 200,
    headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization,apikey,content-type,x-client-info,prefer', 'access-control-allow-methods': 'GET,OPTIONS' }, contentType: 'application/json', body: JSON.stringify([{ amount: xp }]) }));
  const errors: string[] = [], assets: {url:string;sha256:string;bytes:number}[] = [], pending: Promise<void>[] = [];
  page.on('pageerror', error => errors.push(String(error)));
  const assetReadFailures: string[] = [];
  page.on('response', response => { if (/\/(?:world-r12|hardhat-r12|explorer)(?:[-.][^/]*)?\.glb(?:\?|$)/.test(response.url()) && response.ok()) pending.push(response.body().then(b => { assets.push({url:response.url(),sha256:sha(b),bytes:b.length}); }).catch(error => { assetReadFailures.push(`${response.url()}: ${String(error)}`); })); });
  const record: Record<string, unknown> = { scope:SCOPE,head:process.env.GATE_HEAD,project:info.project.name,locale,errors,mock,assets,assetReadFailures,
    hardhat:'Default builder hardhat: null reward hat leaves it visible; inspect actual head attachment.', upgrades:'0 XP base, then browser-only 400 XP fixture; no earned progression claim.' };
  try {
    const response = await page.goto(BASE+'/login'); record.servedIndexSha256=sha(await response!.body());
    await revealSignIn(page); await page.locator('#login-identifier').fill('demo.student.ready'); await page.locator('#login-password').fill('LocalDemo!2026');
    await page.locator('form .auth-primary').click(); await expect(page).toHaveURL(/\/learn$/);
    await page.goto(`${BASE}/learn/lesson/${LESSON}`); await expect(page.locator('.cm-content')).toBeAttached({timeout:30000}); await page.keyboard.press('Escape');
    await tab(page,1); const canvas=page.locator('.world-canvas canvas'); await expect(canvas).toBeVisible({timeout:30000});
    await expect.poll(()=>assets.some(a=>/world-r12/.test(a.url))).toBe(true); await expect.poll(()=>assets.some(a=>/hardhat-r12/.test(a.url))).toBe(true);
    await page.waitForTimeout(1600); await canvas.scrollIntoViewIfNeeded();
    await shot(page,info,locale,'01-base','Authored bridge and explorer','Inspect authored island edges, paths, connected bridge, explorer and default hardhat; native initial transparent Platform remains visible as a ghost.');
    // Deliberately non-passing opacity avoids awarding completion; the real interpreter still drives every property.
    await run(page,'workspace.Bridge.Platform.Transparency = 0.35\nworkspace.Bridge.Platform.Color = Color3.fromRGB(209, 70, 115)\nworkspace.Gate.Transparency = 0\nworkspace.Gate.CanCollide = true');
    await properties(page,'Platform','Transparency','0.35'); await properties(page,'Platform','Color','#d14673');
    await canvas.scrollIntoViewIfNeeded(); await shot(page,info,locale,'02-platform','Code changes the authored bridge','Platform is pink and partly transparent after real ordered replay. Every authored child should follow its parent part; no stale opaque detail remains.');
    await page.locator('.luau-inspector').scrollIntoViewIfNeeded(); await shot(page,info,locale,'03-properties','Native property confirmation','Inspector confirms Platform transparency 0.35 and color #d14673. This run deliberately does not pass lesson completion.');
    await properties(page,'Gate','Transparency','0'); await properties(page,'Gate','CanCollide','true');
    await canvas.scrollIntoViewIfNeeded(); await shot(page,info,locale,'04-gate-closed','Closed authored gate','Gate is visible and solid after code execution; inspect selection and contiguous trim.');
    await run(page,'workspace.Bridge.Platform.Transparency = 0.6\nworkspace.Gate.Transparency = 1\nworkspace.Gate.CanCollide = false');
    await properties(page,'Gate','Transparency','1'); await properties(page,'Gate','CanCollide','false');
    await canvas.scrollIntoViewIfNeeded(); await shot(page,info,locale,'05-gate-open','Code opens the gate','Authored gate disappears completely while other world geometry remains. Inspector asserts pass-through state; this does not establish walking collision acceptance.');
    await tab(page,0); page.once('dialog',dialog=>dialog.accept()); await expect(page.locator('.luau-reset')).toBeVisible(); await page.locator('.luau-reset').click({ timeout: 10000 }); await tab(page,1);
    await properties(page,'Platform','Transparency','0.68'); await canvas.scrollIntoViewIfNeeded();
    await shot(page,info,locale,'06-reset','Reset restores the lesson scene','Initial Platform opacity and home view return without duplicate explorer or authored geometry.');
    xp=400; await page.reload(); await expect(page.locator('.cm-content')).toBeAttached({timeout:30000}); await page.keyboard.press('Escape'); await tab(page,1);
    await expect(canvas).toBeVisible(); await page.waitForTimeout(1800); await canvas.scrollIntoViewIfNeeded();
    await shot(page,info,locale,'07-upgrades','Garden, pond and lookout','Browser-only 400 XP unlocks all three existing upgrades. Inspect authored garden/path, pond and lookout; compare against base. No server state was changed.');
    await Promise.all(pending);
    for (const name of ['world-r12', 'hardhat-r12', 'explorer']) {
      const expected = sha(readFileSync(`courses/luau/src/components/assets/${name}.glb`));
      expect(assets.some(asset => asset.sha256 === expected), `required served ${name}; ${assetReadFailures.join('; ')}`).toBe(true);
    }
    expect(errors).toEqual([]); expect(mock.unexpected).toEqual([]);
    await page.setContent(readFileSync(join(dir,'accounts.html'),'utf8')); expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
    record.passed=true;
  } finally { await Promise.allSettled(pending); record.builtIndexSha256=sha(readFileSync('apps/web/dist/index.html')); record.passed??=false;
    writeFileSync(join(dir,info.project.name,`verification-${locale}.json`),JSON.stringify(record,null,2)); }
});
