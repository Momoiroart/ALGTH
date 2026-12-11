import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { antialiasFor, pageQuality, createRenderLoop, type RenderLoop, type Tier } from '@algorithmics/stage3d';
import { loadModels, type ModelName } from '../../auth/journey/models';
import { fitHeight } from '../../auth/journey/stationLife';
import { lifePose } from '../dock/life';
import { clusterSpot, desertPositions, detailedIslands, pathPoint, trailDots, unitPositions, type ChartView } from './model';
import { learningGuide } from './learningScenes';
import { isDesertModel, islandTint, type DesertModel } from './desertPlaces';
import { loadDesertModels } from './desertModels';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { celShade, lookRenderer, pageLook, softRamp, stylizeScene } from '@algorithmics/stage3d/look';
import { livingWorld, type LivingWorld } from '@algorithmics/stage3d/world';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { seaChartPass } from './seaChartPass';
import { requestEarnedCompanion } from './companion3d';
import type { Companion } from './companionProgress';

/** x, y: the sign's place (under the island); cx, cy, w: the island's middle and width (the sea map circles it), all in % of the canvas. */
export type ChartAnchor = { id: string; x: number; y: number; detailed: boolean; cx?: number; cy?: number; w?: number };
export type ChartScene = { update(view: ChartView): void; setPaused(paused: boolean): void; orbit(dx: number, dy: number): void; pan(dx: number, dy: number): void; resetCamera(): void; dispose(): void };

