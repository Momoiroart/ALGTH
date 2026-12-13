// @vitest-environment jsdom
import { act, createElement, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { m1l1Missions, marsLessons } from '@algorithmics/posn/mars';
import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Vector3, type Scene } from 'three';
import { MarsBoard } from './MarsBoard';
import { renderToStaticMarkup } from 'react-dom/server';
import { TILE } from './marsScene';

const stage = vi.hoisted(() => ({ scene: undefined as Scene | undefined, assets: new Map<number, Group>(), lose: undefined as undefined | ((why: string) => void) }));
vi.mock('three', async importOriginal => ({
  ...await importOriginal<typeof import('three')>(),
  WebGLRenderer: class {
    shadowMap = {};
    setPixelRatio() {}
    dispose() {}
    render(scene: Scene) { stage.scene = scene; }
  },
}));
vi.mock('three/addons/loaders/GLTFLoader.js', () => ({ GLTFLoader: class {
  setMeshoptDecoder() { return this; }
  async parseAsync(bytes: ArrayBuffer) { return { scene: stage.assets.get(new Uint8Array(bytes)[0]!)! }; }
} }));
vi.mock('@algorithmics/stage3d', async original => ({
  ...await original<typeof import('@algorithmics/stage3d')>(),
  createRenderLoop: ({ draw, onLost }: { draw: () => void; onLost: (why: string) => void }) => {
    stage.lose = onLost;
    return { wake: draw, idle() {}, probe() {}, dispose() { stage.lose = undefined; },
      animate(tick: (dt: number) => boolean) { tick(1); } };
  },
}));
import { lessonEvidence, openMission, readDraft } from './MarsPlayer';

beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); document.documentElement.dataset.motion = 'calm'; });
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); delete document.documentElement.dataset.motion; });

function enableMockWebGL2() {
  const gl = { texStorage2D: vi.fn() } as unknown as WebGL2RenderingContext;
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(kind => kind === 'webgl2' ? gl : null);
}

it('reads a saved draft and opens missions in order', () => {
  const draft = readDraft(JSON.stringify({ v: 2, passed: ['straight', 'nope'], at: 1, programs: {} }), m1l1Missions);
  expect(draft.passed).toEqual(['straight']);
  expect(draft.at).toBe(1);
  expect(openMission(draft, m1l1Missions, 1)).toBe(true);
  expect(openMission(draft, m1l1Missions, 2)).toBe(false);
  expect(readDraft('not json', m1l1Missions)).toMatchObject({ passed: [], at: 0 });
  expect(readDraft(JSON.stringify({ v: 1 }), m1l1Missions)).toMatchObject({ passed: [] });
});

it('lesson evidence has one check per mission and passes only when all have passed', () => {
  const all = { v: 2 as const, passed: m1l1Missions.map(m => m.id), at: 4, programs: {} };
  const some = { ...all, passed: ['straight'] };
  const full = lessonEvidence(all, m1l1Missions, 'mars-m1l1', 7, null);
  expect(full.checks.map(c => c.id)).toEqual(['straight', 'turn', 'zigzag', 'fix', 'build']);
  expect(full).toMatchObject({ passed: true, contentVersion: 'mars-m1-2026-12-v2', lessonId: 'mars-m1l1', attempts: 7 });
  expect(lessonEvidence(some, m1l1Missions, 'mars-m1l1', 1, null).passed).toBe(false);
});

it('renders the game page: program, stage (2D when calm), mission card and Run', async () => {
  const { player } = await import('./MarsPlayer');
  const host = document.createElement('div'); document.body.append(host);
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(player.Player, { slug: 'mars-m1l1', locale: 'th', initialCode: '', onProgress: vi.fn(), onRun: vi.fn(), onComplete: vi.fn() } as never)));
    expect(host.querySelector('.mars-code')).not.toBeNull();
    expect(host.querySelector('.mars-board-still .mars-still-backdrop')).not.toBeNull();
    expect(host.querySelector('.mars-mission h2')?.textContent).toContain('ภารกิจ 1 จาก 4');
    expect(host.querySelector('.mars-run')?.textContent).toContain('เริ่มโปรแกรม');
    expect(host.querySelectorAll('.mars-steps li')).toHaveLength(5);
    expect(host.querySelector('.mars-steps li:nth-child(2) button')?.hasAttribute('disabled')).toBe(true);
  } finally { await act(async () => root.unmount()); host.remove(); }
});

