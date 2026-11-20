import { beaconArrivalCamera } from './beaconCamera';
import { signInCamera } from './signInCamera';
// Optional lazy scene. Local, fingerprinted art only; no auth, lesson or storage.
import * as THREE from 'three';
import { antialiasFor } from '@algorithmics/stage3d';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createJourneyAssets, AssetCancelled, type JourneyAssets, type StopIndex } from './assetManager';
import { dressStop, dressVoyage, MEADOW_SLIME_SPOTS, type StopLife, type VoyageLife } from './stationLife';
import { createRouteEnvironment } from './routeWorld';
import { createJourneySky } from './sky';
import { createMokMist } from './fog';
import type { DemoFrame } from './demo';
import { DPR_CAP, STOPS, JourneyQuality, clamp, nearestStop, probeTier, smooth, type JourneyRail, type Tier } from './rail';
import { dockArrivalCamera } from './dockCamera';
import { celMaterials, celShade, lookRenderer, pageLook, softRamp } from '@algorithmics/stage3d/look';
import { livingWorld, type LivingWorld } from '@algorithmics/stage3d/world';

/** Tone-mapping exposure of the sign-in dusk (the cel day look uses 1.3). */
export const EVENING_EXPOSURE = .82;

export type JourneyView = { calm: boolean; paused: boolean; sheet: boolean; signIn?: boolean; focus: number | null; held: boolean; demo?: DemoFrame | null; taps?: number[]; met?: number[] };
export type SceneCallbacks = {
  read: () => JourneyView;
  station: (index: number) => void;
  layout: (point: { x: number; y: number; visible: boolean }) => void;
  failed: () => void;
  ready: () => void;
  loading?: (state: StopLoading) => void;
};
export type StopLoading = { index: number; status: 'loading' | 'ready' | 'failed'; arrived: boolean };
export type JourneyScene = { wake: () => void; retryStop: () => void; dispose: () => void };
// Verified against the real scene graph, including three simultaneous pointer ripples.
export const ROUTE_TRIANGLE_RESERVE = 4_500;

/** The drawing size a page's second look settled on (1 = full); kept per page quality, so a remount does not probe again at full size. */
const drawScale = new WeakMap<object, number>();
/** The second look's drawing size: at most half the pixels across, and on a big screen no more pixels than a half-size
 *  1366 laptop draws (about 240 000), never under 0.3 across. */
