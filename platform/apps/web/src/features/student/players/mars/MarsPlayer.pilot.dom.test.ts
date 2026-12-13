// @vitest-environment jsdom
// Mars M1L1 pilot gate (patch rev 2), player side. The Blockly workspace and the intro are stand-ins so the player's own
// wiring is what is checked: the phone tutorial points at the "Blocks" toggle while the drawer is closed and at the palette
// once open; Escape from the toggle or the drawer closes it and gives focus back to the toggle; Cadet Mina is an <img>
// (Lite drops CSS background images); the lit dock in the still keeps the Rover where it was; XP is saved once and a
// reload with the saved draft does not save again.
import { readFileSync } from 'node:fs';
import { act, createElement, forwardRef, useEffect, useImperativeHandle } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const ws = vi.hoisted(() => ({ open: false, onPalette: undefined as undefined | ((open: boolean) => void), program: null as unknown }));
vi.mock('@algorithmics/posn/mars-workspace', async () => {
  const { useState: useLocalState } = await import('react');
  return {
    // Same contract as RoverWorkspace: reports "closed" on mount, opens/closes through setPalette.
    useNarrowPalette: () => { const [narrow] = useLocalState(() => globalThis.matchMedia('(max-width: 720px)').matches); return narrow; },
    RoverWorkspace: forwardRef(function Fake(props: { id?: string; onPalette?: (open: boolean) => void; onCount: (n: number) => void }, ref) {
      ws.onPalette = props.onPalette;
      useImperativeHandle(ref, () => ({
        save: () => ws.program,
        setPalette: (open: boolean) => { if (!globalThis.matchMedia('(max-width: 720px)').matches) return; ws.open = open; props.onPalette?.(open); },
      }), [props]);
      useEffect(() => { props.onPalette?.(false); props.onCount(1); }, []); // eslint-disable-line react-hooks/exhaustive-deps
      return createElement('div', { id: props.id, className: 'mars-blockly' },
        createElement('div', { className: 'blocklyFlyout', tabIndex: -1 }, createElement('button', { className: 'fake-block' }, 'drive forward 1')));
    }),
  };
});
vi.mock('../../intro/FeatureIntro', () => ({
  useIntroLearner: () => 'guest',
  FeatureIntro: (p: { featureId: string; tutorial: { target: string; say: { en: string; th: string } } }) =>
    createElement('aside', { className: 'fake-intro', 'data-feature': p.featureId, 'data-target': p.tutorial.target }, p.tutorial.say.en, '|', p.tutorial.say.th),
}));
vi.mock('../../intro/introMemory', () => ({ intros: { seen: () => false } }));
vi.mock('./MarsStage3D', () => ({ default: () => null }));
vi.mock('./art/cadet.svg', () => ({ default: '/art/cadet.svg' }));
vi.mock('./art/rover-hero.webp', () => ({ default: '/art/rover-hero.webp' }));
vi.mock('./art/rover-still.webp', () => ({ default: '/art/rover-still.webp' }));
import { player } from './MarsPlayer';
import { marsCopy } from './copy';
import { join } from 'node:path';

// The player's own stylesheet, read from disk (same way as the other *.dom.test.ts files in apps/web).
const marsCss = () => readFileSync(join(__dirname, 'mars.css'), 'utf8');

type Block = { type: string; x?: number; y?: number; next?: { block: Block } };
const stack = (types: string[]): Block => types.reduceRight<Block | undefined>((next, type) => ({ type, ...(next ? { next: { block: next } } : {}) }), undefined)!;
const program = (types: string[]) => ({ blocks: { languageVersion: 0, blocks: [{ ...stack(types), x: 24, y: 24 }] } });
const answers: Record<string, string[]> = {
  straight: ['rover_flag', 'rover_forward', 'rover_forward', 'rover_forward', 'rover_forward', 'rover_drop'],
  turn: ['rover_flag', 'rover_forward', 'rover_forward', 'rover_forward', 'rover_left', 'rover_forward', 'rover_forward', 'rover_drop'],
  zigzag: ['rover_flag', 'rover_forward', 'rover_left', 'rover_forward', 'rover_right', 'rover_forward', 'rover_left', 'rover_forward', 'rover_right', 'rover_forward', 'rover_drop'],
  fix: ['rover_flag', 'rover_forward', 'rover_forward', 'rover_left', 'rover_forward', 'rover_forward', 'rover_drop'],
  build: ['rover_flag', 'rover_forward', 'rover_forward', 'rover_left', 'rover_forward', 'rover_forward', 'rover_right', 'rover_forward', 'rover_forward', 'rover_drop'],
};

