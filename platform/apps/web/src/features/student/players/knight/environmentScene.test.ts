// Load real game geometry and construct both Stage Kit modes on CPU. Stub only GPU, image decode and clock.
import { resolveObjectURL } from 'node:buffer';
import { readFileSync } from 'node:fs';
import { Box3, DirectionalLight, HemisphereLight, InstancedMesh, Mesh, MeshBasicMaterial, PointLight, MeshStandardMaterial, type Scene } from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import { startStage } from '../../stage-kit/stageScene';
import { stageBackdrop } from '../../stage-kit/StageView';
import { readBoard, startState, tap } from './rules';
import { CAMP_THEME } from './campStage';
import { OASIS_THEME, oasisPicture } from './oasisStage';
import { CAVE_THEME, cavePicture } from './caveStage';
import { COURTYARD_THEME, courtyardPicture } from './courtyardStage';
import { GUARDIAN_THEME, guardianPicture } from './guardianStage';
import { FROST_THEME, frostPicture } from './frostStage';
import { CASTLE_THEME, castlePicture } from './castleStage';
import { DRAGON_THEME, dragonPicture } from './dragonStage';
import { oasisTasks } from './tasks-oasis';
import { caveTasks } from './tasks-cave';
import { planTasks } from './tasks-plan';
import { guardianTasks } from './tasks-guardians';
import { frostTasks } from './tasks-frost';
import { castleTasks } from './tasks-castle';
import { dragonTasks } from './tasks-dragon';

let scene: Scene;
let lens: import('three').Camera;
let alpha: boolean, clearAlpha: number, shadows: { enabled?: boolean };
let idle: (dt: number) => void;
let tick: (dt: number) => boolean;
vi.mock('three', async original => ({
  ...await original<typeof import('three')>(),
  WebGLRenderer: class {
    shadowMap = {};
    constructor(options: { alpha: boolean }) { alpha = options.alpha; shadows = this.shadowMap; }
    setClearColor(_color: number, opacity: number) { clearAlpha = opacity; }
    dispose() {}
    render(value: Scene, camera: typeof lens) { scene = value; lens = camera; }
  },
}));
vi.mock('@algorithmics/stage3d', () => ({
  antialiasFor: () => false, StageQuality: class {},
  createRenderLoop: ({ draw }: { draw: () => void }) => ({
    wake: draw, idle: (step: typeof idle) => { idle = step; draw(); }, animate: (step: typeof tick) => { tick = step; }, dispose() {},
  }),
}));

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const worlds = [
  { theme: OASIS_THEME, task: oasisTasks[7], plate: 'l2-oasis', floor: -.438 },
  { theme: CAVE_THEME, task: caveTasks[7], plate: 'l3-cave', floor: -.52 },
  { theme: COURTYARD_THEME, task: planTasks[7], plate: 'l4-courtyard', floor: -.55 },
  { theme: GUARDIAN_THEME, task: guardianTasks[7], plate: 'l5-guardians', floor: -.55 },
  { theme: FROST_THEME, task: frostTasks[7], plate: 'l6-frost', floor: -.52 },
  { theme: CASTLE_THEME, task: castleTasks[7], plate: 'l7-castle', floor: -.52 },
  { theme: DRAGON_THEME, task: dragonTasks[7], plate: 'l8-dragon', floor: -.56 },
];

it('keeps the sculpted Camp independent of the seven plates', () => {
  expect(stageBackdrop(CAMP_THEME)).toBeUndefined();
});

it.each(worlds)('$plate requests only an imported URL and keeps a fallback below it', ({ theme, plate }) => {
  const file = 'ck-env-' + plate + '.webp';
  const image = stageBackdrop(theme, { ['./env/' + file]: '/static/hash-' + file });
  // The global Lite rule removes CSS images, including inline ones.
  expect(image?.props.children).toMatchObject({ type: 'img', props: { src: '/static/hash-' + file, alt: '' } });
  const fallback = stageBackdrop(theme, {})?.props;
  expect(fallback.children).toBeFalsy();
  expect(fallback.style.backgroundColor).toBeTruthy();
  expect(fallback.style.backgroundImage).toMatch(/^radial-gradient\([^)]*\)$/);
});

