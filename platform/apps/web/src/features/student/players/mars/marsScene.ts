// Mars M1 stage scene (CP2 pilot, design note CP0 §1): the A Basecamp look (#10986) in the lesson. Path tiles, the
// charging dock(s), the Lobby's Tripo Rover and dome (course-wallpaper/*.glb, read only, shared cache), mesas, rocks and
// dust. The Rover plays a run step by step. Draws on demand (stage3d render loop) and stops when the page is hidden.
// Lite and reduced motion draw the same board on demand. Without WebGL 2 the stage returns to the 2D board.
import * as THREE from 'three';
import type { CameraView } from './MarsCamera';
import { createMarsLighting } from './marsLighting';
import { instantiateMarsProp, loadMarsProp, tileLighting } from './marsProps';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { createRenderLoop, StageQuality, type LostReason, type RenderLoop } from '@algorithmics/stage3d';
import type { Cell, Facing, RoverMap, RoverStep } from '@algorithmics/posn/rover';
/** The Lobby's approved Tripo models (course-wallpaper/provenance.json), loaded from the same public files (shared cache). */
const MODEL = (name: string) => `${import.meta.env.BASE_URL}course-wallpaper/${name}.glb`;

export type MarsFallback = LostReason | 'model' | 'renderer' | 'calm';
export const TILE = 1.05;
const YAW: Record<Facing, number> = { e: Math.PI / 2, n: Math.PI, w: -Math.PI / 2, s: 0 };
const at = ([x, y]: Cell) => new THREE.Vector3(x * TILE, 0, -y * TILE);
const paint = (colour: string, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color: colour, roughness: .9, ...extra });

const ripple = (x: number, z: number) => Math.sin(x * .55) * Math.cos(z * .45) + Math.sin(x * 1.7 + z * 1.3) * .35;
function groundY(x: number, z: number, n = ripple(x, z)) {
  const far = Math.max(0, -z - 6);
  return n * .04 + far * far * .004 - .02;
}

export interface MarsSceneView {
  /** Lays out a mission: its tiles and docks, the Rover on the start tile. */
  setMap(map: RoverMap): void;
  setCameraView(view: CameraView): void;
  /** Plays a run's steps (forward, turns, drop, bump); resolves when the Rover has finished. Calm: jumps to the end. */
  play(steps: readonly RoverStep[], passed: boolean, onLap?: (info: { lap: number; of: number } | null) => void): Promise<void>;
  /** Puts the Rover back on the start (Reset, a new mission). */
  reset(): void;
  /** The planned route's ghost markers (M1L3 planning); an empty list clears them. */
  setPlan(route: readonly Cell[]): void;
  /** Pulse the beacons (M1L4 events): the click-target's feedback on the stage. */
  signal(): void;
  /** Where a world point is on the canvas (px), for the HTML tags; null when behind the camera. */
  project(what: 'rover' | 'dock' | 'corner'): { x: number; y: number } | null;
  /** Export-only: hide moving pieces and project each tile into the still. */
  stillPoints(): { cell: Cell; x: number; y: number }[];
  resize(): void;
  dispose(): void;
}

