import * as THREE from 'three';
import { antialiasFor, createRenderLoop, type RenderLoop, type Tier } from '@algorithmics/stage3d';
import { loadModels, outlineCharacter } from '../../auth/journey/models';
import { fitHeight } from '../../auth/journey/stationLife';
import { lifePose } from '../dock/life';
import { atlasPositions, detailedIslands, pathPoint, type ChartView } from './model';
import { learningGuide } from './learningScenes';

export type ChartAnchor = { id: string; x: number; y: number; detailed: boolean };
export type ChartScene = { update(view: ChartView): void; setPaused(paused: boolean): void; dispose(): void };
/** Geographic art and native links share projected anchors; canvas never owns access or hit targets. */
export function mountChart(host: HTMLElement, friend: 'wun' | 'tumtum' | 'tao', initial: ChartView, ready: () => void, failed: () => void, anchors?: (points: ChartAnchor[]) => void): ChartScene {
  const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: antialiasFor(), alpha: false, powerPreference: 'low-power' });
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.setClearColor('#92bfcb');
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#92bfcb');
  const camera = new THREE.OrthographicCamera(-14, 14, 10, -10, .1, 300);
  const target = new THREE.Vector3(), destination = new THREE.Vector3();
  let zoomTo = 1, aspect = 1.6, columns = 3;
  const light = new THREE.DirectionalLight('#fff0d1', 2.4); light.position.set(-5, 12, 9);
  scene.add(light, new THREE.HemisphereLight('#d5e5f3', '#5c6c67', 2.2));
  const waterGeo = new THREE.PlaneGeometry(600, 600), waterMat = new THREE.MeshStandardMaterial({ color: '#92bfcb', roughness: .7 });
  const water = new THREE.Mesh(waterGeo, waterMat); water.rotation.x = -Math.PI / 2; water.position.y = -.3; scene.add(water);
  const markerGeo = new THREE.SphereGeometry(.1, 8, 6), stoneGeo = new THREE.CylinderGeometry(.12, .16, .08, 8);
  const lit = new THREE.MeshBasicMaterial({ color: '#ffe8a6' }), dark = new THREE.MeshStandardMaterial({ color: '#667f85' }), open = new THREE.MeshStandardMaterial({ color: '#fff2d4' });
  const routeMat = new THREE.LineDashedMaterial({ color: '#e6f2e9', dashSize: .22, gapSize: .28 });
  const route = new THREE.Line(new THREE.BufferGeometry(), routeMat); scene.add(route);
  const islands = new THREE.Group(), boat = new THREE.Group(), actor = new THREE.Group(); scene.add(islands, boat, actor);
  const islandNames = ['meadow', 'garden', 'beacon', 'dock', 'train'] as const;
  const freeGeometry = () => {
    for (const item of [waterGeo, waterMat, markerGeo, stoneGeo, route.geometry, routeMat, lit, dark, open]) item.dispose();
  };
  const request = (() => {
    try { return loadModels(renderer, [...islandNames, 'boat', friend] as const); }
    catch (error) { freeGeometry(); renderer.forceContextLoss(); renderer.dispose(); throw error; }
  })();
  let loop: RenderLoop | undefined, disposed = false, paused = false, time = 0, view = initial;
  let islandAssets: THREE.Object3D[] = [], character: THREE.Object3D | undefined, mixer: THREE.AnimationMixer | undefined;
  let boatY = 0, actorY = 0, tier: Tier = 'medium', generation = 0, cameraGeneration = 0, lastBeat = -1;
  let positions = atlasPositions(view.units.length), moving = false;
  const applyCamera = () => {
    camera.position.copy(target).add(new THREE.Vector3(0, 26, 23)); camera.lookAt(target); camera.updateMatrixWorld();
    const detailed = detailedIslands(view.units, view.selected, tier === 'low');
    anchors?.(view.units.map((unit, index) => {
      const point = positions[index]!;
      const projected = new THREE.Vector3(point.x, .6, point.z + .5).project(camera);
      return { id: unit.id, x: (projected.x + 1) * 50, y: (1 - projected.y) * 50, detailed: detailed.has(unit.id) };
    }));
  };
  function frameView(animate = false) {
    const token = ++cameraGeneration;
    const focused = positions[view.units.findIndex(unit => unit.id === view.selected)];
    destination.set(focused?.x ?? 0, 0, focused?.z ?? 0);
    const width = Math.max(10, ...positions.map(point => Math.abs(point.x) * 2 + 6));
    const depth = Math.max(9, ...positions.map(point => Math.abs(point.z) * 1.6 + 8));
    const halfHeight = Math.max(depth / 2, width / (2 * aspect));
    camera.left = -halfHeight * aspect; camera.right = halfHeight * aspect; camera.top = halfHeight; camera.bottom = -halfHeight;
    zoomTo = focused ? Math.max(2, halfHeight / (aspect < 1 ? 5.8 : 4.8)) : 1;
    if (!animate || !loop || paused) {
      moving = false; target.copy(destination); camera.zoom = zoomTo; camera.updateProjectionMatrix(); applyCamera(); loop?.wake(); return;
    }
    const start = target.clone(), zoomStart = camera.zoom;
    let elapsed = 0; moving = true;
    loop.animate(delta => {
      if (disposed || token !== cameraGeneration) return false;
      elapsed += Math.min(.1, delta) * 1000;
      const share = paused ? 1 : Math.min(1, elapsed / 650), eased = 1 - (1 - share) ** 4;
      target.lerpVectors(start, destination, eased); camera.zoom = zoomStart + (zoomTo - zoomStart) * eased;
      camera.updateProjectionMatrix(); applyCamera(); moving = share < 1;
      return moving;
    });
  }
  const resize = (width: number, height: number) => {
    const continueMove = moving;
    aspect = width / Math.max(1, height); columns = width < 500 ? 2 : 3;
    positions = atlasPositions(view.units.length, columns, aspect);
    layout(); frameView(continueMove);
  };
  const timeout = setTimeout(stop, 20_000);
  function stop() { if (!disposed) { failed(); dispose(); } }
  function layout() {
    if (!islandAssets.length || disposed) return;
    islands.clear(); ++generation;
    positions = atlasPositions(view.units.length, columns, aspect);
    const detailed = detailedIslands(view.units, view.selected, tier === 'low');
    const points: THREE.Vector3[] = [];
    boat.visible = false; actor.visible = false;
    const lamps: THREE.Mesh[] = [];
    view.units.forEach((unit, index) => {
      const { x, z } = positions[index]!;
      const group = new THREE.Group(); group.position.set(x, 0, z); islands.add(group);
      if (detailed.has(unit.id)) {
        // POSN scenes follow the same module topic as the player. Luau/unknown modules
        // use the neutral dock rather than claiming they contain a garden or train.
        const name = unit.scene === 'meadow' || unit.scene === 'garden' || unit.scene === 'train' ? unit.scene : 'dock';
        group.add(islandAssets[islandNames.indexOf(name)]!.clone(true));
        const lamp = new THREE.Mesh(markerGeo, unit.done > 0 ? lit : dark); lamp.position.set(1.1, 1.05, 0); group.add(lamp);
        if (view.changed?.completed.includes(unit.id) || view.changed?.opened.includes(unit.id)) lamps.push(lamp);
      }
      points.push(new THREE.Vector3(x, .03, z + 1.9));
      if (unit.current) { boat.visible = true; boat.position.set(x - 1.6, .05, z + 1.4); boatY = .05; }
      if (unit.id === view.selected) {
        view.path.forEach((node, i) => {
          const point = pathPoint(i), stone = new THREE.Mesh(stoneGeo, node.done ? lit : node.locked ? dark : open);
          stone.position.set(point.x * .45, .12, (point.z - 2.5) * .22); group.add(stone);
          if (node.current && learningGuide(unit.scene ?? 'unknown') === friend) { actor.visible = true; actor.position.set(x - 1.15, .12, z + .85); actorY = .12; }
        });
      }
    });
    route.geometry.dispose(); route.geometry = new THREE.BufferGeometry().setFromPoints(points); route.computeLineDistances();
    canvas.dataset.units = view.units.map(unit => unit.id).join(' '); canvas.dataset.currentUnit = view.units.find(unit => unit.current)?.id || '';
    canvas.dataset.view = view.selected ? 'island' : 'world';
    if (loop && !paused && lamps.length && view.changed?.key !== lastBeat) {
      lastBeat = view.changed?.key ?? -1;
      let elapsed = 0;
      const token = generation;
      loop.animate(delta => {
        if (disposed || paused || token !== generation) { lamps.forEach(lamp => lamp.scale.setScalar(1)); return false; }
        elapsed += Math.max(0, delta) * 1000;
        lamps.forEach(lamp => lamp.scale.setScalar(1 + Math.sin(Math.min(1, elapsed / 850) * Math.PI) * 1.5));
        return elapsed < 850;
      });
    }
    loop?.wake();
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
  resize(canvas.clientWidth || 640, canvas.clientHeight || 450);
  host.appendChild(canvas);
  request.promise.then(models => {
    if (disposed) return; clearTimeout(timeout);
    islandAssets = islandNames.map(name => {
      const island = models[name].scene, size = new THREE.Box3().setFromObject(island).getSize(new THREE.Vector3());
      island.scale.multiplyScalar(4.7 / Math.max(.01, size.x, size.z)); island.position.y = 0; island.rotation.y = -Math.PI / 4; return island;
    });
    const ship = models.boat.scene; fitHeight(ship, .8); boat.add(ship);
    const asset = models[friend]; character = asset.scene; fitHeight(character, .9); outlineCharacter(character); actor.add(character);
    mixer = new THREE.AnimationMixer(character); const clip = asset.animations.find(clip => clip.name === 'idle') ?? asset.animations[0]; if (clip) mixer.clipAction(clip).play();
    loop = createRenderLoop({ canvas, renderer, draw: () => renderer.render(scene, camera), deferProbe: true, onReady: ready, onLost: stop,
      resize, onTier(next) { tier = next; layout(); applyCamera(); } });
    tier = loop.tier; layout(); frameView(); loop.idle(paused ? null : life); loop.probe();
  }).catch(stop);
  return {
    update(next) {
      if (disposed) return;
      const selectionChanged = view.selected !== next.selected;
      const geographyChanged = view.units.map(unit => unit.id).join('|') !== next.units.map(unit => unit.id).join('|');
      view = next; layout();
      if (selectionChanged || geographyChanged) frameView(selectionChanged);
      else { applyCamera(); loop?.wake(); }
    },
    setPaused(value) { paused = value; loop?.idle(value ? null : life); if (value && moving) frameView(); }, dispose,
  };
}
