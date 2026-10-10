// The narrowed real-time 3D Moon Garden (v2 plan 10.2 item 1, lane C3): a spike behind a flag, only so the Owner can
// compare it with the sprite garden (B'). Plain three.js 0.186, loaded lazily, full mode only. Budgets (plan 5.7, recon
// A29): an orthographic toon view, no bloom, no shadow maps, no stacked transparency, device pixel ratio at most 1.5 with
// a scaler that drops it when frames run long, and rendering only when something changes (a frame loop only while a clip
// plays; idle breathing on a 24 fps timer; nothing while hidden or off screen). It reads only worldOf and the Director's
// stage: never a value, the run or the answer. The child's own texts, the buttons, the explorer and Mok stay DOM, placed
// over the 3D field from the screen positions this reports (onLayout), so B and B' show the same scene (Relief 01:20).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { World } from '../../stage/world.ts';
import type { DirectorStage } from './beat.ts';

/** Where things land on the canvas, in CSS px from its top left: each drawn plot by round, each bed's stake, the cast. */
export interface GardenLayout {
  plots: Record<number, { x: number; y: number }>;
  stakes: { bed: number; x: number; y: number }[];
  tumtum: { x: number; y: number }; fog: { x: number; y: number } | null;
}
export interface Garden3D { update(world: World, stage: DirectorStage): void; dispose(): void }

const SOIL = 0xc79a6b, BED = 0xb5875a, EDGE = 0x8a6440, SEED = 0xe8c27a, LEAF = 0x7ad08f, STEM = 0x2f7d45, BUD = 0xfff4c2, SIGN = 0xffffff, ASK = 0xb45309, FOG = 0xdce4ed, LINE = 0x715348;
const DPR_CAP = 1.5;
const IDLE_FRAME_MS = 1000 / 24;
/** The drawn window, as in the sprite garden: the last 4 beds, the last 6 plots of each. */
const BEDS = 4, PLOTS = 6;
/** Plot and bed spacing in scene units: wide enough that each plot's button and tag stand clear of the next. */
const GAP_X = 1.8, GAP_Z = 1.5;
/** The plots' hit areas (44 px) plus a hair: two plots closer than this on both axes would share a click. */
const HIT_PX = 46;

/** A three-step toon ramp (no texture file): flat bands like the 2D cast. */
function toonRamp() {
  const ramp = new THREE.DataTexture(new Uint8Array([90, 170, 255]), 3, 1, THREE.RedFormat);
  ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
  return ramp;
}

/** Whether this browser can draw WebGL at all (checked before three.js is even downloaded). */
export function canWebGL(): boolean {
  try { const probe = document.createElement('canvas'); return !!(probe.getContext('webgl2') ?? probe.getContext('webgl')); } catch { return false; }
}

