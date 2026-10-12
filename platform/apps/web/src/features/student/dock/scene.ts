import * as THREE from 'three';
import { antialiasFor, createRenderLoop, type RenderLoop, type Tier } from '@algorithmics/stage3d';
import { loadModels, outlineCharacter, type ModelName } from '../../auth/journey/models';
import { fitHeight } from '../../auth/journey/stationLife';
import { lifePose } from './life';

type Friend = 'wun' | 'tumtum' | 'tao';
export type DockScene = { setPaused: (paused: boolean) => void; point: (x: number, y: number) => void; dispose: () => void };
/** Decorative dock, no learning state. Shared stage owns tiers, visibility, size and disposal. */
export function mountDock(host: HTMLElement, friend: Friend, ready: () => void, failed: () => void): DockScene {
  const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: antialiasFor(), alpha: false, powerPreference: 'low-power' });
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.setClearColor('#bacbdb');
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#bacbdb');
  scene.fog = new THREE.FogExp2('#bacbdb', .026);
  const camera = new THREE.PerspectiveCamera(40, 1, .1, 100);
  const key = new THREE.DirectionalLight('#fff0d1', 2.4); key.position.set(-5, 12, 9);
  scene.add(key, new THREE.HemisphereLight('#d5e5f3', '#5c6c67', 2.2));
  const waterGeo = new THREE.PlaneGeometry(180, 180), waterMat = new THREE.MeshStandardMaterial({ color: '#6a91b5', roughness: .55, metalness: .1 });
  const water = new THREE.Mesh(waterGeo, waterMat); water.rotation.x = -Math.PI / 2; water.position.y = -.2; scene.add(water);
  const world = new THREE.Group(); scene.add(world);
  host.appendChild(canvas);
  let loop: RenderLoop | undefined, disposed = false, paused = false, seconds = 0;
  let boat: THREE.Object3D | undefined, actor: THREE.Object3D | undefined, mixer: THREE.AnimationMixer | undefined;
  let character: THREE.Object3D | undefined;
  const aim = new THREE.Vector2(), view = new THREE.Vector2(), cameraTarget = new THREE.Vector3(0, 1, -1);
  const names: ModelName[] = ['dock', 'boat', friend, friend === 'tumtum' ? 'garden' : friend === 'tao' ? 'train' : 'meadow'];
  const request = loadModels(renderer, names);
  const stop = () => { if (disposed) return; failed(); dispose(); };
  const timeout = setTimeout(stop, 20_000);
  const drawLife = (delta: number) => {
    seconds += Math.min(delta, .1);
    const pose = lifePose(seconds);
    if (boat) { boat.position.y = .05 + pose.bob; boat.rotation.z = pose.bob * .2; }
    if (actor) { actor.rotation.y = pose.glance; actor.scale.y = 1 + pose.breath; }
    mixer?.update(Math.min(delta, .1));
    view.lerp(aim, .12);
    // A very small camera drift, never a scroll- or pointer-controlled route.
    camera.position.x = 8 + view.x * .12; camera.position.y = 6 - view.y * .08; camera.lookAt(cameraTarget);
  };
  function dispose() {
    if (disposed) return; disposed = true; clearTimeout(timeout);
    mixer?.stopAllAction(); if (character) mixer?.uncacheRoot(character);
    waterGeo.dispose(); waterMat.dispose();
    request.dispose(); loop?.dispose();
    if (!loop) { renderer.forceContextLoss(); renderer.dispose(); }
    canvas.remove();
  }
  request.promise.then(models => {
    if (disposed) return;
    clearTimeout(timeout);
    const dock = models.dock!.scene; world.add(dock);
    const islandName = friend === 'tumtum' ? 'garden' : friend === 'tao' ? 'train' : 'meadow';
    const island = models[islandName]!.scene; island.position.set(-2, -.15, -8.5); island.scale.setScalar(.85); world.add(island);
    boat = new THREE.Group(); boat.position.set(3.7, .05, 1.1); boat.rotation.y = -.4;
    models.boat!.scene.scale.setScalar(.8); boat.add(models.boat!.scene); world.add(boat);
    actor = new THREE.Group(); actor.position.set(-1.2, .27, .9);
    const asset = models[friend]!; character = asset.scene;
    fitHeight(character, 2.1); const outlines = outlineCharacter(character); actor.add(character); world.add(actor);
    const applyTier = (tier: Tier) => { outlines.forEach(hull => { hull.visible = tier === 'high' || tier === 'medium'; }); };
    mixer = new THREE.AnimationMixer(character);
    const clip = asset.animations.find(clip => clip.name === 'idle') ?? asset.animations[0];
    if (clip) mixer.clipAction(clip).play();
    const resize = (width: number, height: number) => {
      camera.aspect = width / height; camera.updateProjectionMatrix();
      camera.position.set(8, 6, camera.aspect < 1.2 ? 17 : 13); camera.lookAt(cameraTarget);
    };
    resize(canvas.clientWidth || 640, canvas.clientHeight || 350);
    loop = createRenderLoop({ canvas, renderer, draw: () => renderer.render(scene, camera), resize, deferProbe: true,
      onReady: ready, onLost: stop, onTier: applyTier });
    applyTier(loop.tier);
    loop.idle(paused ? null : drawLife); loop.probe();
  }).catch(() => { if (!disposed) stop(); });
  return { setPaused(value) { paused = value; loop?.idle(value ? null : drawLife); }, point(x, y) { aim.set(x, y); }, dispose };
}
