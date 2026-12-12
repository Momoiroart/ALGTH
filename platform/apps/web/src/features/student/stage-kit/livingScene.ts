import * as THREE from 'three';
import { IMPACT_MS } from './courtyardMotion';
import { ICE_HEIGHT } from './frostMotion';
import type { StageCellView, StagePicture, StagePoint } from './types';

const skies = {
  'ck-oasis-meadow': { tint: 0xffd267, light: 0xfff7b0, drift: .09, pulse: .045 },
  'ck-cave-dark': { tint: 0x67ecff, light: 0xc6fff3, drift: .11, pulse: .055 },
  'ck-courtyard': { tint: 0xffc064, light: 0xffefa6, drift: -.12, pulse: .025 },
  'ck-guardians': { tint: 0xff854a, light: 0xffd979, drift: .21, pulse: .04 },
  'ck-frost': { tint: 0xdef7ff, light: 0xffffff, drift: -.23, pulse: .028 },
  'ck-castle': { tint: 0xffdc98, light: 0xfff6d4, drift: .02, pulse: .038 },
  'ck-dragon-tower': { tint: 0xff9655, light: 0xffe0a0, drift: .18, pulse: .04 },
};

const colors = {
  step: [0xffedae, 0xfffadb], plant: [0xaaff83, 0xffdb65], lamp: [0xffaa45, 0xffef91],
  torch: [0xff8a43, 0xffe371], push: [0xf8c48b, 0xffedbb], guardian: [0xff9b55, 0xffde86],
  ice: [0x86ecff, 0xffffff], key: [0xffd14a, 0xfffac0], unlock: [0xffcd62, 0xafffff],
  win: [0xffce4f, 0xff97c5, 0x8af9e5, 0xeeceff],
};
type Cue = keyof typeof colors;
type Beat = { cue: Cue; point: StagePoint; delay: number };

// Detect committed changes, never an attempted command, preview, held pose or a repeated render.
function contact(before: StageCellView, after: StageCellView): Cue | undefined {
  if (after.lantern?.lit && !before.lantern?.lit) return 'lamp';
  if ((after.crab?.scared && !before.crab?.scared) || (after.hearth?.lit && !before.hearth?.lit)) return 'torch';
  if (before.bed?.state === 'dry' && after.bed && after.bed.state !== 'dry') return 'plant';
  if (after.bridge?.filled && !before.bridge?.filled) return 'push';
  if (after.guardian?.cleared && !before.guardian?.cleared) return 'guardian';
  if (after.ice?.broken && !before.ice?.broken) return 'ice';
  if (after.castleKey?.taken && !before.castleKey?.taken) return 'key';
  if (after.castleDoor?.open && !before.castleDoor?.open) return 'unlock';
}

export function stageBeats(before: StagePicture, after: StagePicture, nowMs: number): Beat[] {
  if (before === after || before.run !== after.run) return [];
  const beats: Beat[] = [];
  after.cells.forEach((row, y) => row.forEach((cell, x) => {
    const old = before.cells[y]?.[x];
    if (!old) return;
    const cue = contact(old, cell);
    if (!cue) return;
    // Push commits its logical result at the start of the slide. Wait for actual landing.
    const delay = cue === 'push' && cell.bridge?.start !== undefined
      ? Math.max(0, cell.bridge.start + IMPACT_MS - nowMs) / 1000 : 0;
    beats.push({ cue, point: { x, y }, delay });
  }));
  if (after.won && !before.won) beats.push({ cue: 'win', point: after.at, delay: .16 });
  else if (!beats.length && (before.at.x !== after.at.x || before.at.y !== after.at.y)) {
    beats.push({ cue: 'step', point: before.at, delay: 0 });
  }
  return beats;
}