let phone = true;
let host: HTMLDivElement; let root: Root;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  phone = true; ws.open = false; ws.program = null;
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(max-width: 720px)' && phone, addEventListener() {}, removeEventListener() {} }));
  document.documentElement.dataset.motion = 'calm';
  host = document.body.appendChild(document.createElement('div')); root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); document.body.innerHTML = ''; delete document.documentElement.dataset.motion; vi.unstubAllGlobals(); });

const render = (props: Record<string, unknown>) => act(async () => root.render(createElement(player.Player, {
  slug: 'mars-m1l1', locale: 'th', initialCode: '', onProgress: vi.fn(), onRun: vi.fn(), onComplete: vi.fn(), ...props,
} as never)));
const toggle = () => host.querySelector<HTMLButtonElement>('.mars-palette-toggle')!;
const intro = () => host.querySelector<HTMLElement>('.fake-intro')!;
const press = (el: Element, key: string) => act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); });

it('phone tutorial: closed drawer points at the "Blocks" toggle with the open line; open drawer points at the palette with the drag line', async () => {
  await render({});
  expect(toggle().getAttribute('aria-expanded')).toBe('false');
  expect(toggle().getAttribute('aria-controls')).toBe('mars-blocks-straight');
  expect(host.querySelector('#mars-blocks-straight')).not.toBeNull();
  expect(toggle().textContent).toBe('บล็อก');
  expect(intro().dataset.feature).toBe('mars.drag-block');
  expect(intro().dataset.target).toBe('.mars-code .mars-palette-toggle');
  expect(intro().textContent).toBe('Tap "Blocks" to open the blocks first.|แตะปุ่ม “บล็อก” เพื่อเปิดแถบบล็อกก่อน');
  await act(async () => toggle().click());
  expect(toggle().getAttribute('aria-expanded')).toBe('true');
  expect(intro().dataset.target).toBe('.mars-code .blocklyFlyout');
  expect(intro().textContent).toBe('Drag "drive forward 1" under "when clicked".|ลาก “เดินหน้า 1 ช่อง” มาต่อใต้ “เมื่อคลิก”');
  expect(host.querySelector('.mars-palette-close')?.getAttribute('aria-label')).toBe('ปิดแถบบล็อก');
});

it('desktop tutorial: points at the palette with the original line (no toggle step)', async () => {
  phone = false;
  await render({ locale: 'en' });
  expect(intro().dataset.target).toBe('.mars-code .blocklyFlyout');
  expect(intro().textContent).toContain('Drag "drive forward 1" under "when clicked".');
});