export function mountMarsScene(canvas: HTMLCanvasElement, opts: { calm: boolean; effects?: boolean; onReady: () => void; onFrame: () => void; onLost: (reason: MarsFallback) => void }): MarsSceneView | null {
  // Three logs before throwing on unavailable contexts. Reuse the probe with its normal creation options.
  const attributes: WebGLContextAttributes = { alpha: true, antialias: true, powerPreference: 'high-performance' };
  let context: WebGLRenderingContext | WebGL2RenderingContext | null;
  try {
    context = canvas.getContext('webgl2', attributes) || canvas.getContext('webgl', attributes);
  } catch {
    context = null;
  }
  // A WebGL 1 context cannot run this version of Three.
  if (!context || !('texStorage2D' in context)) {
    opts.onLost('renderer');
    return null;
  }
  const renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true, powerPreference: 'high-performance' });
  // The shared loop owns device pixel ratio. Dust moves at idle but casts no shadows.
  renderer.shadowMap.autoUpdate = false;
  // The loop can wake during construction/resize, before setMap requests
  // the first shadow pass. A shadow sampler needs a real depth texture.
  renderer.shadowMap.needsUpdate = true;
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xe39a6e, 13, 34);
  const camera = new THREE.PerspectiveCamera(34, 1, .1, 120);
  const disposables: { dispose(): void }[] = [];
  const track = <T extends { dispose(): void }>(thing: T) => { disposables.push(thing); return thing; };
  const fx = !opts.calm && opts.effects !== false ? track(createMarsLighting(TILE)) : null;

  // Sky: rust zenith to butterscotch horizon, a pale sun glow (A Basecamp palette).
  const skyMat = track(new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { z: { value: new THREE.Color('#6a2f2c') }, b: { value: new THREE.Color('#b4553a') }, h: { value: new THREE.Color('#f0a76a') }, s: { value: new THREE.Color('#ffe2b8') } },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform vec3 z,b,h,s; varying vec3 d; void main(){ float y=clamp(d.y,0.,1.); vec3 c=mix(h,b,smoothstep(.02,.22,y)); c=mix(c,z,smoothstep(.22,.75,y)); float g=pow(max(dot(normalize(d),normalize(vec3(-.7,.12,-1.))),0.),18.); c+=s*g*.55; gl_FragColor=vec4(c,1.); }' }));
  scene.add(new THREE.Mesh(track(new THREE.SphereGeometry(60, 32, 16)), skyMat));
  const sun = new THREE.DirectionalLight(0xffd8b0, 3.1); sun.castShadow = true;
  const sunlight = new THREE.Vector3(-8, 7, 3).normalize();
  const shadowSize = canvas.clientWidth < 720 ? 1024 : 2048;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  sun.shadow.bias = -.00015; sun.shadow.normalBias = .005;
  const rim = new THREE.DirectionalLight(0xc9e7f0, .55); rim.position.set(6, 4, -8);
  scene.add(sun, sun.target, rim, new THREE.HemisphereLight(0xffc8a6, fx ? 0xa44a2e : 0x6b3226, .85));

  // Ground with soft colour variation and a far rise.
  const groundGeo = track(new THREE.PlaneGeometry(70, 70, 120, 120)); groundGeo.rotateX(-Math.PI / 2);
  const gp = groundGeo.attributes.position!, colours: number[] = [];
  const cA = new THREE.Color('#b8603f'), cB = new THREE.Color('#c9744c'), cC = new THREE.Color('#9d4a30');
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i), z = gp.getZ(i);
    const n = ripple(x, z);
    gp.setY(i, groundY(x, z, n));
    const c = cA.clone().lerp(cB, (n + 1.3) / 2.6 * .7).lerp(cC, Math.max(0, Math.sin(x * .3 + z * .9)) * .25);
    colours.push(c.r, c.g, c.b);
  }
  const mesaMats = [paint('#a84f35'), paint('#8a3a2b'), paint('#c0633f')].map(track);
  for (const [x, z, r, h, m] of [[-10, -13, 3.2, 2.4, 0], [-4, -15, 4.2, 3.2, 1], [3, -14, 2.6, 2.0, 2], [9, -12, 3.6, 2.8, 1], [15, -9, 2.6, 2.2, 0], [-15, -8, 2.4, 1.8, 2]] as const) {
    const mesa = new THREE.Mesh(track(new THREE.CylinderGeometry(r * .82, r, h, 7, 1)), mesaMats[m]);
    mesa.name = 'MarsMesa'; mesa.castShadow = mesa.receiveShadow = true;
    mesa.position.set(x, h / 2 - .2, z); mesa.rotation.y = x; mesa.scale.z = .55; scene.add(mesa);
    // The distant bases extend beyond the board shadow camera. Bake soft contact into the
    // sand once, following each rotated ellipse without sacrificing near-field resolution.
    mesa.updateMatrix();
    const inverse = mesa.matrix.clone().invert(), local = new THREE.Vector3();
    for (let i = 0; i < gp.count; i++) {
      if (Math.abs(gp.getX(i) - x) > r * 1.5 || Math.abs(gp.getZ(i) - z) > r * 1.5) continue;
      local.fromBufferAttribute(gp, i).applyMatrix4(inverse);
      const radiusSq = (local.x ** 2 + local.z ** 2) / (r * r);
      if (radiusSq >= 2) continue;
      const shade = .64 + .36 * THREE.MathUtils.smoothstep(radiusSq, .64, 2);
      for (let j = 0; j < 3; j++) colours[i * 3 + j] *= shade;
    }
  }
  groundGeo.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3)); groundGeo.computeVertexNormals();
  const ground = new THREE.Mesh(groundGeo, track(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }))); ground.receiveShadow = true; scene.add(ground);
  // One draw per pass for all stones, including the pebbles. Keep the original seeded colours.
  const rockColours = [new THREE.Color('#7f3a26'), new THREE.Color('#a9573a')];
  const rocks = track(new THREE.InstancedMesh(track(new THREE.DodecahedronGeometry(1, 0)),
    track(paint('#ffffff', { flatShading: true })), 60));
  rocks.name = 'MarsRocks'; rocks.castShadow = rocks.receiveShadow = true;
  // Soft contact under the footprint survives strong fill light and sub-pixel shadows on phones.
  const disc = track(new THREE.RingGeometry(0, 1, 12, 3).rotateX(-Math.PI / 2));
  const contactMaterial = track(new THREE.MeshBasicMaterial({
    color: '#461f16', vertexColors: true, transparent: true, depthWrite: false,
  }));
  rocks.count = 0; scene.add(rocks);
  if (fx) scene.add(fx.particles);

  // Mission pieces: tiles, docks, the cue ring, the battery, the celebration.
  const tileSide = track(paint('#9a5a3e')), tileTop = track(paint('#e9cfb2', { roughness: .75 })), tileLit = track(paint('#f3dfc4', { emissive: '#ffcf9a', emissiveIntensity: .18 }));
  const edgeOff = track(new THREE.MeshStandardMaterial({ color: '#c9e7f0', emissive: '#7fc4da', emissiveIntensity: .35, roughness: .4 }));
  const edgeOn = track(new THREE.MeshStandardMaterial({ color: '#e8fbff', emissive: '#9fe3f7', emissiveIntensity: 1.6, roughness: .3 }));
  const tileBase = track(new THREE.BoxGeometry(.98, .16, .98)), tileFace = track(new THREE.BoxGeometry(.9, .04, .9)), tileRing = track(new THREE.BoxGeometry(.96, .02, .96));
  const board = new THREE.Group(); scene.add(board);
  type Surface = THREE.Mesh['material'];
  const tiles = new Map<string, ReturnType<typeof tileLighting>>();
  const docks: { group: THREE.Group; ring: THREE.Mesh; ringIdle: Surface; slot: THREE.MeshStandardMaterial; colorIdle: THREE.Color; emissiveIdle: THREE.Color; cell: Cell }[] = [];
  function addDock(group: THREE.Group, ring: THREE.Mesh, slot: THREE.MeshStandardMaterial, cell: Cell) {
    board.add(group);
    docks.push({ group, ring, ringIdle: ring.material, slot, colorIdle: slot.color.clone(), emissiveIdle: slot.emissive.clone(), cell });
  }
  const battery = new THREE.Group();
  battery.add(new THREE.Mesh(track(new THREE.CylinderGeometry(.1, .1, .3, 16)), track(new THREE.MeshStandardMaterial({ color: '#c9e7f0', emissive: '#7fd6ef', emissiveIntensity: 1.1, roughness: .3 }))));
  scene.add(battery);
  const beamGeo = track(new THREE.CylinderGeometry(.36, .5, 1.6, 32, 8, true)); const bp = beamGeo.attributes.position!, ba: number[] = [];
  for (let i = 0; i < bp.count; i++) { const k = (bp.getY(i) + .8) / 1.6; ba.push(.75, .93, 1, (1 - k) * (1 - k) * .45); }
  beamGeo.setAttribute('color', new THREE.Float32BufferAttribute(ba, 4));
  const beam = new THREE.Mesh(beamGeo, track(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })));
  beam.visible = false; scene.add(beam);
  const dockLight = new THREE.PointLight(0x9fe3f7, 0, 4, 2); scene.add(dockLight);
  const domeGlow = new THREE.PointLight(0xffb36a, 0, 6, 2); scene.add(domeGlow);

  // Keep the animated transform when async assets replace the Rover's visuals.
  const rover = new THREE.Group(); scene.add(rover);
  // The beacons (M1L4): a small amber post on each event tile; the click-target's signal pulses them.
  const beacons = new THREE.Group(); beacons.name = 'Beacons'; scene.add(beacons);
  const beaconGeo = track(new THREE.ConeGeometry(.14, .42, 12));
  const beaconMat = track(new THREE.MeshStandardMaterial({ color: '#ffbf00', emissive: '#ff9d2e', emissiveIntensity: .95, roughness: .5 }));
  function signal() {
    if (!fx || !beacons.children.length) return;
    fx.signal(); loop.wake();
  }
  // The same material can be reused by many tiles or swapped in after a move.
  if (fx) {
    tileLit.defines = { ...tileLit.defines, MARS_PANEL: 1 };
    fx.illuminate(ground); fx.illuminate(rocks); fx.illuminate(battery);
    fx.bind(tileLit); fx.bind(edgeOn); fx.bind(beaconMat);
  }
  function updateLight(dt: number, moving = false) {
    if (!fx) return;
    fx.tick(dt, rover, moving, canvas.height || canvas.clientHeight);
    beaconMat.emissiveIntensity = .72 + fx.pulse.x * .5 + fx.pulse.y * 1.6;
    edgeOn.emissiveIntensity = 1.36 + fx.pulse.x * .46;
    tileLit.emissiveIntensity = .14 + fx.pulse.x * .08 + fx.pulse.z * .12;
  }
  // The planned route's ghost markers (M1L3): thin rings on the plan tiles, drawn before the run.
  const planMarkers = new THREE.Group(); planMarkers.name = 'PlanMarkers'; scene.add(planMarkers);
  function setPlan(route: readonly Cell[]) {
    const old = planMarkers.children[0] as THREE.Mesh | undefined;
    if (old) { old.geometry.dispose(); (old.material as THREE.Material).dispose(); }
    planMarkers.clear();
    if (!route.length) { if (old) loop.wake(); return; }
    const geo = new THREE.RingGeometry(.3, .4, 24), mat = new THREE.MeshBasicMaterial({ color: 0x9fe3f7, transparent: true, opacity: .7, side: THREE.DoubleSide, depthWrite: false });
    for (const cell of route) {
      const marker = new THREE.Mesh(geo, mat); marker.name = 'PlanMarker';
      marker.rotation.x = -Math.PI / 2; marker.position.copy(at(cell)).setY(.19); planMarkers.add(marker);
    }
    loop.wake();
  }
  let dome: THREE.Object3D | null = null;
  let map: RoverMap | null = null;
  let disposed = false;
  let tileModel: THREE.Object3D | null = null, dockModel: THREE.Object3D | null = null;
  let startedMap: RoverMap | null = null;
  const boardOwned: { dispose(): void }[] = [];
  const boardOwn = <T extends { dispose(): void }>(value: T) => { boardOwned.push(value); return value; };

  // On a folded route the first dock can be back near the start.
  // Keep the dome beyond the playable bounds even in the overhead view.
  function basePosition(layout: RoverMap) {
    const cells = [...layout.tiles, ...layout.docks];
    return at([Math.max(...cells.map(c => c[0])) + 2.6, Math.max(...cells.map(c => c[1])) + 1.6]);
  }
  function clearBoard() {
    board.clear(); tiles.clear(); docks.length = 0;
    for (const item of boardOwned.splice(0)) item.dispose();
  }
  function setMap(next: RoverMap) {
    if (map !== next) startedMap = null;
    map = next; clearBoard();
    for (const cell of next.tiles) {
      const g = new THREE.Group(); g.position.copy(at(cell));
      const model = tileModel && instantiateMarsProp('tile', tileModel);
      if (model) {
        g.add(model.root); board.add(g);
        tiles.set(cell.join(','), tileLighting(model.surfaces, model.ring));
        continue;
      }
      const base = new THREE.Mesh(tileBase, tileSide); base.position.y = .05; base.castShadow = base.receiveShadow = true;
      const top = new THREE.Mesh(tileFace, tileTop); top.position.y = .15; top.receiveShadow = true;
      const ring = new THREE.Mesh(tileRing, edgeOff); ring.position.y = .135;
      g.add(base, ring, top); board.add(g); tiles.set(cell.join(','), tileLighting([top], ring));
    }
    for (const cell of next.docks) {
      const group = new THREE.Group(); group.position.copy(at(cell));
      const model = dockModel && instantiateMarsProp('dock', dockModel);
      if (model) {
        group.add(model.root); addDock(group, model.ring, boardOwn(model.slotMaterial), cell);
        continue;
      }
      const pad = new THREE.Mesh(boardOwn(new THREE.CylinderGeometry(.48, .54, .2, 24)), boardOwn(paint('#e7dccb', { metalness: .25, roughness: .5 }))); pad.position.y = .1; pad.castShadow = pad.receiveShadow = true;
      const ring = new THREE.Mesh(boardOwn(new THREE.TorusGeometry(.44, .035, 10, 40)), edgeOff); ring.rotation.x = -Math.PI / 2; ring.position.y = .21;
      const post = new THREE.Mesh(boardOwn(new THREE.BoxGeometry(.26, .5, .2)), boardOwn(paint('#efe3cf', { metalness: .2 }))); post.position.set(0, .42, -.28); post.castShadow = true;
      const slotMaterial = boardOwn(new THREE.MeshStandardMaterial({ color: '#35202a', emissive: '#000000', emissiveIntensity: 1.5 }));
      const slot = new THREE.Mesh(boardOwn(new THREE.BoxGeometry(.16, .24, .05)), slotMaterial); slot.position.set(0, .46, -.17);
      group.add(pad, ring, post, slot); addDock(group, ring, slotMaterial, cell);
    }
    // Beacons (M1L4): a small post on each event tile, and the plan/beacon groups are scaled back.
    beacons.clear(); beacons.scale.setScalar(1);
    for (const cell of next.beacons ?? []) {
      const marker = new THREE.Mesh(beaconGeo, beaconMat); marker.name = 'BeaconMarker';
      marker.position.copy(at(cell)).setY(.36); marker.castShadow = true; beacons.add(marker);
    }
    const busy = [...next.tiles, ...next.docks];
    // Keep the deck level with the wheels. Recess one shared batch of feet through the
    // sand, spanning y = -.14 to .02 under the flat-bottomed tiles and circular docks.
    const feet = boardOwn(new THREE.InstancedMesh(tileBase, tileSide, busy.length));
    feet.name = 'MarsFootings'; feet.castShadow = feet.receiveShadow = true;
    busy.forEach((cell, i) => {
      const width = i < next.tiles.length ? .9 : .5;
      feet.setMatrixAt(i, new THREE.Matrix4().makeScale(width, 1, width).setPosition(at(cell).setY(-.06)));
    });
    board.add(feet);
    // Rocks around the play area, kept off every tile and dock.
    const xs = busy.map(c => c[0]), ys = busy.map(c => c[1]);
    const [minX, maxX, minY, maxY] = [Math.min(...xs) - 2, Math.max(...xs) + 3, Math.min(...ys) - 2, Math.max(...ys) + 2];
    // Enclose the scatter rectangle at any sun angle, including the dome and shadow edges.
    const half = Math.hypot(maxX - minX, maxY - minY) * TILE / 2 + 2;
    sun.target.position.copy(at([(minX + maxX) / 2, (minY + maxY) / 2]));
    sun.position.copy(sun.target.position).addScaledVector(sunlight, half + 5);
    Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: .5, far: half * 2 + 8 });
    sun.shadow.camera.updateProjectionMatrix();
    const rock = new THREE.Object3D();
    const stamp = disc.getAttribute('position');
    const contactPoints: number[] = [], contactColours: number[] = [], indices: number[] = [];
    let count = 0;
    let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < rocks.instanceMatrix.count; i++) {
      const x = minX + rand() * (maxX - minX), y = minY + rand() * (maxY - minY);
      if (busy.some(([cx, cy]) => Math.abs(cx - x) < .9 && Math.abs(cy - y) < .9)) continue;
      const s = i < 10 ? .25 + rand() * .45 : .04 + rand() * .08;
      const p = at([x, y]), sand = groundY(p.x, p.z);
      rock.position.copy(p).setY(sand + s * .15);
      rock.scale.set(s, s * .62, s * .9); rock.rotation.set(i, i * 1.7, i * .4);
      rock.updateMatrix();
      rocks.setMatrixAt(count, rock.matrix);
      rocks.setColorAt(count, rockColours[i % 3 ? 1 : 0]);
      // Drape each fading footprint over the sand. A flat disc cuts through the larger ripples.
      const radius = s * (i < 10 ? 1.5 : 1.65), opacity = i < 10 ? .42 : .5;
      for (let j = 0; j < stamp.count; j++) {
        const u = stamp.getX(j), v = stamp.getZ(j);
        const cx = p.x + u * radius, cz = p.z + v * radius;
        contactPoints.push(cx, groundY(cx, cz) + .005, cz);
        contactColours.push(1, 1, 1, opacity * Math.max(0, 1 - Math.hypot(u, v)));
      }
      for (const index of disc.index!.array) indices.push(count * stamp.count + index);
      count++;
    }
    rocks.count = count;
    rocks.instanceMatrix.needsUpdate = true;
    if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;
    rocks.computeBoundingSphere();
    const footprints = boardOwn(new THREE.BufferGeometry());
    footprints.setIndex(indices);
    footprints.setAttribute('position', new THREE.Float32BufferAttribute(contactPoints, 3));
    footprints.setAttribute('color', new THREE.Float32BufferAttribute(contactColours, 4));
    const contacts = new THREE.Mesh(footprints, contactMaterial);
    contacts.name = 'MarsRockContacts'; board.add(contacts);
    fx?.illuminate(board);
    if (dome) { dome.position.copy(basePosition(next)); domeGlow.position.copy(dome.position).add(new THREE.Vector3(-.7, 1.2, 1.2)); }
    frame(); reset(); // reset calls request(), invalidating the shadow map once after layout.
  }

  function place(cell: Cell, facing: Facing) { rover.position.copy(at(cell)).setY(.17); rover.rotation.y = YAW[facing]; }
  function holdBattery() { battery.visible = true; battery.scale.setScalar(.7); battery.position.copy(rover.position).add(new THREE.Vector3(0, .68, 0)); }
  let playback = 0;
  function reset() {
    if (!map) return;
    playback++;
    tween?.done(); tween = null;
    for (const setLighting of tiles.values()) setLighting();
    for (const dock of docks) { dock.ring.material = dock.ringIdle; dock.slot.color.copy(dock.colorIdle); dock.slot.emissive.copy(dock.emissiveIdle); }
    beam.visible = false; dockLight.intensity = 0; domeGlow.intensity = 0;
    place(map.start, map.facing); holdBattery(); light(map.start);
    fx?.reset(map); updateLight(0); request();
  }
  function light(cell: Cell) { tiles.get(cell.join(','))?.({ top: tileLit, ring: edgeOn }); }
  function celebrate(cell: Cell) {
    const dock = docks.find(d => d.cell[0] === cell[0] && d.cell[1] === cell[1]); if (!dock) return;
    dock.ring.material = edgeOn; dock.slot.color.set('#e8fbff'); dock.slot.emissive.set('#9fe3f7');
    battery.scale.setScalar(1); battery.position.copy(dock.group.position).setY(.38);
    beam.position.copy(dock.group.position).setY(1); beam.visible = true;
    dockLight.position.copy(dock.group.position).setY(.9); dockLight.intensity = 1.8; domeGlow.intensity = 6;
    fx?.celebrate(dock.group.position);
  }

  // Playback: one tween at a time on the render loop's clock.
  type Tween = { t: number; dur: number; step: (k: number) => void; done: () => void };
  let tween: Tween | null = null;
  const ease = (k: number) => k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
  const animate = (dur: number, step: (k: number) => void, moving = false) => new Promise<void>(resolve => {
    if (opts.calm) { step(1); request(); resolve(); return; }
    const current = tween = { t: 0, dur, step, done: resolve };
    loop.animate(dt => {
      if (tween !== current) return false;
      tween.t += dt; const k = Math.min(1, tween.t / tween.dur); tween.step(k);
      updateLight(k < 1 ? dt : 0, moving);
      renderer.shadowMap.needsUpdate = true;
      if (k >= 1) { const done = tween.done; tween = null; done(); return false; }
      return true;
    });
  });
  async function play(steps: readonly RoverStep[], passed: boolean, onLap?: (info: { lap: number; of: number } | null) => void) {
    if (!map) return;
    startedMap = map;
    reset();
    const ticket = playback;
    for (const step of steps.slice(1)) {
      if (disposed || ticket !== playback) return;
      if (step.did === 'lap') { fx?.lap(); onLap?.(step.lap != null && step.laps != null ? { lap: step.lap, of: step.laps } : null); continue; }
      const from = rover.position.clone(), yaw0 = rover.rotation.y;
      if (step.did === 'forward') {
        const to = at(step.at).setY(.17);
        await animate(.5, k => { rover.position.lerpVectors(from, to, ease(k)); rover.position.y = .17 + Math.sin(k * Math.PI) * .03; battery.position.copy(rover.position); battery.position.y += .68; }, true);
        if (disposed || ticket !== playback) return;
        light(step.at);
      } else if (step.did === 'left' || step.did === 'right') {
        let yaw1 = YAW[step.facing]; yaw1 = yaw0 + Math.atan2(Math.sin(yaw1 - yaw0), Math.cos(yaw1 - yaw0));
        await animate(.35, k => { rover.rotation.y = yaw0 + (yaw1 - yaw0) * ease(k); }, true);
      } else if (step.did === 'touch') {
        signal();
      } else if (step.did === 'bump') {
        const dir = new THREE.Vector3(Math.sin(rover.rotation.y), 0, Math.cos(rover.rotation.y)).multiplyScalar(.22);
        await animate(.45, k => { rover.position.copy(from).addScaledVector(dir, Math.sin(k * Math.PI) * (1 - k * .5)); });
      } else if (step.did === 'drop') {
        if (passed) celebrate(step.at);
        else { battery.position.copy(rover.position).setY(.15); battery.scale.setScalar(.8); }
        await animate(.6, k => { if (passed) { beam.scale.set(1, .2 + .8 * k, 1); } });
      }
    }
    request();
  }

  const project = (what: 'rover' | 'dock' | 'corner') => {
    if (!map) return null;
    const point = what === 'rover' ? rover.position.clone().setY(1.3) : what === 'dock' ? at(map.docks[0]!).setY(1.0) : at(cornerOf(map)).setY(.2);
    const p = point.project(camera);
    if (p.z > 1) return null;
    return { x: (p.x + 1) / 2 * canvas.clientWidth, y: (1 - p.y) / 2 * canvas.clientHeight };
  };

  let blend = 0, target = 0, transition = 0;
  function setCameraView(view: CameraView) {
    const next = view === 'story' ? 0 : 1;
    canvas.dataset.cameraView = view;
    if (target === next) return;
    target = next;
    const ticket = ++transition;
    if (opts.calm) {
      blend = next;
      frame();
      loop.wake();
      return;
    }
    const from = blend;
    let age = 0;
    loop.animate(dt => {
      if (disposed || ticket !== transition) return false;
      age = Math.min(.36, age + Math.min(dt, .06));
      blend = THREE.MathUtils.lerp(from, next, ease(age / .36));
      frame();
      return age < .36;
    });
  }
  function frame() {
    if (!map) return;
    const busy = [...map.tiles, ...map.docks];
    const xs = busy.map(c => c[0] * TILE), zs = busy.map(c => -c[1] * TILE);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
    const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) + 2.2;
    const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    // Low three-quarter view (Director #11954): the horizon, mesas and dust stay above the tiles, and every tile
    // stays in frame. Phones need more distance and a little more height because the stage is short and wide.
    const dist = span * (aspect < 1 ? 2.15 : 1.55) + 2;
    const height = aspect < 1 ? .5 : .36;
    // Interpolate the same lens and target throughout the move. Preserve
    // the original Story pose. Fit the full tile footprint above the footer.
    const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight);
    const mix = THREE.MathUtils.lerp;
    const top = opts.effects === false ? 8 : w < 560 ? 12 : 106;
    const bottom = w < 560 ? 12 : 76;
    const usable = Math.max(.42, 1 - (top + bottom) / h);
    const fov = mix(aspect < 1 ? 42 : 34, 38, blend);
    const width = Math.max(...xs) - Math.min(...xs) + 1.75;
    const depth = Math.max(...zs) - Math.min(...zs) + 1.6;
    const spanY = depth * Math.sin(Math.PI / 3) + .85;
    const overhead = Math.max(width / Math.max(.2, aspect * .9), spanY / usable) /
      (2 * Math.tan(THREE.MathUtils.degToRad(19))) + depth * .25 + .8;
    camera.fov = fov;
    camera.setViewOffset(w, h, 0, (bottom - top) * .5 * blend, w, h);
    camera.position.set(cx - dist * .4 * (1 - blend), mix(dist * height, overhead * Math.sin(Math.PI / 3), blend),
      cz + mix(dist * .9, overhead * .5, blend));
    camera.lookAt(cx + .2 * (1 - blend), .6 * (1 - blend), cz - dist * .28 * (1 - blend));
    camera.updateProjectionMatrix();
  }
  function resize() { frame(); request(); }

  const loop: RenderLoop = createRenderLoop({
    canvas, renderer, deferProbe: true, focusedFramesOnly: true,
    quality: opts.calm ? new StageQuality() : undefined,
    draw: () => {
      if (!map || disposed) return;
      renderer.render(scene, camera);
    },
    resize: (w, h) => { renderer.setSize(w, h, false); renderer.shadowMap.needsUpdate = true; frame(); },
    onFrame: () => opts.onFrame(),
    onLost: opts.onLost,
  });
  function request() { renderer.shadowMap.needsUpdate = true; loop.wake(); }
  // Idle life at 30 fps: dust drifts. Calm (reduced motion): no idle wakes, the scene draws only on change.
  if (fx) loop.idle(dt => updateLight(dt));
  else if (!opts.calm) {
    // Preserve the original star field on Showpiece, outside the interactive lighting pass.
    const dustGeo = track(new THREE.BufferGeometry()); const dust: number[] = [];
    for (let i = 0; i < 220; i++) dust.push(-6 + Math.random() * 18, .1 + Math.random() * 3.2, -8 + Math.random() * 12);
    dustGeo.setAttribute('position', new THREE.Float32BufferAttribute(dust, 3));
    const motes = new THREE.Points(dustGeo, track(new THREE.PointsMaterial({ color: '#ffc7a0', size: .045, transparent: true, opacity: .75, depthWrite: false })));
    scene.add(motes);
    loop.idle(dt => { motes.rotation.y += dt * .01; });
  }

  // Models: the Lobby's Tripo Rover and dome, from the same public files (no copy, browser cache shared).
  const abort = new AbortController();
  void (async () => {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const load = async (url: string) => {
      const response = await fetch(url, { signal: abort.signal, credentials: 'omit' });
      if (!response.ok) throw new Error(String(response.status));
      return (await loader.parseAsync(await response.arrayBuffer(), new URL('.', new URL(url, document.baseURI)).href)).scene;
    };
    // Optional props are independent of the stage's required models. Late arrivals wait for the next mission if a run started.
    const loadProp = (file: string) => load(`${import.meta.env.BASE_URL}mars-m1/${file}`);
    for (const kind of ['tile', 'dock'] as const) {
      void loadMarsProp(kind, loadProp).then(model => {
        if (!model) return;
        const resources = new Set<THREE.BufferGeometry | THREE.Material | THREE.Texture>();
        model.traverse(node => {
          if (!(node instanceof THREE.Mesh)) return;
          resources.add(node.geometry);
          for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
            resources.add(material);
            for (const value of Object.values(material)) if (value instanceof THREE.Texture) resources.add(value);
          }
        });
        if (disposed) { for (const resource of resources) resource.dispose(); return; }
        for (const resource of resources) track(resource);
        if (kind === 'tile') tileModel = model; else dockModel = model;
        if (map && startedMap !== map) setMap(map);
      });
    }
    try {
      const [roverModel, domeModel] = await Promise.all([load(MODEL('mars-rover')), load(MODEL('mars-dome'))]);
      if (disposed) return;
      rover.add(fit(roverModel, 1.3));
      fx?.illuminate(rover);
      // Rover A (Art QA 7 Dec, Tripo 3c277430): separate parts, height 1, front along +Z. The Lobby rover stays the stand-in.
      void load(`${import.meta.env.BASE_URL}mars-m1/mars-rover-a.gltf`).then(model => {
        if (disposed) return;
        rover.clear().add(fit(model, 1.6));
        seatCamera(model); fx?.illuminate(rover);
        request();
      }).catch(() => { /* keep the Lobby rover */ });
      dome = fit(domeModel, 3.4); dome.rotation.y = -.5; scene.add(dome);
      fx?.illuminate(dome);
      const laid = map as RoverMap | null;
      if (laid) dome.position.copy(basePosition(laid));
      domeGlow.position.copy(dome.position).add(new THREE.Vector3(-.7, 1.2, 1.2));
      resize(); if (!opts.calm) loop.probe(); opts.onReady();
    } catch { if (!abort.signal.aborted) opts.onLost('model'); }
  })();

  return {
    setMap, setCameraView, play, reset, project, resize, setPlan, signal,
    stillPoints() {
      if (!map || !dome) return [];
      rover.visible = false; battery.visible = false;
      renderer.render(scene, camera);
      return [...map.tiles, ...map.docks].map(cell => {
        const point = at(cell).setY(.17).project(camera);
        return { cell, x: (point.x + 1) * 50, y: (1 - point.y) * 50 };
      });
    },
    dispose() {
      disposed = true; abort.abort(); loop.dispose();
      tween?.done(); tween = null;
      clearBoard();
      scene.traverse(node => { if (node instanceof THREE.Mesh && !disposables.includes(node.geometry)) node.geometry.dispose(); });
      for (const thing of disposables) thing.dispose();
      renderer.dispose();
    },
  };
}

