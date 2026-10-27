import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { playgroundCopy } from './copy.ts';
import { LessonPlayground } from './LessonPlayground.tsx';
import { lessons } from './lessons.ts';
import { Doc, reactProps, type Node } from './test-dom.ts';
import type { RunResult, SceneState } from './types.ts';

// M3c #12, Relief's 11:41 code read: the new look's scene fold after a run, mounted for real in fake DOM nodes (test-dom.ts).
// The runner, the editor and the 3D world are stand-ins, as in adapt.test.ts; the lesson's own checks judge each run.
const fake = vi.hoisted(() => ({ result: null as unknown }));
vi.mock('./runtime/client', () => ({ runCode: () => ({ promise: Promise.resolve(fake.result), stop: () => {} }) }));
vi.mock('./components/CodeEditor', () => ({ CodeEditor: () => null }));
vi.mock('./components/World', () => ({ World: () => null }));

const t = playgroundCopy.en;
const lesson = lessons.find(item => item.id === 'find-the-platform')!;
const ran = (change: Partial<Record<keyof SceneState, object>>, extra: { ok?: boolean; changes?: RunResult['changes'] } = {}): RunResult => {
  const scene = structuredClone(lesson.initial); const ok = extra.ok ?? true;
  for (const [id, part] of Object.entries(change)) Object.assign(scene[id as keyof SceneState], part);
  return { ok, scene, changes: extra.changes ?? [], output: [], error: ok ? null : 'synthetic error', concepts: { variable: true, function: true } };
};
/** One change listed, so "Watch it build" plays and shows Skip. */
const replayed: RunResult['changes'] = [{ object: 'Platform', property: 'Transparency', value: 0, line: 1 }];

type Page = { activeElement: unknown };
let root: Root | undefined; let view: Node; let page: Page;
beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  page = { activeElement: null };
  // The new look (html[data-look=v2]), not Lite.
  vi.stubGlobal('document', Object.assign(page, { body: null, getElementById: () => null, documentElement: { getAttribute: (name: string) => (name === 'data-look' ? 'v2' : null), hasAttribute: () => false } }));
  vi.stubGlobal('window', { event: undefined, innerHeight: 800, HTMLIFrameElement: class {}, addEventListener: () => {}, removeEventListener: () => {}, confirm: () => true });
  vi.stubGlobal('requestAnimationFrame', () => 0); vi.stubGlobal('cancelAnimationFrame', () => {});
  view = new Doc().createElement('div'); root = createRoot(view as unknown as HTMLElement); fake.result = null;
});
afterEach(async () => { await act(async () => { root?.unmount(); }); root = undefined; vi.unstubAllGlobals(); });

const open = async (extra: Partial<Parameters<typeof LessonPlayground>[0]> = {}) => {
  await act(async () => { root!.render(createElement(LessonPlayground, { lesson, locale: 'en', initialCode: '-- synthetic code', ...extra })); });
};
const find = (test: (node: Node) => boolean) => view.all().find(test);
const press = async (node: Node) => { await act(async () => { await reactProps(node).onClick?.(); }); };
const button = (text: string) => find(node => node.nodeName === 'BUTTON' && node.textContent === text);
const run = async (result: RunResult) => { fake.result = result; await press(button(t.runShort)!); };
const toggle = () => find(node => node.attributes.class === 'luau-scene-toggle')!;
const fold = () => find(node => node.attributes.class === 'luau-scene-fold')!;
const tab = (name: 'explorer' | 'properties') => find(node => node.parentNode?.attributes.class === 'luau-scene-tabs' && node.textContent === t[name])!;
const treeButton = (part: string) => find(node => node.nodeName === 'BUTTON' && node.parentNode?.parentNode?.attributes.class === 'luau-tree' && node.textContent === part);
const props = () => find(node => node.attributes.class === 'luau-props');
const skip = () => find(node => node.nodeName === 'BUTTON' && node.attributes['aria-label'] === t.skipLabel);
/** The fold's state: open, which tab is pressed, and the part the Properties show. */
const foldState = () => [toggle().attributes['aria-expanded'], 'hidden' in fold().attributes, tab('explorer').attributes['aria-pressed'], tab('properties').attributes['aria-pressed']];

describe('M3c #12: a run opens the scene fold (Relief 11:41)', () => {
  it('starts folded; a run with an error opens it on Explorer, where the parts list shows', async () => {
    await open();
    expect(foldState()).toEqual(['false', true, 'true', 'false']);
    await run(ran({}, { ok: false }));
    expect(foldState()).toEqual(['true', false, 'true', 'false']);
    expect(treeButton('Platform')?.attributes['aria-pressed']).toBe('true');
  });
  it('a pass opens it on Properties, on the part the run changed, with its value before → after', async () => {
    await open();
    // The child chose Gate before the run; the run changes only Platform, so Properties turn to it.
    await press(toggle()); await press(treeButton('Gate')!); await press(toggle());
    expect(foldState()[0]).toBe('false');
    const before = String(lesson.initial.Platform.Transparency);
    expect(before).not.toBe('0');
    await run(ran({ Platform: { Transparency: 0 } }));
    expect(foldState()).toEqual(['true', false, 'false', 'true']);
    const shown = props()!;
    expect(shown.all().find(node => node.nodeName === 'H3')?.textContent).toBe(`${t.properties}: Platform`);
    const row = shown.all().find(node => node.nodeName === 'DIV' && 'data-changed' in node.attributes)!;
    expect([row.childNodes[0]!.textContent, row.childNodes[1]!.textContent]).toEqual(['Transparency', `${before} → 0`]);
  });
  it('only the first pass opens it: closed again, a later passing run leaves it closed (Relief 27 Oct 12:42)', async () => {
    await open();
    await run(ran({ Platform: { Transparency: 0 } }));
    expect(foldState()[0]).toBe('true');
    await press(toggle());
    await run(ran({ Platform: { Transparency: 0 } }));
    expect(foldState()[0]).toBe('false');
  });
  it('a run that is not yet right (no error) leaves the fold as it was', async () => {
    await open();
    await run(ran({ Platform: { Transparency: .5 } }));
    expect(foldState()[0]).toBe('false');
  });
});

describe('M3c #12: where Skip hands the focus (Relief 11:41)', () => {
  const skipWithFocus = async () => {
    const at = skip()!; at.focus(); expect(page.activeElement).toBe(at);
    await press(at);
    expect(skip()).toBeUndefined();
  };
  it('folded: to the fold’s own button', async () => {
    await open();
    await run(ran({ Platform: { Transparency: .5 } }, { changes: replayed }));
    await skipWithFocus();
    expect(page.activeElement).toBe(toggle());
  });
  it('open on Explorer for a run that errs: to the chosen part in the parts list, never a tab', async () => {
    await open();
    await run(ran({}, { ok: false }));
    await run(ran({}, { ok: false, changes: replayed }));
    await skipWithFocus();
    const focused = page.activeElement as Node;
    expect(focused).toBe(treeButton('Platform'));
    expect([focused.attributes['aria-pressed'], focused.parentNode?.parentNode?.attributes.class]).toEqual(['true', 'luau-tree']);
    expect(view.all()).toContain(focused);
  });
  it('open, for a run whose verdict turns the fold to Properties: to the fold’s button, which stays (the list goes)', async () => {
    await open();
    await run(ran({}, { ok: false }));
    await run(ran({ Platform: { Transparency: .5 } }, { changes: replayed }));
    await skipWithFocus();
    expect(page.activeElement).toBe(toggle());
    expect(view.all()).toContain(page.activeElement);
    expect(tab('properties').attributes['aria-pressed']).toBe('true');
  });
});
