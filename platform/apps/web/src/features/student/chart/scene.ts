import * as THREE from 'three';
import { antialiasFor, createRenderLoop, type RenderLoop, type Tier } from '@algorithmics/stage3d';
import { loadModels, outlineCharacter } from '../../auth/journey/models';
import { fitHeight } from '../../auth/journey/stationLife';
import { smooth } from '../../auth/journey/rail';
import { lifePose } from '../dock/life';
import { chartWindow, pathPoint, type ChartView } from './model';

export type ChartScene = { update(view: ChartView): void; setPaused(paused: boolean): void; dispose(): void };
/** Unit art is decorative. Access, titles and navigation remain in the DOM, without canvas hit targets. */
export function mountChart(host: HTMLElement, friend: 'wun' | 'tumtum' | 'tao', initial: ChartView, ready: () => void, failed: () => void): ChartScene {
  const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: antialiasFor(), alpha: false, powerPreference: 'low-power' });
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.setClearColor('#bacbdb');
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#bacbdb'); scene.fog = new THREE.FogExp2('#bacbdb', .018);
  const camera = new THREE.PerspectiveCamera(38, 1, .1, 100), target = new THREE.Vector3(0, .6, 0);
  const light = new THREE.DirectionalLight('#fff0d1', 2.4); light.position.set(-5, 12, 9); scene.add(light, new THREE.HemisphereLight('#d5e5f3', '#5c6c67', 2.2));
  const waterGeo = new THREE.PlaneGeometry(160, 160), waterMat = new THREE.MeshStandardMaterial({ color: '#6a91b5', roughness: .55 });
  const water = new THREE.Mesh(waterGeo, waterMat); water.rotation.x = -Math.PI / 2; water.position.y = -.2; scene.add(water);
  const markerGeo = new THREE.SphereGeometry(.11, 8, 6), stoneGeo = new THREE.CylinderGeometry(.12, .16, .08, 8);
  const lit = new THREE.MeshBasicMaterial({ color: '#ffd16a' }), dark = new THREE.MeshStandardMaterial({ color: '#56647d' }), open = new THREE.MeshStandardMaterial({ color: '#fff2d4' });
  const routeMat = new THREE.LineDashedMaterial({ color: '#e2ecf4', dashSize: .3, gapSize: .2 });
  const route = new THREE.Line(new THREE.BufferGeometry(), routeMat); scene.add(route);
  const islands = new THREE.Group(); scene.add(islands);
  const boat = new THREE.Group(), actor = new THREE.Group(); scene.add(boat, actor);
  const islandName = friend === 'tumtum' ? 'garden' : friend === 'tao' ? 'train' : 'meadow';
  const freeGeometry = () => {
    waterGeo.dispose(); waterMat.dispose(); markerGeo.dispose(); stoneGeo.dispose(); route.geometry.dispose(); routeMat.dispose();
    lit.dispose(); dark.dispose(); open.dispose();
  };
  const request = (() => {
    try { return loadModels(renderer, [islandName, 'boat', 'fog', friend] as const); }
    catch (error) { freeGeometry(); renderer.forceContextLoss(); renderer.dispose(); throw error; }
  })();
  let loop: RenderLoop | undefined, disposed = false, paused = false, time = 0, view = initial;
  let islandAsset: THREE.Object3D | undefined, fogAsset: THREE.Object3D | undefined, character: THREE.Object3D | undefined, mixer: THREE.AnimationMixer | undefined;
  let boatY = 0, actorY = 0, tier: Tier = 'medium', generation = 0, lastBeat = -1;
  let lifts: THREE.Object3D[] = [], lanterns: THREE.Mesh[] = [];
  const resize = (width: number, height: number) => { camera.aspect = width / height; camera.updateProjectionMatrix(); camera.position.set(0, camera.aspect < 1.3 ? 11 : 8, camera.aspect < 1.3 ? 23 : 17); camera.lookAt(target); };
  resize(canvas.clientWidth || 640, canvas.clientHeight || 350);
  const timeout = setTimeout(stop, 20_000);
  function stop() { if (!disposed) { failed(); dispose(); } }
  function layout() {
    if (!islandAsset || !fogAsset || disposed) return;
    islands.clear(); lifts = []; lanterns = [];
    const token = ++generation;
    const changed = !paused && view.changed?.key !== lastBeat ? view.changed : undefined;
    if (changed) lastBeat = changed.key;
    const window = chartWindow(view.units, view.selected, tier === 'low');
    const points: THREE.Vector3[] = [];
    boat.visible = false; actor.visible = false;
    window.forEach((unit, index) => {
      const x = (index - (window.length - 1) / 2) * 5.7, z = Math.sin(index * Math.PI / 2) * 1.4;
      const group = new THREE.Group(); group.position.set(x, 0, z); islands.add(group);
      const island = islandAsset!.clone(true); group.add(island);
      const lamp = new THREE.Mesh(markerGeo, unit.done > 0 ? lit : dark); lamp.position.set(1.1, 1.05, 0); group.add(lamp);
      if (changed?.completed.includes(unit.id)) { lamp.scale.setScalar(.6); lanterns.push(lamp); }
      if (unit.state === 'locked' || changed?.opened.includes(unit.id)) {
        const fog = fogAsset!.clone(true); fog.position.y = .45; group.add(fog);
        if (unit.state !== 'locked') { fog.userData.chartScale = fog.scale.clone(); lifts.push(fog); }
      }
      points.push(new THREE.Vector3(x, .03, z + 2.2));
      if (unit.current) { boat.visible = true; boat.position.set(x, .05, z + 2.2); boatY = .05; }
      if (unit.id === view.selected) {
        view.path.forEach((node, i) => {
          const point = pathPoint(i), stone = new THREE.Mesh(stoneGeo, node.done ? lit : node.locked ? dark : open);
          stone.position.set(point.x * .45, .95, (point.z - 2.5) * .22); group.add(stone);
          if (node.current) { actor.visible = true; actor.position.set(x + point.x * .45 + .3, .95, z + (point.z - 2.5) * .22); actorY = .95; }
        });
      }
    });
    route.geometry.dispose(); route.geometry = new THREE.BufferGeometry().setFromPoints(points); route.computeLineDistances();
    canvas.dataset.units = window.map(unit => unit.id).join(' '); canvas.dataset.currentUnit = view.units.find(unit => unit.current)?.id || '';
    if (loop && !paused && (lifts.length || lanterns.length)) {
      let elapsed = 0;
      const clouds = lifts, lamps = lanterns;
      loop.animate(delta => {
        if (disposed || paused || token !== generation) { clouds.forEach(cloud => { cloud.visible = false; }); lamps.forEach(lamp => lamp.scale.setScalar(1)); return false; }
        elapsed += Math.max(0, delta) * 1000;
        const amount = smooth(elapsed / 850);
        clouds.forEach(cloud => { cloud.position.y = .45 + amount * 1.7; cloud.scale.copy(cloud.userData.chartScale as THREE.Vector3).multiplyScalar(1 - amount * .95); cloud.visible = elapsed < 850; });
        lamps.forEach(lamp => lamp.scale.setScalar(.6 + .4 * amount));
        return elapsed < 850;
      });
    } else loop?.wake();
  }
  function life(delta: number) {
    time += Math.min(.1, delta); const pose = lifePose(time);
    boat.position.y = boatY + pose.bob; boat.rotation.z = pose.bob * .2;
    actor.position.y = actorY + pose.bob * .2; actor.rotation.y = pose.glance; actor.scale.y = 1 + pose.breath;
    mixer?.update(Math.min(.1, delta));
  }
  function dispose() {
    if (disposed) return; disposed = true; clearTimeout(timeout);
    mixer?.stopAllAction(); if (character) mixer?.uncacheRoot(character);
    freeGeometry(); request.dispose(); loop?.dispose();
    if (!loop) { renderer.forceContextLoss(); renderer.dispose(); } canvas.remove();
  }
  host.appendChild(canvas);
  request.promise.then(models => {
    if (disposed) return; clearTimeout(timeout);
    islandAsset = models[islandName].scene; fitHeight(islandAsset, 1.8); islandAsset.position.y = -.1;
    fogAsset = models.fog.scene; fitHeight(fogAsset, 1.5);
    const ship = models.boat.scene; fitHeight(ship, .8); boat.add(ship);
    const asset = models[friend]; character = asset.scene; fitHeight(character, .9); outlineCharacter(character); actor.add(character);
    mixer = new THREE.AnimationMixer(character); const clip = asset.animations.find(clip => clip.name === 'idle') ?? asset.animations[0]; if (clip) mixer.clipAction(clip).play();
    loop = createRenderLoop({ canvas, renderer, draw: () => renderer.render(scene, camera), deferProbe: true, onReady: ready, onLost: stop,
      resize,
      onTier(next) { tier = next; layout(); } });
    tier = loop.tier; layout(); loop.idle(paused ? null : life); loop.probe();
  }).catch(stop);
  return {
    update(next) {
      if (disposed) return;
      const previous = view.selected; view = next; layout();
      if (loop && !paused && previous !== next.selected) {
        // The journey's eased rail curve, bounded to 600 ms; no page-wheel interception.
        let elapsed = 0; const start = camera.position.y, token = generation;
        loop.animate(delta => { if (paused || token !== generation) { camera.position.y = start; camera.lookAt(target); return false; } elapsed += Math.min(.1, delta) * 1000; camera.position.y = start + Math.sin(smooth(elapsed / 600) * Math.PI) * .15; camera.lookAt(target); return elapsed < 600; });
      }
    },
    setPaused(value) { paused = value; loop?.idle(value ? null : life); }, dispose,
  };
}