export async function mountGarden3D(canvas: HTMLCanvasElement, glbUrl: string, onLayout: (layout: GardenLayout) => void, onReady: () => void): Promise<Garden3D> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'low-power' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  let scale = 1;
  const applyRatio = () => renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR_CAP) * scale);
  applyRatio();
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-2, 2, 1, -1, 0.1, 100);
  scene.add(new THREE.HemisphereLight(0xfff6e8, 0x8a6440, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(4, 8, 6); scene.add(sun);
  const ramp = toonRamp();
  const toon = (color: number) => new THREE.MeshToonMaterial({ color, gradientMap: ramp });
  const mats = { soil: toon(SOIL), bed: toon(BED), edge: toon(EDGE), seed: toon(SEED), leaf: toon(LEAF), stem: toon(STEM), bud: toon(BUD), sign: toon(SIGN), ask: toon(ASK), fog: toon(FOG) };
  const geo = { bed: new THREE.BoxGeometry(1, 0.18, 0.8), seed: new THREE.SphereGeometry(0.09, 10, 8), stem: new THREE.CylinderGeometry(0.025, 0.025, 0.4, 6), leaf: new THREE.SphereGeometry(0.11, 8, 6), bud: new THREE.SphereGeometry(0.07, 8, 6), post: new THREE.BoxGeometry(0.04, 0.45, 0.04), sign: new THREE.BoxGeometry(0.26, 0.2, 0.03), puff: new THREE.SphereGeometry(0.5, 12, 10) };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), mats.soil); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const field = new THREE.Group(); scene.add(field);
  const outline = new THREE.MeshBasicMaterial({ color: LINE, side: THREE.BackSide });
  const dispose = () => {
    renderer.dispose(); Object.values(geo).forEach(each => each.dispose()); Object.values(mats).forEach(each => each.dispose()); outline.dispose(); ramp.dispose(); ground.geometry.dispose();
  };

  // Tumtum: GPT's toon GLB (G1), one rig, in-place clips; an inverted hull in the master's line colour.
  let gltf: Awaited<ReturnType<GLTFLoader['loadAsync']>>;
  try { gltf = await new GLTFLoader().loadAsync(glbUrl); } catch (error) { dispose(); throw error; }
  const tumtum = gltf.scene; scene.add(tumtum);
  outline.onBeforeCompile = shader => { shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', 'transformed += normalize(objectNormal) * 0.012;\n#include <project_vertex>'); };
  const hulls: THREE.Object3D[] = [];
  tumtum.traverse(node => {
    const mesh = node as THREE.SkinnedMesh;
    if (!mesh.isMesh) return;
    mesh.material = toon(((mesh.material as THREE.MeshStandardMaterial).color ?? new THREE.Color(0xffffff)).getHex());
    let hull: THREE.Mesh;
    if (mesh.isSkinnedMesh) { const skinned = new THREE.SkinnedMesh(mesh.geometry, outline); skinned.bind(mesh.skeleton, mesh.bindMatrix); hull = skinned; }
    else hull = new THREE.Mesh(mesh.geometry, outline);
    hulls.push(hull); mesh.parent?.add(hull); hull.position.copy(mesh.position); hull.quaternion.copy(mesh.quaternion); hull.scale.copy(mesh.scale);
  });
  const mixer = new THREE.AnimationMixer(tumtum);
  const clip = (name: string) => { const found = THREE.AnimationClip.findByName(gltf.animations, name); return found ? mixer.clipAction(found) : null; };
  const actions = { idle: clip('idle'), dig: clip('dig'), plant: clip('plant'), drip: clip('drip'), fits: clip('fits'), look: clip('look') };
  for (const [name, action] of Object.entries(actions)) if (action && name !== 'idle') { action.setLoop(THREE.LoopOnce, 1); action.clampWhenFinished = true; }
  let playing: THREE.AnimationAction | null = null;
  const play = (action: THREE.AnimationAction | null) => { if (!action || action === playing) return; playing?.stop(); action.reset().play(); playing = action; };
  const rest = () => { playing?.stop(); playing = null; };

  // Rendering on demand. A frame loop runs only while a clip plays (act or react); idle breathes on a 24 fps timer; nothing
  // runs while the canvas is hidden or off screen. The scaler (recon A29) reads real frame times: during a clip the gaps
  // between frames, and the cost of every render; slow ones lower the resolution at once (with a cool-down), quick ones
  // raise it again.
  let frame = 0; let timer: ReturnType<typeof setTimeout> | undefined; let last = 0; let visible = true; let phase = 'idle'; let phaseAt = 0; let act: string | null = null;
  let ready = false; let changedAt = 0; let renders = 0; let slowRuns = 0;
  const gaps: number[] = [];
  // Full resolution unless measured slow for a sustained window (Relief 01:52 P3): the first renders (shader compile,
  // model upload) never count; three slow renders in a row, or eight clip frames averaging over 25 ms, lower it.
  const tune = (cost: number, gap: number | null) => {
    const now = performance.now();
    if (++renders <= 10) return;
    if (gap !== null) { gaps.push(gap); if (gaps.length > 8) gaps.shift(); }
    slowRuns = cost > 20 ? slowRuns + 1 : 0;
    const slowGaps = gaps.length === 8 && gaps.reduce((sum, value) => sum + value, 0) / gaps.length > 25;
    if ((slowRuns >= 3 || slowGaps) && scale > 0.5 && now - changedAt > 1000) { scale -= 0.25; applyRatio(); changedAt = now; gaps.length = 0; slowRuns = 0; }
    else if (cost < 6 && gaps.length === 8 && gaps.every(value => value < 18) && scale < 1 && now - changedAt > 3000) { scale = Math.min(1, scale + 0.25); applyRatio(); changedAt = now; }
  };
  const render = (gap: number | null) => {
    const started = performance.now();
    renderer.render(scene, camera);
    const cost = performance.now() - started;
    tune(cost, gap);
    canvas.dataset.scale = String(scale); canvas.dataset.tris = String(renderer.info.render.triangles); canvas.dataset.renderMs = cost.toFixed(1);
    if (gap) canvas.dataset.fps = String(Math.round(1000 / gap));
    if (!ready) { ready = true; onReady(); }
  };
  const clipRunning = () => phase === 'act' || phase === 'react';
  const step = (now: number) => {
    frame = 0; timer = undefined;
    if (!visible || document.hidden) return;
    if ((act === 'step' || act === 'outer') && phase === 'act' && now - phaseAt >= 260) play(actions.plant);
    const gap = last ? now - last : null;
    mixer.update(Math.min(0.1, (gap ?? 0) / 1000)); last = now;
    render(clipRunning() ? gap : null);
    schedule();
  };
  const schedule = () => {
    if (frame || timer || !visible || document.hidden) return;
    if (clipRunning()) frame = requestAnimationFrame(step);
    else if (playing === actions.idle) timer = setTimeout(() => step(performance.now()), IDLE_FRAME_MS);
  };
  const wake = () => { if (!visible || document.hidden) return; if (frame) cancelAnimationFrame(frame); if (timer) clearTimeout(timer); frame = 0; timer = undefined; last = 0; step(performance.now()); };
  const observer = new IntersectionObserver(entries => { visible = entries.some(entry => entry.isIntersecting); if (visible) wake(); }, { threshold: 0 });
  observer.observe(canvas);
  const onVisibility = () => { if (!document.hidden) wake(); };
  document.addEventListener('visibilitychange', onVisibility);

  const plantAt = (x: number, z: number, state: 'seed' | 'sprout' | 'look') => {
    const seed = new THREE.Mesh(geo.seed, mats.seed); seed.position.set(x, 0.2, z); field.add(seed);
    if (state === 'sprout') {
      const stem = new THREE.Mesh(geo.stem, mats.stem); stem.position.set(x, 0.42, z); field.add(stem);
      for (const side of [-1, 1]) { const leaf = new THREE.Mesh(geo.leaf, mats.leaf); leaf.scale.set(1, 0.45, 0.6); leaf.position.set(x + side * 0.1, 0.48, z); field.add(leaf); }
      const bud = new THREE.Mesh(geo.bud, mats.bud); bud.position.set(x, 0.66, z); field.add(bud);
    } else if (state === 'look') {
      const post = new THREE.Mesh(geo.post, mats.edge); post.position.set(x + 0.22, 0.38, z); field.add(post);
      const sign = new THREE.Mesh(geo.sign, mats.sign); sign.position.set(x + 0.22, 0.62, z); field.add(sign);
      const mark = new THREE.Mesh(geo.bud, mats.ask); mark.scale.setScalar(0.6); mark.position.set(x + 0.22, 0.62, z + 0.03); field.add(mark);
    }
  };

  // The anchors of the last update, re-projected on every resize.
  let anchors: { plots: Map<number, THREE.Vector3>; stakes: { bed: number; at: THREE.Vector3 }[]; tumtum: THREE.Vector3; fog: THREE.Vector3 | null } = { plots: new Map(), stakes: [], tumtum: new THREE.Vector3(), fog: null };
  let plotBox = new THREE.Box3();
  // A nearly empty sheet (at most one written round) is framed as a whole garden waiting to be planted.
  let sparse = true;
  const frameCamera = () => {
    const width = canvas.clientWidth || 1, height = canvas.clientHeight || 1;
    renderer.setSize(width, height, false);
    // Frame the plots (with Tumtum beside them), from the same raised three-quarter angle, whatever the field's size.
    // The cast stays in frame (the explorer's room left of Tumtum, Tumtum, the fog bank's near half) without shrinking the plots.
    const box = plotBox.clone().expandByPoint(anchors.tumtum.clone().add(new THREE.Vector3(-0.9, 0, 0))).expandByPoint(anchors.tumtum.clone().add(new THREE.Vector3(0.4, 0.8, 0)));
    if (anchors.fog) box.expandByPoint(anchors.fog.clone().add(new THREE.Vector3(0.7, 0, 0)));
    // Never closer than a garden of two beds by six plots (Relief 02:13 P2 66): a fresh sheet is a plot waiting to be planted,
    // and the cast keeps one size on screen however few rounds are written.
    const middleZ = (plotBox.min.z + plotBox.max.z) / 2;
    const minPlots = width / height < 2.4 ? 3 : PLOTS;  // a narrow canvas frames fewer plots, so its plots stay large
    if (sparse) box.expandByPoint(new THREE.Vector3(-0.4, 0, middleZ - GAP_Z / 2 - 0.4)).expandByPoint(new THREE.Vector3((minPlots - 1) * GAP_X + 0.4, 0, middleZ + GAP_Z / 2 + 0.4));
    const middle = box.getCenter(new THREE.Vector3());
    // A front, raised view: the plots run straight across (full width, no foreshortening) and the beds stack upward, so each
    // plot gets its own clear spot on screen for its button (Relief 01:52 P2 63).
    camera.position.set(middle.x, middle.y + 6, middle.z + 3.4); camera.lookAt(middle); camera.updateMatrixWorld();
    // Fit the box's corners in the view, with a margin, keeping the canvas's aspect.
    const corners = [0, 1].flatMap(i => [0, 1].flatMap(j => [0, 1].map(k => new THREE.Vector3(i ? box.max.x : box.min.x, j ? box.max.y : box.min.y, k ? box.max.z : box.min.z))));
    const inView = corners.map(corner => corner.clone().applyMatrix4(camera.matrixWorldInverse));
    const halfW = Math.max(...inView.map(p => Math.abs(p.x))) * 1.08, halfH = Math.max(...inView.map(p => Math.abs(p.y))) * 1.14;
    const aspect = width / height; const half = Math.max(halfH, halfW / aspect, 0.55);
    camera.top = half; camera.bottom = -half; camera.left = -half * aspect; camera.right = half * aspect; camera.updateProjectionMatrix();
    const toScreen = (at: THREE.Vector3) => { const p = at.clone().project(camera); return { x: Math.round((p.x + 1) / 2 * width), y: Math.round((1 - p.y) / 2 * height) }; };
    const layout: GardenLayout = {
      plots: Object.fromEntries([...anchors.plots].map(([row, at]) => [row, toScreen(at)])),
      stakes: anchors.stakes.map(each => ({ bed: each.bed, ...toScreen(each.at) })),
      tumtum: toScreen(anchors.tumtum), fog: anchors.fog && toScreen(anchors.fog),
    };
    // Clear when no two plots' 44 px buttons would meet (Relief 01:52 P2 63): the caller then shows this layout.
    const spots = Object.values(layout.plots);
    const clear = spots.every((a, i) => spots.slice(i + 1).every(c => Math.abs(a.x - c.x) >= HIT_PX || Math.abs(a.y - c.y) >= HIT_PX));
    return { layout, clear };
  };
  let lastArgs: [World, DirectorStage] | null = null;
  const resizer = new ResizeObserver(() => { if (lastArgs) api.update(...lastArgs); }); resizer.observe(canvas);

  // The field: a bed per outer value (or one furrow), a plot per committed round, the planted next seed, the fog bank; the
  // last `fit` beds of it.
  const build = (world: World, stage: DirectorStage, fit: number) => {
      field.clear();
      sparse = world.rounds.length <= 1;
      const rounds = new Map(world.rounds.map(each => [each.row, each]));
      // The same window as the sprite garden: each bed's last 6 plots, then the next plot (its own bed when beds group).
      const next = world.next ? world.nextRow : -1;
      const beds = (world.beds.length ? world.beds.map(bed => bed.rows) : world.rounds.length ? [world.rounds.map(each => each.row)] : []).map(rows => rows.slice(-PLOTS));
      if (next >= 0) { if (world.beds.length || !beds.length) beds.push([next]); else beds[beds.length - 1] = [...beds.at(-1)!, next]; }
      const firstShown = Math.max(0, beds.length - fit);
      const shown = beds.slice(firstShown);
      const plots = new Map<number, THREE.Vector3>(); const stakes: { bed: number; at: THREE.Vector3 }[] = [];
      let tumtumAt = new THREE.Vector3(-2.25, 0.18, 0); let fog: THREE.Vector3 | null = null;
      plotBox = new THREE.Box3();
      shown.forEach((rows, b) => {
        const z = (b - (shown.length - 1) / 2) * GAP_Z;
        const bed = new THREE.Mesh(geo.bed, mats.bed); bed.scale.x = Math.max(1, rows.length) * GAP_X + 0.4; bed.position.set((rows.length - 1) * GAP_X / 2, 0.09, z); field.add(bed);
        plotBox.expandByObject(bed);
        if (world.beds.length) stakes.push({ bed: firstShown + b, at: new THREE.Vector3(-0.75, 0.25, z) });
        rows.forEach((row, k) => {
          const x = k * GAP_X;
          const round = rounds.get(row);
          // During the neutral act the chosen plot keeps its seed: growth is the verdict, shown from the react on.
          const holding = (stage.phase === 'highlight' || stage.phase === 'act') && row === world.row;
          if (round) plantAt(x, z, holding ? 'seed' : round.state === 'look' ? 'look' : round.sprout ? 'sprout' : 'seed');
          else if (row === next && world.planted.includes(next)) plantAt(x, z, 'seed');
          plots.set(row, new THREE.Vector3(x, 0.2, z));
          if (row === world.row || (!rounds.has(world.row) && row === next)) tumtumAt = new THREE.Vector3(world.beds.length ? -3.2 : -1.3, 0.18, z + 0.15);
        });
        if (b === shown.length - 1) {
          const thin = world.rounds.length ? world.rounds.filter(each => each.sprout).length / world.rounds.length : 0;
          const fogX = (rows.length - 1) * GAP_X + 1.1;
          for (const [dx, s] of [[0, 1], [0.55, 0.8], [1.05, 0.65]] as const) { const puff = new THREE.Mesh(geo.puff, mats.fog); puff.scale.setScalar(s * (1 - 0.5 * thin)); puff.position.set(fogX + dx, 0.35, z); field.add(puff); }
          fog = new THREE.Vector3(fogX, 0.75, z);
        }
      });
      // Tipped a little toward the raised camera, so Tumtum shows his face, not only his hat (Relief 02:13 P3).
      tumtum.position.copy(tumtumAt); tumtum.scale.setScalar(1.1); tumtum.rotation.x = -0.5;
      anchors = { plots, stakes, tumtum: tumtumAt, fog };
  };

  const api: Garden3D = {
    update(world, stage) {
      lastArgs = [world, stage];
      // As many of the last beds as keep every plot's button clear of the next (the sprite soil scrolls instead).
      let shown: GardenLayout | null = null;
      for (let fit = BEDS; fit >= 1; fit--) {
        build(world, stage, fit);
        const framed = frameCamera();
        shown = framed.layout;
        if (framed.clear || fit === 1) break;
      }
      if (shown) onLayout(shown);
      // The Director picks the clip: rest at highlight, dig then plant or one drip in the act, fits / look at react
      // (saved and pattern rest), idle breathing between beats.
      if (stage.phase !== phase) { phase = stage.phase; phaseAt = performance.now(); act = stage.act; }
      if (phase === 'highlight') rest();
      else if (phase === 'act') play(act === 'work' ? actions.drip : actions.dig);
      else if (phase === 'react') { if (stage.verdict === 'fits') play(actions.fits); else if (stage.verdict === 'look') play(actions.look); else rest(); }
      else play(actions.idle);
      wake();
    },
    dispose() {
      if (frame) cancelAnimationFrame(frame); if (timer) clearTimeout(timer);
      observer.disconnect(); resizer.disconnect(); document.removeEventListener('visibilitychange', onVisibility);
      for (const hull of hulls) hull.removeFromParent();
      dispose();
    },
  };
  return api;
}
