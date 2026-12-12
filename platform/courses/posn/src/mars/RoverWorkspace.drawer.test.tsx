// @vitest-environment jsdom
// Mars M1L1 pilot gate (patch rev 2): the phone palette drawer logic in RoverWorkspace, against a small Blockly stand-in
// (jsdom cannot lay out a real Blockly SVG). Closed on load, opens on demand, a drop closes it without moving focus, and a
// rotation across 720px keeps the learner's blocks. Desktop keeps the always-open palette.
import { act, createElement, createRef } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

type Block = { type: string; x?: number; y?: number; next?: { block: Block } };
const fake = vi.hoisted(() => {
  class Flyout {
    autoClose = false; visible = true; shown = 0;
    isVisible() { return this.visible; }
    setVisible(visible: boolean) { this.visible = visible; }
    setAutoClose(value: boolean) { this.autoClose = value; }
    hide() { if (this.isVisible()) this.setVisible(false); }
    show() { this.shown++; this.setVisible(true); }
  }
  class Workspace {
    blocks: unknown[] = []; listeners: ((event: { type: string; isUiEvent: boolean }) => void)[] = []; flyout = new Flyout(); disposed = false;
    constructor(public options: Record<string, unknown>) {}
    getFlyout() { return this.flyout; }
    addChangeListener(run: Workspace['listeners'][number]) { this.listeners.push(run); }
    dispose() { this.disposed = true; }
    /** A block dragged from the palette lands on the program (Blockly fires BLOCK_CREATE, then the drag-out auto-hide). */
    drop(block: unknown) { this.blocks.push(block); for (const run of this.listeners) run({ type: 'create', isUiEvent: false }); }
  }
  const made: Workspace[] = [];
  const events = { off: 0 };
  return { Flyout, Workspace, made, events };
});
vi.mock('blockly/core', () => ({
  setLocale() {}, svgResize() {},
  Theme: { defineTheme: (name: string) => ({ name }) }, Themes: { Zelos: {} },
  Events: { BLOCK_CREATE: 'create', BLOCK_DELETE: 'delete', BLOCK_MOVE: 'move', BLOCK_CHANGE: 'change',
    disable() { fake.events.off++; }, enable() { fake.events.off--; } },
  inject: (_host: Element, options: Record<string, unknown>) => { const ws = new fake.Workspace(options); fake.made.push(ws); return ws; },
  serialization: { workspaces: {
    // Like Blockly: loading queues a BLOCK_CREATE per block unless events are disabled, and the queue fires on a timer,
    // so a listener added right after load() still receives them.
    load: (state: { blocks: { blocks: unknown[] } }, ws: InstanceType<typeof fake.Workspace>) => {
      ws.blocks = [...state.blocks.blocks];
      if (!fake.events.off) {
        const n = ws.blocks.length;
        setTimeout(() => { for (let i = 0; i < n; i++) for (const run of ws.listeners) run({ type: 'create', isUiEvent: false }); }, 0);
      }
    },
    save: (ws: InstanceType<typeof fake.Workspace>) => ({ blocks: { languageVersion: 0, blocks: [...ws.blocks] } }),
  } },
}));
vi.mock('blockly/msg/th', () => ({}));
vi.mock('blockly/msg/en', () => ({}));
vi.mock('../blocks/rover.ts', () => ({
  defineRoverBlocks() {}, flagStacks: (p: { blocks: { blocks: unknown[] } }) => ({ blocks: p.blocks.blocks.length }),
  // CP5 (M1L2-L4) builds starters through starterBlocks; 0ded0367 does not import it. One block per starter entry here.
  starterBlocks: (types: readonly string[]) => ({ blocks: { languageVersion: 0, blocks: types.map((type, i) => ({ type, x: 24, y: 24 + i * 40 })) } }),
}));
vi.mock('../blocks/BlockView.tsx', () => ({ BLOCKLY_MEDIA: '/blockly-media/' }));
import { RoverWorkspace, type RoverWorkspaceHandle } from './RoverWorkspace.tsx';

let phone = true;
const listeners = new Set<() => void>();
let host: HTMLDivElement; let root: Root;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  phone = true; listeners.clear(); fake.made.length = 0;
  vi.stubGlobal('matchMedia', (query: string) => ({
    get matches() { return query === '(max-width: 720px)' && phone; },
    addEventListener: (_: string, run: () => void) => listeners.add(run), removeEventListener: (_: string, run: () => void) => listeners.delete(run),
  }));
  host = document.body.appendChild(document.createElement('div')); root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); document.body.innerHTML = ''; vi.unstubAllGlobals(); });

