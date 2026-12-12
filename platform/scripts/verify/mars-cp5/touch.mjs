// Exercise a trusted touch sequence via Edge on a phone viewport. No mouse fallback.
import assert from 'node:assert/strict';

// Full advances automatically (2600 ms). A slow first screenshot can outlive Next.
export async function enterDragTutorial(page, coach, shoot, motion) {
  const next = page.locator('.intro-next');
  await next.or(coach).first().waitFor();
  await shoot('idle');
  if (motion === 'lite') await next.tap();
  await coach.waitFor();
}

export async function dragForward(page, locale, shoot, motion) {
  const coach = page.locator('.intro-coach[data-feature="mars.drag-block"]');
  const toggle = page.locator('.mars-palette-toggle');
  const blocks = page.locator('.mars-blockly svg.blocklySvg > g.blocklyWorkspace > g.blocklyBlockCanvas > g.blocklyDraggable');
  await enterDragTutorial(page, coach, shoot, motion);
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
  await blocks.first().waitFor();
  const before = await blocks.count();
  assert.equal(before, 1);
  await shoot('tutorial');
  await toggle.tap();
  const src = page.locator('.mars-code .blocklyFlyout .blocklyDraggable')
    .filter({ hasText: locale === 'th' ? 'เดินหน้า 1 ช่อง' : 'drive forward 1' }).first();
  await src.waitFor();
  await page.waitForFunction(() => document.querySelector('.intro-coach-say')?.textContent.match(/Drag|ลาก/));
  await shoot('drawer');
  const from = await src.boundingBox();
  const panel = await page.locator('.mars-code-body').boundingBox();
  const x = from.x + 14, y = from.y + 14;
  const dx = Math.min(180, panel.x + panel.width - x - 32);
  const dy = Math.min(30, panel.y + panel.height - y - 16);
  assert(dx > 120 && dy >= 0 && y < page.viewportSize().height, 'no visible touch drop row');
  const cdp = await page.context().newCDPSession(page);
  const send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  try {
    await send('touchStart', [{ x, y }]);
    for (let k = 1; k <= 15; k++) await send('touchMove', [{ x: x + dx*k/15, y: y + dy*k/15 }]);
    await send('touchEnd', []);
  } finally { await cdp.detach(); }
  await coach.waitFor({ state: 'detached', timeout: 5000 });
  await page.locator('.mars-palette-toggle[aria-expanded=false]').waitFor();
  assert.equal(await blocks.count(), before + 1, 'touch did not create a workspace block');
  assert(await blocks.filter({ hasText: locale === 'th' ? 'เดินหน้า 1 ช่อง' : 'drive forward 1' }).count(), 'forward block missing');
  await shoot('touch-drop');
}