it.each(['mars-m1l1', 'mars-m1l3'])('mounts the usable %s board without renderer errors on initial load and remount', async slug => {
  delete document.documentElement.dataset.motion;
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const errors = vi.spyOn(console, 'error');
  const { player } = await import('./MarsPlayer');
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  try {
    for (const key of ['first', 'reload']) {
      await act(async () => root.render(createElement(player.Player, {
        key, slug, locale: 'en', initialCode: '', onProgress: vi.fn(), onRun: vi.fn(), onComplete: vi.fn(),
      } as never)));
      await act(async () => { await import('./MarsStage3D'); });
      expect(host.querySelector('.mars-stage[data-fallback=renderer] .mars-board img')).not.toBeNull();
      expect(host.querySelector('.mars-3d')).toBeNull();
      expect(host.querySelector('.mars-run:enabled')).not.toBeNull();
    }
    expect(errors).not.toHaveBeenCalled();
  } finally { await act(async () => root.unmount()); host.remove(); }
});

it('plays and resets the real 3D scene after the still fallback, even with asynchronously loaded models', async () => {
  enableMockWebGL2();
  delete document.documentElement.dataset.motion;
  const mesh = (name: string) => {
    const part = new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial()); part.name = name; return part;
  };
  const top = new Group(); top.name = 'TileTop'; top.add(mesh('Top'), mesh('Side'), mesh('Trim'));
  stage.assets.set(1, new Group().add(top, mesh('EdgeLight')));
  stage.assets.set(2, new Group().add(mesh('DockBody'), mesh('BatterySlot'), mesh('RingLight')));
  stage.assets.set(3, new Group().add(mesh('StandInRover')));
  stage.assets.set(4, new Group().add(mesh('TestDome')));
  stage.assets.set(5, new Group().add(mesh('ArtRover')));
  const ids: Record<string, number> = { 'mars-tile.glb': 1, 'mars-dock-v1.gltf': 2, 'mars-rover.glb': 3, 'mars-dome.glb': 4, 'mars-rover-a.gltf': 5 };
  const pending = new Map<number, (response: Response) => void>();
  vi.stubGlobal('fetch', vi.fn((url: string) => new Promise<Response>(resolve => pending.set(ids[url.split('/').at(-1)!]!, resolve))));
  const finish = (id: number) => pending.get(id)!(new Response(Uint8Array.of(id)));
  type Block = { type: string; next?: { block: Block } };
  const stack = ['rover_flag', ...Array<string>(4).fill('rover_forward'), 'rover_drop'].reduceRight<Block | undefined>(
    (block, type) => ({ type, ...(block ? { next: { block } } : {}) }), undefined);
  const initialCode = JSON.stringify({ v: 2, at: 0, passed: [], programs: { straight: { blocks: { languageVersion: 0, blocks: [{ ...stack, x: 24, y: 24 }] } } } });
  const { player } = await import('./MarsPlayer');
  const host = document.createElement('div'); document.body.append(host);
  const root = createRoot(host);
  const base = document.createElement('base'); base.href = 'http://mars.test/'; document.head.append(base);
  try {
    await act(async () => root.render(createElement(StrictMode, null, createElement(player.Player, {
      slug: 'mars-m1l1', locale: 'en', initialCode, onProgress: vi.fn(), onRun: vi.fn(), onComplete: vi.fn(),
    } as never))));
    await act(async () => { await import('./MarsStage3D'); });
    expect(host.querySelector('.mars-3d')).not.toBeNull();
    await act(async () => { finish(1); finish(2); finish(3); finish(4); });
    expect(host.querySelector('.mars-3d')).not.toBeNull();
    const scene = stage.scene!;
    const tiles: Mesh<BoxGeometry, MeshStandardMaterial>[][] = [];
    scene.traverse(node => {
      if (node.name !== 'TileTop') return;
      tiles.push([...node.children, node.parent!.getObjectByName('EdgeLight')] as typeof tiles[number]);
    });
    expect(tiles.map(parts => parts.length)).toEqual([4, 4, 4, 4]);
    const materials = () => tiles.map(parts => parts.map(part => part.material));
    const idle = materials();
    const slot = scene.getObjectByName('BatterySlot') as Mesh<BoxGeometry, MeshStandardMaterial>;
    const ring = scene.getObjectByName('RingLight') as typeof slot;
    const ringIdle = ring.material, slotIdle = slot.material.emissive.getHexString();
    const position = () => scene.getObjectByName('ArtRover') ?? scene.getObjectByName('StandInRover');
    const roverX = () => position()!.getWorldPosition(new Vector3()).x;
    expect(roverX()).toBe(0);
    await act(async () => host.querySelector<HTMLButtonElement>('.mars-run')!.click());
    expect(roverX()).toBe(4 * TILE);
    expect(host.querySelector('.mars-line[data-mood="right"]')).not.toBeNull();
    const lit = materials();
    for (const parts of lit) expect(parts.map(mat => mat.emissive.getHexString())).toEqual(['ffcf9a', 'ffcf9a', 'ffcf9a', '9fe3f7']);
    expect(ring.material).not.toBe(ringIdle);
    expect(slot.material.emissive.getHexString()).toBe('9fe3f7');
    await act(async () => { finish(5); });
    expect(position()!.name).toBe('ArtRover');
    expect(roverX()).toBe(4 * TILE);
    expect(materials()).toEqual(lit);
    expect(slot.material.emissive.getHexString()).toBe('9fe3f7');
    await act(async () => host.querySelector<HTMLButtonElement>('.mars-btn.ghost')!.click());
    expect(roverX()).toBe(0);
    expect(materials().flat().every((mat, i) => mat === idle.flat()[i])).toBe(true);
    expect(materials()[0]!.map(mat => mat.emissive.getHexString())).toEqual(['ffcf9a', 'ffcf9a', 'ffcf9a', '9fe3f7']);
    expect(ring.material).toBe(ringIdle);
    expect(slot.material.emissive.getHexString()).toBe(slotIdle);
  } finally { await act(async () => root.unmount()); host.remove(); base.remove(); stage.assets.clear(); stage.scene = undefined; }
});

