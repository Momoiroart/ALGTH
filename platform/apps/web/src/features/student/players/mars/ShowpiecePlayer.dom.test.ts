// @vitest-environment jsdom
// Real player, intro, grading and Blockly interpreter. Stub only SVG editing and 3D rendering.
import { act, createElement, forwardRef, useImperativeHandle } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { PlayerProps } from '../../players';
import type { StageProps } from './MarsStage3D';
import { defineExhibits, starterProject, type ProjectDraft } from '@algorithmics/posn/mars-showpiece';
import { player } from './MarsPlayer';
import { intros } from '../../intro/introMemory';

const editor = vi.hoisted(() => ({ edit: (_: ProjectDraft['program']) => {}, play: vi.fn() }));
vi.mock('@algorithmics/posn/mars-workspace', () => ({
  useNarrowPalette: () => true,
  RoverWorkspace: forwardRef(function Fake(props: {
    program: ProjectDraft['program']; onEdit: typeof editor.edit; onPalette: (open: boolean) => void;
  }, ref) {
    editor.edit = props.onEdit;
    useImperativeHandle(ref, () => ({ save: () => props.program, setPalette: props.onPalette }));
    return createElement('div', { className: 'mars-blockly' });
  }),
}));
vi.mock('./MarsStage3D', () => ({ default: (props: StageProps) => {
  useImperativeHandle(props.api, () => ({ play: editor.play, reset: vi.fn() }));
  return createElement('button', { className: 'lose', onClick: () => props.onLost?.('context') }, 'Lose');
} }));
vi.mock('../../auth/AuthProvider', () => ({ useOptionalAuth: () => null }));

let host: HTMLDivElement, root: Root;
const button = (q: string) => host.querySelector<HTMLButtonElement>(q)!;
const click = async (q: string) => act(async () => { button(q).click(); });
const choose = async (story: string) => act(async () => {
  const el = host.querySelector('select')!;
  el.value = story;
  el.dispatchEvent(new Event('change', { bubbles: true }));
});
const progress = vi.fn(), record = vi.fn(), complete = vi.fn(), hint = vi.fn();
const mount = async (overrides: Partial<PlayerProps> = {}) => {
  defineExhibits(overrides.locale ?? 'en');
  const props: PlayerProps = {
    slug: 'mars-m1l5', locale: 'en', initialCode: player.find('mars-m1l5')!.starter,
    note: '', onNoteChange: vi.fn(), onPredict: vi.fn(), onHint: hint, onRun: record, onComplete: complete, onProgress: progress,
    ...overrides,
  };
  await act(async () => root.render(createElement(player.Player, props)));
};
function fix(a: string, b: string) {
  const p = JSON.parse(JSON.stringify(starterProject()));
  const [flag, first, second] = p.blocks.blocks;
  flag.next.block.fields.TIMES = 2;
  first.next.block.fields.MESSAGE = a;
  second.next.block.fields.MESSAGE = b;
  return act(async () => { editor.edit(p); });
}
async function tryBoth() {
  await click('.mars-run');
  await click('[data-spot="A"]');
  await click('[data-spot="B"]');
}
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
  vi.stubGlobal('matchMedia', () => ({ matches:false, addEventListener:vi.fn(), removeEventListener:vi.fn() }));
  vi.clearAllMocks();
  complete.mockResolvedValue({cleanRetry:false});
  document.documentElement.dataset.motion = 'calm';
  host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount()); host.remove();
  delete document.documentElement.dataset.motion;
  intros.forget('guest','mars.showpiece');
  vi.unstubAllGlobals();
});
it('overrides Zelos white dropdown text and the Lite filter reset only for Showpiece', () => {
  const style = document.createElement('style');
  style.textContent = readFileSync(join(__dirname, 'showpiece.css'), 'utf8');
  document.head.append(style);
  try {
    host.innerHTML = '<div class="mars-showpiece"><div class="mars-blockly"><svg><g class="blocklyDropdownField">' +
      '<text class="blocklyDropdownText">A</text><image/><image/></g></svg></div></div>';
    const rules = Array.from(style.sheet!.cssRules).filter((r): r is CSSStyleRule => r instanceof CSSStyleRule);
    const override = (el: Element, property: string) => rules.find(r =>
      el.matches(r.selectorText) && r.style.getPropertyPriority(property) === 'important')?.style.getPropertyValue(property);
    const text = host.querySelector('text')!;
    const [icon, arrow] = host.querySelectorAll('image');
    expect(override(text, 'fill')).toBe('rgb(0, 0, 0)');
    expect(override(arrow, 'filter')).toBe('brightness(0)');
    expect(override(icon, 'filter')).toBeUndefined();
    host.firstElementChild!.classList.remove('mars-showpiece');
    expect(override(text, 'fill')).toBeUndefined();
    expect(override(arrow, 'filter')).toBeUndefined();
  } finally { style.remove(); }
});