export const SECOND_LOOK = .5, LOOK_PIXELS = 240_000;
export const secondLook = (width: number, height: number, ratio: number) => Math.max(.3, Math.min(SECOND_LOOK, Math.sqrt(LOOK_PIXELS / Math.max(1, width * height * ratio * ratio))));
export function mountJourney(host: HTMLElement, rail: JourneyRail, cb: SceneCallbacks, quality = new JourneyQuality(), requestAssets = createJourneyAssets): JourneyScene {
  const canvas = document.createElement('canvas');
  const antialias = antialiasFor(quality);
  const context = canvas.getContext('webgl2', { alpha: false, antialias, powerPreference: 'low-power' });
  if (!context) throw new Error('webgl2');
  const renderer = new THREE.WebGLRenderer({ canvas, context, antialias });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  // The cel look (?look=cel, the Owner 13 Oct): AgX colour and the soft toon on every model as it arrives, and the living
  // world (far islands, clouds, birds) travelling with the boat as a backdrop. The rail keeps the camera: no free look here.
  const style = pageLook(); lookRenderer(renderer, style);
  const ramp = style === 'cel' ? softRamp() : null; const celMade: { dispose(): void }[] = []; let living: LivingWorld | undefined; const livingFrom = new THREE.Vector3();
  const restyle = (root: THREE.Object3D) => { if (ramp) celMade.push(...celMaterials(root, color => celShade(new THREE.MeshToonMaterial({ color, gradientMap: ramp })))); };
  // Match the module preview's colour response without an extra tour-wide shadow pass.
  renderer.shadowMap.enabled = false;
  renderer.localClippingEnabled = true;
  renderer.setClearColor('#bacbdb');
  host.appendChild(canvas);
  canvas.setAttribute('aria-hidden', 'true');
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#bacbdb');
  scene.fog = new THREE.FogExp2('#b7c3c9', 0.012);
  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 240);
  const key = new THREE.DirectionalLight('#fff0d1', 2.7); key.position.set(-8, 20, 12);
  const fill = new THREE.DirectionalLight('#c9e2ff', .7); fill.position.set(9, 5, -6);
  scene.add(key, fill, new THREE.HemisphereLight('#e3f0ff', '#68776a', 1.35));
  const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>();
  const sky = createJourneySky(); scene.add(sky); geometries.add(sky.geometry); materials.add(sky.material);
  // The cel look's bright dusk (the islands' painted sky): warm horizon, clear blue above, thinner haze, a brighter sea.
  const fogDensity = ramp ? .006 : .012;
  if (ramp) {
    const tint = sky.material as THREE.ShaderMaterial;
    tint.uniforms.horizon!.value.set('#ffd2ae'); tint.uniforms.dusk!.value.set('#8aa6ef'); tint.uniforms.zenith!.value.set('#4f6bd8');
    (scene.fog as THREE.FogExp2).color.set('#f3d9c4'); scene.background = new THREE.Color('#ffd2ae'); renderer.setClearColor('#ffd2ae');
  }
  const geometry = <T extends THREE.BufferGeometry>(g: T) => { geometries.add(g); return g; };
  const material = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra }); materials.add(m); return m;
  };
  const dark = material('#394b69');
  const light = material('#fff0b8', { emissive: '#ffbc5c', emissiveIntensity: 0.55 });
  const blue = material('#558e97'), water = material(ramp ? '#63c3d6' : '#6a91b5', { metalness: 0.2, roughness: 0.5 });
  // Sign-in reads as the target picture's evening: the cel look's warm painted sky eases into the blue dusk with stars, and back on Back.
  const celSky = ramp ? { horizon: new THREE.Color('#ffd2ae'), dusk: new THREE.Color('#8aa6ef'), zenith: new THREE.Color('#4f6bd8'), fog: new THREE.Color('#f3d9c4'), sea: new THREE.Color('#63c3d6') } : null;
  const eveningSky = { horizon: new THREE.Color('#b7c3c9'), dusk: new THREE.Color('#627995'), zenith: new THREE.Color('#253952'), fog: new THREE.Color('#b7c3c9'), sea: new THREE.Color('#6a91b5') };
  let evening = 0;
  // Dusk is darker than the voyage's bright day: on sign-in the exposure eases down so the island's colours read deep
  // and clear, as in the target picture, instead of washed pale (gate S #5).
  const dayExposure = renderer.toneMappingExposure;
  const setEvening = (amount: number) => {
    if (!celSky) return;
    evening = amount;
    renderer.toneMappingExposure = dayExposure + (EVENING_EXPOSURE - dayExposure) * amount;
    const uniforms = (sky.material as THREE.ShaderMaterial).uniforms;
    for (const part of ['horizon', 'dusk', 'zenith'] as const) uniforms[part]!.value.copy(celSky[part]).lerp(eveningSky[part], amount);
    (scene.fog as THREE.FogExp2).color.copy(celSky.fog).lerp(eveningSky.fog, amount);
    if (scene.background instanceof THREE.Color) scene.background.copy(celSky.horizon).lerp(eveningSky.horizon, amount);
    water.color.copy(celSky.sea).lerp(eveningSky.sea, amount);
  };
  const cube = geometry(new THREE.BoxGeometry(1, 1, 1));
  const ball = geometry(new THREE.SphereGeometry(1, 12, 8));
  const hoopGeo = geometry(new THREE.TorusGeometry(4.6, 0.12, 5, 28));
  const shadowGeo = geometry(new THREE.CircleGeometry(1, 16));
  const shadowMat = new THREE.MeshBasicMaterial({ color: '#374e4e', transparent: true, opacity: 0.22, depthWrite: false }); materials.add(shadowMat);
  const mesh = (parent: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, sx = 1, sy = sx, sz = sx) => {
    const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); parent.add(o); return o;
  };
  // A lopsided set of bright/dark tabs makes rotation visible even in a graybox.
  const markRing = (ring: THREE.Object3D, radius: number) => {
    for (let i = 0; i < 3; i++) {
      const angle = i * 0.73;
      const tab = mesh(ring, cube, i === 0 ? light : dark, Math.cos(angle) * radius, Math.sin(angle) * radius, 0, 0.26, i === 0 ? 0.85 : 0.4, 0.3);
      tab.rotation.z = angle - Math.PI / 2;
    }
  };
  const blob = (parent: THREE.Object3D, x: number, z: number, radius = 0.8) => { const s = mesh(parent, shadowGeo, shadowMat, x, 0.3, z, radius); s.rotation.x = -Math.PI / 2; };
  // Authored, winding rail. Progress is the sole position input; jumps traverse this same curve.
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 8), new THREE.Vector3(0, 0, -8), new THREE.Vector3(-6, 0, -25),
    new THREE.Vector3(5, 0, -43), new THREE.Vector3(0, 0, -61), new THREE.Vector3(0, 0, -81),
    new THREE.Vector3(-5, 0, -103), new THREE.Vector3(4, 0, -123), new THREE.Vector3(0, 0, -143),
  ], false, 'catmullrom', 0.5);
  const sea = mesh(scene, geometry(new THREE.PlaneGeometry(400, 500)), water, 0, -0.12, -80); sea.rotation.x = -Math.PI / 2;
  const islands: THREE.Group[] = [], targets: THREE.Vector3[] = [];
  STOPS.forEach((p, i) => {
    const root = new THREE.Group(), point = path.getPoint(p);
    root.position.copy(point).add(new THREE.Vector3(i % 2 ? 7.5 : -7.5, 0, -1)); scene.add(root); islands.push(root);
    const friendX = i === 3 ? -.45 : i === 2 ? -.7 : i === 1 ? -.8 : 0;
    const friendZ = i === 3 ? 2.7 : i === 2 ? 1.7 : 1.2;
    targets.push(root.position.clone().add(new THREE.Vector3(friendX, 1.35, friendZ)));
    if (i > 0 && i < 5) blob(root, friendX, friendZ);
    if (i === 1) for (const [x, z] of MEADOW_SLIME_SPOTS) blob(root, x, z, .4);
  });
  const mist = createMokMist(); islands[4]!.add(mist.mesh); geometries.add(mist.geometry); materials.add(mist.material);
  const boat = new THREE.Group(); scene.add(boat);
  const lantern = mesh(boat, ball, light, 0, 1.35, -1.1, 0.09);
  lantern.name = 'boat-lantern-glow';
  const moon = mesh(scene, ball, light, -21, 29, -145, 5);
  // Re-gate S #2: a world-fixed moon landed behind the "Sign in as" pills at most sizes. It now keeps one spot in the open
  // sky: just under the measured top bar (--journey-top-end), in the gap between the place card and the doors on wide
  // screens and on the left on narrow ones, so no pill covers it at any size or stop.
  const moonAt = new THREE.Vector3();
  let skyTop = 0, skyRead = -Infinity;
  const placeMoon = (now: number, signIn: boolean) => {
    if (now - skyRead > 500) { skyRead = now; skyTop = typeof Element !== 'undefined' && host instanceof Element ? parseFloat(getComputedStyle(host).getPropertyValue('--journey-top-end')) || 0 : 0; }
    const h = host.clientHeight || 1, tanHalf = Math.tan(camera.fov * Math.PI / 360), far = 140;
    const radius = moon.scale.x / far / tanHalf * h / 2;
    const centre = Math.max((signIn ? 0 : skyTop) + 16 + radius, h * .12);
    // Phones frame the scene with a view offset (the picture shifts up by offsetY), so place the moon in the full frustum.
    const shift = camera.view?.enabled ? camera.view.offsetY * h / (camera.view.fullHeight || h) : 0;
    const y = 1 - 2 * (centre + shift) / h, x = camera.aspect > 1.2 ? -.05 : -.55;
    moonAt.set(x * tanHalf * camera.aspect * far, y * tanHalf * far, -far).applyQuaternion(camera.quaternion).add(camera.position);
    moon.position.copy(moonAt);
  };
  const beaconRing = mesh(islands[5]!, geometry(new THREE.RingGeometry(.95, 1, 32)), shadowMat, 0, .32, 0);
  beaconRing.rotation.x = -Math.PI / 2;
  const metLights = Array.from({ length: 4 }, (_, i) => mesh(islands[5]!, ball, light, -1.2 + i * .8, .7, 2.3, .11));
  const hoops = new THREE.Group(); hoops.name = 'navigation-hoops'; scene.add(hoops);
  const markedHoop = new THREE.Group(); mesh(markedHoop, hoopGeo, light, 0, 0, 0); markRing(markedHoop, 4.6); markedHoop.updateMatrixWorld(true);
  const hoopParts = markedHoop.children.map(child => (child as THREE.Mesh).geometry.clone().applyMatrix4(child.matrixWorld));
  const markedGeometry = geometry(mergeGeometries(hoopParts)); hoopParts.forEach(g => g.dispose());
  for (let i = 0; i < 7; i++) { const p = 0.51 + i * 0.016, h = mesh(hoops, markedGeometry, i % 2 ? light : blue, 0, 0, 0); h.position.copy(path.getPoint(p)).add(new THREE.Vector3(0, 3.6, 0)); h.lookAt(path.getPoint(p + 0.001).add(new THREE.Vector3(0, 3.6, 0))); }
  const projected = new THREE.Vector3(), desired = new THREE.Vector3(), look = new THREE.Vector3(), facing = new THREE.Vector3();
  const pointer = new THREE.Vector2(), ray = new THREE.Raycaster(), waterPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), .12);
  const rippleMaterial = new THREE.MeshBasicMaterial({ color: '#c8e0df', transparent: true, opacity: .65, depthWrite: false }); materials.add(rippleMaterial);
  const rippleGeometry = geometry(new THREE.RingGeometry(.9, 1, 24));
  const ripples = Array.from({ length: 3 }, () => { const mesh = new THREE.Mesh(rippleGeometry, rippleMaterial); mesh.rotation.x = -Math.PI / 2; mesh.visible = false; scene.add(mesh); return { mesh, age: 1 }; });
  let rippleIndex = 0;
  const pointAt = (event: PointerEvent) => { const bounds = host.getBoundingClientRect(); pointer.set(clamp((event.clientX - bounds.left) / bounds.width * 2 - 1, -1, 1), clamp((event.clientY - bounds.top) / bounds.height * 2 - 1, -1, 1)); };
  const ripple = (event: PointerEvent) => {
    const view = cb.read(); if (view.calm || view.paused || view.sheet) return;
    pointAt(event); ray.setFromCamera(new THREE.Vector2(pointer.x, -pointer.y), camera);
    const hit = ray.ray.intersectPlane(waterPlane, new THREE.Vector3());
    if (hit) { const ring = ripples[rippleIndex++ % ripples.length]!; ring.mesh.position.copy(hit); ring.mesh.position.y += .015; ring.age = 0; ring.mesh.visible = true; wake(); }
  };
  let disposed = false, visible = true, raf = 0, timer: ReturnType<typeof setTimeout> | undefined;
  let models: JourneyAssets | undefined, life: StopLife | undefined, voyage: VoyageLife | undefined, route: ReturnType<typeof createRouteEnvironment> | undefined, assetsReady = false;
  let activeStop: StopIndex | undefined, requestedStop: StopIndex | undefined, activation = false, generation = 0;
  let loadStatus: StopLoading['status'] = 'loading', pendingPaint = false, lastLoading = '';
  let loadTimer: ReturnType<typeof setTimeout> | undefined;
  let stopTimer: ReturnType<typeof setTimeout> | undefined;
  let notified = false;
  const ready = () => { if (!disposed && assetsReady && !probing && !notified) { notified = true; cb.ready(); } };
  let last = 0, station = -1, frames: number[] = [], tier: Tier = 'medium', probing = quality.tier === null, spin = 0, elapsed = 0, beaconArrival = 0, previousActive = false, probeFrames = quality.probeFrames;
  let previousFocus: number | null = null, previousSheet = false, previousCalm = false, dirty = true;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const nav = navigator as Navigator & { deviceMemory?: number };
  tier = quality.tier ?? (coarse ? 'low' : 'medium');
  let viewportWidth = 1;
  const resize = () => { if (disposed) return; const { width, height } = host.getBoundingClientRect(); viewportWidth = width; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, DPR_CAP[tier]) * (drawScale.get(quality) ?? 1)); renderer.setSize(Math.max(1, width), Math.max(1, height), false); camera.aspect = Math.max(1, width) / Math.max(1, height); if (!cb.read().signIn && (cb.read().sheet && width <= 900 || camera.aspect < .8)) camera.setViewOffset(width, height, 0, height * (cb.read().sheet && width <= 900 ? .16 : .18), width, height);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix(); dirty = true; wake(); };
  const cancel = () => { cancelAnimationFrame(raf); raf = 0; clearTimeout(timer); timer = undefined; last = 0; previousActive = false; };
  function wake() { if (!disposed && visible && !document.hidden && !raf) { clearTimeout(timer); timer = undefined; raf = requestAnimationFrame(frame); } }
  const dispose = () => { if (disposed) return; disposed = true; generation++; cancel(); clearTimeout(loadTimer); clearTimeout(stopTimer); life?.dispose(); voyage?.dispose(); route?.dispose(); models?.dispose(); living?.dispose(); celMade.forEach(each => each.dispose()); ramp?.dispose(); observer.disconnect(); intersect?.disconnect(); document.removeEventListener('visibilitychange', visibility); window.removeEventListener('resize', resize); resolution.removeEventListener('change', resolutionChanged); canvas.removeEventListener('webglcontextlost', lost); canvas.removeEventListener('pointermove', pointAt); canvas.removeEventListener('pointerdown', ripple); geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); renderer.dispose(); renderer.forceContextLoss(); canvas.remove(); host.removeAttribute('data-journey-render'); host.removeAttribute('data-assets'); host.removeAttribute('data-active-stop'); host.removeAttribute('data-stop-status'); };
  const fail = () => { dispose(); cb.failed(); };
  const reportLoading = () => {
    if (requestedStop === undefined) return;
    const arrived = !rail.moving && Math.abs(STOPS[requestedStop] - rail.progress) < .002;
    const key = `${requestedStop}:${loadStatus}:${arrived}`;
    if (key !== lastLoading) { lastLoading = key; host.dataset.stopStatus = loadStatus; cb.loading?.({index: requestedStop, status: loadStatus, arrived}); }
  };
  const requestStop = (index: StopIndex, retry = false) => {
    if (!models || disposed || !retry && requestedStop === index) return;
    generation++; requestedStop = index; activation = false; pendingPaint = false; clearTimeout(stopTimer);
    if (activeStop === index) { models.cancelPending(); loadStatus = 'ready'; reportLoading(); return; }
    loadStatus = 'loading'; if (retry) models.retry(index); else models.prepare(index);
    const token = generation;
    stopTimer = setTimeout(() => { if (disposed || token !== generation) return; generation++; models?.cancelPending(); loadStatus = 'failed'; activation = false; reportLoading(); dirty = true; wake(); }, 20_000);
    reportLoading();
  };
  const stageStop = () => {
    if (!models || !voyage) return;
    requestStop(rail.destination as StopIndex);
    if (requestedStop === undefined || activeStop === requestedStop || loadStatus !== 'loading' || activation) return;
    // Fetch ahead while departing; free the old decoded world before decoding its replacement.
    if (activeStop !== undefined && rail.moving && Math.abs(STOPS[activeStop] - rail.progress) <= .045) return;
    life?.dispose(); life = undefined; models.release(); activeStop = undefined; delete host.dataset.activeStop;
    activation = true; const token = generation, index = requestedStop;
    void models.activate(index).then(loaded => {
      if (disposed || token !== generation) return;
      life = dressStop(loaded, islands[index]!); restyle(islands[index]!); activeStop = index; host.dataset.activeStop = String(index);
      assetsReady = true; pendingPaint = true; clearTimeout(stopTimer); host.dataset.assets = 'ready'; dirty = true; last = 0; wake();
    }).catch(error => {
      if (disposed || token !== generation) return;
      activation = false; clearTimeout(stopTimer);
      if (!(error instanceof AssetCancelled)) { loadStatus = 'failed'; reportLoading(); dirty = true; wake(); }
    });
  };
  function frame(now: number) {
    raf = 0; if (disposed || !visible || document.hidden) return;
    try {
      const view = cb.read(), firstFrame = !last, gap = last ? now - last : 16.67, dt = Math.min(100, gap); last = now;
      if (view.sheet !== previousSheet) resize();
      const calm = view.calm || view.paused, active = rail.moving || camera.position.distanceTo(desired) > 0.005;
      if (calm && rail.moving) rail.go(rail.destination, true);
      if (!view.sheet && !view.paused) rail.tick(dt);
      if (!calm) elapsed += dt / 1000;
      stageStop(); reportLoading();
      const p = rail.progress, index = rail.moving ? rail.destination : nearestStop(p);
      if (index !== station) { station = index; cb.station(index); dirty = true; if (index === 5) beaconArrival = elapsed; }
      // Low spends its geometry budget on the island being visited, not distant scenery.
      islands.forEach((isle, i) => { isle.visible = i === activeStop; });
      life?.setOutlines(tier !== 'low');
      voyage?.setOutlines(tier !== 'low');
      voyage?.tick(dt / 1000, index, calm, activeStop === index && !rail.moving && Math.abs(STOPS[index]! - p) < .002);
      life?.tick(elapsed, dt / 1000, calm, view.focus, view.signIn ? null : view.demo ?? null, view.taps ?? [], pointer);
      const beaconAge = elapsed - beaconArrival;
      beaconRing.visible = index === 5; beaconRing.scale.setScalar(calm ? 2.5 : 1 + Math.min(1.5, beaconAge * .8));
      metLights.forEach((lamp, i) => { lamp.visible = index === 5 && !!view.met?.includes(i + 1) && (calm || beaconAge >= i * .2); });
      for (const ripple of ripples) { if (!calm) ripple.age += dt / 1000; ripple.mesh.visible = ripple.age < .8; ripple.mesh.scale.setScalar(.15 + ripple.age * 1.3); }
      hoops.visible = !view.sheet && p > 0.45 && p < 0.76;
      const point = path.getPoint(p), ahead = path.getPoint(Math.min(1, p + 0.015)), tangent = ahead.clone().sub(point).normalize();
      boat.position.copy(point); boat.position.y = 0.12 + (calm ? 0 : Math.sin(elapsed * 1.7) * 0.055); boat.rotation.y = Math.atan2(-tangent.x, -tangent.z);
      lantern.scale.setScalar(.09 * (view.held ? 1.8 : 1));
      desired.copy(point).addScaledVector(tangent, -6.5); desired.y = 2.0;
      facing.copy(ahead).addScaledVector(tangent, 4); facing.y = 1.1;
      const proximity = activeStop === index ? 1 - smooth(Math.abs(STOPS[index]! - p) / 0.038) : 0;
      // Portrait reserves the upper scene for the friend, above the fixed caption.
      // Off-axis projection preserves a level view rather than tilting down at a hat.
      const planting = index === 2 && !!life?.gardenActive;
      const trainDemo = view.focus === 3 && view.sheet, bottomSheet = view.sheet && viewportWidth <= 900;
      const land = trainDemo ? islands[3]!.position.clone().add(new THREE.Vector3(0, 1.35, .3)) : planting ? islands[2]!.position.clone().add(new THREE.Vector3(0, 1.35, .3)) : targets[index]!, portrait = bottomSheet || camera.aspect < 0.8;
      const focus = activeStop === index && view.focus !== null && view.sheet;
      // Frame the inspection point: queued cars enter from the side, checked cars leave.
      const landCamera = land.clone().add(trainDemo && bottomSheet
        ? new THREE.Vector3(.5, 1.8, Math.max(9, 6 / (2 * Math.tan(camera.fov * Math.PI / 360) * camera.aspect)))
        : portrait
        ? new THREE.Vector3(3.2, .8, 10.5)
        : new THREE.Vector3(focus && !planting && !trainDemo ? 2.4 : 4.5, trainDemo ? 3.2 : planting ? 3 : focus ? .6 : 1.8, trainDemo ? 10 : focus && !planting ? 4.8 : 7.5));
      const arrivalFrame = index === 0 ? dockArrivalCamera(islands[0]!.position, camera.aspect, camera.fov) : index === 5 && portrait ? beaconArrivalCamera(islands[5]!.position) : null;
      desired.lerp(arrivalFrame?.position ?? landCamera, focus ? 1 : proximity);
      facing.lerp(arrivalFrame?.target ?? land.clone().add(new THREE.Vector3(trainDemo && !portrait ? 1.8 : focus && !portrait ? 1.45 : 0, 0, 0)), focus ? 1 : proximity);
      if (view.signIn) {
        const frame = signInCamera(islands[index]!.position, camera.aspect, camera.fov);
        desired.copy(frame.position); facing.copy(frame.target);
        // A slow drift around Mok keeps the sign-in island alive while you type (gate S #6); calm and Pause hold it.
        if (!calm) { desired.x += Math.sin(elapsed * .23) * .45; desired.y += Math.sin(elapsed * .31) * .16; facing.y += Math.sin(elapsed * .4) * .06; }
      }
      if (!calm && !coarse && index === 0 && !view.sheet && view.focus === null) { facing.x += pointer.x * .25; facing.y -= pointer.y * .13; }
      if (calm || firstFrame || dirty && previousCalm) { camera.position.copy(desired); look.copy(facing); }
      else { const k = 1 - Math.exp(-dt / (focus ? 180 : 140)); camera.position.lerp(desired, k); look.lerp(facing, k); }
      camera.lookAt(look); // Always level: no camera roll, even when the tunnel turns.
      sky.position.copy(camera.position);
      if (living) { living.group.position.set(camera.position.x - livingFrom.x, 0, camera.position.z - livingFrom.z); if (!calm) living.tick(dt / 1000); }
      // Sign-in keeps Mok's fog as a ring around him (the target picture), not a veil over the close camera (gate S #5).
      mist.update(camera, elapsed, view.held && index === 4, dt / 1000, view.paused, view.calm, view.signIn);
      route?.update(camera.position, view.sheet);
      // Leave a comfort margin below the 90°/s ceiling when an independent observer samples frames.
      if (!calm) { const maxSpin = 75 * Math.PI / 180; spin += clamp(rail.velocity * 8, -maxSpin, maxSpin) * dt / 1000; hoops.children.forEach(h => { h.rotation.z = spin; }); }
      if (!calm) { moon.scale.setScalar(5 + (index === 5 ? Math.sin(elapsed * .6) * .06 : 0)); }
      placeMoon(now, !!view.signIn);
      (scene.fog as THREE.FogExp2).density = fogDensity;
      if (celSky && evening !== (view.signIn ? 1 : 0)) {
        const to = view.signIn ? 1 : 0, next = evening + (to - evening) * (1 - Math.exp(-dt / 250));
        setEvening(calm || Math.abs(to - next) < .002 ? to : next);
      }
      if (assetsReady && probing && frames.length < 60) {
        frames.push(gap); probeFrames = frames.length;
        // A slow first look (a laptop's weak graphics, a large screen) gets one second chance at half the drawing size before
        // Lite: the island stays live, a little softer (P1/S item 4: 1366 fell to the still grid, 1440 flickered between).
        // 20 frames over 100 ms already say Lite at full size, so the second look starts without waiting for 60.
        const hopeless = frames.length === 20 && [...frames].sort((a, b) => a - b)[10]! > 100;
        if (!coarse && !drawScale.has(quality) && (hopeless || frames.length === 60 && probeTier(frames, coarse, nav.hardwareConcurrency, nav.deviceMemory) === 'lite')) {
          const { width, height } = host.getBoundingClientRect();
          drawScale.set(quality, secondLook(width, height, Math.min(devicePixelRatio || 1, DPR_CAP[tier]))); frames = []; probeFrames = 0; resize();
        } else if (frames.length === 60) { tier = probeTier(frames, coarse, nav.hardwareConcurrency, nav.deviceMemory); probing = false; if (tier === 'lite') { fail(); return; } if ((drawScale.get(quality) ?? 1) < 1) tier = 'low'; quality.limit(tier); quality.probeFrames = probeFrames; frames = []; resize(); ready(); }
      } else if (previousActive && !calm && !view.sheet) {
        // Preserve actual busy samples across short rests, without measuring the idle scheduler.
        if (quality.recordBusy(gap)) { tier = quality.tier!; resize(); }
      }
      if (probing || active || !calm || dirty || view.focus !== previousFocus || view.sheet !== previousSheet || calm !== previousCalm) {
        const renderStart = performance.now(); renderer.render(scene, camera);
        canvas.dataset.renderMs = (performance.now() - renderStart).toFixed(2); canvas.dataset.fps = (1000 / gap).toFixed(1);
        canvas.dataset.tier = tier; canvas.dataset.tris = String(renderer.info.render.triangles); canvas.dataset.calls = String(renderer.info.render.calls);
        const pos = targets[index]!; projected.copy(pos);
        // The front fan occupies Wun's former feet anchor. Put its Meet control
        // ahead of the whole group so the DOM button cannot cover a slime face.
        if (index === 1 && viewportWidth > 600) projected.copy(islands[1]!.position).add(new THREE.Vector3(.2, .25, 3.8));
        else projected.y = islands[index]!.position.y + .25;
        projected.project(camera);
        cb.layout({ x: (projected.x + 1) * host.clientWidth / 2, y: (1 - projected.y) * host.clientHeight / 2, visible: activeStop === index && loadStatus === 'ready' && projected.z < 1 && Math.abs(projected.x) < 0.9 && Math.abs(projected.y) < 0.9 });
        host.dataset.journeyRender = 'webgl2'; host.dataset.tier = tier; host.dataset.progress = p.toFixed(5);
        host.dataset.drawCalls = String(renderer.info.render.calls); host.dataset.triangles = String(renderer.info.render.triangles);
        host.dataset.hoopSpin = spin.toFixed(6); host.dataset.cameraRoll = '0'; host.dataset.probeFrames = String(probeFrames);
        if (pendingPaint) { pendingPaint = false; loadStatus = 'ready'; activation = false; reportLoading(); ready(); }
      }
      const continuous = probing && assetsReady || rail.moving || (!calm && (camera.position.distanceTo(desired) > 0.005 || !!view.demo?.running || !!life?.gardenActive));
      previousActive = continuous && !calm && !view.sheet; previousFocus = view.focus; previousSheet = view.sheet; previousCalm = calm; dirty = false;
      if (continuous) wake();
      else if (!calm) timer = setTimeout(wake, 1000 / 24); // Timer only wakes rAF; rendering happens exclusively in frame().
    } catch { fail(); }
  }
  const visibility = () => { if (document.hidden) cancel(); else { dirty = true; wake(); } };
  const lost = (event: Event) => { event.preventDefault(); fail(); };
  let resolution = matchMedia(`(resolution: ${devicePixelRatio || 1}dppx)`);
  const resolutionChanged = () => {
    resolution.removeEventListener('change', resolutionChanged);
    resolution = matchMedia(`(resolution: ${devicePixelRatio || 1}dppx)`);
    resolution.addEventListener('change', resolutionChanged); resize();
  };
  resolution.addEventListener('change', resolutionChanged); window.addEventListener('resize', resize);
  const observer = new ResizeObserver(resize); observer.observe(host);
  const intersect = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => { visible = entries[0]?.isIntersecting ?? true; if (visible) wake(); else cancel(); }); intersect?.observe(host);
  document.addEventListener('visibilitychange', visibility); canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('pointermove', pointAt); canvas.addEventListener('pointerdown', ripple);
  camera.position.set(0, 8, 14); look.copy(path.getPoint(STOPS[0]));
  resize(); wake();
  loadTimer = setTimeout(fail, 20_000);
  try { models = requestAssets(renderer); } catch { fail(); return { wake: () => {}, retryStop: () => {}, dispose }; }
  void models.core.then(loaded => {
    if (disposed) return;
    route = createRouteEnvironment(loaded.route, path, targets); scene.add(route.root);
    voyage = dressVoyage(loaded, boat); restyle(route.root); restyle(boat);
    if (ramp) {
      living = livingWorld({ centre: camera.position.clone().setY(0), radius: 26, tier: tier === 'lite' ? 'low' : tier, camera, sunHidden: true, seed: 0x10a1, still: matchMedia('(prefers-reduced-motion: reduce)').matches });
      livingFrom.copy(camera.position); scene.add(living.group);
    }
    clearTimeout(loadTimer); requestStop(rail.destination as StopIndex); stageStop(); dirty = true; wake();
  }).catch(() => { if (!disposed) fail(); });
  return { wake: () => { dirty = true; wake(); }, retryStop: () => { requestStop(rail.destination as StopIndex, true); stageStop(); dirty = true; wake(); }, dispose };
}