// Rover A exports the head with the mast translation baked in twice. Correct only
// that measured gap, after fitting so that wheel size and ground contact stay fixed.
function seatCamera(model: THREE.Object3D) {
  const head = model.getObjectByName('CameraHead'), mast = head?.parent;
  if (!(head instanceof THREE.Mesh) || !(mast instanceof THREE.Mesh) || mast.name !== 'Mast') return;
  head.geometry.computeBoundingBox(); mast.geometry.computeBoundingBox();
  const gap = head.position.y + head.geometry.boundingBox!.min.y - mast.geometry.boundingBox!.max.y;
  if (gap > .5 && Math.abs(gap - mast.position.y) < .02) head.position.sub(mast.position);
}

function fit(object: THREE.Object3D, size: number) {
  object.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(object), centre = box.getCenter(new THREE.Vector3()), range = box.getSize(new THREE.Vector3());
  const k = size / Math.max(range.x, range.y, range.z, 1e-6);
  object.scale.multiplyScalar(k); object.position.sub(new THREE.Vector3(centre.x, box.min.y, centre.z).multiplyScalar(k));
  object.traverse(node => { if (node instanceof THREE.Mesh) node.castShadow = node.receiveShadow = true; });
  return new THREE.Group().add(object);
}

/** The first tile where the path turns (the coach points there); the start when it never turns. */
export function cornerOf(map: RoverMap): Cell {
  const path = map.tiles;
  for (let i = 1; i < path.length - 1; i++) {
    const [a, b, c] = [path[i - 1]!, path[i]!, path[i + 1]!];
    if ((b[0] - a[0]) !== (c[0] - b[0]) || (b[1] - a[1]) !== (c[1] - b[1])) return b;
  }
  return path.at(-1) ?? map.start;
}
