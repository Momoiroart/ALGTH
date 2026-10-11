// Lazy entry point. No React/auth/lesson dependencies, no external assets, requests or storage.
import * as THREE from 'three';
import { DPR_CAP, STOPS, JourneyQuality, clamp, nearestStop, probeTier, smooth, type JourneyRail, type Tier } from './rail';

export type JourneyView = { calm: boolean; paused: boolean; sheet: boolean; focus: number | null; held: boolean };
export type SceneCallbacks = {
  read: () => JourneyView;
  station: (index: number) => void;
  layout: (point: { x: number; y: number; visible: boolean }) => void;
  failed: () => void;
  ready: () => void;
};
export type JourneyScene = { wake: () => void; dispose: () => void };

export function mountJourney(host: HTMLElement, rail: JourneyRail, cb: SceneCallbacks, quality = new JourneyQuality()): JourneyScene {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!context) throw new Error('webgl2');
  const renderer = new THREE.WebGLRenderer({ canvas, context, antialias: false });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor('#cadad8');
  host.appendChild(canvas);
  canvas.setAttribute('aria-hidden', 'true');
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#cadad8');
  scene.fog = new THREE.FogExp2('#cadad8', 0.019);
  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 240);
  const key = new THREE.DirectionalLight('#fff0d1', 2.4); key.position.set(-8, 20, 12);
  scene.add(key, new THREE.HemisphereLight('#d5e5f3', '#5c6c67', 2.2));
  const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>();
  const geometry = <T extends THREE.BufferGeometry>(g: T) => { geometries.add(g); return g; };
  const material = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra }); materials.add(m); return m;
  };
  const stone = material('#9daaa3'), ground = material('#c0c7b5'), dark = material('#53666a');
  const wood = material('#9d8b78'), figure = material('#e2d6c5'), light = material('#ffdda0', { emissive: '#ffbc5c', emissiveIntensity: 0.55 });
  const blue = material('#83a8bc'), water = material('#70989c', { metalness: 0.25, roughness: 0.38 });
  const cube = geometry(new THREE.BoxGeometry(1, 1, 1));
  const ball = geometry(new THREE.SphereGeometry(1, 12, 8));
  const capsule = geometry(new THREE.CapsuleGeometry(0.55, 0.9, 4, 8));
  const cylinder = geometry(new THREE.CylinderGeometry(1, 1, 1, 16));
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
  const blob = (parent: THREE.Object3D, x: number, z: number, radius = 0.8) => { const s = mesh(parent, shadowGeo, shadowMat, x, 0.69, z, radius); s.rotation.x = -Math.PI / 2; };
  // Authored, winding rail. Progress is the sole position input; jumps traverse this same curve.
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 8), new THREE.Vector3(0, 0, -8), new THREE.Vector3(-6, 0, -25),
    new THREE.Vector3(5, 0, -43), new THREE.Vector3(0, 0, -61), new THREE.Vector3(0, 0, -81),
    new THREE.Vector3(-5, 0, -103), new THREE.Vector3(4, 0, -123), new THREE.Vector3(0, 0, -143),
  ], false, 'catmullrom', 0.5);
  const sea = mesh(scene, geometry(new THREE.PlaneGeometry(400, 500)), water, 0, -0.12, -80); sea.rotation.x = -Math.PI / 2;
  const far = new THREE.Group(); scene.add(far);
  for (let i = 0; i < 10; i++) mesh(far, geometry(new THREE.ConeGeometry(12 + i % 3 * 4, 13 + i % 4 * 4, 5)), stone, (i % 2 ? -1 : 1) * (38 + i % 3 * 5), 5, -i * 19);
  const islands: THREE.Group[] = [], actors: THREE.Object3D[] = [], targets: THREE.Vector3[] = [];
  const rings: THREE.Object3D[] = [];
  STOPS.forEach((p, i) => {
    const root = new THREE.Group(), point = path.getPoint(p);
    root.position.copy(point).add(new THREE.Vector3(i % 2 ? 7.5 : -7.5, 0, -1)); scene.add(root); islands.push(root);
    mesh(root, cylinder, stone, 0, -0.8, 0, 5.8, 2.8, 4.9);
    mesh(root, cylinder, ground, 0, 0.46, 0, 5.9, 0.35, 5);
    const ring = mesh(root, geometry(new THREE.TorusGeometry(1.05, 0.045, 4, 28)), light, 0, 0.72, 0); ring.rotation.x = -Math.PI / 2; rings.push(ring);
    const actor = new THREE.Group(); actor.position.set(0, 1.85, 0); root.add(actor); actors.push(actor);
    if (i > 0 && i < 5) { mesh(actor, capsule, i === 4 ? blue : figure, 0, 0, 0); mesh(actor, ball, dark, 0, 0.45, 0.51, 0.08); blob(root, 0, 0); }
    else { mesh(actor, cylinder, wood, 0, -0.3, 0, 0.35, 2.4, 0.35); mesh(actor, ball, light, 0, 1.1, 0, 0.65); }
    targets.push(root.position.clone().add(new THREE.Vector3(0, 1.8, 0)));
    // Capsule stand-ins are clustered in depth, never arranged on a horizontal line.
    if (i === 1) for (let j = 0; j < 3; j++) { const a = j * Math.PI * 2 / 3; mesh(root, ball, blue, Math.cos(a) * 2.4, 1, Math.sin(a) * 2.4, 0.65, 0.45, 0.65); blob(root, Math.cos(a) * 2.4, Math.sin(a) * 2.4, 0.6); }
    if (i === 2) { for (let j = 0; j < 4; j++) mesh(root, cube, wood, Math.sin(j) * 2.5, 0.7, j - 2, 0.65, 0.15, 0.6); const gate = mesh(root, hoopGeo, blue, -3.7, 3.9, 0, 0.7); gate.name = 'moon-gate'; markRing(gate, 4.6); }
    if (i === 3) { mesh(root, cube, wood, -2, 3, -2, 12, 0.3, 1.7); for (let j = 0; j < 4; j++) mesh(root, cube, dark, j * 1.5 - 4, 3.7, -2, 1.2, 1, 1); }
    if (i === 4) for (let j = 0; j < 3; j++) mesh(root, ball, blue, j * 2 - 2, 1.1, j - 2, 1.4, 0.75, 1.2);
  });
  // Repeated posts/reeds in one draw call; aligned beside, not across, the navigation channel.
  const posts = new THREE.InstancedMesh(cube, wood, 64), dummy = new THREE.Object3D();
  for (let i = 0; i < 64; i++) { const p = path.getPoint(i / 63); dummy.position.copy(p).add(new THREE.Vector3(i % 2 ? 3.4 : -3.4, 0.45, 0)); dummy.scale.set(0.13, 1.2 + i % 3 * 0.2, 0.13); dummy.updateMatrix(); posts.setMatrixAt(i, dummy.matrix); } scene.add(posts);
  const boat = new THREE.Group(); scene.add(boat);
  mesh(boat, cube, wood, 0, 0.3, 0, 1.4, 0.55, 2.7); mesh(boat, cylinder, dark, 0, 0.9, -0.9, 0.06, 1, 0.06);
  const lantern = mesh(boat, ball, light, 0, 1.5, -0.9, 0.22);
  const hoops = new THREE.Group(); scene.add(hoops);
  for (let i = 0; i < 7; i++) { const p = 0.51 + i * 0.016, h = mesh(hoops, hoopGeo, i % 2 ? light : blue, 0, 0, 0); markRing(h, 4.6); h.position.copy(path.getPoint(p)).add(new THREE.Vector3(0, 3.6, 0)); h.lookAt(path.getPoint(p + 0.001).add(new THREE.Vector3(0, 3.6, 0))); }
  const projected = new THREE.Vector3(), desired = new THREE.Vector3(), look = new THREE.Vector3(), facing = new THREE.Vector3();
  let disposed = false, visible = true, raf = 0, timer: ReturnType<typeof setTimeout> | undefined;
  let last = 0, station = -1, frames: number[] = [], tier: Tier = 'medium', probing = quality.tier === null, spin = 0, elapsed = 0, previousActive = false, probeFrames = quality.probeFrames;
  let previousFocus: number | null = null, previousSheet = false, previousCalm = false, dirty = true;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const nav = navigator as Navigator & { deviceMemory?: number };
  tier = quality.tier ?? (coarse ? 'low' : 'medium');
  const resize = () => { if (disposed) return; const { width, height } = host.getBoundingClientRect(); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, DPR_CAP[tier])); renderer.setSize(Math.max(1, width), Math.max(1, height), false); camera.aspect = Math.max(1, width) / Math.max(1, height); camera.updateProjectionMatrix(); dirty = true; wake(); };
  const cancel = () => { cancelAnimationFrame(raf); raf = 0; clearTimeout(timer); timer = undefined; last = 0; previousActive = false; };
  function wake() { if (!disposed && visible && !document.hidden && !raf) { clearTimeout(timer); timer = undefined; raf = requestAnimationFrame(frame); } }
  const dispose = () => { if (disposed) return; disposed = true; cancel(); observer.disconnect(); intersect?.disconnect(); document.removeEventListener('visibilitychange', visibility); window.removeEventListener('resize', resize); resolution.removeEventListener('change', resolutionChanged); canvas.removeEventListener('webglcontextlost', lost); geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); renderer.dispose(); renderer.forceContextLoss(); canvas.remove(); host.removeAttribute('data-journey-render'); };
  const fail = () => { dispose(); cb.failed(); };
  function frame(now: number) {
    raf = 0; if (disposed || !visible || document.hidden) return;
    try {
      const view = cb.read(), firstFrame = !last, gap = last ? now - last : 16.67, dt = Math.min(100, gap); last = now;
      const calm = view.calm || view.paused, active = rail.moving || camera.position.distanceTo(desired) > 0.005;
      if (calm && rail.moving) rail.go(rail.destination, true);
      if (!view.sheet && !view.paused) rail.tick(dt);
      if (!calm) elapsed += dt / 1000;
      const p = rail.progress, index = nearestStop(p);
      if (index !== station) { station = index; cb.station(index); dirty = true; }
      islands.forEach((isle, i) => { isle.visible = Math.abs(i - index) <= 1; rings[i]!.visible = view.focus === i; });
      hoops.visible = p > 0.45 && p < 0.76;
      const point = path.getPoint(p), ahead = path.getPoint(Math.min(1, p + 0.015)), tangent = ahead.clone().sub(point).normalize();
      boat.position.copy(point); boat.position.y = 0.12 + (calm ? 0 : Math.sin(elapsed * 1.7) * 0.055); boat.rotation.y = Math.atan2(-tangent.x, -tangent.z);
      lantern.scale.setScalar(view.held ? 1.8 : 1);
      desired.copy(point).addScaledVector(tangent, -6.5); desired.y = 2.0;
      facing.copy(ahead).addScaledVector(tangent, 4); facing.y = 1.1;
      const proximity = 1 - smooth(Math.abs(STOPS[index]! - p) / 0.038);
      // An arrival pushes to eye level on land. Portrait has its own close framing.
      const land = targets[index]!, portrait = camera.aspect < 0.8;
      const landCamera = land.clone().add(new THREE.Vector3(portrait ? 3.8 : 5.5, portrait ? 1.05 : 0.75, portrait ? 7.8 : 7.5));
      const focus = view.focus !== null && view.sheet;
      desired.lerp(landCamera, focus ? 1 : proximity);
      facing.lerp(land.clone().add(new THREE.Vector3(focus && !portrait ? 2.4 : 0, focus && portrait ? -0.9 : 0, 0)), focus ? 1 : proximity);
      if (calm || firstFrame || dirty && previousCalm) { camera.position.copy(desired); look.copy(facing); }
      else { const k = 1 - Math.exp(-dt / (focus ? 180 : 140)); camera.position.lerp(desired, k); look.lerp(facing, k); }
      camera.lookAt(look); // Always level: no camera roll, even when the tunnel turns.
      if (!calm) { spin += clamp(rail.velocity * 8, -Math.PI / 2, Math.PI / 2) * dt / 1000; hoops.children.forEach(h => { h.rotation.z = spin; }); }
      if (!calm && !view.paused) actors[index]!.rotation.y = Math.sin(elapsed * 0.5) * 0.15;
      const gate = islands[2]!.getObjectByName('moon-gate'); if (gate) gate.rotation.z = calm ? 0 : clamp((p - 0.38) / 0.12) * Math.PI / 2;
      (scene.fog as THREE.FogExp2).density = index === 4 && !view.held ? 0.038 : 0.019;
      if (probing && frames.length < 60) {
        frames.push(gap); probeFrames = frames.length;
        if (frames.length === 60) { tier = probeTier(frames, coarse, nav.hardwareConcurrency, nav.deviceMemory); probing = false; if (tier === 'lite') { fail(); return; } quality.limit(tier); quality.probeFrames = probeFrames; frames = []; resize(); cb.ready(); }
      } else if (previousActive && !calm && !view.sheet) {
        // Preserve actual busy samples across short rests, without measuring the idle scheduler.
        if (quality.recordBusy(gap)) { tier = quality.tier!; resize(); }
      }
      if (probing || active || !calm || dirty || view.focus !== previousFocus || view.sheet !== previousSheet || calm !== previousCalm) {
        const renderStart = performance.now(); renderer.render(scene, camera);
        canvas.dataset.renderMs = (performance.now() - renderStart).toFixed(2); canvas.dataset.fps = (1000 / gap).toFixed(1);
        canvas.dataset.tier = tier; canvas.dataset.tris = String(renderer.info.render.triangles); canvas.dataset.calls = String(renderer.info.render.calls);
        const pos = targets[index]!; projected.copy(pos).project(camera);
        cb.layout({ x: (projected.x + 1) * host.clientWidth / 2, y: (1 - projected.y) * host.clientHeight / 2, visible: projected.z < 1 && Math.abs(projected.x) < 0.9 && Math.abs(projected.y) < 0.9 });
        host.dataset.journeyRender = 'webgl2'; host.dataset.tier = tier; host.dataset.progress = p.toFixed(5);
        host.dataset.drawCalls = String(renderer.info.render.calls); host.dataset.triangles = String(renderer.info.render.triangles);
        host.dataset.hoopSpin = spin.toFixed(3); host.dataset.cameraRoll = '0'; host.dataset.probeFrames = String(probeFrames);
      }
      const continuous = probing || rail.moving || (!calm && camera.position.distanceTo(desired) > 0.005);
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
  camera.position.set(0, 8, 14); look.copy(path.getPoint(STOPS[0]));
  resize(); if (!probing) cb.ready(); wake();
  return { wake: () => { dirty = true; wake(); }, dispose };
}
