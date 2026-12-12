import { expect, it, vi } from 'vitest';
import { enterDragTutorial } from './touch.mjs';
import { inspectStage, measurePlan, requireStage, waitStage } from './stage.mjs';

it.each(['full', 'lite'])('enters the drag coach without racing auto-advance in %s', async motion => {
  const coach = { waitFor: vi.fn() };
  const cue = { waitFor: vi.fn() };
  const next = { or: () => ({ first: () => cue }), tap: vi.fn() };
  const shoot = vi.fn();
  await enterDragTutorial({ locator: () => next }, coach, shoot, motion);
  expect(shoot).toHaveBeenCalledWith('idle');
  expect(next.tap).toHaveBeenCalledTimes(motion === 'full' ? 0 : 1);
  expect(coach.waitFor).toHaveBeenCalledTimes(1);
});

it.each(['context', 'probe', 'slow', 'renderer', 'model', 'calm'])('reports %s instead of waiting on a missing tag', async fallback => {
  const waitFor = vi.fn();
  const page = { locator: () => ({ first: () => ({ waitFor }) }), evaluate: async () => ({ fallback, board: true }) };
  await expect(waitStage(page, 'full', 'idle')).rejects.toThrow('idle: expected live 3D, got ' + fallback);
  expect(waitFor).toHaveBeenCalledTimes(1);
});

it('rejects a late downgrade, empty canvas, missing terrain or overlay', async () => {
  const scene = { live: true, board: false };
  const still = { live: false, board: true, terrain: true };
  requireStage(scene, 'full', 'fix');
  requireStage(still, 'lite', 'reload');
  expect(() => requireStage({ ...still, fallback: 'probe' }, 'full', 'mission 5')).toThrow('mission 5');
  expect(() => requireStage({ live: false }, 'full', 'complete')).toThrow('geometry');
  expect(() => requireStage({ board: true }, 'lite', 'idle')).toThrow('terrain');
  expect(() => requireStage({ ...scene, board: true }, 'full', 'idle')).toThrow();
  const waitFor = vi.fn();
  const page = { locator: () => ({ first: () => ({ waitFor }) }),
    evaluate: vi.fn().mockResolvedValueOnce(scene).mockResolvedValueOnce({ fallback: 'context' }) };
  await expect(waitStage(page, 'full', 'fix')).rejects.toThrow('context');
});

it('requires real geometry, and only considers the visible still for Lite', () => {
  const canvas = { width: 374, height: 220, dataset: { tris: '0' }, getContext: () => null };
  const root = { dataset: {}, querySelector: key => key.includes('canvas') ? canvas : null };
  vi.stubGlobal('document', {
    querySelector: key => key === '.mars-stage' ? root : null,
    querySelectorAll: key => key.includes('terrain') ? [{ clientWidth: 0, naturalWidth: 870 }, { clientWidth: 374, naturalWidth: 0 }] : [],
  });
  try {
    expect(inspectStage()).toMatchObject({ live: false, terrain: false });
    canvas.dataset.tris = '7241';
    expect(inspectStage().live).toBe(true);
  } finally { vi.unstubAllGlobals(); }
});

it.each([320, 390])('rejects a plan hidden under another element at %i', width => {
  // Synthetic rectangles exercise the gate, not browser layout.
  const rect = { left: 8, right: width - 8, top: 8, bottom: 38, width: width - 16, height: 30 };
  const child = { localName: 'p', classList: ['mars-plan-title'], getBoundingClientRect: () => rect, contains: target => target === child };
  const plan = { children: [child, child], getBoundingClientRect: () => rect, clientWidth: rect.width, scrollWidth: rect.width };
  const stage = { localName: 'section', classList: ['mars-stage'], getBoundingClientRect: () => ({ top: 98 }) };
  let covered = false;
  vi.stubGlobal('document', { scrollingElement: { scrollHeight: 640 }, querySelector: key => key === '.mars-plan' ? plan : stage,
    elementFromPoint: () => covered ? stage : child });
  vi.stubGlobal('innerWidth', width);
  vi.stubGlobal('innerHeight', 640);
  vi.stubGlobal('scrollY', 0);
  vi.stubGlobal('getComputedStyle', () => ({ backgroundColor: 'rgb(201, 231, 240)', color: 'rgb(42, 26, 22)' }));
  try {
    expect(measurePlan()).toMatchObject({ width, fits: true, gap: 60 });
    expect(measurePlan().contrast).toBeGreaterThan(4.5);
    covered = true;
    expect(measurePlan().fits).toBe(false);
    expect(measurePlan().children[0].status).toBe('other-target');
  } finally { vi.unstubAllGlobals(); }
});

it('distinguishes scroll, overflow and a blocked label on desktop Lite without scrolling for the test', () => {
  const rect = (top, height, width = 112) => ({ left: 28, right: 28 + width, top: top - scrollY,
    bottom: top + height - scrollY, width, height });
  const child = { localName: 'p', classList: ['mars-plan-title'], getBoundingClientRect: () => rect(22, 18), contains: el => el === child };
  const plan = { children: [child, child], getBoundingClientRect: () => rect(16, 48), scrollWidth: 112, clientWidth: 112 };
  const stage = { getBoundingClientRect: () => rect(76, 626, 870) };
  const button = { getBoundingClientRect: () => rect(714, 52, 140) };
  const nodes = { '.mars-plan': plan, '.mars-stage': stage, '.mars-next': button, '.mars-run': button, '.mars-dock': button };
  const root = { scrollHeight: 900 };
  let target = child;
  vi.stubGlobal('document', { scrollingElement: root, querySelector: key => nodes[key],
    elementFromPoint: (_, y) => y < 0 ? null : target });
  vi.stubGlobal('innerWidth', 1440);
  vi.stubGlobal('innerHeight', 900);
  vi.stubGlobal('scrollY', 0);
  vi.stubGlobal('getComputedStyle', () => ({ backgroundColor: 'rgb(201,231,240)', color: 'rgb(42,26,22)' }));
  try {
    expect(measurePlan()).toMatchObject({ fits: true, desktopFit: true, gap: 12, next: { top: 714 }, scrollY: 0 });
    root.scrollHeight = 1079;
    expect(measurePlan().desktopFit).toBe(false);
    vi.stubGlobal('scrollY', 137);
    const offscreen = measurePlan();
    expect(offscreen).toMatchObject({ fits: false, scrollY: 137, plan: { top: -121 }, gap: 12 });
    expect(offscreen.children[0].status).toBe('outside-viewport');
    expect(scrollY).toBe(137);
    vi.stubGlobal('scrollY', 0);
    root.scrollHeight = 900;
    plan.scrollWidth++;
    expect(measurePlan()).toMatchObject({ fits: false, scrollWidth: 113, clientWidth: 112 });
    expect(measurePlan().children[0].status).toBe('own');
    plan.scrollWidth--;
    target = { localName: 'div', classList: ['mars-mission'] };
    expect(measurePlan().children[0]).toMatchObject({ status: 'other-target', hit: 'div.mars-mission' });
    expect(measurePlan().fits).toBe(false);
    target = null;
    expect(measurePlan().children[0].status).toBe('no-hit');
    target = child;
    button.getBoundingClientRect = () => rect(1011, 52);
    expect(measurePlan()).toMatchObject({ fits: true, desktopFit: false });
  } finally { vi.unstubAllGlobals(); }
});
