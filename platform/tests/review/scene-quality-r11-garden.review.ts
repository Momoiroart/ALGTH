import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { capture } from './support';
import { revealSignIn } from '../support/sign-in';
import { SCOPE, mockIslandWorld } from './island-world-r7-mocks';

// PW_PORT=5188 REVIEW_TOPIC=scene-quality-r11-garden GATE_URL=http://127.0.0.1:5231
// Actual wall-clock animation: no fake clock, scene overrides, shared DB or genuine accounts.
const ON = ['scene-quality-r11-garden', 'posn-garden-r12'].includes(process.env.REVIEW_TOPIC || '');
const BASE = process.env.GATE_URL || 'http://127.0.0.1:5231';
if (!['127.0.0.1', 'localhost'].includes(new URL(BASE).hostname)) throw new Error('Loopback only');
const MAIN = '.trace-game:not([aria-labelledby*="-pin-"])';
const SLUG = 'posn-2564-q3';
const LESSON = 'f1300000-0000-4000-8000-000025640003';
type Frame = { t: number; beat: string; clip: string; verdict: string; renderMs: string };
async function shot(page: Page, info: TestInfo, locale: string, id: string, title: string, expected: string) {
  await capture(page, info, { id: `${id}-${locale}`, title: `${title} · ${locale}`, check: `Student → POSN 2564 Q3 → garden. ${expected} ${SCOPE} See motion.html for real-time video; a still cannot demonstrate smoothness.`, fullPage: false });
}
async function watch(page: Page) {
  await page.evaluate(() => {
    const win = window as typeof window & { __gardenFrames?: unknown[]; __gardenUntil?: number; __gardenGeneration?: number };
    const generation=(win.__gardenGeneration||0)+1;win.__gardenGeneration=generation;
    win.__gardenFrames = []; win.__gardenUntil = performance.now() + 16000; const start = performance.now();
    const tick = () => {
      if(win.__gardenGeneration!==generation)return;
      const game = document.querySelector<HTMLElement>('.trace-game:not([aria-labelledby*="-pin-"])');
      const canvas = game?.querySelector<HTMLCanvasElement>('canvas.garden-3d');
      const garden = game?.querySelector<HTMLElement>('.trace-garden');
      win.__gardenFrames!.push({ t: Math.round(performance.now() - start), beat: game?.dataset.beat || 'idle', clip: canvas?.dataset.clip || '', verdict: garden?.dataset.verdict || '', renderMs: canvas?.dataset.renderMs || '' });
      if (performance.now() < win.__gardenUntil!) requestAnimationFrame(tick);
    }; requestAnimationFrame(tick);
  });
}
const frames = (page: Page) => page.evaluate(() => (window as typeof window & { __gardenFrames: Frame[] }).__gardenFrames);
const waitClip = (page: Page, clip: string) => page.waitForFunction(value => document.querySelector<HTMLCanvasElement>('.trace-game:not([aria-labelledby*="-pin-"]) canvas.garden-3d')?.dataset.clip === value, clip, { timeout: 12000 });
function accounts(dir: string) {
  const roles = [['Student → Sign in now','demo.student.ready','POSN 2564 Q3 garden: plant, recover, celebrate, return to rest, Run my answers/Stop/Run again. Mocked UI only.'],['Parent, teacher or admin → Parent','demo.parent.a@example.test','Family view; unverified.'],['Parent, teacher or admin → Teacher','demo.teacher.a@example.test','Teaching studio; unverified.'],['Parent, teacher or admin → Admin','demo.admin.a@example.test','Operations; unverified.']];
  writeFileSync(join(dir,'accounts.html'),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Garden R11 · accounts</title><style>body{font:16px/1.6 system-ui;max-width:780px;margin:auto;padding:20px;overflow-wrap:anywhere}article{border-bottom:1px solid #ccc;padding:12px 0}</style><h1>Garden motion review</h1><p><a href="index.html">Numbered review</a> · <a href="motion.html">Real-time videos</a></p><p><a href="${BASE}/login">Live candidate ${BASE}</a></p><p>${SCOPE} Real sign-in and all roles remain UNVERIFIED.</p>${roles.map(([role,user,inspect])=>`<article><h2>${role}</h2><p>${user}<br>Password: LocalDemo!2026</p><p>${inspect}</p></article>`).join('')}</html>`);
  writeFileSync(join(dir,'motion.html'),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Garden real-time motion review</title><style>body{font:16px/1.6 system-ui;max-width:1000px;margin:auto;padding:20px}video{max-width:100%;max-height:80vh}article{margin:25px 0}</style><h1>Actual garden motion</h1><p><a href="index.html">Numbered pictures</a> · <a href="accounts.html">Accounts and limits</a></p><p>Normal browser time, no frozen clock. Inspect idle → planting → recovery → response → idle, followed by Run my answers/Stop/Run again. Capture setup and scrolling remain visible. ${SCOPE}</p>${['desktop','tablet','phone'].flatMap(device=>['en','th'].map(locale=>`<article><h2>${device} · ${locale}</h2><video controls preload="metadata" src="${device}/motion-${locale}.webm"></video><p><a href="${device}/motion-${locale}.json">Phase timestamps and checks</a></p></article>`)).join('')}</html>`);
}

for (const locale of ['en','th'] as const) test(`garden R11 real-time · ${locale}`, async ({ browser }, info) => {
  test.skip(!ON); test.setTimeout(150000);
  const dir=process.env.REVIEW_DIR!, project=info.project.name;
  const viewport=project==='desktop'?{width:1440,height:900}:project==='tablet'?{width:834,height:1112}:{width:390,height:844};
  mkdirSync(join(dir,project),{recursive:true});accounts(dir);
  const context=await browser.newContext({ viewport, isMobile:project!=='desktop', hasTouch:project!=='desktop', serviceWorkers:'block', recordVideo:{dir:join(dir,'raw-video'),size:viewport} });
  const mock=await mockIslandWorld(context,locale);const page=await context.newPage();const video=page.video()!;
  const errors:string[]=[];page.on('pageerror',e=>errors.push(String(e)));
  const record:Record<string,unknown>={base:BASE,head:process.env.GATE_HEAD||'working tree',locale,project,scope:SCOPE,clock:'real browser time; no clock overrides',errors,mock};
  try {
    const entry=await page.goto(BASE+'/login');record.servedIndexSha256=createHash('sha256').update(await entry!.body()).digest('hex');
    await revealSignIn(page);await page.locator('#login-identifier').fill('demo.student.ready');await page.locator('#login-password').fill('LocalDemo!2026');await page.locator('form .auth-primary').click();await expect(page).toHaveURL(/\/learn$/);
    await page.goto(`${BASE}/learn/lesson/${LESSON}`);await expect(page.locator('.trace-player')).toBeVisible({timeout:30000});await page.keyboard.press('Escape');
    await page.locator(MAIN).scrollIntoViewIfNeeded();await expect(page.locator(`${MAIN} canvas.garden-3d`)).toHaveAttribute('data-tier',/low|medium|high/,{timeout:30000});await waitClip(page,'idle');
    await shot(page,info,locale,'01-idle','Tumtum at rest','Expected: current 3D Tumtum and actual garden lesson are visible before entering a value.');
    // Q3's first editable round: y=0, then x=2. Use the same native worksheet as a learner.
    const y=page.locator(`#${SLUG}-r1-c0`);await y.fill('0');await y.press('Tab');await page.waitForTimeout(2600);await waitClip(page,'idle');
    const x=page.locator(`#${SLUG}-r1-c1`);await x.fill('2');await watch(page);await x.press('Tab');await page.locator(MAIN).scrollIntoViewIfNeeded();
    await waitClip(page,'plant');await shot(page,info,locale,'02-plant','Planting stroke','Expected: one plant action, with the seed/plot response tied to the entered value.');
    await waitClip(page,'fits');await shot(page,info,locale,'03-response','Recovery then response','Expected: the gardener finishes his plant/recovery before the fits gesture; no mid-crouch jump. Video is the motion evidence.');
    await waitClip(page,'idle');await page.waitForTimeout(700);record.commit=await frames(page);
    await shot(page,info,locale,'04-rest','Returns to rest','Expected: one response finishes naturally and Tumtum returns to idle; no repeating celebration.');
    const commit=record.commit as Frame[],clips=[...new Set(commit.map(f=>f.clip))];expect(clips).toEqual(expect.arrayContaining(['plant','fits','idle']));
    expect(commit.findIndex(f=>f.clip==='fits')).toBeGreaterThan(commit.findIndex(f=>f.clip==='plant'));record.commitClipOrder=clips;
    const plantStart=commit.find(f=>f.clip==='plant')!.t;
    const responseStart=commit.find(f=>f.clip==='fits'&&f.t>plantStart)!.t;
    record.plantDurationMs=responseStart-plantStart;
    expect(record.plantDurationMs,'full 2.4s planting stroke must recover before the response; runtime must not compress it to the old .8/.95s beat').toBeGreaterThanOrEqual(2200);
    await watch(page);const run=page.locator(`${MAIN} .trace-run`);await run.click();await page.waitForTimeout(650);await run.click();await page.waitForTimeout(500);await run.click();
    await page.waitForTimeout(3400);await shot(page,info,locale,'05-replay','Run, stop and run again','Expected: the native Run my answers control restarts the learner’s written values; stopping does not leave Tumtum stuck in an old gesture.');
    await page.waitForTimeout(2200);record.replay=await frames(page);record.finalClip=await page.locator(`${MAIN} canvas.garden-3d`).getAttribute('data-clip');
    expect(record.finalClip).toBe('idle');expect(mock.unexpected).toEqual([]);expect(errors).toEqual([]);record.passed=true;
  } finally {
    await context.close();await video.saveAs(join(dir,project,`motion-${locale}.webm`));
    writeFileSync(join(dir,project,`motion-${locale}.json`),JSON.stringify(record,null,2));
  }
});

test.afterAll(() => {
  if(!ON)return;
  const dir=process.env.REVIEW_DIR!;
  const cases=['desktop','tablet','phone'].flatMap(project=>['en','th'].flatMap(locale=>{
    const path=join(dir,project,`motion-${locale}.json`);return existsSync(path)?[JSON.parse(readFileSync(path,'utf8'))]:[];
  }));
  const path=join(dir,'manifest.jsonl');
  const images=existsSync(path)?readFileSync(path,'utf8').trim().split('\n').filter(Boolean).map(line=>{
    const row=JSON.parse(line),bytes=readFileSync(join(dir,row.file));const size=row.project==='desktop'?[1440,900]:row.project==='tablet'?[834,1112]:[390,844];
    return {file:row.file,bytes:bytes.length,width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20),sizeCorrect:bytes.readUInt32BE(16)===size[0]&&bytes.readUInt32BE(20)===size[1],sha256:createHash('sha256').update(bytes).digest('hex')};
  }):[];
  writeFileSync(join(dir,'verification.json'),JSON.stringify({scope:SCOPE,base:BASE,head:process.env.GATE_HEAD||'working tree',clock:'real time; no fake clock',cases:cases.map(row=>({project:row.project,locale:row.locale,passed:row.passed||false,servedIndexSha256:row.servedIndexSha256,errors:row.errors,unexpected:row.mock.unexpected,finalClip:row.finalClip,plantDurationMs:row.plantDurationMs})),images,videos:cases.map(row=>({file:`${row.project}/motion-${row.locale}.webm`,bytes:readFileSync(join(dir,row.project,`motion-${row.locale}.webm`)).length})),limits:['All APIs mocked; no real account, shared database, hosted or physical-device acceptance.','Images alone do not certify smooth motion; real-time videos and phase logs supplement them.']},null,2));
});