it.each(['th', 'en'] as const)('scopes the body-level Blockly popup to Showpiece in Full and Lite (%s)', async locale => {
  const style = document.head.appendChild(document.createElement('style'));
  const portal = document.body.appendChild(document.createElement('div'));
  try {
    // The shell loads lantern.css before the lazy Mars player. jsdom breaks ties
    // between important rules by source order, so also check priority explicitly.
    style.textContent = `
      html[data-lite] body *:not(.auth-retry) { filter: none !important; background-image: none !important; }
      .zelos-renderer.mars-${locale}-theme.blocklyDropDownDiv .blocklyMenuItemContent { color: #fff; }
      .blocklyMenuItemHighlight { background-color: rgba(0,0,0,.1); }
      .hkico-theme .blocklyMenuItemContent { color: #fff; }` + readFileSync(join(__dirname, 'showpiece.css'), 'utf8');
    await mount({ locale });
    portal.className = `blocklyDropDownDiv zelos-renderer mars-${locale}-theme`;
    portal.innerHTML = '<div class="blocklyMenuItem blocklyMenuItemSelected"><div class="blocklyMenuItemContent">' +
      '<div class="blocklyMenuItemCheckbox"></div>A</div></div>';
    const row = portal.firstElementChild!;
    const label = row.firstElementChild!, mark = label.firstElementChild!;
    const rule = Array.from(style.sheet!.cssRules).find((r): r is CSSStyleRule =>
      r instanceof CSSStyleRule && r.selectorText.startsWith('body:has(.mars-showpiece)') && mark.matches(r.selectorText));
    expect(rule?.style.getPropertyPriority('filter')).toBe('important');
    expect(rule?.style.getPropertyPriority('background-image')).toBe('important');
    for (const lite of [false, true]) {
      document.documentElement.toggleAttribute('data-lite', lite);
      expect(getComputedStyle(label).color).toBe('rgb(0, 0, 0)');
      expect(getComputedStyle(mark).filter).toBe('brightness(0)');
      expect(getComputedStyle(mark).backgroundImage).toContain('sprites.svg');
      // Both pointer movement and arrow keys highlight the active row.
      row.classList.add('blocklyMenuItemHighlight');
      expect(getComputedStyle(row).backgroundColor).toBe('rgba(0, 0, 0, 0)');
      expect(getComputedStyle(row).outline).toContain('2px solid');
      expect(getComputedStyle(label).color).toBe('rgb(0, 0, 0)');
      row.classList.remove('blocklyMenuItemHighlight');
    }
    portal.className = 'blocklyDropDownDiv zelos-renderer hkico-theme';
    expect(getComputedStyle(label).color).toBe('rgb(255, 255, 255)');
    expect(getComputedStyle(mark).filter).toBe('none');
    portal.className = `blocklyDropDownDiv zelos-renderer mars-${locale}-theme`;
    await act(async () => root.render(null));
    expect(getComputedStyle(label).color).toBe('rgb(255, 255, 255)');
  } finally { portal.remove(); style.remove(); document.documentElement.removeAttribute('data-lite'); }
});