const live = () => fake.made.at(-1)!;
it('the project registers its own palette, reports edits once and keeps loading silent', async () => {
  const configureProject = vi.fn(), onEdit = vi.fn();
  await act(async () => root.render(createElement(RoverWorkspace, {
    locale: 'en', palette: ['rover_flag', 'rover_exhibit', 'rover_say'], starter: ['rover_flag'],
    configureProject, onEdit, program: null,
  })));
  expect(configureProject).toHaveBeenCalledWith('en');
  expect(onEdit).not.toHaveBeenCalled();
  live().drop({ type: 'rover_exhibit' });
  expect(onEdit).toHaveBeenCalledOnce();
  expect(onEdit.mock.calls[0][0].blocks.blocks).toHaveLength(2);
  expect(live().options.zoom).toMatchObject({ startScale: 1 });
});
const rotate = async (toPhone: boolean) => { phone = toPhone; await act(async () => listeners.forEach(run => run())); };
async function mount() {
  const ref = createRef<RoverWorkspaceHandle>(); const onPalette = vi.fn(); const onCount = vi.fn(); const onDrag = vi.fn();
  await act(async () => root.render(createElement(RoverWorkspace, {
    ref, id: 'mars-blocks-straight', locale: 'th', palette: ['rover_flag', 'rover_forward', 'rover_drop'], starter: ['rover_flag'],
    program: null, onCount, onDrag, onPalette,
  })));
  return { ref, onPalette, onCount, onDrag };
}

it('phone: the drawer is closed on load, the parent hears "closed", no sideways scrollbar, the id is for aria-controls', async () => {
  const { onPalette } = await mount();
  expect(live().flyout.autoClose).toBe(true);
  expect(live().flyout.isVisible()).toBe(false);
  expect(onPalette.mock.calls).toEqual([[false]]);
  expect(live().options.move).toMatchObject({ scrollbars: { horizontal: false, vertical: true } });
  expect(host.querySelector('#mars-blocks-straight.mars-blockly')).not.toBeNull();
  expect((live().blocks[0] as Block).type).toBe('rover_flag');
});

it('loading the starter or saved program is not a drag (the first-time drag tutorial still shows)', async () => {
  const { onDrag } = await mount();
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 10)); });
  expect(fake.events.off).toBe(0);
  expect(onDrag).not.toHaveBeenCalled();
  await act(async () => live().drop({ type: 'rover_forward' }));
  expect(onDrag).toHaveBeenCalledTimes(1);
});

it('phone: setPalette opens and closes the drawer and reports each change once', async () => {
  const { ref, onPalette } = await mount();
  await act(async () => ref.current!.setPalette(true));
  expect(live().flyout.isVisible()).toBe(true);
  await act(async () => ref.current!.setPalette(false));
  expect(live().flyout.isVisible()).toBe(false);
  expect(onPalette.mock.calls).toEqual([[false], [true], [false]]);
});

it('phone: Blockly hiding the drawer by itself (a canvas tap) is reported too', async () => {
  const { ref, onPalette } = await mount();
  await act(async () => ref.current!.setPalette(true));
  await act(async () => live().flyout.hide());
  expect(onPalette).toHaveBeenLastCalledWith(false);
});

it('phone: a drop closes the drawer, counts the block, marks the drag and leaves focus where it was', async () => {
  const { ref, onPalette, onCount, onDrag } = await mount();
  const here = document.body.appendChild(document.createElement('button')); here.focus();
  await act(async () => ref.current!.setPalette(true));
  await act(async () => live().drop({ type: 'rover_forward', x: 40, y: 120 }));
  expect(live().flyout.isVisible()).toBe(false);
  expect(onPalette).toHaveBeenLastCalledWith(false);
  expect(onDrag).toHaveBeenCalledTimes(1);
  expect(onCount).toHaveBeenLastCalledWith(2);
  expect(document.activeElement).toBe(here);
});

it('rotation across 720px rebuilds the other layout, keeps unsaved blocks both ways, and the phone drawer comes back closed', async () => {
  const { ref, onPalette } = await mount();
  await act(async () => live().drop({ type: 'rover_drop', x: 40, y: 160 }));
  await rotate(false);
  expect(fake.made).toHaveLength(2);
  expect(fake.made[0]!.disposed).toBe(true);
  expect(live().blocks).toHaveLength(2);
  expect(live().flyout.autoClose).toBe(false);
  expect(live().flyout.isVisible()).toBe(true);
  await act(async () => ref.current!.setPalette(false));
  expect(live().flyout.isVisible()).toBe(true);
  await rotate(true);
  expect(fake.made).toHaveLength(3);
  expect(live().blocks).toHaveLength(2);
  expect(live().flyout.isVisible()).toBe(false);
  expect(onPalette).toHaveBeenLastCalledWith(false);
});

it('desktop (>720px): always-open palette with both scrollbars, setPalette does nothing, scale as before', async () => {
  phone = false;
  const { ref, onPalette } = await mount();
  expect(live().flyout.isVisible()).toBe(true);
  expect(live().options.move).toMatchObject({ scrollbars: true });
  expect(live().options.zoom).toMatchObject({ startScale: .92 });
  await act(async () => ref.current!.setPalette(false));
  expect(live().flyout.isVisible()).toBe(true);
  expect(onPalette).not.toHaveBeenCalledWith(true);
});
