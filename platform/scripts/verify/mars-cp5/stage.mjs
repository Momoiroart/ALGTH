import assert from 'node:assert/strict';

// Runs inside the page. A Suspense still is not a finished stage.
export function inspectStage() {
  const root = document.querySelector('.mars-stage');
  const canvas = root?.querySelector('.mars-3d[data-ready] canvas');
  const terrain = [...document.querySelectorAll('.mars-terrain, .mars-still-backdrop')].find(img => img.clientWidth > 0);
  const gl = canvas?.getContext('webgl2');
  const debug = gl?.getExtension('WEBGL_debug_renderer_info');
  return {
    // Store only the software flag, never the device name.
    software: debug ? /swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)) : null,
    mission: document.querySelector('.mars-player')?.dataset.mission,
    fallback: root?.dataset.fallback,
    live: !!canvas && canvas.width > 0 && canvas.height > 0 && Number(canvas.dataset.tris) > 0,
    metrics: canvas ? { ...canvas.dataset } : null,
    board: !!root?.querySelector('.mars-board'),
    terrain: !!terrain?.naturalWidth,
    steps: document.querySelectorAll('.mars-steps li[data-state=done]').length,
    intro: document.querySelector('.intro-cutscene,.intro-coach')?.className,
  };
}

export function requireStage(info, motion, phase) {
  if (motion === 'full') {
    assert(!info.fallback && info.live && !info.board,
      phase + ': expected live 3D, got ' + (info.fallback ?? 'missing canvas or geometry'));
  } else {
    assert(info.board && info.terrain && !info.live, phase + ': expected a rendered Lite terrain image');
  }
}

export async function waitStage(page, motion, phase) {
  // End the wait on an explicit fallback instead of waiting for a tag that can never appear.
  await page.locator('.mars-stage[data-fallback], .mars-3d[data-ready]').first().waitFor({ timeout: 20000 });
  if (motion === 'lite') {
    await page.locator('.mars-terrain:visible, .mars-still-backdrop:visible').first().evaluate(img => img.decode());
  }
  const info = await page.evaluate(inspectStage);
  requireStage(info, motion, phase);
  if (motion === 'full') {
    await page.locator('.mars-tag[data-kind=rover][style*="translate"], .mars-stage[data-fallback]').first().waitFor();
    requireStage(await page.evaluate(inspectStage), motion, phase);
  }
  return info;
}

// A card can be in the DOM and still be covered by the mission title.
export function measurePlan() {
  const plan = document.querySelector('.mars-plan');
  // Snapshot plain numbers and hit targets in one frame, before any further clicks.
  const rect = el => {
    const { left, right, top, bottom, width, height } = el.getBoundingClientRect();
    return { left, right, top, bottom, width, height };
  };
  const box = rect(plan);
  const stage = rect(document.querySelector('.mars-stage'));
  const nextButton = document.querySelector('.mars-next');
  const next = nextButton ? rect(nextButton) : null;
  const run = rect(document.querySelector('.mars-run'));
  const dock = rect(document.querySelector('.mars-dock'));
  const pageHeight = document.scrollingElement.scrollHeight;
  const visible = r => r.width > 0 && r.height > 0 && r.left >= 0 && r.right <= innerWidth &&
    r.top >= 0 && r.bottom <= innerHeight;
  const children = [...plan.children].map(child => {
    const r = rect(child);
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const hit = document.elementFromPoint(x, y);
    const status = r.width <= 0 || r.height <= 0 ? 'empty'
      : x < 0 || x >= innerWidth || y < 0 || y >= innerHeight ? 'outside-viewport'
      : !hit ? 'no-hit' : child.contains(hit) ? 'own' : 'other-target';
    return { rect: r, x, y, status, hit: hit ? [hit.localName, ...hit.classList].join('.') : null,
      scrollWidth: child.scrollWidth, clientWidth: child.clientWidth };
  });
  const rgb = value => value.match(/[\d.]+/g).map(Number);
  const luminance = value => rgb(value).slice(0, 3).reduce((sum, channel, i) => {
    const c = channel / 255;
    return sum + [0.2126, 0.7152, 0.0722][i] * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  }, 0);
  const bg = luminance(getComputedStyle(plan).backgroundColor);
  const contrast = Math.min(...Array.from(plan.children, child => {
    const fg = luminance(getComputedStyle(child).color);
    return (Math.max(bg, fg) + 0.05) / (Math.min(bg, fg) + 0.05);
  }));
  return { width: innerWidth, height: innerHeight, scrollY, pageHeight, plan: box, stage, dock, next, run,
    children, scrollWidth: plan.scrollWidth, clientWidth: plan.clientWidth, gap: stage.top - box.bottom, contrast,
    fits: children.length === 2 && box.width > 0 && box.height > 0 && box.left >= 0 && box.right <= innerWidth &&
      plan.scrollWidth <= plan.clientWidth && children.every(child => child.status === 'own'),
    desktopFit: scrollY === 0 && pageHeight <= innerHeight && [box, stage, dock, run].every(visible) &&
      (!next || visible(next)) && stage.bottom <= dock.top };
}