it('runs a repeat program on the 3D stage: the lap badge shows each lap and clears on reset', async () => {
  enableMockWebGL2();
  delete document.documentElement.dataset.motion;
  const mesh = (name: string) => {
    const part = new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial()); part.name = name; return part;
  };
  const top = new Group(); top.name = 'TileTop'; top.add(mesh('Top'), mesh('Side'), mesh('Trim'));
  stage.assets.set(1, new Group().add(top, mesh('EdgeLight')));
  stage.assets.set(2, new Group().add(mesh('DockBody'), mesh('BatterySlot'), mesh('RingLight')));
  stage.assets.set(3, new Group().add(mesh('StandInRover')));
  stage.assets.set(4, new Group().add(mesh('TestDome')));
  stage.assets.set(5, new Group().add(mesh('ArtRover')));
  const ids: Record<string, number> = { 'mars-tile.glb': 1, 'mars-dock-v1.gltf': 2, 'mars-rover.glb': 3, 'mars-dome.glb': 4, 'mars-rover-a.gltf': 5 };
  const pending = new Map<number, (response: Response) => void>();
  vi.stubGlobal('fetch', vi.fn((url: string) => new Promise<Response>(resolve => pending.set(ids[url.split('/').at(-1)!]!, resolve))));
  const finish = (id: number) => pending.get(id)!(new Response(Uint8Array.of(id)));
  type Block = { type: string; fields?: Record<string, unknown>; inputs?: Record<string, unknown>; next?: { block: Block } };
  const repeat = (times: number, body: Block): Block => ({ type: 'rover_repeat', fields: { TIMES: times }, inputs: { STACK: { block: body } } });
  const stack = ['rover_flag', repeat(5, { type: 'rover_forward' }), 'rover_drop'].reduceRight<Block | undefined>(
    (block, blockOrType) => (typeof blockOrType === 'string' ? { type: blockOrType, ...(block ? { next: { block } } : {}) } : { ...blockOrType, ...(block ? { next: { block } } : {}) }), undefined);
  const initialCode = JSON.stringify({ v: 2, at: 0, passed: [], programs: { 'repeat-straight': { blocks: { languageVersion: 0, blocks: [{ ...stack, x: 24, y: 24 }] } } } });
  const { player } = await import('./MarsPlayer');
  const host = document.createElement('div'); document.body.append(host);
  const root = createRoot(host);
  const base = document.createElement('base'); base.href = 'http://mars.test/'; document.head.append(base);
  try {
    await act(async () => root.render(createElement(StrictMode, null, createElement(player.Player, {
      slug: 'mars-m1l2', locale: 'en', initialCode, onProgress: vi.fn(), onRun: vi.fn(), onComplete: vi.fn(),
    } as never))));
    await act(async () => { await import('./MarsStage3D'); });
    await act(async () => { finish(1); finish(2); finish(3); finish(4); });
    expect(host.querySelector('.mars-3d')).not.toBeNull();
    const scene = stage.scene!;
    const roverX = () => (scene.getObjectByName('ArtRover') ?? scene.getObjectByName('StandInRover'))!.getWorldPosition(new Vector3()).x;
    expect(roverX()).toBe(0);
    expect(host.querySelector('.mars-lap')?.hasAttribute('hidden')).toBe(true); // no lap badge before the first run
    await act(async () => host.querySelector<HTMLButtonElement>('.mars-run')!.click());
    expect(host.querySelector('.mars-3d[data-ready]')).not.toBeNull();
    expect(roverX()).toBe(5 * TILE);
    expect(host.querySelector('.mars-line[data-mood="right"]')).not.toBeNull();
    // The repeat block folded five moves into one: the badge says the last lap of five.
    const badge = host.querySelector('.mars-lap')!;
    expect(badge.textContent).toBe('lap 5 of 5');
    expect(badge.hasAttribute('hidden')).toBe(false);
    await act(async () => host.querySelector<HTMLButtonElement>('.mars-btn.ghost')!.click());
    expect(roverX()).toBe(0);
    expect(host.querySelector('.mars-lap')?.hasAttribute('hidden')).toBe(true); // the badge clears on reset
    await act(async () => stage.lose!('slow'));
    // Slow devices keep camera controls on a still 3D scene. A subsequent
    // context loss still falls back to the live mission's vector route.
    expect(host.querySelector('.mars-3d')).not.toBeNull();
    await act(async () => stage.lose!('context'));
    expect(host.querySelector('.mars-stage[data-fallback=context] .mars-terrain')).not.toBeNull();
  } finally { await act(async () => root.unmount()); host.remove(); base.remove(); stage.assets.clear(); stage.scene = undefined; document.documentElement.dataset.motion = 'calm'; }
});

