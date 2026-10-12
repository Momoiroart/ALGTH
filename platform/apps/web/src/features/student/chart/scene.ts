import * as THREE from 'three';
import { antialiasFor, createRenderLoop, type RenderLoop, type Tier } from '@algorithmics/stage3d';
import { loadModels, type ModelName } from '../../auth/journey/models';
import { fitHeight } from '../../auth/journey/stationLife';
import { lifePose } from '../dock/life';
import { atlasPositions, detailedIslands, pathPoint, type ChartView } from './model';
import { learningGuide } from './learningScenes';

export type ChartAnchor = { id: string; x: number; y: number; detailed: boolean };
export type ChartScene = { update(view: ChartView): void; setPaused(paused: boolean): void; dispose(): void };
/** Geographic art and native links share projected anchors; canvas never owns access or hit targets. */
export function mountChart(host: HTMLElement, _friend: 'wun' | 'tumtum' | 'tao', initial: ChartView, ready: () => void, failed: () => void, anchors?: (points: ChartAnchor[]) => void, settled?: (selectedId: string) => void): ChartScene {
  const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: antialiasFor(), alpha: false, powerPreference: 'low-power' });
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.setClearColor('#92bfcb');
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#92bfcb');
  const camera = new THREE.OrthographicCamera(-14, 14, 10, -10, .1, 300);
  const target = new THREE.Vector3(), destination = new THREE.Vector3();
  let zoomTo = 1, aspect = 1.6, columns = 3;
  const light = new THREE.DirectionalLight('#fff0d1', 2.7); light.position.set(-8, 15, 10);
  light.castShadow = true; light.shadow.mapSize.set(2048,2048); light.shadow.bias = -.0002; light.shadow.normalBias = .025;
  Object.assign(light.shadow.camera,{left:-16,right:16,top:12,bottom:-12,near:.5,far:60});
  const fill = new THREE.DirectionalLight('#c9e2ff', .7); fill.position.set(9,5,-6);
  scene.add(light,light.target,fill,new THREE.HemisphereLight('#e3f0ff', '#68776a', 1.35));
  const waterGeo = new THREE.PlaneGeometry(600, 600), waterMat = new THREE.MeshStandardMaterial({ color: '#92bfcb', roughness: .7 });
  const water = new THREE.Mesh(waterGeo, waterMat); water.rotation.x = -Math.PI / 2; water.position.y = -.3; water.receiveShadow = true; scene.add(water);
  const markerGeo = new THREE.SphereGeometry(.1, 8, 6), stoneGeo = new THREE.CylinderGeometry(.12, .16, .08, 8);
  const lit = new THREE.MeshBasicMaterial({ color: '#ffe8a6' }), dark = new THREE.MeshStandardMaterial({ color: '#667f85' }), open = new THREE.MeshStandardMaterial({ color: '#fff2d4' });
  const routeMat = new THREE.LineDashedMaterial({ color: '#e6f2e9', dashSize: .22, gapSize: .28 });
  const route = new THREE.Line(new THREE.BufferGeometry(), routeMat); scene.add(route);
  const islands = new THREE.Group(), boat = new THREE.Group(), actor = new THREE.Group(); scene.add(islands, boat, actor);
  const islandName = (unit: ChartView['units'][number]): ModelName => ['meadow', 'garden', 'train'].includes(unit.scene ?? '') ? unit.scene as ModelName : 'dock';
  const islandNames = [...new Set(initial.units.map(islandName))];
  const guideNames: ModelName[] = [...new Set(initial.units.flatMap(unit => unit.scene === 'garden' ? ['tumtum', 'mok'] as const : learningGuide(unit.scene ?? 'unknown') ? [learningGuide(unit.scene ?? 'unknown')!] : []))] as ModelName[];
  const requested = [...islandNames, 'boat', ...guideNames] as ModelName[];
  const freeGeometry = () => {
    for (const item of [waterGeo, waterMat, markerGeo, stoneGeo, route.geometry, routeMat, lit, dark, open]) item.dispose();
  };
  const request = (() => {
    try { return loadModels(renderer, requested); }
    catch (error) { freeGeometry(); renderer.forceContextLoss(); renderer.dispose(); throw error; }
  })();
  let loop: RenderLoop | undefined, disposed = false, paused = false, time = 0, view = initial;
  let islandAssets: THREE.Object3D[] = [];
  const guides = new Map<string, { root: THREE.Object3D; mixer: THREE.AnimationMixer; idle?: THREE.AnimationAction; wave?: THREE.AnimationAction; activity?: THREE.AnimationAction; stage: THREE.Group; nextAction: number; phase: string }>();
  const islandGroups = new Map<string, THREE.Object3D>();
  let settledSelection: string | null = null, lastSettled: string | undefined;
  let lifeTick = 0;
  let boatY = 0, tier: Tier = 'medium', generation = 0, cameraGeneration = 0, lastBeat = -1;
  let positions = atlasPositions(view.units.length), moving = false;
  const detailedNow = () => !view.selected && view.units.length <= 3 ? new Set(view.units.map(unit => unit.id)) : detailedIslands(view.units, view.selected, tier === 'low');
  const finishArrival = () => {
    settledSelection = view.selected; layout();
    if (lastSettled !== view.selected) {
      lastSettled = view.selected;
      if (!paused && view.selected) guides.forEach(guide => { if (guide.root.visible && guide.wave) { guide.activity?.stop(); guide.phase='greeting'; guide.wave.reset().play(); if (guide.idle) guide.wave.crossFadeFrom(guide.idle,.4,false); } });
      settled?.(view.selected);
    }
  };
  const applyCamera = () => {
    camera.position.copy(target).add(new THREE.Vector3(0, 26 - 8 * Math.min(1, Math.max(0, camera.zoom - 1)), 23)); camera.lookAt(target); camera.updateMatrixWorld();
    const detailed = detailedNow();
    anchors?.(view.units.map((unit, index) => {
      const point = positions[index]!;
      const projected = new THREE.Vector3(point.x, 0, point.z).project(camera);
      const group = islandGroups.get(unit.id);
      let bottom = (1 - projected.y) * 50;
      if (group) {
        const box = new THREE.Box3().setFromObject(group);
        if (!box.isEmpty()) for (const x of [box.min.x,box.max.x]) for (const y of [box.min.y,box.max.y]) for (const z of [box.min.z,box.max.z]) bottom = Math.max(bottom,(1-new THREE.Vector3(x,y,z).project(camera).y)*50);
      }
      return { id: unit.id, x: (projected.x + 1) * 50, y: Math.min(94,bottom+3), detailed: detailed.has(unit.id) };
    }));
  };
  function frameView(animate = false) {
    const token = ++cameraGeneration; settledSelection = null; actor.visible = false;
    const focused = positions[view.units.findIndex(unit => unit.id === view.selected)];
    destination.set(focused?.x ?? 0, focused ? .55 : 0, focused?.z ?? 0);
    const width = Math.max(10, ...positions.map(point => Math.abs(point.x) * 2 + 6));
    const depth = Math.max(9, ...positions.map(point => Math.abs(point.z) * 1.6 + 8));
    const halfHeight = Math.max(depth / 2, width / (2 * aspect));
    camera.left = -halfHeight * aspect; camera.right = halfHeight * aspect; camera.top = halfHeight; camera.bottom = -halfHeight;
    zoomTo = focused ? halfHeight / Math.max(2.65, 3.2 / aspect) : 1;
    if (!animate || !loop || paused) {
      moving = false; target.copy(destination); camera.zoom = zoomTo; camera.updateProjectionMatrix(); applyCamera(); if (islandAssets.length) finishArrival(); loop?.wake(); return;
    }
    const start = target.clone(), zoomStart = camera.zoom;
    let elapsed = 0; moving = true;
    loop.animate(delta => {
      if (disposed || token !== cameraGeneration) return false;
      elapsed += Math.min(.1, delta) * 1000;
      const share = paused ? 1 : Math.min(1, elapsed / 650), eased = 1 - (1 - share) ** 4;
      target.lerpVectors(start, destination, eased); camera.zoom = zoomStart + (zoomTo - zoomStart) * eased;
      camera.updateProjectionMatrix(); applyCamera(); moving = share < 1;
      if (!moving) finishArrival();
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
    islands.clear(); islandGroups.clear(); ++generation;
    // Overview keeps the 120k geometry budget; shadow passes are reserved for the focused island.
    renderer.shadowMap.enabled = tier !== 'low' && !!view.selected && settledSelection === view.selected;
    light.position.set(destination.x-8,15,destination.z+10); light.target.position.copy(destination);
    positions = atlasPositions(view.units.length, columns, aspect);
    const detailed = detailedNow();
    const points: THREE.Vector3[] = [];
    boat.visible = false; actor.visible = !view.selected ? tier !== 'low' : settledSelection === view.selected;
    actor.position.set(0,0,0);
    guides.forEach(({root}) => { root.visible = false; });
    const placed = new Set<string>();
    const lamps: THREE.Mesh[] = [];
    view.units.forEach((unit, index) => {
      const { x, z } = positions[index]!;
      const group = new THREE.Group(); group.position.set(x, 0, z); islands.add(group); islandGroups.set(unit.id,group);
      group.visible = !view.selected || settledSelection !== view.selected || unit.id === view.selected;
      if (detailed.has(unit.id)) {
        // POSN scenes follow the same module topic as the player. Luau/unknown modules
        // use the neutral dock rather than claiming they contain a garden or train.
        const name = islandName(unit);
        group.add(islandAssets[islandNames.indexOf(name)]!.clone(true));
        const lamp = new THREE.Mesh(markerGeo, unit.done > 0 ? lit : dark); lamp.position.set(1.1, 1.05, 0); group.add(lamp);
        if (view.changed?.completed.includes(unit.id) || view.changed?.opened.includes(unit.id)) lamps.push(lamp);
      }
      points.push(new THREE.Vector3(x, .03, z + 1.9));
      if (unit.current && !view.selected) { boat.visible = true; boat.position.set(x - 1.6, .05, z + 1.4); boatY = .05; }
      if (unit.id === view.selected) {
        view.path.forEach((node, i) => {
          const point = pathPoint(i), stone = new THREE.Mesh(stoneGeo, node.done ? lit : node.locked ? dark : open);
          stone.position.set(point.x * .45, .12, (point.z - 2.5) * .22); group.add(stone);

        });
      }
      if (unit.id === view.selected || (!view.selected && detailed.has(unit.id))) {
        const selectedGuides = unit.scene === 'garden' ? ['tumtum','mok'] : [learningGuide(unit.scene ?? 'unknown')];
        selectedGuides.forEach((name,i) => {
          const guide = name && guides.get(name);
          if (guide && name && !placed.has(name)) {
            placed.add(name); guide.root.visible = true;
            guide.stage.position.set(x + (selectedGuides.length > 1 ? (i===0 ? -.65 : .9) : 0), .15, z + 1.35);
            guide.stage.scale.setScalar(view.selected ? 1 : .78);
          }
        });
      }
    });
    route.geometry.dispose(); route.geometry = new THREE.BufferGeometry().setFromPoints(points); route.computeLineDistances();
    canvas.dataset.units = view.units.map(unit => unit.id).join(' '); canvas.dataset.currentUnit = view.units.find(unit => unit.current)?.id || '';
    canvas.dataset.view = view.selected ? 'island' : 'world';
    canvas.dataset.guide = [...guides].filter(([,guide])=>!!view.selected && actor.visible && guide.root.visible).map(([name])=>name).join(' ');
    canvas.dataset.tier = tier;
    canvas.dataset.overviewGuides = !view.selected && actor.visible ? [...guides].filter(([,g])=>g.root.visible).map(([name])=>name).join(' ') : '';
    canvas.dataset.settled = String(settledSelection === view.selected);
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
    if (paused || disposed) return;
    canvas.dataset.lifeTick = String(++lifeTick);
    time += Math.min(.1, delta); const pose = lifePose(time);
    boat.position.y = boatY + pose.bob; boat.rotation.z = pose.bob * .2;
    guides.forEach((guide,name)=> {
      if (!actor.visible || !guide.root.visible) return;
      if (name==='mok') { guide.stage.position.y = .15 + pose.bob * .5; guide.stage.rotation.y = pose.glance; }
      if (guide.activity && time >= guide.nextAction && guide.phase === 'idle') {
        guide.phase = 'working'; guide.activity.reset().play(); if (guide.idle) guide.activity.crossFadeFrom(guide.idle,.5,false);
      }
      guide.mixer.update(Math.min(.1,delta));
    });
    canvas.dataset.activities = [...guides].filter(([,g])=>actor.visible && g.root.visible).map(([name,g])=>`${name}:${g.phase}`).join(' ');
  }
  function dispose() {
    if (disposed) return; disposed = true; clearTimeout(timeout);
    guides.forEach(({root,mixer})=>{mixer.stopAllAction();mixer.uncacheRoot(root);});
    light.shadow.dispose();
    freeGeometry(); request.dispose(); loop?.dispose();
    if (!loop) { renderer.forceContextLoss(); renderer.dispose(); } canvas.remove();
  }
  resize(canvas.clientWidth || 640, canvas.clientHeight || 450);
  host.appendChild(canvas);
  request.promise.then(models => {
    if (disposed) return; clearTimeout(timeout);
    islandAssets = islandNames.map(name => {
      const island = models[name].scene; island.traverse(object=>{if(object instanceof THREE.Mesh) {object.castShadow=true;object.receiveShadow=true;}});
      const size = new THREE.Box3().setFromObject(island).getSize(new THREE.Vector3());
      island.scale.multiplyScalar(4.7 / Math.max(.01, size.x, size.z)); island.position.y = 0; island.rotation.y = -Math.PI / 4; return island;
    });
    const ship = models.boat.scene; fitHeight(ship, .8); boat.add(ship);
    for (const name of guideNames) {
      const asset=models[name], root=asset.scene; fitHeight(root,name==='mok'?1.25:1.75); root.name=`chart-guide-${name}`; const stage=new THREE.Group(); stage.add(root); actor.add(stage);
      root.traverse(object=>{if(object instanceof THREE.Mesh) {object.castShadow=true;object.receiveShadow=true;}});
      const mixer=new THREE.AnimationMixer(root), clip=asset.animations.find(c=>c.name==='idle')??asset.animations[0], waveClip=asset.animations.find(c=>c.name==='wave');
      const idle=clip?mixer.clipAction(clip).play():undefined, wave=waveClip?mixer.clipAction(waveClip).setLoop(THREE.LoopOnce,1):undefined;
      if(wave) wave.clampWhenFinished=true;
      const activityName = name==='wun' ? 'count' : name==='tumtum' ? 'plant' : name==='tao' ? 'timetable' : '';
      const activityClip=asset.animations.find(c=>c.name===activityName);
      const activity=activityClip ? mixer.clipAction(activityClip).setLoop(THREE.LoopOnce,1) : undefined;
      const guide={root,mixer,idle,wave,activity,stage,nextAction:1+guideNames.indexOf(name)*1.4,phase:'idle'};
      mixer.addEventListener('finished',event=>{if(event.action===wave && wave) {idle?.reset().play().crossFadeFrom(wave,.5,false);guide.phase='idle';guide.nextAction=time+2;}});
      if(activity) {activity.clampWhenFinished=true; mixer.addEventListener('finished',event=>{if(event.action===activity) {idle?.reset().play().crossFadeFrom(activity,.55,false);guide.phase='idle';guide.nextAction=time+3.5;}});}
      guides.set(name,guide);
    }
    loop = createRenderLoop({ canvas, renderer, draw: () => renderer.render(scene, camera), deferProbe: true, onReady: ready, onLost: stop,
      resize, onTier(next) { tier = next; renderer.shadowMap.enabled = tier !== 'low'; layout(); applyCamera(); } });
    tier = loop.tier; renderer.shadowMap.enabled = tier !== 'low'; layout(); frameView(); loop.idle(paused ? null : life); loop.probe();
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
