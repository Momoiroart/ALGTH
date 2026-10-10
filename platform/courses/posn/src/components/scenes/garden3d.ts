// The narrowed real-time 3D Moon Garden (v2 plan 10.2 item 1, lane C3): a spike behind a flag, only so the Owner can
// compare it with the sprite garden (B'). Plain three.js 0.186, loaded lazily, full mode only. Budgets (plan 5.7, recon
// A29): an orthographic toon view, no bloom, no shadow maps, no stacked transparency, device pixel ratio at most 1.5 with
// a scaler that drops it when frames run long, and rendering only when something changes (idle at most 24 fps, none while
// hidden or off screen). It reads only worldOf (the child's own rounds, their marks, planted seeds) and the Director's
// stage: never a value, the run or the answer.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { World } from '../../stage/world.ts';
import type { DirectorStage } from './beat.ts';

export interface Garden3D {
  update(world: World, stage: DirectorStage): void;
  dispose(): void;
}

const SOIL = 0xc79a6b, BED = 0xb5875a, EDGE = 0x8a6440, SEED = 0xe8c27a, LEAF = 0x7ad08f, STEM = 0x2f7d45, BUD = 0xfff4c2, SIGN = 0xffffff, ASK = 0xb45309, FOG = 0xdce4ed, LINE = 0x715348;
const DPR_CAP = 1.5;
const IDLE_FRAME_MS = 1000 / 24;

/** A three-step toon ramp (no texture file): flat bands like the 2D cast. */
function toonRamp() {
  const ramp = new THREE.DataTexture(new Uint8Array([90, 170, 255]), 3, 1, THREE.RedFormat);
  ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
  return ramp;
}