it('shows the plan card and the ghost route dots for an M1L3 planning mission (calm 2D)', async () => {
  const { player } = await import('./MarsPlayer');
  const host = document.createElement('div'); document.body.append(host);
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(player.Player, { slug: 'mars-m1l3', locale: 'th', initialCode: '', onProgress: vi.fn(), onRun: vi.fn(), onComplete: vi.fn() } as never)));
    const plan = host.querySelector('.mars-plan');
    expect(host.querySelector('.mars-player[data-lesson="mars-m1l3"] .mars-board-basecamp')).not.toBeNull();
    expect(host.querySelector('.mars-progress > .mars-plan + .mars-steps')).not.toBeNull();
    expect(host.querySelector('.mars-stage .mars-plan')).toBeNull();
    expect(plan, 'the plan card is shown before the run').not.toBeNull();
    // Mission 1's route has 6 tiles and 1 turn: the card names both.
    expect(plan!.textContent).toContain('แผนของเธอ');
    expect(plan!.textContent).toContain('6 ช่อง');
    expect(plan!.textContent).toContain('1 จุดเลี้ยว');
    expect(host.querySelectorAll('.mars-plan-dot')).toHaveLength(6);
    expect(host.querySelector('.mars-mission h2')?.textContent).toContain('ภารกิจ 1 จาก 4');
  } finally { await act(async () => root.unmount()); host.remove(); }
});