// Tiny soft-edged cutouts baked once on the CPU. No custom shader, texture requests or per-frame canvas.
function spriteMap(kind: 'star' | 'petal' | 'dust' | 'wave') {
  const n = 32, bytes = new Uint8Array(n * n * 4).fill(255);
  for (let i = 0; i < n * n; i++) {
    const x = (i % n + .5) / n * 2 - 1, y = (Math.floor(i / n) + .5) / n * 2 - 1;
    const r = Math.hypot(x, y);
    const a = kind === 'wave' ? .48 * Math.exp(-((r - .74) ** 2) * 130) + .65 * (1 - r)
      : kind === 'star' ? (1 - Math.abs(x) - Math.abs(y) - 5 * Math.abs(x * y)) * 3
      : kind === 'petal' ? (1 - y * y - 3 * x * x - .35 * y) * 4
      : (1 - r) * 1.65;
    bytes[i * 4 + 3] = 255 * Math.max(0, Math.min(1, a));
  }
  const map = new THREE.DataTexture(bytes, n, n);
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

// The existing StageQuality loop owns the clock and stops on page hide or disposal.
// Two sprite batches (up to 28 ambient + 16 reactions), a floor glow and optional edge haze.
export function livingScene(scene: THREE.Scene, id: string, first: StagePicture, floorY: number,
  at: (point: StagePoint) => THREE.Vector3, rim: THREE.DirectionalLight, camera: THREE.Camera) {
  const palette = skies[id as keyof typeof skies];
  if (!palette) return;
  const snow = id === 'ck-frost', castle = id === 'ck-castle', cave = id === 'ck-cave-dark';
  const ash = id === 'ck-dragon-tower', sanctuary = id === 'ck-guardians';
  const garden = id === 'ck-oasis-meadow', leaves = id === 'ck-courtyard';
  const cols = first.cells[0]!.length, rows = first.cells.length;
  const geometry = new THREE.PlaneGeometry(1, 1);
  const material = (map: THREE.Texture) => new THREE.MeshBasicMaterial({
    map, transparent: true, depthWrite: false, fog: false, toneMapped: false,
  });
  function batch(name: string, size: number, shape: Parameters<typeof spriteMap>[0]) {
    const mesh = new THREE.InstancedMesh(geometry, material(spriteMap(shape)), size);
    mesh.name = name;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.renderOrder = 4;
    mesh.count = 0;
    scene.add(mesh);
    return mesh;
  }
  const ambient = batch('stage-air', 28, castle || cave || snow ? 'star' : leaves ? 'petal' : 'dust');
  const burst = batch('stage-sparkles', 16, garden ? 'petal' : 'star');
  ambient.material.opacity = cave || castle ? .86 : .72;
  const tint = new THREE.Color();
  for (let i = 0; i < 28; i++) ambient.setColorAt(i, tint.setHex(i % 3 ? palette.tint : palette.light));
  const wave = new THREE.Mesh(geometry, material(spriteMap('wave')));
  wave.name = 'stage-bloom';
  wave.rotation.x = -Math.PI / 2;
  wave.visible = false;
  scene.add(wave);
  const haze = ash || sanctuary ? batch('stage-haze', 2, 'dust') : undefined;
  if (haze) {
    haze.material.color.setHex(ash ? 0xffdec2 : 0xffbfa3);
    haze.material.opacity = .11;
    haze.renderOrder = 1;
  }
  // Keep a constant light count. One local bounce follows the latest action and returns to the wall sconces.
  const bounce = new THREE.PointLight(0xffb052, 0, 3.6, 1.7);
  bounce.name = 'stage-bounce';
  scene.add(bounce);
  const baseRim = rim.intensity;
  const dummy = new THREE.Object3D();
  function put(mesh: typeof ambient, x: number, y: number, z: number, w: number, h: number, spin: number) {
    dummy.position.set(x, y, z);
    dummy.quaternion.copy(camera.quaternion);
    dummy.rotateZ(spin);
    dummy.scale.set(w, h, 1);
    dummy.updateMatrix();
    mesh.setMatrixAt(mesh.count++, dummy.matrix);
  }
  const ice: { position: THREE.Vector3; x: number; y: number }[] = [];
  first.cells.forEach((row, y) => row.forEach((cell, x) => {
    if (cell.ice) ice.push({ position: at({ x, y }), x, y });
  }));
  function weather(t: number, low: boolean) {
    const pulse = castle ? .6 * Math.sin(t * 5) + .4 * Math.sin(t * 8.2) : Math.sin(t * (garden ? 1.6 : 1.12));
    rim.intensity = baseRim * (1 + palette.pulse * pulse);
    bounce.intensity = castle ? .58 + .14 * pulse : 0;
    if (castle) {
      bounce.color.setHex(0xffaf59);
      bounce.position.set(-1.15, .72, -rows / 2 + .14);
    }
    ambient.count = 0;
    const count = low ? 14 : 28;
    for (const { position, x, y } of ice) {
      if (ambient.count >= count || previous.cells[y]?.[x]?.ice?.broken) continue;
      const glint = .21 * Math.max(0, Math.sin(2.4 * t + x)) ** 6;
      put(ambient, position.x + .12, ICE_HEIGHT, position.z + .16, glint, glint, t * .4);
    }
    for (let i = ambient.count; i < count; i++) {
      const seed = i * 2.39996;
      const phase = (i * .618 + t * Math.abs(palette.drift) * (.65 + (i % 5) * .1)) % 1;
      const rise = palette.drift < 0 ? 1 - phase : phase;
      const twinkle = .5 + .5 * Math.sin(t * (1.6 + (i % 4) * .31) + seed);
      const fade = Math.min(1, phase * 6, (1 - phase) * 6);
      const size = (.07 + .09 * twinkle) * fade;
      const x = Math.sin(seed) * (cols / 2 + .9) + Math.sin(t * .6 + i) * .32;
      const z = castle ? -rows / 2 - 1 - .45 * Math.cos(seed) : Math.cos(seed) * (rows / 2 + .88);
      const y = castle ? .92 + .66 * rise : .08 + rise * (snow ? 2.62 : 1.85);
      put(ambient, x, y, z, size * (ash && i % 3 === 0 ? .44 : 1), size * (leaves ? 1.4 : 1), t * .55 + seed);
    }
    ambient.instanceMatrix.needsUpdate = true;
    if (haze) {
      haze.count = 0;
      if (!low) for (let side = -1; side <= 1; side += 2) {
        put(haze, side * (cols * .35 + Math.sin(t * .28) * .6), ash ? 1.24 : .08, -rows / 2 - .4, 4.8, .64, side * .07);
      }
      haze.instanceMatrix.needsUpdate = true;
    }
  }

  let previous = first;
  type Shower = { cue: Cue; center: THREE.Vector3; start: number; duration: number; count: number };
  const showers: Shower[] = [];
  function update(now: StagePicture, t: number, low: boolean) {
    if (now.run !== previous.run) {
      showers.length = 0;
      // Play can deliver its first walk in the same render as the run change.
      const spawn = now.spawn ?? first.at;
      if ((now.spawn || id === 'ck-courtyard' || sanctuary) && (spawn.x !== now.at.x || spawn.y !== now.at.y)) {
        showers.push({ cue: 'step', center: at(spawn), start: t, duration: .32, count: 3 });
      }
    }
    if (previous !== now) {
      for (const { cue, point, delay } of stageBeats(previous, now, performance.now())) {
        const step = cue === 'step', win = cue === 'win';
        if (step && showers.some(item => item.cue !== 'step' && t < item.start + item.duration)) continue;
        if (showers.length === 2) showers.shift();
        showers.push({ cue, center: at(point), start: t + delay, duration: step ? .32 : win ? 1.25 : .78, count: step ? 3 : win ? 16 : 8 });
      }
      previous = now;
    }
    weather(t, low);
    wave.visible = false;
    burst.count = 0;
    for (let n = showers.length - 1; n >= 0; n--) {
      const { cue, center, start, duration, count } = showers[n]!;
      const age = (t - start) / duration;
      if (age >= 1) { showers.splice(n, 1); continue; }
      if (age < 0) continue;
      const win = cue === 'win', step = cue === 'step', flower = cue === 'plant';
      const light = cue === 'lamp' || cue === 'torch';
      const inks = colors[cue];
      const scale = Math.sin(Math.PI * age);
      if (!step && !wave.visible) {
        const flash = Math.sin(Math.PI * Math.sqrt(age)) * (1 - age * .65);
        wave.visible = true;
        wave.position.copy(center);
        wave.position.y = floorY + .01;
        wave.scale.setScalar(.6 + (light || win ? 4.3 : 2.5) * (1 - (1 - age) ** 2));
        wave.material.color.setHex(inks[0]!);
        wave.material.opacity = flash * (light ? .57 : .39);
        bounce.position.copy(center);
        bounce.position.y = .84;
        bounce.color.copy(wave.material.color);
        bounce.intensity += flash * (light ? 2 : 1.18);
        rim.intensity += flash * .14;
      }
      for (let i = 0; i < count && burst.count < (low ? 10 : 16); i++) {
        const angle = i * 2.39996 + age * (flower ? 1.7 : .44);
        const radius = (.24 + (step ? .2 : win ? 1.2 : .64) * Math.sqrt(age)) * (.76 + .12 * (i % 3));
        const lift = step ? .25 : cue === 'push' ? .42 : flower || win ? 1.6 : 1.05;
        const h = .09 + lift * (.66 + .17 * (i % 3)) * (flower ? age : 4 * age * (1 - age));
        const size = (.1 + .047 * (i % 3)) * scale * (step ? .65 : win ? 1.38 : 1);
        burst.setColorAt(burst.count, tint.setHex(inks[i % inks.length]!));
        put(burst, center.x + Math.sin(angle) * radius, h, center.z + Math.cos(angle) * radius, size, size, angle);
      }
    }
    burst.visible = burst.count > 0;
    if (burst.visible) {
      burst.instanceMatrix.needsUpdate = true;
      burst.instanceColor!.needsUpdate = true;
    }
  }
  return { update, dispose() {
    ambient.dispose(); burst.dispose(); haze?.dispose();
    rim.intensity = baseRim;
  } };
}