export async function mountGarden3D(canvas: HTMLCanvasElement, glbUrl: string): Promise<Garden3D> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'low-power' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  let scale = 1;
  const applyRatio = () => renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR_CAP) * scale);
  applyRatio();
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-5, 5, 3, -3, 0.1, 100);
  scene.add(new THREE.HemisphereLight(0xfff6e8, 0x8a6440, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(4, 8, 6); scene.add(sun);
  const ramp = toonRamp();
  const toon = (color: number) => new THREE.MeshToonMaterial({ color, gradientMap: ramp });
  const mats = { soil: toon(SOIL), bed: toon(BED), edge: toon(EDGE), seed: toon(SEED), leaf: toon(LEAF), stem: toon(STEM), bud: toon(BUD), sign: toon(SIGN), ask: toon(ASK), fog: toon(FOG) };
  const geo = { bed: new THREE.BoxGeometry(1, 0.18, 0.8), seed: new THREE.SphereGeometry(0.09, 10, 8), stem: new THREE.CylinderGeometry(0.025, 0.025, 0.4, 6), leaf: new THREE.SphereGeometry(0.11, 8, 6), bud: new THREE.SphereGeometry(0.07, 8, 6), post: new THREE.BoxGeometry(0.04, 0.45, 0.04), sign: new THREE.BoxGeometry(0.26, 0.2, 0.03), puff: new THREE.SphereGeometry(0.5, 12, 10) };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), mats.soil); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const field = new THREE.Group(); scene.add(field);

  // Tumtum: GPT's toon GLB (G1), one rig, in-place clips; an inverted hull in the master's line colour.
  const gltf = await new GLTFLoader().loadAsync(glbUrl);
  const tumtum = gltf.scene; tumtum.scale.setScalar(1.25); scene.add(tumtum);
  const outline = new THREE.MeshBasicMaterial({ color: LINE, side: THREE.BackSide });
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
  const play = (action: THREE.AnimationAction | null) => {
    if (!action || action === playing) return;
    playing?.stop(); action.reset().play(); playing = action;
  };

  // Rendering on demand: a frame loop runs only while a clip plays; idle breathing at most 24 fps; nothing while hidden.
  let frame = 0; let last = 0; let visible = true; let phase = 'idle'; let phaseAt = 0; let act: string | null = null;
  const intervals: number[] = [];
  const slow: number[] = [];
  const observer = new IntersectionObserver(entries => { visible = entries.some(entry => entry.isIntersecting); if (visible) wake(); }, { threshold: 0 });
  observer.observe(canvas);
  const render = () => {
    const started = performance.now();
    renderer.render(scene, camera);
    // The scaler (recon A29): frames over 20 ms in a row lower the resolution; a long run of quick ones raises it again.
    slow.push(performance.now() - started);
    if (slow.length > 12) slow.shift();
    const average = slow.reduce((sum, value) => sum + value, 0) / slow.length;
    if (slow.length === 12 && average > 20 && scale > 0.5) { scale -= 0.25; applyRatio(); slow.length = 0; }
    else if (slow.length === 12 && average < 6 && scale < 1) { scale = Math.min(1, scale + 0.25); applyRatio(); slow.length = 0; }
    canvas.dataset.scale = String(scale); canvas.dataset.tris = String(renderer.info.render.triangles);
  };
  const loop = (now: number) => {
    frame = 0;
    if (!visible || document.hidden) return;
    const since = now - phaseAt;
    if ((act === 'step' || act === 'outer') && phase === 'act' && since >= 260) play(actions.plant);
    const idle = phase === 'idle';
    if (idle && now - last < IDLE_FRAME_MS) { frame = requestAnimationFrame(loop); return; }
    if (last) { intervals.push(now - last); if (intervals.length > 30) intervals.shift(); }
    mixer.update(Math.min(0.1, (now - (last || now)) / 1000)); last = now;
    render();
    // For the spike's report (Relief's probe reads these): frames per second over the last 30 frames, render cost, scale.
    if (intervals.length) canvas.dataset.fps = String(Math.round(1000 / (intervals.reduce((sum, value) => sum + value, 0) / intervals.length)));
    canvas.dataset.renderMs = (slow.at(-1) ?? 0).toFixed(1);
    frame = requestAnimationFrame(loop);
  };
  const wake = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(loop); } };
  const onVisibility = () => { if (!document.hidden) wake(); };
  document.addEventListener('visibilitychange', onVisibility);
  const resize = () => {
    const width = canvas.clientWidth || 1, height = canvas.clientHeight || 1;
    renderer.setSize(width, height, false);
    const aspect = width / height, half = 1.7;
    camera.left = -half * aspect; camera.right = half * aspect; camera.top = half; camera.bottom = -half; camera.updateProjectionMatrix();
    wake();
  };
  const resizer = new ResizeObserver(resize); resizer.observe(canvas);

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

  return {
    update(world, stage) {
      // The field: a bed per outer value (or one furrow), a plot per committed round, the planted next seed, the fog bank.
      field.clear();
      const rounds = new Map(world.rounds.map(each => [each.row, each]));
      const beds = world.beds.length ? world.beds.map(bed => bed.rows) : [world.rounds.map(each => each.row)];
      const next = world.next ? world.nextRow : -1;
      if (next >= 0) { if (world.beds.length) beds.push([next]); else beds[beds.length - 1] = [...(beds.at(-1) ?? []), next]; }
      const shown = beds.slice(-4).map(rows => rows.slice(-6));
      let chosenAt = new THREE.Vector3(-2, 0, 0);
      shown.forEach((rows, b) => {
        const z = (b - (shown.length - 1) / 2) * 1.1;
        const bed = new THREE.Mesh(geo.bed, mats.bed); bed.scale.x = Math.max(1, rows.length) + 0.4; bed.position.set((rows.length - 1) / 2 - 1.5, 0.09, z); field.add(bed);
        rows.forEach((row, k) => {
          const x = k - 1.5;
          const round = rounds.get(row);
          // During the neutral act the chosen plot keeps its seed: growth is the verdict, shown from the react on.
          const holding = (stage.phase === 'highlight' || stage.phase === 'act') && row === world.row;
          if (round) plantAt(x, z, holding ? 'seed' : round.state === 'look' ? 'look' : round.sprout ? 'sprout' : 'seed');
          else if (row === next && world.planted.includes(next)) plantAt(x, z, 'seed');
          if (row === world.row || (world.row < 0 && row === next)) chosenAt = new THREE.Vector3(x - 0.9, 0.18, z + 0.1);
        });
        if (b === shown.length - 1) {
          const thin = world.rounds.length ? world.rounds.filter(each => each.sprout).length / world.rounds.length : 0;
          for (const [dx, s] of [[0, 1], [0.55, 0.8], [1.05, 0.65]] as const) { const puff = new THREE.Mesh(geo.puff, mats.fog); puff.scale.setScalar(s * (1 - 0.5 * thin)); puff.position.set(rows.length - 1.5 + 0.8 + dx, 0.35, z); field.add(puff); }
        }
      });
      tumtum.position.copy(chosenAt);
      // Frame the field: look at its middle from the same raised three-quarter angle, whatever its size.
      const box = new THREE.Box3().setFromObject(field).expandByObject(tumtum); const middle = box.getCenter(new THREE.Vector3());
      camera.position.set(middle.x + 3.2, middle.y + 4.6, middle.z + 5.6); camera.lookAt(middle);
      const span = Math.max(1.6, (box.max.x - box.min.x) * 0.42, (box.max.z - box.min.z) * 0.62);
      const aspect = (canvas.clientWidth || 1) / (canvas.clientHeight || 1);
      camera.top = span; camera.bottom = -span; camera.left = -span * aspect; camera.right = span * aspect; camera.updateProjectionMatrix();
      // The Director picks the clip: rest at highlight, dig then plant or one drip in the act, fits / look at react
      // (saved and pattern rest), idle breathing between beats.
      if (stage.phase !== phase) { phase = stage.phase; phaseAt = performance.now(); act = stage.act; }
      if (phase === 'highlight') { playing?.stop(); playing = null; }
      else if (phase === 'act') play(act === 'work' ? actions.drip : actions.dig);
      else if (phase === 'react') { if (stage.verdict === 'fits') play(actions.fits); else if (stage.verdict === 'look') play(actions.look); else { playing?.stop(); playing = null; } }
      else play(actions.idle);
      wake();
    },
    dispose() {
      cancelAnimationFrame(frame); observer.disconnect(); resizer.disconnect(); document.removeEventListener('visibilitychange', onVisibility);
      for (const hull of hulls) hull.removeFromParent();
      renderer.dispose(); Object.values(geo).forEach(each => each.dispose()); Object.values(mats).forEach(each => each.dispose()); outline.dispose(); ramp.dispose();
    },
  };
}