it('shows the click-target and grades an M1L4 events mission (calm 2D)', async () => {
  const { player } = await import('./MarsPlayer');
  const host = document.createElement('div'); document.body.append(host);
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(player.Player, { slug: 'mars-m1l4', locale: 'th', initialCode: '', onProgress: vi.fn(), onRun: vi.fn(), onComplete: vi.fn() } as never)));
    const signal = host.querySelector<HTMLButtonElement>('.mars-signal');
    expect(signal, 'the beacon click-target is shown on an events mission').not.toBeNull();
    expect(signal!.textContent).toContain('กดสัญญาณ');
    expect(signal!.hasAttribute('data-sent')).toBe(false);
    // The click-target lives in its own row under the stage, never over the banner or the 3D play area.
    expect(host.querySelector('.mars-stage .mars-signal')).toBeNull();
    expect(host.querySelector('.mars-signal-row .mars-signal')).toBe(signal);
    act(() => signal!.click());
    expect(host.querySelector('.mars-signal')?.hasAttribute('data-sent')).toBe(true);
    // The 2D board draws a beacon for each event tile.
    expect(host.querySelectorAll('.mars-beacon')).toHaveLength(1);
    expect(host.querySelector('.mars-mission h2')?.textContent).toContain('ภารกิจ 1 จาก 4');
  } finally { await act(async () => root.unmount()); host.remove(); }
});

it('finds the lesson by slug with an empty draft as its starter', async () => {
  const { player } = await import('./MarsPlayer');
  expect(player.find('mars-m1l1')?.title.th).toContain('ส่งแบตเตอรี่');
  expect(JSON.parse(player.find('mars-m1l1')!.starter)).toMatchObject({ v: 2, passed: [] });
  expect(player.find('mars-m1l2')?.title.th).toContain('ลูป');
  expect(JSON.parse(player.find('mars-m1l2')!.starter)).toMatchObject({ v: 2, passed: [] });
  expect(player.find('mars-m1l3')?.title.th).toContain('วางแผนเส้นทาง');
  expect(player.find('mars-m1l4')?.title.th).toContain('เหตุการณ์');
});

it.each(['en', 'th'] as const)('keeps real stills and the correct route for all Lite maps (%s)', locale => {
  const host = document.createElement('div');
  for (const [slug, lesson] of Object.entries(marsLessons)) {
    for (const mission of lesson.missions) {
      host.innerHTML = renderToStaticMarkup(createElement(MarsBoard, { mission, locale, run: null }));
      if (slug === 'mars-m1l1' && ['straight','turn'].includes(mission.id)) {
        expect(host.querySelectorAll('img.mars-still-backdrop')).toHaveLength(2);
      } else {
        expect(host.querySelector('img.mars-terrain')?.getAttribute('src')).toContain('mars-basecamp-cover.webp');
        expect(host.querySelector('svg > rect, #mars-board-sand')).toBeNull();
        expect(host.querySelector('svg image')).not.toBeNull();
        expect(host.querySelectorAll('.mars-plan-dot')).toHaveLength(mission.route?.length ?? 0);
        expect(host.querySelectorAll('.mars-beacon')).toHaveLength(mission.map.beacons?.length ?? 0);
      }
    }
  }
});
