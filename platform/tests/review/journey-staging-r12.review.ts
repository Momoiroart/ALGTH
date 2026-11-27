import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { capture } from './support';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
const base = process.env.GATE_URL || 'http://127.0.0.1:5231';
const authoredMeadow = ['journey-meadow-r12', 'journey-world-r12'].includes(process.env.REVIEW_TOPIC || '');
const authoredWorld = process.env.REVIEW_TOPIC === 'journey-world-r12';
const scope = 'Actual guest preview, all account APIs blocked. Auth, role data, physical devices and hosted behavior UNVERIFIED.';
async function ready(page: Page, index: number) {
  await expect(page.locator('.journey-canvas')).toHaveAttribute('data-active-stop', String(index), { timeout: 30000 });
  await expect(page.locator('.journey-canvas')).toHaveAttribute('data-stop-status', 'ready', { timeout: 30000 });
  await page.waitForTimeout(1800);
}
async function shot(page: Page, info: TestInfo, locale: string, id: string, title: string, check: string) {
 await capture(page, info, {id: `${id}-${locale}`, title, check: `${check} ${scope}`, fullPage: false});
}
function accountCard(dir: string) {
 writeFileSync(join(dir,'accounts.html'),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Authored islands and loading review</title><style>body{font:17px/1.6 system-ui;max-width:800px;padding:20px;margin:auto;overflow-wrap:anywhere}article{padding:16px 0;border-bottom:1px solid #ddd}</style><h1>Authored islands and loading</h1><a href="index.html">Numbered pictures</a><p><a href="${base}/login">Live local preview</a></p><p>${scope}</p><p>All LOCAL SYNTHETIC passwords: <b>LocalDemo!2026</b></p>${[['Student / Sign in now','demo.student.ready','Guest authored islands, Beacon sign-in/Previous/Next return, hopping/planting and loading/retry. Signed-in course route unverified here.'],['Parent, teacher or admin / Parent','demo.parent.a@example.test','Family; unverified.'],['Parent, teacher or admin / Teacher','demo.teacher.a@example.test','Studio/calendar; unverified.'],['Parent, teacher or admin / Admin','demo.admin.a@example.test','Operations; unverified.']].map(([role,user,look])=>`<article><h2>${role}</h2>${user}<p>${look}</p></article>`).join('')}</html>`);
}
for (const locale of ['en','th']) test(`authored garden and staged tour ${locale}`, async ({page},info)=>{
 test.setTimeout(150000); const dir=process.env.REVIEW_DIR!;mkdirSync(join(dir,info.project.name),{recursive:true});accountCard(dir);
 const responses:{url:string;sha256:string}[]=[];const pendingResponses:Promise<void>[]=[];
 page.on('response',response=>{if(/\.glb(?:\?|$)/.test(response.url())&&response.ok())pendingResponses.push(response.body().then(bytes=>{responses.push({url:response.url(),sha256:createHash('sha256').update(bytes).digest('hex')});}));});
 const errors:string[]=[];const models:string[]=[];page.on('pageerror',e=>errors.push(String(e)));
 page.on('request',r=>{if(/\.glb(?:\?|$)/.test(r.url()))models.push(r.url());});
 await page.route('**/*',route=>/\/(auth|rest|functions|storage)\/v1\//.test(route.request().url())?route.abort():route.continue());
 const record:Record<string,unknown>={scope,head:process.env.GATE_HEAD,locale,project:info.project.name,errors,models};
 try {
  await page.addInitScript(language=>localStorage.setItem('algorithmics.language',language),locale);
  const entry=await page.goto(base+'/login');await expect(page.locator('.language-switch select')).toHaveValue(locale);
  record.servedIndexSha256=createHash('sha256').update(await entry!.body()).digest('hex');record.builtIndexSha256=createHash('sha256').update(readFileSync(process.env.GATE_INDEX_PATH || 'apps/web/dist/index.html')).digest('hex');expect(record.servedIndexSha256).toBe(record.builtIndexSha256);
  await ready(page,0);const initial=models.filter(url=>!url.includes('boat')&&!url.includes('traveller')&&!/\/explorer(?:-[^/]+)?\.glb$/.test(new URL(url).pathname)&&!url.includes('dock')&&!url.includes('route'));expect(initial).toEqual([]);
  const board=page.locator('.journey-board .journey-primary');if(await board.isVisible())await board.click();
  if (authoredWorld) await shot(page,info,locale,'11-dock','Authored harbor landing','Inspect the shaped shore, pier, supported lifebuoy, rounded tree crowns and clear boat berth. The later island environments are qualified separately.');
  if (authoredMeadow) {
   await page.locator('.journey-map button').nth(1).click(); await ready(page,1);
   await shot(page,info,locale,'08-meadow','Authored longan orchard','Check rounded fruit-bearing trees, picking crate and clear shore contacts. Wun and all three slimes must remain separate and visible.');
   record.meadow=await page.locator('.journey-canvas').evaluate(el=>({...((el as HTMLElement).dataset)}));
   await page.locator('.journey-caption button:not(.journey-primary)').click();
   const friendTitle=await page.locator('#journey-friend-title').getAttribute('aria-label');
   await expect(page.locator('#journey-friend-title span')).toHaveText(friendTitle!);
   await shot(page,info,locale,'09-meadow-story','Wun introduces the orchard','Story controls must leave the relevant character and the learner activity visible.');
   await page.locator('.journey-primary.journey-demo-control').click(); await page.waitForTimeout(800);
   await shot(page,info,locale,'10-meadow-hop','Orchard action','Watch the normal-time video for hops, clear lane contacts and recovery. Trees and crate must not block faces or action.');
   await page.waitForTimeout(1600); await page.locator('.journey-close').click();
  }
  await page.locator('.journey-map button').nth(2).click();await ready(page,2);
  await shot(page,info,locale,'01-garden','Authored garden arrival','Inspect shaped shore, curved arbor, rounded leaves, textured soil, readable full Tumtum and clear foreground. This pack does not accept all-world completion or earned character forms.');
  record.garden=await page.locator('.journey-canvas').evaluate(el=>({...((el as HTMLElement).dataset)}));
  await page.locator('.journey-caption button:not(.journey-primary)').click();
  await page.locator('.journey-demo-control').first().click();await page.locator('.journey-demo-control').first().click();
  await page.locator('.journey-primary.journey-demo-control').click();await page.waitForTimeout(1800);
  await shot(page,info,locale,'02-plant','Planting in the authored bed','Check feet and hand/soil contact, unobstructed compact story panel. View walkthrough video for continuous timing; a still does not prove smoothness.');
  await page.waitForTimeout(5200);await shot(page,info,locale,'03-response','Plant and response','Inspect seed positions and recovery into the response. No looped celebration or geometry clipping.');
  await page.waitForTimeout(2800);await page.locator('.journey-close').click();
  if(authoredWorld) {
   await page.locator('.journey-map button').nth(3).click();await ready(page,3);
   await shot(page,info,locale,'12-train','Authored guest station','Inspect the closed house gable, clean canopy roof, Tao and the clear train lane. No floating roof fragments or missing character.');
   record.train=await page.locator('.journey-canvas').evaluate(el=>({...((el as HTMLElement).dataset)}));
   await page.locator('.journey-caption button:not(.journey-primary)').click();
   await page.locator('.journey-primary.journey-demo-control').click();await page.waitForTimeout(1100);
   await shot(page,info,locale,'13-train-action','Captain Tao inspects the train','Watch real-time video: moving vehicles pass the inspector. Controls and story leave the character readable.');
   await page.waitForTimeout(3000);await page.locator('.journey-close').click();
  }
  if(authoredWorld) {
   await page.locator('.journey-map button').nth(4).click();await ready(page,4);
   await shot(page,info,locale,'14-fog','Mok at the authored stream','Check visible water between stepping stones, rounded canopy and Mok hovering clearly above the ground. The bank must not cover the water.');
   record.fog=await page.locator('.journey-canvas').evaluate(el=>({...((el as HTMLElement).dataset)}));
   const hold=page.locator('.journey-character');await hold.focus();await page.keyboard.down('Space');await page.waitForTimeout(1000);
   await expect(page.locator('.journey-caption [data-fog-clear]')).toBeVisible();
   await expect(page.locator('.journey-fog-message')).toHaveCount(0);
   await shot(page,info,locale,'15-fog-clear','Reveal the stream','Holding the lantern reveals the authored stream and Mok. The control and caption must remain readable.');
   await page.keyboard.up('Space');
  }
  if(authoredWorld) {
   const map=page.locator('.journey-map button'), previous=page.locator('.journey-bottom button').nth(0), next=page.locator('.journey-bottom button').nth(2);
   const beaconSignIn=page.locator('.journey-caption .journey-primary');
   const assertBeacon=async()=>{
    await expect(page.locator('.boat-journey')).toHaveAttribute('data-station','5');
    await expect(map.nth(5)).toHaveAttribute('aria-current','step');
    await expect(page.locator('#journey-chapter')).toHaveText((await map.nth(5).locator('span').last().textContent())!);
    await expect(page.locator('.journey-canvas')).toHaveAttribute('data-journey-render','webgl2');
    await expect(page.locator('.journey-canvas canvas')).toBeVisible();
    await expect(page.locator('.journey-still')).toBeHidden();
    await expect(beaconSignIn).toBeVisible();await expect(beaconSignIn).toBeInViewport({ratio:1});
    const box=await beaconSignIn.boundingBox();expect(box!.width).toBeGreaterThanOrEqual(44);expect(box!.height).toBeGreaterThanOrEqual(44);
    await expect(previous).toBeEnabled();await expect(next).toBeDisabled();
   };
   await map.nth(5).click();await ready(page,5);await assertBeacon();
   const metBefore=await page.locator('.journey-caption .journey-met').innerText();
   record.beacon=await page.locator('.journey-canvas').evaluate(el=>({...((el as HTMLElement).dataset)}));
   await shot(page,info,locale,'16-beacon','Authored home beacon arrival','Inspect the lighthouse lantern, roof and detailed base, shaped shore/path and arrival lights. The caption and44px sign-in action must remain visible. Readiness/model hashes do not prove that the lighthouse fits: inspect its actual silhouette in this frame.');
   await beaconSignIn.click();await expect(page.locator('#login-identifier')).toBeVisible();
   await page.locator('.journey-close').click();await ready(page,5);await assertBeacon();
   await previous.click();await ready(page,4);await expect(map.nth(4)).toHaveAttribute('aria-current','step');
   const previousStop=await page.locator('.journey-canvas').getAttribute('data-active-stop');
   await next.click();await ready(page,5);await assertBeacon();
   await expect(page.locator('.journey-caption .journey-met')).toHaveText(metBefore);
   record.beaconReturn=await page.locator('.journey-canvas').evaluate(el=>({...((el as HTMLElement).dataset)}));
   record.beaconNavigation={previousStop,returnedStop:await page.locator('.journey-canvas').getAttribute('data-active-stop'),captionSignInOpened:true,nextDisabled:await next.isDisabled(),metBefore,metAfter:await page.locator('.journey-caption .journey-met').innerText()};
   await shot(page,info,locale,'17-beacon-return','Return to the home beacon','The Beacon sign-in action opened the form without submitting credentials. Back to boat, Previous to Fog and Next back here must preserve friend count and restore the same lighthouse without black or missing parts. Next is disabled at the final stop; Previous and sign-in remain usable.');
  }
  for(const stop of [3,4,1,2]) {await page.locator('.journey-map button').nth(stop).click();await ready(page,stop);}
  await shot(page,info,locale,'04-return','Garden after other islands','Return must decode the same garden intact, without black models or a lost character.');
  await page.locator('[data-journey-sign-in]').click();await expect(page.locator('#login-identifier')).toBeVisible();
  await shot(page,info,locale,'05-form','Sign-in remains available','Form is reachable after switching several independently loaded islands. No credentials submitted.');
  await Promise.all(pendingResponses);record.responses=responses;
  if(authoredWorld) {
   const inventory=readFileSync('apps/web/src/features/auth/journey/models.ts','utf8').split('export const MODEL_FILES = {')[1].split('} satisfies')[0];
   const assets=[...inventory.matchAll(/(\w+): '([^']+\.glb)'/g)].map(([,name,file])=>({name,file,sha256:createHash('sha256').update(readFileSync(file.startsWith('shared/') ? 'packages/lantern-art/assets/models/'+file.slice('shared/'.length) : 'apps/web/src/features/auth/journey/assets/'+file)).digest('hex')}));
   expect(assets).toHaveLength(17);expect(assets.some(asset=>asset.name==='beacon')).toBe(true);
   for(const asset of assets)expect(responses.some(row=>row.sha256===asset.sha256),asset.file+' served source hash').toBe(true);
   record.assets=assets;
  }
  expect(errors).toEqual([]);record.passed=true;
 } finally {writeFileSync(join(dir,info.project.name,`verification-${locale}.json`),JSON.stringify(record,null,2));const video=page.video();await page.close();if(video)await video.saveAs(join(dir,info.project.name,`walkthrough-${locale}.webm`));}
});
test('reduced-motion sign-in at the dock keeps the dock artwork', async ({page}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(base + '/login');
  await page.locator('.language-switch select').selectOption('en');
  await page.locator('[data-journey-sign-in]').click();
  await expect(page.locator('#login-identifier')).toBeVisible();
  await expect(page.locator('.boat-journey')).toHaveAttribute('data-station', '0');
  await expect(page.getByRole('dialog').locator('.journey-signin-island figcaption')).toContainText('The Dock');
});

test('dark live sign-in keeps the place name readable over the bright scene', async ({page}) => {
  test.skip(test.info().project.name !== 'desktop');
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.route('**/*', r => /\/(auth|rest|functions|storage)\/v1\//.test(r.request().url()) ? r.abort() : r.continue());
  await page.goto(base + '/login');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const board = page.locator('.journey-board .journey-primary'); if (await board.isVisible()) await board.click();
  await page.locator('[data-journey-sign-in]').click();
  await expect(page.locator('#login-identifier')).toBeVisible();
  const place = page.locator('.journey-login-place strong');
  await expect(place).toBeVisible();
  // Text is drawn on the sky, which stays bright in both themes; dark ink is required there.
  const ink = await place.evaluate(e => getComputedStyle(e).color);
  const panel = await page.locator('.journey-login-place').evaluate(e => getComputedStyle(e).backgroundColor);
  const lum = (c: string) => c.match(/[\d.]+/g)!.slice(0, 3).map(Number).map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
  const onPanel = !/rgba\(.*,\s*0\)$/.test(panel) && panel !== 'transparent';
  expect(onPanel || lum(ink) < .2, `place ink ${ink} on ${panel}`).toBe(true);
});

// Rule 12 check 1: the main button is in view without scrolling at 375x812 (and the product phone 390x844),
// through both doors, in Thai and English. Found 27 Nov: English adult door at 375 put Sign in 15 px below the fold.
test('phone sign-in keeps the Sign in button on the first screen for both doors', async ({browser}) => {
  test.skip(test.info().project.name !== 'desktop');
  for (const [width, height] of [[375, 812], [390, 844]]) for (const lang of ['en', 'th']) for (const door of ['student', 'adult']) {
    const context = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
    await context.addInitScript(l => localStorage.setItem('algorithmics.language', l), lang);
    const page = await context.newPage();
    await page.route('**/*', r => /\/(auth|rest|functions|storage)\/v1\//.test(r.request().url()) ? r.abort() : r.continue());
    await page.goto(base + '/login');
    const board = page.locator('.journey-board .journey-primary'); if (await board.isVisible()) await board.click();
    await page.locator(door === 'student' ? '[data-journey-sign-in]' : '.journey-doors .journey-door:not([data-journey-sign-in])').click();
    await expect(page.locator('#login-identifier')).toBeVisible();
    const box = await page.locator('form .auth-primary').boundingBox();
    expect(box!.y + box!.height, `${width}x${height} ${lang} ${door}: Sign in bottom within the first screen`).toBeLessThanOrEqual(height);
    // Back and Pause share one row (27 Nov gate: a stacked bar pushed the form down and scored under 90).
    const [back, pause] = await page.locator('.journey-sheet-bar > *').evaluateAll(list => list.map(e => { const r = e.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, height: r.height }; }));
    expect(Math.abs(back.top - pause.top), `${width}x${height} ${lang}: Back and Pause on one row`).toBeLessThan(4);
    expect(Math.min(back.height, pause.height), `${width} ${lang}: bar buttons keep 48px targets`).toBeGreaterThanOrEqual(48);
    await context.close();
  }
});

// 27 Nov gate: at 2560x1440 (Owner's 2K PC, 100% scale) the 460px form floated small in a wide empty panel (scored 89).
test('2K sign-in sheet scales the form up so it is not lost in the panel', async ({browser}) => {
  test.skip(test.info().project.name !== 'desktop');
  const context = await browser.newContext({ viewport: { width: 2560, height: 1440 } });
  const page = await context.newPage();
  await page.route('**/*', r => /\/(auth|rest|functions|storage)\/v1\//.test(r.request().url()) ? r.abort() : r.continue());
  await page.goto(base + '/login');
  const board = page.locator('.journey-board .journey-primary'); if (await board.isVisible()) await board.click();
  await page.locator('[data-journey-sign-in]').click();
  await expect(page.locator('#login-identifier')).toBeVisible();
  const card = await page.locator('.journey-sheet .auth-card').boundingBox();
  const primary = await page.locator('form .auth-primary').boundingBox();
  expect(card!.width, 'form width at 2K').toBeGreaterThanOrEqual(560);
  expect(primary!.height, 'Sign in height at 2K').toBeGreaterThanOrEqual(58);
  expect(primary!.y + primary!.height, 'Sign in still on the first screen').toBeLessThanOrEqual(1440);
  await context.close();
});

test('phone landing keeps both doors in one row so the island is not squeezed', async ({page}) => {
  test.skip(test.info().project.name !== 'desktop');
  for (const lang of ['th', 'en']) {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.addInitScript(l => localStorage.setItem('algorithmics.language', l), lang);
    await page.goto(base + '/login');
    await expect(page.locator('#journey-doors-lead')).toBeAttached();
    const doors = page.locator('.journey-top .journey-door');
    await expect(doors).toHaveCount(2);
    // Same row: their vertical extents overlap (the longer adult label may make its door taller).
    const [a, b] = await doors.evaluateAll(list => list.map(e => { const r = e.getBoundingClientRect(); return { top: r.top, bottom: r.bottom }; }));
    expect(Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top), `${lang}: doors share a row`).toBeGreaterThan(24);
    // The lead stays the group's accessible name but no longer takes a whole row above the doors.
    const lead = await page.locator('#journey-doors-lead').boundingBox();
    expect(lead === null || lead.height <= 1, `${lang}: lead takes no visual row`).toBe(true);
  }
});

test('dark sign-in topbar sits on the dark surface, not a grey wash over the sky', async ({page}) => {
  test.skip(test.info().project.name !== 'desktop');
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto(base + '/login');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.locator('.journey-canvas[data-stop-status="ready"]').waitFor({ timeout: 30000 }).catch(() => {});
  const bar = page.locator('.app-topbar');
  const box = (await bar.boundingBox())!;
  // Sample the rendered bar away from the brand and language controls.
  const shot = await page.screenshot({ clip: { x: box.x + box.width * .35, y: box.y + 4, width: box.width * .3, height: box.height - 8 } });
  const mean = await page.evaluate(async b64 => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d')!; x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data; let sum = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) { sum += [d[i]!, d[i + 1]!, d[i + 2]!].map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((a, v, k) => a + v * [.2126, .7152, .0722][k]!, 0); n++; }
    return sum / n;
  }, shot.toString('base64'));
  // Dark surface #20283b has relative luminance ~0.021; the grey wash measured ~0.12.
  expect(mean).toBeLessThan(.05);
});

 test('failed island retries locally and navigation survives',async({page},info)=>{
 test.skip(info.project.name!=='desktop');test.setTimeout(90000);const dir=process.env.REVIEW_DIR!;let fail=true;
 await page.route('**/*',route=>{const url=route.request().url();if(/\/(auth|rest|functions|storage)\/v1\//.test(url))return route.abort();if(fail&&/\/garden(?:-[^/]+)?\.glb$/.test(new URL(url).pathname))return route.fulfill({status:503,body:'Synthetic unavailable asset'});return route.continue();});
 await page.goto(base+'/login');await page.locator('.language-switch select').selectOption('en');await ready(page,0);
 const board=page.locator('.journey-board .journey-primary');if(await board.isVisible())await board.click();
 await page.locator('.journey-map button').nth(2).click();await expect(page.locator('.journey-canvas')).toHaveAttribute('data-stop-status','failed',{timeout:30000});
 await expect(page.getByRole('button',{name:'Try this island again'})).toBeVisible();await shot(page,info,'en','06-failure','Local garden failure','Intentionally returned503 for the garden only. Its picture and retry remain, navigation and sign-in remain usable.');
 fail=false;await page.getByRole('button',{name:'Try this island again'}).click();await ready(page,2);await shot(page,info,'en','07-retry','Retry restores the same island','Garden appears after a successful local retry; this is simulated network-failure evidence.');
 await page.locator('.journey-map button').nth(3).click();await page.waitForTimeout(60);await page.locator('.journey-map button').nth(1).click();await ready(page,1);
 await expect(page.locator('.boat-journey')).toHaveAttribute('data-station','1');writeFileSync(join(dir,'failure-check.json'),JSON.stringify({passed:true,scope,syntheticFailure:503,rapidSwitch:true},null,2));
});