it('shows a skippable cutscene once and never grants a check for skipping', async () => {
  await mount({locale:'th'});
  const skip = document.querySelector<HTMLButtonElement>('.intro-cutscene .intro-skip')!;
  expect(skip.textContent).toBe('ข้าม');
  await act(async () => skip.click());
  expect(intros.seen('guest','mars.showpiece')).toBe(true);
  expect(host.querySelectorAll('[data-met=true]')).toHaveLength(0);
  await act(async () => root.unmount()); root = createRoot(host);
  await mount();
  expect(document.querySelector('.intro-cutscene')).toBeNull();
});
it.each(['en','th'] as const)('entry, miss, edit, events, finish once, reset and restored replay (%s)', async locale => {
  await mount({locale});
  await act(async () => document.querySelector<HTMLButtonElement>('.intro-next')!.click());
  expect(document.querySelector('.intro-coach-say')?.textContent).toContain(locale === 'th' ? 'เลือก' : 'Choose');
  expect(button('.mars-run').disabled).toBe(true);
  expect(host.querySelector('.mars-board-basecamp img.mars-terrain')).toBeTruthy();
  await choose('power'); await click('.mars-run');
  expect(document.querySelector('.intro-coach-say')?.textContent).toContain('2');
  expect(button('[data-spot="A"]').disabled).toBe(true);
  expect(button('.show-finish').disabled).toBe(true);
  expect(record).not.toHaveBeenCalled();
  await click('.mars-btn[aria-pressed]'); expect(hint).toHaveBeenCalledOnce();
  await fix('solar','solar'); await tryBoth();
  expect(document.querySelector('.intro-coach')).toBeNull();
  expect(button('.show-finish').disabled).toBe(true);
  await fix('light','solar');
  expect(button('[data-spot="A"]').disabled).toBe(true);
  await click('.mars-run');
  expect(host.querySelector('[data-effect]')).toBeNull();
  await click('[data-spot="B"]');
  expect(host.querySelector('.show-sign')?.getAttribute('data-effect')).toBe('solar');
  expect(button('.show-finish').disabled).toBe(true);
  await click('[data-spot="A"]');
  expect(host.querySelector('.show-sign')?.getAttribute('data-effect')).toBe('light');
  expect(host.querySelectorAll('[data-met=true]')).toHaveLength(4);
  await act(async () => { button('.show-finish').click(); button('.show-finish').click(); });
  expect(complete).toHaveBeenCalledOnce(); expect(record).toHaveBeenCalledOnce();
  const evidence = complete.mock.calls[0][0];
  expect(evidence).toMatchObject({ passed:true, lessonId:'mars-m1l5', attempts:3, hintsUsed:1 });
  expect(evidence.checks.map((c: {id:string})=>c.id)).toEqual(['project-plan','start-scene','repeat-effect','item-events']);
  expect(host.querySelector('[data-celebrate]')).toBeTruthy();
  await click('.mars-btn.ghost');
  expect(host.querySelector('[data-effect]')).toBeNull();
  await tryBoth(); await click('.show-finish');
  await act(async () => root.unmount()); root = createRoot(host);
  await mount({ locale, initialCode:evidence.code, initialCompleted:true, initialAttempts:3 });
  expect(host.querySelector('select')!.value).toBe('power');
  await tryBoth(); await click('.show-finish');
  expect(complete).toHaveBeenCalledOnce(); expect(record).toHaveBeenCalledOnce();
});
it('changing the story or program invalidates both signs and the previous run', async () => {
  await mount(); await choose('rocks'); await fix('case','scan'); await tryBoth();
  expect(button('.show-finish').disabled).toBe(false);
  await choose('power');
  expect(button('.show-finish').disabled).toBe(true);
  await tryBoth();
  expect(button('.show-finish').disabled).toBe(true);
  await fix('light','solar'); await tryBoth(); await fix('case','scan');
  expect(button('.show-finish').disabled).toBe(true);
  expect(complete).not.toHaveBeenCalled();
});
it('retains the recorded run when completion needs retry', async () => {
  complete.mockRejectedValueOnce(new Error('offline'));
  await mount(); await choose('rocks'); await fix('scan','case'); await tryBoth();
  await click('.show-finish');
  expect(host.textContent).toContain('Could not save');
  expect(host.querySelector('[data-celebrate]')).toBeNull();
  await click('.show-finish');
  expect(record).toHaveBeenCalledOnce(); expect(complete).toHaveBeenCalledTimes(2);
  expect(complete.mock.calls[0][0]).toEqual(complete.mock.calls[1][0]);
});
it('uses the stage API in Full and keeps the draft on context loss', async () => {
  delete document.documentElement.dataset.motion;
  await mount(); await choose('power'); await fix('light','solar');
  await click('.mars-run');
  expect(editor.play).toHaveBeenCalledOnce();
  await click('.lose');
  expect(host.querySelector('[data-fallback=context] .mars-terrain')).not.toBeNull();
  await tryBoth(); await click('.show-finish'); expect(complete).toHaveBeenCalledOnce();
});