const modes = ['full', 'still'] as const;
it.each(worlds.flatMap(world => modes.map(mode => ({ ...world, mode }))))('$plate $mode projects shadows over the environment', async ({ theme, task, mode }) => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({
    createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, beginPath() {}, arc() {}, fill() {},
  }) }) });
  vi.stubGlobal('self', globalThis);
  vi.stubGlobal('createImageBitmap', async () => ({ width: 1, height: 1, close() {} }));
  vi.stubGlobal('ProgressEvent', class {});
  vi.stubGlobal('fetch', async (input: string | Request) => {
    const url = new URL(typeof input === 'string' ? input : input.url, 'http://localhost/');
    if (url.protocol === 'blob:') {
      const blob = resolveObjectURL(url.href)!;
      return new Response(await blob.arrayBuffer());
    }
    const file = url.pathname.split('/ck8-kit/')[1];
    const bytes = readFileSync(new URL('../../../../../public/ck8-kit/' + file, import.meta.url));
    const response = new Response(Uint8Array.from(bytes));
    return Object.defineProperty(response, 'url', { value: url.href });
  });
  const board = readBoard(task);
  const shown = startState(board);
  const args = { board, shown, clip: 'idle' as const, walked: [], run: 0, bumpBeat: 0, bumped: false };
  let picture = theme === OASIS_THEME ? oasisPicture(args)
    : theme === CAVE_THEME ? cavePicture(args)
    : theme === COURTYARD_THEME ? courtyardPicture(board, shown, 'right', 0)
    : theme === GUARDIAN_THEME ? guardianPicture(board, shown, 'right', 0)
    : theme === FROST_THEME ? frostPicture(board, shown, 'right', 0, [])
    : theme === CASTLE_THEME ? castlePicture(board, shown, 'right', 0, [])
    : dragonPicture(board, shown, 'right', 0, []);
  const canvas = { clientWidth: mode === 'full' ? 1010 : 320, clientHeight: 400, dataset: {} } as HTMLCanvasElement;
  const controller = new AbortController();
  try {
    const stage = await startStage({ canvas, theme, cols: board.width, rows: board.height, mode,
      signal: controller.signal, picture: () => picture, ready() {}, lost() {} });
    expect(stage).toBeDefined();
    if ([CAVE_THEME, OASIS_THEME, COURTYARD_THEME].includes(theme)) {
      // The 3D terrain receives real shadows in both camera modes.
      expect(alpha).toBe(false);
      expect(clearAlpha).toBe(1);
      expect(shadows.enabled).toBe(true);
      const sun = scene.children.find(node => node instanceof DirectionalLight && node.castShadow) as DirectionalLight;
      expect(sun.shadow.mapSize.x).toBe(mode === 'full' ? 1024 : 512);
      expect(scene.getObjectByName(theme === OASIS_THEME ? 'Palm shore' : theme === COURTYARD_THEME ? 'Practice court' : 'Mineral basin')?.receiveShadow).toBe(true);
      expect(scene.getObjectByName('Ceramic path')).toMatchObject({ castShadow: true, receiveShadow: true });
      expect(scene.getObjectByName('stage-shadow-ground')).toBeUndefined();
      const motes = scene.children.find(node => node instanceof InstancedMesh && node.material instanceof MeshBasicMaterial) as InstancedMesh | undefined;
      if (mode === 'full') {
        const previous = motes!.instanceMatrix.array.slice();
        idle(.05);
        expect(motes!.instanceMatrix.array).not.toEqual(previous);
      } else expect(motes).toBeUndefined();
      if (theme === OASIS_THEME || theme === COURTYARD_THEME) {
        const pitch = () => Math.asin(lens.position.y / lens.position.length()) * 180 / Math.PI;
        const clock = vi.spyOn(performance, 'now').mockReturnValue(1000);
        expect(pitch()).toBeCloseTo(17.3);
        stage!.setCameraView('birdseye');
        if (mode === 'full') {
          clock.mockReturnValue(1180);
          idle(.05);
          expect(pitch()).toBeCloseTo((17.3 + 60) / 2);
          clock.mockReturnValue(1360);
          idle(.05);
        }
        expect(pitch()).toBeCloseTo(60);
        stage!.setCameraView('story');
        if (mode === 'full') {
          // A 406 ms pause on desktop used to skip directly to Story.
          clock.mockReturnValue(1766);
          idle(.05);
          expect(pitch()).toBeCloseTo((17.3 + 60) / 2);
          clock.mockReturnValue(1800);
          idle(.034);
        }
        expect(pitch()).toBeCloseTo(17.3);
        clock.mockRestore();
      }
      scene.updateMatrixWorld(true);
    } else {
      const air = scene.getObjectByName('stage-air') as InstancedMesh | undefined;
      if (mode === 'full') {
        expect(air!.count).toBe(28);
        const previous = air!.instanceMatrix.array.slice();
        const rim = scene.children.find(node => node instanceof DirectionalLight && !node.castShadow) as DirectionalLight;
        const initial = rim.intensity;
        idle(.05);
        expect(air!.instanceMatrix.array).not.toEqual(previous);
        expect(rim.intensity).not.toBe(initial);
        canvas.dataset.tier = 'low';
        idle(.05);
        expect(air!.count).toBe(14);
        canvas.dataset.tier = 'medium';
        idle(.05);
        expect(air!.count).toBe(28);
      } else {
        for (const name of ['stage-air', 'stage-sparkles', 'stage-bloom', 'stage-bounce', 'stage-haze']) {
          expect(scene.getObjectByName(name)).toBeUndefined();
        }
      }
      expect(alpha).toBe(false);
      expect(clearAlpha).toBe(1);
      expect(shadows.enabled).toBe(true);
      const sun = scene.children.find(node => node instanceof DirectionalLight && node.castShadow) as DirectionalLight;
      expect(sun.shadow.mapSize.x).toBe(mode === 'full' ? 1024 : 512);
      expect(sun.shadow.camera.projectionMatrix.elements[0]).toBeCloseTo(1 / sun.shadow.camera.right, 5);
      const ground = scene.getObjectByName('stage-shadow-ground') as Mesh;
      expect(ground.material).toBeInstanceOf(MeshStandardMaterial);
      expect(ground.material).toMatchObject({ transparent:false, depthWrite:true, vertexColors:true });
      expect(ground.receiveShadow).toBe(true);
      expect(ground.castShadow).toBe(false);
      expect(scene.getObjectByName('Ceramic path')).toMatchObject({castShadow:true,receiveShadow:true});
      expect(Math.asin(lens.position.y/lens.position.length())*180/Math.PI).toBeCloseTo(17.3);
      const sky = scene.children.find(node => node instanceof HemisphereLight) as HemisphereLight;
      expect(sky.groundColor.getHex()).toBe(theme.look.sky.ground);
      expect(sky.intensity).toBe(theme.look.sky.intensity);
      expect(sun.position.x).toBeLessThan(0);
      expect(sun.position.z < 0).toBe(theme === OASIS_THEME || theme === CAVE_THEME);
      expect(sun.color.getHex()).toBe(theme.look.sun.color);
      // Background props are fitted with their actual mesh base at the receiver, not the walkable tile top.
      expect(theme.props).toHaveLength(0); // No detached arches, fake lanterns or ornamental obstacle piles.
      scene.updateMatrixWorld(true);
      const scenery = scene.children.filter(node => ['snow-pine', 'frost-ridge', 'castle-battlement', 'dragon-tower'].includes(node.name));
      if (theme === FROST_THEME || theme === CASTLE_THEME || theme === DRAGON_THEME) expect(scenery.length).toBeGreaterThan(0);
      for (const prop of scenery) {
        const buried = prop.name === 'castle-battlement' ? .38 : prop.name === 'snow-pine' ? .055 : prop.name === 'frost-ridge' ? .14 : 0;
        expect(new Box3().setFromObject(prop, true).min.y, prop.name).toBeCloseTo(-.21 - buried, 3);
      }
      const ungrounded: string[] = [];
      scene.traverseVisible(node => {
        if (node instanceof Mesh && !node.material.isMeshBasicMaterial && !node.material.isShaderMaterial && node !== ground &&
            (!node.castShadow || !node.receiveShadow)) ungrounded.push(node.name || node.type);
      });
      expect(ungrounded).toEqual([]);
    }
    if (theme === OASIS_THEME) {
      const ground = scene.getObjectByName('Oasis grass') as InstancedMesh;
      const path = scene.getObjectByName('Ceramic path') as InstancedMesh;
      const total = path.count;
      expect(ground.count).toBe(0);
      let planted = shown;
      for (const key of ['right', 'right', 'plant'] as const) planted = tap(board, planted, key).state;
      picture = oasisPicture({ ...args, shown: planted });
      stage!.wake();
      if (mode === 'full') for (let i = 0; i < 10; i++) tick(.05);
      expect(ground.count).toBe(4);
      expect(path.count + ground.count).toBe(total);
      expect(canvas.dataset.planted).toBe('1');
      stage!.setCameraView('birdseye');
      expect(ground.count).toBe(4);
      picture = oasisPicture({ ...args, run: 1 });
      stage!.wake();
      if (mode === 'full') tick(.05);
      expect(ground.count).toBe(0);
      expect(path.count).toBe(total);
    }
    const pole = scene.getObjectByName('FlagPole')!;
    const base = new Box3().setFromObject(pole, true);
    expect(base.min.y).toBeCloseTo(0, 4);
    const dx = board.flag.x - (board.width - 1) / 2;
    const dz = board.flag.y - (board.height - 1) / 2;
    for (const point of [base.min, base.max]) {
      expect(Math.abs(point.x - dx)).toBeLessThan(.485);
      expect(Math.abs(point.z - dz)).toBeLessThan(.485);
    }
    if (theme === CAVE_THEME) {
      const lamp = scene.children.find(node => node instanceof PointLight && node.position.y === .62) as PointLight;
      const spill = scene.children.find(node => node instanceof Mesh && node.position.y === .015 && node.material instanceof MeshBasicMaterial) as Mesh;
      const glow = spill.material as MeshBasicMaterial;
      expect(lamp.intensity).toBe(0);
      expect(glow.opacity).toBe(0);
      const draw = () => {
        stage!.wake();
        if (mode === 'full') {
          for (let i = 0; i < 30; i++) tick(.05);
        }
      };
      let state = shown;
      for (const key of ['right', 'right', 'light', 'down', 'down'] as const) state = tap(board, state, key).state;
      picture = cavePicture({ ...args, shown: state });
      draw();
      expect(canvas.dataset.crabs).toBe('1');
      expect(lamp.color.r).toBeGreaterThan(lamp.color.b);
      expect(lamp.intensity).toBeGreaterThan(5);
      // In t8 Kit and the crab stand two rows below the lamp, one column apart.
      expect(lamp.distance).toBeGreaterThan(Math.hypot(2, 1, .62));
      expect(glow.opacity).toBeGreaterThan(.3);
      expect(spill.position.y).toBeCloseTo(.015);
      picture = cavePicture({ ...args, shown: tap(board, state, 'torch').state, clip: 'torch' });
      draw();
      expect(canvas.dataset.crabs).toBe('0');
      picture = cavePicture({ ...args, run: 1 });
      draw();
      expect(canvas.dataset.crabs).toBe('1');
      expect(glow.opacity).toBe(0);
      expect(lamp.intensity).toBe(0);
    }
  } finally { controller.abort(); }
});