/** WebGL cannot consume CSS variables directly. Resolve the shared map-art tokens once at mount. */
const SCENE_TOKENS = {
  sand: '--map-sand', sea: '--map-sea', sandPad: '--map-sand-pad', desertInk: '--island-desert-ink', seaLane: '--map-sea-lane',
  keyLight: '--map-key-light', fillLight: '--map-fill-light', sky: '--map-sky', groundBounce: '--map-ground-bounce',
  lamp: '--map-lamp', stoneDark: '--map-stone-dark', stoneOpen: '--map-stone-open', flagPole: '--map-flag-pole', textureBase: '--surface',
} as const;
/** Missing CSS is a scene failure: keep the functional 2D map rather than invent a replacement palette. */
export function sceneInk(host: Element, token: string): string {
  const value = getComputedStyle(host).getPropertyValue(token).trim();
  // Production CSS can minify opaque colours such as #ffffff to #fff. Three accepts both forms.
  if (!/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value)) throw new Error(`Missing map colour token: ${token}`);
  return value;
}
/** Geographic art and native links share projected anchors; canvas never owns access or hit targets. */
export function mountChart(host: HTMLElement, _friend: 'wun' | 'tumtum' | 'tao', initial: ChartView, ready: () => void, failed: () => void, anchors?: (points: ChartAnchor[]) => void, settled?: (selectedId: string) => void,
  /** paper: the overview drawn as the sea chart (the course chart); the module chart marks and sails on the live sea. */
  /** desert (C10b, HKICO): the ground is still sand with ripples (mock/hk-map.png: no mesas), the route a brown trail, no sea life. */
  /** lift (MAP, the all-courses sea): the overview sits low on the stage like the desert's, so signs stand above islands. */
  options: { paper?: boolean; freeNavigation?: boolean; onHeading?: (radians: number) => void; desert?: boolean; lift?: boolean; harbour?: boolean } = {}): ChartScene {
  const C = Object.fromEntries(Object.entries(SCENE_TOKENS).map(([name, token]) => [name, sceneInk(host, token)])) as Record<keyof typeof SCENE_TOKENS, string>;
  const ground = options.desert ? C.sand : C.sea, desertInk = C.desertInk;
  const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: antialiasFor() || pageQuality.tier === 'medium', alpha: false, powerPreference: 'low-power' });
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .95;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.setClearColor(ground);
  // The cel look (?look=cel, the Owner 13 Oct): AgX colour, the soft toon and the living world on the map (the orbit stays).
  const style = pageLook(); lookRenderer(renderer, style);
  const ramp = style === 'cel' ? softRamp() : null; const made: { dispose(): void }[] = []; let living: LivingWorld | undefined; let buildSea: (() => void) | undefined;
  // The sea map (cel): the overview is drawn as a parchment chart seen from above (seaChartPass); choosing an island tilts
  // the camera down into the live sea as the ink fades. mapTilt 1 is the chart, 0 the sea.
  let composer: EffectComposer | null = null, chart: ReturnType<typeof seaChartPass> | null = null, mapTilt = ramp && options.paper !== false ? 1 : 0, tiltToken = 0;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(ground);
  const camera = new THREE.OrthographicCamera(-14, 14, 10, -10, .1, 300);
  if (ramp && options.paper !== false) { composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, camera)); composer.addPass(new OutputPass()); chart = seaChartPass(); composer.addPass(chart); }
  const target = new THREE.Vector3(), destination = new THREE.Vector3(), panOffset = new THREE.Vector3();
  let zoomTo = 1, aspect = 1.6, columns = 3, azimuth = 0, elevation = 0;
  // Filtered studio lighting, not replacement scenery. Curved paint and metal
  // need broad reflected light as well as the direct key to retain their form.
  let environment: THREE.WebGLRenderTarget | undefined;
  if (pageQuality.tier !== 'low' && pageQuality.tier !== 'lite') {
    const studio = new RoomEnvironment(), pmrem = new THREE.PMREMGenerator(renderer);
    try {
      environment = pmrem.fromScene(studio, .04, .1, 100, {size:128});
      scene.environment = environment.texture; scene.environmentIntensity = .35;
    } catch { /* Direct and hemisphere lighting remain usable on limited drivers. */ }
    finally {studio.dispose();pmrem.dispose();}
  }
  const light = new THREE.DirectionalLight(C.keyLight, 2.7); light.position.set(-8, 15, 10);
  light.castShadow = true; light.shadow.mapSize.set(2048,2048); light.shadow.bias = -.0002; light.shadow.normalBias = .025;
  Object.assign(light.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:.5,far:40});
  const fill = new THREE.DirectionalLight(C.fillLight, .4); fill.position.set(9,5,-6);
  scene.add(light,light.target,fill,new THREE.HemisphereLight(C.sky, C.groundBounce, .45));
  const waterGeo = new THREE.PlaneGeometry(600, 600), waterMat = new THREE.MeshBasicMaterial({ color: ground, toneMapped: false });
  // The desert's sand keeps the sea plane's colour (so it meets the sky colour), with still wind ripples drawn once.
  const ripples = options.desert ? sandRipples(C.textureBase, desertInk) : null;
  if (ripples) waterMat.map = ripples;
  const water = new THREE.Mesh(waterGeo, waterMat); water.rotation.x = -Math.PI / 2; water.position.y = -.3; water.name = options.desert ? 'chart-sand' : 'chart-sea'; scene.add(water);
  const markerGeo = new THREE.SphereGeometry(.1, 8, 6), stoneGeo = new THREE.CylinderGeometry(.12, .16, .08, 8);
  const lit = new THREE.MeshBasicMaterial({ color: C.lamp }), dark = new THREE.MeshStandardMaterial({ color: C.stoneDark }), open = new THREE.MeshStandardMaterial({ color: C.stoneOpen });
  const routeMat = options.desert ? new THREE.LineDashedMaterial({ color: desertInk, dashSize: .16, gapSize: .2 }) : new THREE.LineDashedMaterial({ color: C.seaLane, dashSize: .22, gapSize: .28 });
  const route = new THREE.Line(new THREE.BufferGeometry(), routeMat); route.visible = !options.desert; scene.add(route);
  // MAP: the desert trail is a row of brown dots on the sand (mock/hk-map.png), not a hairline.
  const dotGeo = new THREE.CylinderGeometry(.16, .18, .06, 10), dotMat = new THREE.MeshStandardMaterial({ color: desertInk, roughness: 1 });
  const dots = options.desert ? new THREE.InstancedMesh(dotGeo, dotMat, 240) : null;
  if (dots) { dots.name = 'chart-trail'; dots.count = 0; scene.add(dots); }
  const placeUnits = () => options.desert ? desertPositions(view.units.length, aspect) : unitPositions(view.units, columns, aspect);
  const islands = new THREE.Group(), boat = new THREE.Group(), actor = new THREE.Group(); islands.name = 'chart-islands'; scene.add(islands, boat, actor);
  // The sand island a group shares (20a). The desert has no mesas (gate MAP fix 10: on a wide stage they stood cut at the
  // stage's edges as stray orange shapes; mock/hk-map.png has only sand and its ripples).
  const padGeo = new THREE.CylinderGeometry(6, 6.4, .3, 48), padMat = new THREE.MeshStandardMaterial({ color: C.sandPad, roughness: 1 });
  const pad = new THREE.Mesh(padGeo, padMat); pad.name = 'chart-sand-island'; pad.visible = false; pad.receiveShadow = true; pad.userData.plain = true; scene.add(pad);
  const islandName = (unit: ChartView['units'][number]): ModelName => ['meadow', 'garden', 'train'].includes(unit.scene ?? '') ? unit.scene as ModelName : 'dock';
  const allNames = [...new Set(initial.units.flatMap(unit => unit.cluster ?? [islandName(unit)]))];
  const islandNames = allNames.filter(name => !isDesertModel(name)) as ModelName[];
  const desertNames = allNames.filter(isDesertModel);
  // Pong rides the sand creature to a desert stop and sails the boat to a sea stop; a map loads only the one(s) it shows.
  const needsBoat = !options.desert && initial.units.some(unit => unit.ground !== 'sand');
  const needsRider = !!options.desert || initial.units.some(unit => unit.ground === 'sand');
  const guideNames: ModelName[] = [...new Set(initial.units.flatMap(unit => unit.scene === 'garden' ? ['tumtum', 'mok'] as const : learningGuide(unit.scene ?? 'unknown') ? [learningGuide(unit.scene ?? 'unknown')!] : []))] as ModelName[];
  const requested = [...islandNames, ...(needsBoat ? ['boat'] : []), ...guideNames] as ModelName[];
  const desertRequested: DesertModel[] = [...desertNames, ...(needsRider ? ['rider' as const] : [])];
  const earnedRequests: ReturnType<typeof requestEarnedCompanion>[] = [];
  // A stop's own colour (islandLooks.ts): its islands under a light wash, each tinted model made once and cloned per layout.
  const tintedModels = new Map<string, THREE.Object3D>(), tintMaterials: THREE.Material[] = [];
  const islandModel = (name: ModelName | DesertModel, tint?: string) => {
    // bca20099 (Art KNIGHT-PALE-DIAGNOSIS): the wash tells the shared generic islands apart; an authored island (the
    // desert places, Knight's own knight.glb) keeps its Blender colours, or Knight turned grey-lilac in both 3D views.
    const base = islandAssets.get(name) ?? islandAssets.values().next().value!; if (!islandTint(name, tint)) return base;
    const key = `${name}:${tint}`; let made = tintedModels.get(key);
    if (!made) {
      made = base.clone(true); const wash = new THREE.Color(tint); const copies = new Map<THREE.Material, THREE.Material>();
      made.traverse(node => { const mesh = node as THREE.Mesh; if (!mesh.isMesh) return;
        const copy = (material: THREE.Material) => { let done = copies.get(material); if (!done) { done = material.clone(); const coloured = done as THREE.MeshToonMaterial; coloured.color?.lerp(wash, .32); copies.set(material, done); tintMaterials.push(done); } return done; };
        mesh.material = Array.isArray(mesh.material) ? mesh.material.map(copy) : copy(mesh.material); });
      tintedModels.set(key, made);
    }
    return made;
  };
  // The stop's flag: a pole and a pennant in its colour (one geometry each, a material per colour), waving in life().
  const poleGeo = new THREE.CylinderGeometry(.04, .05, 1.9, 6).translate(0, .95, 0), poleMat = new THREE.MeshStandardMaterial({ color: C.flagPole });
  const pennantGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 1.85, 0, 0, 1.35, 0, .78, 1.6, 0], 3)); pennantGeo.computeVertexNormals();
  const flagMats = new Map<string, THREE.Material>(); const pennants: THREE.Mesh[] = [];
  const flagFor = (colour: string) => {
    let material = flagMats.get(colour); if (!material) { material = new THREE.MeshBasicMaterial({ color: colour, side: THREE.DoubleSide }); flagMats.set(colour, material); }
    const flag = new THREE.Group(); flag.add(new THREE.Mesh(poleGeo, poleMat)); const pennant = new THREE.Mesh(pennantGeo, material); flag.add(pennant); pennants.push(pennant); return flag;
  };
  // Part 2 fix pass 2: a course's own approved Toybox island picture (sea-map-r1, provenance.json), laid flat on the sea
  // like the chart's drawn islands (the overview looks down on it); one texture per picture.
  const stillGeo = new THREE.PlaneGeometry(5.6, 5.6).rotateX(-Math.PI / 2), stillMats = new Map<string, THREE.MeshBasicMaterial>();
  const stillIsland = (url: string) => {
    let material = stillMats.get(url);
    if (!material) {
      const texture = new THREE.TextureLoader().load(url); texture.colorSpace = THREE.SRGBColorSpace;
      material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, alphaTest: .04, depthWrite: false }); stillMats.set(url, material);
    }
    // Fix pass 9: the page draws the picture itself above the chart's paper and grid (one look for one map); here the plane
    // only holds its place, so the sign and Pong anchor to it as before.
    const mesh = new THREE.Mesh(stillGeo, material); mesh.position.y = .3; mesh.renderOrder = 2; mesh.name = 'chart-still-island'; material.colorWrite = false; return mesh;
  };
  const freeGeometry = () => {
    stillGeo.dispose(); stillMats.forEach(each => { each.map?.dispose(); each.dispose(); });
    tintMaterials.forEach(each => each.dispose()); flagMats.forEach(each => each.dispose()); poleGeo.dispose(); poleMat.dispose(); pennantGeo.dispose();
    for (const item of [waterGeo, waterMat, markerGeo, stoneGeo, route.geometry, routeMat, lit, dark, open, padGeo, padMat, dotGeo, dotMat]) item.dispose();
    dots?.dispose();
    ripples?.dispose();
  };
  const request = (() => {
    try { return loadModels(renderer, requested); }
    catch (error) { freeGeometry(); environment?.dispose(); light.shadow.dispose(); renderer.forceContextLoss(); renderer.dispose(); throw error; }
  })();
  const desertRequest = desertRequested.length ? loadDesertModels(desertRequested) : null;
  let loop: RenderLoop | undefined, disposed = false, paused = false, time = 0, view = initial;
  const islandAssets = new Map<string, THREE.Object3D>();
  let ship: THREE.Object3D | undefined, rider: THREE.Object3D | undefined;
  const guides = new Map<string, { root: THREE.Object3D; mixer: THREE.AnimationMixer; idle?: THREE.AnimationAction; wave?: THREE.AnimationAction; activity?: THREE.AnimationAction; stage: THREE.Group; nextAction: number; phase: string; groundY:number; facing:number }>();
  const islandGroups = new Map<string, THREE.Object3D>();
  let settledSelection: string | null = null, lastSettled: string | undefined;
  let lifeTick = 0;
  let boatY = 0, tier: Tier = 'medium', generation = 0, cameraGeneration = 0, lastBeat = -1;
  let positions = placeUnits(), moving = false;
  const meshTriangles = (geometry: THREE.BufferGeometry) => Math.floor((geometry.index?.count ?? geometry.getAttribute('position')?.count ?? 0) / 3);
  const modelTriangles = new WeakMap<THREE.Object3D, number>();
  const triangles = (root: THREE.Object3D | undefined) => {
    if (!root) return 0;
    const cached = modelTriangles.get(root);
    if (cached !== undefined) return cached;
    let count = 0;
    root.traverse(node => {
      if (node instanceof THREE.Mesh) count += meshTriangles(node.geometry) * (node instanceof THREE.InstancedMesh ? node.count : 1);
    });
    modelTriangles.set(root, count);
    return count;
  };
  const guidesFor = (unit: ChartView['units'][number]) => unit.scene === 'garden' ? ['tumtum', 'mok'] : [learningGuide(unit.scene ?? 'unknown')];
  const overviewCost = (ids: readonly string[]) => {
    const current = view.units.find(unit => unit.current);
    let count = 1000 + triangles(current?.ground === 'sand' ? rider : ship);
    const placed = new Set<string>();
    const pads = new Map<string, number>();
    for (const unit of view.units) {
      if (unit.group) pads.set(unit.group, (pads.get(unit.group) ?? 0) + 1);
      if (!ids.includes(unit.id)) continue;
      count += meshTriangles(markerGeo);
      if (unit.still) count += meshTriangles(stillGeo);
      else {
        if (unit.flag) count += meshTriangles(poleGeo) + meshTriangles(pennantGeo);
        for (const name of unit.cluster ?? [islandName(unit)]) count += triangles(islandAssets.get(name) ?? islandAssets.values().next().value);
      }
      if (tier !== 'low') for (const name of guidesFor(unit)) if (name && !placed.has(name)) {
        placed.add(name);
        count += triangles(guides.get(name)?.root);
      }
    }
    for (const members of pads.values()) if (members > 1) count += meshTriangles(padGeo);
    return count;
  };
  let detailed = new Set<string>();
  const detailedNow = () => (!view.selected && view.units.length <= 3) || options.desert
    ? new Set(view.units.map(unit => unit.id))
    : detailedIslands(view.units, view.selected, tier === 'low', view.highlighted,
      !view.selected && view.highlighted ? { limit: tier === 'low' ? 60_000 : 120_000, cost: overviewCost } : undefined);
  const finishArrival = () => {
    settledSelection = view.selected; layout();
    if (lastSettled !== view.selected) {
      lastSettled = view.selected;
      if (!paused && view.selected) guides.forEach(guide => { if (guide.root.visible && guide.wave) { guide.activity?.stop(); guide.phase='greeting'; guide.wave.reset().play(); if (guide.idle) guide.wave.crossFadeFrom(guide.idle,.4,false); } });
      settled?.(view.selected);
    }
  };
  const applyCamera = () => {
    const approach = Math.min(1,Math.max(0,camera.zoom-1));
    const radius = 34-10*approach, pitch = (.85-.27*approach)*(1-mapTilt) + 1.3*mapTilt + elevation;
    const safePitch = THREE.MathUtils.clamp(pitch, .2, 1.45);
    const centre = target.clone().add(panOffset);
    camera.position.copy(centre).add(new THREE.Vector3(Math.sin(azimuth)*Math.cos(safePitch)*radius, Math.sin(safePitch)*radius, Math.cos(azimuth)*Math.cos(safePitch)*radius)); camera.lookAt(centre); camera.updateMatrixWorld();
    options.onHeading?.(azimuth); if (chart) chart.uniforms.grid!.value = Math.abs(azimuth) > .01 ? 0 : 1;
    anchors?.(view.units.map((unit, index) => {
      const point = positions[index]!;
      const projected = new THREE.Vector3(point.x, 0, point.z).project(camera);
      const group = islandGroups.get(unit.id);
      let bottom = (1 - projected.y) * 50, left = Infinity, right = -Infinity, top = Infinity;
      if (group) {
        const box = new THREE.Box3().setFromObject(group);
        // Owner R7 E: a low-detail island still points labels at its own footprint, not at empty sea.
        if (box.isEmpty()) box.setFromCenterAndSize(group.getWorldPosition(new THREE.Vector3()), new THREE.Vector3(4.7, 2.5, 4.7));
        if (!box.isEmpty()) for (const x of [box.min.x,box.max.x]) for (const y of [box.min.y,box.max.y]) for (const z of [box.min.z,box.max.z]) {
          const at = new THREE.Vector3(x,y,z).project(camera); bottom = Math.max(bottom,(1-at.y)*50); top = Math.min(top,(1-at.y)*50); left = Math.min(left,(at.x+1)*50); right = Math.max(right,(at.x+1)*50);
        }
      }
      const framed = Number.isFinite(left);
      return { id: unit.id, x: (projected.x + 1) * 50, y: Math.min(94,bottom+3), detailed: detailed.has(unit.id),
        cx: framed ? (left + right) / 2 : (projected.x + 1) * 50, cy: framed ? (top + bottom) / 2 : (1 - projected.y) * 50, w: framed ? right - left : 12 };
    }));
  };
  /** The chart rolls out (1) or the camera tilts down into the sea (0); the ink fades with the tilt. */
  const tiltMap = (to: number, animate: boolean) => {
    if (!chart) return; const token = ++tiltToken;
    if (!animate || !loop || paused) { mapTilt = to; chart.uniforms.amount!.value = to; applyCamera(); loop?.wake(); return; }
    const from = mapTilt; let elapsed = 0;
    loop.animate(delta => {
      if (disposed || token !== tiltToken) return false;
      elapsed += Math.min(.1, delta) * 1000; const share = Math.min(1, elapsed / 900), eased = share * share * (3 - 2 * share);
      mapTilt = from + (to - from) * eased; chart!.uniforms.amount!.value = mapTilt; applyCamera(); return share < 1;
    });
  };
  function frameView(animate = false) {
    panOffset.set(0, 0, 0);
    const token = ++cameraGeneration; settledSelection = null; actor.visible = false;
    const focused = positions[view.units.findIndex(unit => unit.id === view.selected)];
    tiltMap(focused ? 0 : 1, animate);
    const width = Math.max(10, ...positions.map(point => Math.abs(point.x) * 2 + 6));
    // A tall desert (tablet, phone) frames a little more sand below: its last island stood on the stage's bottom edge.
    const depth = Math.max(9, ...positions.map(point => Math.abs(point.z) * 1.6 + 8)) + (options.desert && aspect < 1.3 ? 3 : 0);
    // MAP: the desert's and the sea's overview sits a little low on the stage (11% of it), so each island's sign has room
    // above it, as on the mock; the target rises, the view's up is cos(pitch .85) of it.
    const rise = (options.desert || options.lift) && !focused ? .22 : 0;
    // A group's shared sand island (the sea's three HKICO courses, radius 6.4) is framed whole, below the lifted view too:
    // at 768 it was cut by the stage's bottom-left edge.
    const padded = positions.filter((_, index) => { const key = view.units[index]?.group; return !!key && view.units.filter(unit => unit.group === key).length > 1; });
    const padHalf = Math.max(0, ...padded.map(point => Math.max(((Math.abs(point.slot.z) + 6.4) * .8 + .6) / (1 - rise), (Math.abs(point.slot.x) + 7.2) / aspect)));
    let halfHeight = Math.max(depth / 2, width / (2 * aspect), padHalf);
    const lift = rise ? halfHeight * rise / Math.cos(.85) : 0;
    destination.set(focused?.x ?? 0, focused ? .55 : lift, focused?.z ?? 0);
    if (options.lift && !options.desert && !focused && islandGroups.size) {
      // Fit the actual rotated models AND shared desert ground, not a centre-point estimate. This also accounts for
      // tall flags and clusters at the tablet edge. Leave a larger top gutter for the named signs above the islands.
      const pitch = THREE.MathUtils.clamp(.85 + elevation, .2, 1.45);
      const eye = new THREE.Vector3(Math.sin(azimuth) * Math.cos(pitch), Math.sin(pitch), Math.cos(azimuth) * Math.cos(pitch));
      const rotation = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(eye, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)));
      const inverse = rotation.clone().invert(), framed = new THREE.Box3();
      islands.updateMatrixWorld(true);
      islands.children.forEach(group => {
        if (!group.visible) return;
        const bounds = new THREE.Box3().setFromObject(group);
        // Owner R7 E: frame empty low-detail groups only by their real island footprint, not an oversized cube.
        if (bounds.isEmpty()) bounds.setFromCenterAndSize(group.getWorldPosition(new THREE.Vector3()), new THREE.Vector3(4.7, 2.5, 4.7));
        for (const x of [bounds.min.x, bounds.max.x]) for (const y of [bounds.min.y, bounds.max.y]) for (const z of [bounds.min.z, bounds.max.z]) {
          framed.expandByPoint(new THREE.Vector3(x, y, z).applyQuaternion(inverse));
        }
      });
      if (!framed.isEmpty()) {
        const size = framed.getSize(new THREE.Vector3()), centre = framed.getCenter(new THREE.Vector3());
        // The fit that keeps every island corner inside the 0.91 frame margin (scene.test.ts). E tightened this to enlarge
        // the islands and cropped them instead (projected x -0.97 / 0.99); island size is an open item, not solved here.
        halfHeight = Math.max(4.5, size.y / 1.48, size.x / (1.8 * aspect));
        centre.y += halfHeight * .16;
        destination.copy(centre.applyQuaternion(rotation));
      }
    }
    camera.left = -halfHeight * aspect; camera.right = halfHeight * aspect; camera.top = halfHeight; camera.bottom = -halfHeight;
    // A course's archipelago is wider than one module island: the camera comes less close.
    const wide = (view.units.find(unit => unit.id === view.selected)?.cluster?.length ?? 1) > 1 ? 1.9 : 1;
    zoomTo = focused ? halfHeight / Math.max(2.35, 3.05 / aspect) / wide : 1;
    if (!animate || !loop || paused) {
      moving = false; target.copy(destination); camera.zoom = zoomTo; camera.updateProjectionMatrix(); applyCamera(); if (islandAssets.size) finishArrival(); loop?.wake(); return;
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
    if (composer && chart) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(width, height); const ratio = renderer.getPixelRatio(); chart.uniforms.resolution!.value.set(width * ratio, height * ratio); }
    positions = placeUnits();
    layout(); frameView(continueMove);
  };
  const timeout = setTimeout(stop, 20_000);
  function stop() { if (!disposed) { failed(); dispose(); } }
  function layout() {
    if (!islandAssets.size || disposed) return;
    islands.clear(); islandGroups.clear(); pennants.length = 0; ++generation;
    // Overview keeps the 120k geometry budget; shadow passes are reserved for the focused island.
    renderer.shadowMap.enabled = tier !== 'low' && !!view.selected && settledSelection === view.selected;
    light.position.set(destination.x-8,15,destination.z+10); light.target.position.copy(destination);
    positions = placeUnits();
    // 20a: one sand island under each group's stops.
    const shown = (unit: ChartView['units'][number]) => !view.selected || settledSelection !== view.selected || unit.id === view.selected;
    new Set(view.units.map(unit => unit.group).filter(Boolean)).forEach(key => {
      const members = view.units.flatMap((unit, index) => unit.group === key ? [{ unit, point: positions[index]! }] : []);
      if (members.length < 2) return;
      const sand = pad.clone(); sand.visible = members.some(({ unit }) => shown(unit));
      const centre = members[0]!.point.slot;
      // One broad desert island, with a destination-sized berth for every HKICO course (MAP gate 9).
      sand.scale.set(Math.max(...members.map(({ point }) => Math.abs(point.x - centre.x) + 4)) / 6, 1, .8);
      sand.position.set(centre.x, -.2, centre.z); islands.add(sand);
    });
    detailed = detailedNow();
    const points: THREE.Vector3[] = [];
    boat.visible = false; actor.visible = !view.selected ? tier !== 'low' : settledSelection === view.selected;
    actor.position.set(0,0,0);
    guides.forEach(({root}) => { root.visible = false; });
    const placed = new Set<string>();
    const lamps: THREE.Mesh[] = [];
    view.units.forEach((unit, index) => {
      const { x, z, scale } = positions[index]!;
      // A grouped stop (20a) is drawn smaller on its shared island: its islands, lamp, flag and path together.
      const group = new THREE.Group(); group.position.set(x, 0, z); group.scale.setScalar(scale); islands.add(group); islandGroups.set(unit.id,group);
      group.visible = shown(unit);
      if (detailed.has(unit.id)) {
        // POSN scenes follow the same module topic as the player. Luau/unknown modules
        // use the neutral dock rather than claiming they contain a garden or train.
        // A course's archipelago puts each of its islands around the stop; a module is one island.
        const members = unit.still ? [] : unit.cluster ?? [islandName(unit)];
        if (unit.still) group.add(stillIsland(unit.still));
        members.forEach((name, k) => {
          const spot = clusterSpot(members.length, k), holder = new THREE.Group();
          holder.position.set(spot.x, 0, spot.z); holder.scale.setScalar(spot.scale); holder.add(islandModel(name, unit.tint).clone(true)); group.add(holder);
        });
        const lamp = new THREE.Mesh(markerGeo, unit.done > 0 ? lit : dark); lamp.position.set(1.1, 1.05, 0); group.add(lamp);
        // A still picture carries its own flag; a second pole would stand the plaque above the drawn island (fix pass 2).
        if (unit.flag && !unit.still) { const flag = flagFor(unit.flag); flag.position.set(-1.7, 0, -1.2); group.add(flag); }
        if (view.changed?.completed.includes(unit.id) || view.changed?.opened.includes(unit.id)) lamps.push(lamp);
      }
      points.push(new THREE.Vector3(x, .03, z + 1.9 * scale));
      if (unit.current && !view.selected) {
        // Pong's ride: the sand creature at a desert stop, the boat at a sea stop.
        const sand = unit.ground === 'sand' || !!options.desert;
        if (ship) ship.visible = !sand; if (rider) rider.visible = sand;
        boat.visible = !!(sand ? rider : ship); boat.position.set(x - 1.6 * scale, .05, z + 1.4 * scale); boatY = .05;
      }
      if (unit.id === view.selected) {
        view.path.forEach((node, i) => {
          const point = pathPoint(i), stone = new THREE.Mesh(stoneGeo, node.done ? lit : node.locked ? dark : open);
          stone.position.set(point.x * .45, .12, (point.z - 2.5) * .22); group.add(stone);

        });
      }
      if (unit.id === view.selected || (!view.selected && detailed.has(unit.id))) {
        const selectedGuides = unit.scene === 'garden' ? ['tumtum','mok'] : [learningGuide(unit.scene ?? 'unknown')];
        selectedGuides.forEach(name => {
          const guide = name && guides.get(name);
          if (guide && name && !placed.has(name)) {
            placed.add(name); guide.root.visible = true;
            // Use the native world's protected foot positions, not an arbitrary
            // foreground row. Keep people and props in the same metre scale.
            const native = name==='wun' ? [-.8,.27,1.2,2.05] : name==='tumtum' ? [-.7,.27,1.7,2.1] : name==='tao' ? [-.45,.27,2.7,2] : [1.2,.9,1.2,1.25];
            const home = unit.cluster ? (unit.cluster.includes(unit.scene as ModelName) ? unit.scene as ModelName : unit.cluster[0]!) : islandName(unit);
            const island = islandModel(home), spot = clusterSpot(unit.cluster?.length ?? 1, Math.max(0, unit.cluster?.indexOf(home) ?? 0));
            island.updateMatrix();
            guide.stage.position.set(native[0]!,native[1]!,native[2]!).applyMatrix4(island.matrix).multiplyScalar(spot.scale).add(new THREE.Vector3(x+spot.x,0,z+spot.z));
            guide.stage.scale.setScalar(spot.scale*island.scale.x*native[3]!/(name==='mok'?1.25:1.75));
            guide.groundY=guide.stage.position.y; guide.facing=island.rotation.y;
            guide.stage.rotation.y=guide.facing;
          }
        });
      }
    });
    route.geometry.dispose(); route.geometry = new THREE.BufferGeometry().setFromPoints(points); route.computeLineDistances();
    if (dots) {
      // Island centre to island centre, with the dots that would sit under an island left out.
      const centres = positions.map(point => ({ x: point.x, z: point.z }));
      const shownDots = trailDots(centres).filter(dot => centres.every(centre => Math.hypot(dot.x - centre.x, dot.z - centre.z) > 2.3)).slice(0, 240);
      const place = new THREE.Matrix4();
      shownDots.forEach((dot, k) => { place.makeTranslation(dot.x, -.24, dot.z); dots.setMatrixAt(k, place); });
      dots.count = shownDots.length; dots.instanceMatrix.needsUpdate = true; dots.visible = !view.selected || settledSelection !== view.selected;
    }
    canvas.dataset.stills = view.units.filter(unit => unit.still).map(unit => /island-(\w+)/.exec(unit.still!)?.[1] ?? 'still').join(' ');
    canvas.dataset.paper = String(!!chart);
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
    time += Math.min(.1, delta); const pose = lifePose(time); living?.tick(Math.min(.1, delta));
    pennants.forEach((pennant, k) => { pennant.rotation.y = Math.sin(time * 2.2 + k) * .35; });
    boat.position.y = boatY + pose.bob; boat.rotation.z = pose.bob * .2;
    guides.forEach((guide,name)=> {
      if (!actor.visible || !guide.root.visible) return;
      if (name==='mok') { guide.stage.position.y = guide.groundY + pose.bob * .5; guide.stage.rotation.y = guide.facing+pose.glance; }
      else {
        // Turn toward the task, then acknowledge the visitor, without snapping
        // the authored skeleton or restarting its idle at every frame.
        const workingTurn = name==='tumtum' ? -.35 : name==='tao' ? .3 : -.18;
        const facing = guide.facing+(guide.phase==='working' ? workingTurn : Math.sin(time*.35)*.06);
        guide.stage.rotation.y = THREE.MathUtils.damp(guide.stage.rotation.y,facing,4,Math.min(.1,delta));
      }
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
    light.shadow.dispose(); environment?.dispose(); living?.dispose(); made.forEach(each => each.dispose()); ramp?.dispose(); composer?.dispose();
    earnedRequests.forEach(item => item.dispose());
    freeGeometry(); request.dispose(); desertRequest?.dispose(); loop?.dispose();
    if (!loop) { renderer.forceContextLoss(); renderer.dispose(); } canvas.remove();
  }
  resize(canvas.clientWidth || 640, canvas.clientHeight || 450);
  host.appendChild(canvas);
  Promise.all([request.promise, desertRequest?.promise ?? Promise.resolve({} as Partial<Record<DesertModel, GLTF>>)]).then(async ([models, desert]) => {
    if (disposed) return; clearTimeout(timeout);
    const sources: [string, THREE.Object3D][] = [...islandNames.map(name => [name, models[name].scene] as [string, THREE.Object3D]),
      ...desertNames.map(name => [name, desert[name]!.scene] as [string, THREE.Object3D])];
    for (const [name, island] of sources) {
      island.traverse(object=>{if(object instanceof THREE.Mesh) {
        object.castShadow=true;object.receiveShadow=true;
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
          if (!(material instanceof THREE.MeshStandardMaterial)) continue;
          // Keep authored roughness/color and UVs. Grazing views of the garden
          // soil need anisotropy, while character atlases retain their safe sampler.
          if (material.map) material.map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
          if (/glow/i.test(material.name)) {material.emissive.copy(material.color);material.emissiveIntensity=.35;}
        }
      }});
      const size = new THREE.Box3().setFromObject(island).getSize(new THREE.Vector3());
      island.scale.multiplyScalar(4.7 / Math.max(.01, size.x, size.z)); island.position.y = 0; island.rotation.y = -Math.PI / 4; islandAssets.set(name, island);
    }
    if (needsBoat) { ship = (models as Partial<Record<ModelName, GLTF>>).boat!.scene; fitHeight(ship, .8); ship.name = 'chart-ship'; boat.add(ship); }
    if (needsRider && desert.rider) {
      // Pong on the sand creature (art/desert-map-r1): it faces +x, like the boat's heading on the map.
      rider = desert.rider.scene; fitHeight(rider, 1.05); rider.name = 'chart-rider';
      rider.traverse(object => { if (object instanceof THREE.Mesh) { object.castShadow = true; object.receiveShadow = true; } });
      boat.add(rider);
    }
    for (const name of guideNames) {
      const asset=models[name], root=asset.scene;
      if (initial.units.some(unit => unit.earned?.includes(name as Companion))) {
        const earned = requestEarnedCompanion(root, name as Companion, true);
        earnedRequests.push(earned); await earned.promise; if (disposed) return;
      }
      fitHeight(root,name==='mok'?1.25:1.75); root.name=`chart-guide-${name}`; const stage=new THREE.Group(); stage.add(root); actor.add(stage);
      root.traverse(object=>{if(object instanceof THREE.Mesh) {object.castShadow=true;object.receiveShadow=true;}});
      const mixer=new THREE.AnimationMixer(root), clip=asset.animations.find(c=>c.name==='idle')??asset.animations[0], waveClip=asset.animations.find(c=>c.name==='wave');
      const idle=clip?mixer.clipAction(clip).play():undefined, wave=waveClip?mixer.clipAction(waveClip).setLoop(THREE.LoopOnce,1):undefined;
      if(wave) wave.clampWhenFinished=true;
      const activityName = name==='wun' ? 'count' : name==='tumtum' ? 'plant' : name==='tao' ? 'timetable' : '';
      const activityClip=asset.animations.find(c=>c.name===activityName);
      const activity=activityClip ? mixer.clipAction(activityClip).setLoop(THREE.LoopOnce,1) : undefined;
      const guide={root,mixer,idle,wave,activity,stage,nextAction:1+guideNames.indexOf(name)*1.4,phase:'idle',groundY:0,facing:0};
      mixer.addEventListener('finished',event=>{if(event.action===wave && wave) {idle?.reset().play().crossFadeFrom(wave,.5,false);guide.phase='idle';guide.nextAction=time+2;}});
      if(activity) {activity.clampWhenFinished=true; mixer.addEventListener('finished',event=>{if(event.action===activity) {idle?.reset().play().crossFadeFrom(activity,.55,false);guide.phase='idle';guide.nextAction=time+3.5;}});}
      guides.set(name,guide);
    }
    loop = createRenderLoop({ canvas, renderer, draw: () => { if (composer) composer.render(); else renderer.render(scene, camera); }, deferProbe: true, onReady: ready, onLost: stop,
      resize, onTier(next) { tier = next; renderer.shadowMap.enabled = tier !== 'low'; layout(); applyCamera(); } });
    tier = loop.tier; renderer.shadowMap.enabled = tier !== 'low';
    if (ramp) {
      // Restyle the island and guide models themselves (the layout clones share their materials), then the sea and the life.
      const held = [...islandAssets.values()];
      const holding = new THREE.Group(); holding.add(...held); scene.add(holding);
      made.push(...stylizeScene(scene, color => { const toon = celShade(new THREE.MeshToonMaterial({ color, gradientMap: ramp })); made.push(toon); return toon; }, false, false));
      holding.remove(...held); holding.removeFromParent();
      if (options.desert) {
        // The desert keeps its sand (no sea life, no painted sea sky): the ground meets the sky colour, as on the sea map.
        scene.background = new THREE.Color(ground);
      } else {
        water.visible = false;
        const spots = placeUnits(); const reach = Math.max(8, ...spots.map(point => Math.hypot(point.x, point.z) + 4));
        // Fix pass 12 (r13 defect 4): the islets are placed for the FRAMED camera (after layout + frameView below); built
        // before it, they were placed for the start camera and stood cut at the chart's edge, over the column letters.
        buildSea = () => { living = livingWorld({ centre: new THREE.Vector3(0, 0, 0), radius: reach, tier, camera, sea: -.3, seed: 0xc4a7, ...(options.harbour ? { seaColor: ground } : {}), overhead: true, islets: false, clouds: false,
          keepClear: (x, z) => spots.some(point => Math.hypot(point.x - x, point.z - z) < 4.4), still: matchMedia('(prefers-reduced-motion: reduce)').matches });
        scene.add(living.group); };
      }
    }
    layout(); frameView(); buildSea?.(); loop.idle(paused ? null : life); loop.probe();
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
    orbit(dx,dy) {
      if (disposed || moving || !Number.isFinite(dx) || !Number.isFinite(dy)) return;
      azimuth = options.freeNavigation ? THREE.MathUtils.euclideanModulo(azimuth + dx + Math.PI, Math.PI * 2) - Math.PI : THREE.MathUtils.clamp(azimuth + dx,-.7,.7);
      const basePitch = (.85-.27*Math.min(1,Math.max(0,camera.zoom-1)))*(1-mapTilt) + 1.3*mapTilt;
      elevation = options.freeNavigation ? THREE.MathUtils.clamp(elevation + dy, .2-basePitch, 1.45-basePitch) : THREE.MathUtils.clamp(elevation + dy,-.18,.18);
      applyCamera(); loop?.wake();
    },
    pan(dx,dy) {
      if (!options.freeNavigation || disposed || moving || !Number.isFinite(dx) || !Number.isFinite(dy)) return;
      // Fractions of the viewport, in camera-relative ground axes: the chart follows the hand.
      const width = (camera.right-camera.left)/camera.zoom, height = (camera.top-camera.bottom)/camera.zoom;
      panOffset.x += -dx*width*Math.cos(azimuth) - dy*height*Math.sin(azimuth);
      panOffset.z += dx*width*Math.sin(azimuth) - dy*height*Math.cos(azimuth);
      panOffset.x = THREE.MathUtils.clamp(panOffset.x, -width, width);
      panOffset.z = THREE.MathUtils.clamp(panOffset.z, -height, height);
      applyCamera(); loop?.wake();
    },
    resetCamera() { if (!disposed && !moving) { azimuth=0; elevation=0; panOffset.set(0,0,0); applyCamera(); loop?.wake(); } },
    setPaused(value) { paused = value; loop?.idle(value ? null : life); if (value && moving) frameView(); }, dispose,
  };
}

/** C10b: still wind ripples on the sand, a light tile multiplied over the ground colour (none where 2D canvas is missing). */
function sandRipples(base: string, ink: string): THREE.CanvasTexture | null {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128;
  const g = canvas.getContext('2d'); if (!g) return null;
  g.fillStyle = base; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = ink; g.globalAlpha = .2; g.lineWidth = 2.2; g.lineCap = 'round';
  for (let row = 0; row < 6; row++) {
    const y = 10 + row * 21; g.beginPath();
    // Whole sine periods across the tile, so the ripples run on unbroken from tile to tile.
    for (let x = 0; x <= 128; x += 4) { const at = y + Math.sin((x / 128) * Math.PI * 4 + row) * 3.5; if (x) g.lineTo(x, at); else g.moveTo(x, at); }
    g.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas); texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.repeat.set(60, 60);
  texture.colorSpace = THREE.SRGBColorSpace; return texture;
}