it('Escape closes the drawer and returns focus to the toggle, from the toggle, the X and a block in the drawer', async () => {
  await render({ locale: 'en' });
  for (const from of [() => toggle(), () => host.querySelector('.mars-palette-close')!, () => host.querySelector('.fake-block')!]) {
    await act(async () => toggle().click());
    expect(ws.open).toBe(true);
    const el = from() as HTMLElement; el.focus();
    await press(el, 'Escape');
    expect(ws.open).toBe(false);
    expect(toggle().getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(toggle());
  }
  expect(host.querySelector('.mars-palette-close')).toBeNull();
});

it('a drop or canvas tap (the workspace reporting "closed") does not move focus', async () => {
  await render({ locale: 'en' });
  await act(async () => toggle().click());
  const block = host.querySelector<HTMLElement>('.fake-block')!; block.focus();
  await act(async () => ws.onPalette!(false));
  expect(toggle().getAttribute('aria-expanded')).toBe('false');
  expect(document.activeElement).toBe(block);
});

it('Escape with the drawer closed is left alone (the intro and Blockly keep their own Escape)', async () => {
  await render({ locale: 'en' });
  const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
  await act(async () => { toggle().dispatchEvent(event); });
  expect(event.defaultPrevented).toBe(false);
});

it('Cadet Mina is an <img> (shows in Lite), and the CSS no longer uses a background image for her', async () => {
  await render({});
  const img = host.querySelector<HTMLImageElement>('.mars-cadet img');
  expect(img?.getAttribute('src')).toBe('/art/cadet.svg');
  expect(img?.getAttribute('alt')).toBe('');
  const css = marsCss();
  expect(css).not.toMatch(/\.mars-cadet\s*\{[^}]*url\(/);
  expect(css).toMatch(/\.mars-cadet img\s*\{[^}]*width: 100%/);
});

it('lit dock in the still: ring on ::before, anchor keeps 5% and the Rover image keeps its size and offset', async () => {
  const css = marsCss();
  const rule = (selector: string) => css.match(new RegExp(`${selector.replace(/[.[\]]/g, '\\$&')}\\s*\\{([^}]*)\\}`))?.[1] ?? '';
  expect(rule('.mars-still-point')).toContain('width: 5%');
  expect(rule('.mars-still-point[data-lit]')).toBe('');
  expect(rule('.mars-still-point[data-lit]::before')).toMatch(/position: absolute; inset: -20%/);
  expect(rule('.mars-still-point[data-lit]::before')).not.toMatch(/shadow|url\(/);
  expect(rule('.mars-still-point img')).toBe(' position: absolute; width: 145%; left: -22%; bottom: 5%; ');
  // Mission 1 passes: the dock (4,0) lights in both still sizes, the Rover sits on it, no other tile lights.
  ws.program = program(answers.straight!);
  await render({ locale: 'en', initialCode: JSON.stringify({ v: 2, at: 0, passed: [], programs: {} }) });
  await act(async () => host.querySelector<HTMLButtonElement>('.mars-run')!.click());
  const lit = [...host.querySelectorAll<HTMLElement>('.mars-still-point[data-lit]')];
  expect(lit).toHaveLength(2);
  for (const point of lit) expect(point.querySelector('img')?.getAttribute('src')).toBe('/art/rover-still.webp');
  expect(host.querySelector('.mars-line')?.textContent).toBe('The base lights up! Mission done.');
  // QA 6eeb35c3 (Lite 390 end 85): the still carries the 3D stage's tags and status line so the end reads at a glance.
  for (const point of lit) expect(point.querySelector('.mars-still-tag[data-kind=rover]')?.textContent).toBe('Rover');
  // Rev 6 (frame check 22e69c17): the dock keeps its tag with the Rover parked on it, as the 3D stage does.
  for (const point of lit) expect(point.querySelector('.mars-still-tag[data-kind=dock]')?.textContent).toBe('Charging dock');
  expect(host.querySelector('.mars-board-still ~ .mars-where')?.textContent).toBe('Rover at the dock');
  // ...and on phones the status line sits inside the stage under the still (3D: 108px box + 6px), not below the stage.
  expect(css).toMatch(/\.mars-stage > \.mars-board-still \+ \.mars-where \{ top: calc\(100% - 102px\); \}/);
});

it('Lite still before the run: dock and Rover tags on their tiles, status "tile 1 of n"', async () => {
  await render({ locale: 'th' });
  const phone = host.querySelector('.mars-still-phone')!;
  expect(phone.querySelector('.mars-still-tag[data-kind=dock]')?.textContent).toBe('แท่นชาร์จ');
  expect(phone.querySelector('.mars-still-tag[data-kind=rover]')?.textContent).toBe('Rover');
  expect(host.querySelector('.mars-where')?.textContent).toBe('Rover อยู่ที่ช่อง 1 จาก 5');
  const css = marsCss();
  const phoneCss = css.slice(css.indexOf('@media (max-width: 720px) {\n  .mars-still-wide'));
  expect(phoneCss).toMatch(/\.mars-board-still \.mars-still-phone \{[^}]*width: max\(100cqw/);
});

it('XP once: the last mission saves once; a reload with the saved draft opens done and never saves again', async () => {
  // Typed like the player's onRun/onComplete props (one evidence argument), so mock.calls[0][0] type-checks.
  const onRun = vi.fn(async (_evidence: unknown) => {}), onComplete = vi.fn(async (_evidence: unknown) => ({}));
  let saved = '';
  const onProgress = vi.fn(({ code }: { code: string }) => { saved = code; });
  const before = { v: 2, at: 4, passed: ['straight', 'turn', 'zigzag', 'fix'], programs: {} };
  ws.program = program(answers.build!);
  await render({ locale: 'en', initialCode: JSON.stringify(before), onRun, onComplete, onProgress });
  await act(async () => host.querySelector<HTMLButtonElement>('.mars-run')!.click());
  expect(onRun).toHaveBeenCalledTimes(1);
  expect(onComplete).toHaveBeenCalledTimes(1);
  expect(onComplete.mock.calls[0]![0]).toMatchObject({ passed: true, lessonId: 'mars-m1l1', checks: [{ passed: true }, { passed: true }, { passed: true }, { passed: true }, { passed: true }] });
  expect(host.querySelector('.mars-saved')?.textContent).toBe('Lesson complete. XP saved.');
  await act(async () => host.querySelector<HTMLButtonElement>('.mars-run')!.click());
  expect(onComplete).toHaveBeenCalledTimes(1);
  // Reload: a new mount from the saved draft, already completed on the server.
  await act(async () => root.unmount()); root = createRoot(host);
  const reRun = vi.fn(async (_evidence: unknown) => {}), reComplete = vi.fn(async (_evidence: unknown) => ({}));
  await render({ locale: 'en', initialCode: saved, initialCompleted: true, onRun: reRun, onComplete: reComplete });
  expect(host.querySelectorAll('.mars-steps li[data-state=done]')).toHaveLength(5);
  expect(host.querySelector('.mars-saved')?.textContent).toBe('Lesson complete. XP saved.');
  await act(async () => host.querySelector<HTMLButtonElement>('.mars-run')!.click());
  expect(reComplete).not.toHaveBeenCalled();
});

it('phone header wraps: title + "Blocks" + a 12-block count need ~394-416px but the panel is 302-372px (FigCraft, rev 3)', () => {
  const css = marsCss();
  const phone = css.slice(css.indexOf('@media (max-width: 720px) {\n'));
  expect(phone).toMatch(/\.mars-code header \{[^}]*flex-wrap: wrap/);
  expect(css.slice(0, css.indexOf('@media (max-width: 720px) {\n'))).not.toMatch(/\.mars-code header \{[^}]*flex-wrap/);
});

it('mission count is the lesson file\'s: 4 graded "of 4" missions plus Build your own (5 steps)', async () => {
  await render({ locale: 'en' });
  expect(host.querySelectorAll('.mars-steps li')).toHaveLength(5);
  expect(host.querySelector('.mars-mission h2')?.textContent).toBe('Mission 1 of 4 · Straight road');
});

it('uses the singular only for one turn', () => {
  expect(marsCopy.en.planSteps(6, 1)).toBe('6 tiles · 1 turn');
  expect(marsCopy.en.planSteps(6, 0)).toBe('6 tiles · 0 turns');
  expect(marsCopy.en.planSteps(6, 2)).toBe('6 tiles · 2 turns');
  expect(marsCopy.th.planSteps(6, 1)).toBe('6 ช่อง · 1 จุดเลี้ยว');
});

// jsdom does not evaluate viewport queries. Inline the matching rules and check
// the actual DOM's declared sizes, leaving device geometry to independent QA.
it.each([320, 390])('keeps all five steps and phone controls at least 48px at %i', async width => {
  const style = document.createElement('style');
  style.textContent = marsCss();
  document.head.append(style);
  try {
    style.textContent = Array.from(style.sheet!.cssRules, rule => {
      if (!(rule instanceof CSSMediaRule)) return rule.cssText;
      const max = /max-width:\s*(\d+)px/.exec(rule.conditionText);
      return max && width <= Number(max[1]) ? Array.from(rule.cssRules, item => item.cssText).join('\n') : '';
    }).join('\n');
    const px = (s: string) => parseFloat(s) || 0;
    const target = (el: Element) => {
      const css = getComputedStyle(el);
      const w = Math.max(px(css.width), px(css.minWidth));
      expect(w).toBeGreaterThanOrEqual(48);
      expect(Math.max(px(css.height), px(css.minHeight))).toBeGreaterThanOrEqual(48);
      return w;
    };
    for (const slug of ['mars-m1l1', 'mars-m1l2', 'mars-m1l3', 'mars-m1l4']) {
      await render({ slug, key: slug });
      const steps = [...host.querySelectorAll('.mars-steps button')];
      expect(steps).toHaveLength(5);
      const gap = px(getComputedStyle(host.querySelector('.mars-steps')!).gap);
      expect(steps.map(target).reduce((sum, n) => sum + n, 4 * gap)).toBeLessThanOrEqual(width - 16);
      expect(host.querySelectorAll('.mars-btn.ghost')).toHaveLength(2);
      host.querySelectorAll('.mars-btn.ghost').forEach(target);
      target(toggle());
      await act(async () => toggle().click());
      target(host.querySelector('.mars-palette-close')!);
    }
  } finally { style.remove(); }
});
