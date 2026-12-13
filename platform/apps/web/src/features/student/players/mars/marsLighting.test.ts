// Exercise real Three materials, map changes and a deterministic clock without a GPU.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import type { RoverStep } from '@algorithmics/posn/rover';
import { marsLessons } from '@algorithmics/posn/mars';
import { mountMarsScene, TILE, type MarsSceneView } from './marsScene';

const clock = vi.hoisted(() => ({
  scene: null as THREE.Scene | null, idle: null as null | ((dt: number) => void),
  ticks: [] as ((dt: number) => boolean)[], shadow: { needsUpdate: false },
}));
vi.mock('three', async source => ({
  ...await source<typeof import('three')>(),
  WebGLRenderer: class {
    shadowMap = clock.shadow;
    render(scene: THREE.Scene) { clock.scene = scene; }
    dispose() {}
  },
}));
vi.mock('@algorithmics/stage3d', async original => ({
  ...await original<typeof import('@algorithmics/stage3d')>(),
  createRenderLoop: ({ draw }: {draw: () => void}) => ({
    wake: draw, idle(fn: typeof clock.idle) { clock.idle = fn; },
    animate(fn: (dt: number) => boolean) { clock.ticks.push(fn); }, dispose() {},
  }),
}));

const map = marsLessons['mars-m1l4'].missions[0].map;
const steps: RoverStep[] = [
  { did: 'start', at: [0,0], facing: 'e' }, { did: 'lap', at: [0,0], facing: 'e', lap: 1, laps: 2 },
  { did: 'forward', at: [1,0], facing: 'e' }, { did: 'forward', at: [2,0], facing: 'e' },
  { did: 'touch', at: [2,0], facing: 'e' }, { did: 'drop', at: [2,0], facing: 'e' },
];
let view: MarsSceneView;
function mount(calm = false, effects = true) {
  const canvas = { clientWidth: 885, clientHeight: 615, getContext: () => ({ texStorage2D() {} }) } as unknown as HTMLCanvasElement;
  view = mountMarsScene(canvas, { calm, effects, onFrame: vi.fn(), onReady: vi.fn(), onLost: vi.fn() })!;
  view.setMap(map);
  return clock.scene!;
}
function shader(mesh: THREE.Mesh) {
  const standard = THREE.ShaderLib.standard;
  const pass = { uniforms: {}, vertexShader: standard.vertexShader, fragmentShader: standard.fragmentShader } as Parameters<THREE.Material['onBeforeCompile']>[0];
  (mesh.material as THREE.Material).onBeforeCompile(pass, {} as THREE.WebGLRenderer);
  return pass;
}
function setup() {
  const scene = mount();
  const ground = scene.children.find(o => o instanceof THREE.Mesh && o.geometry.type === 'PlaneGeometry') as THREE.Mesh;
  const particles = scene.getObjectByName('MarsStardust') as THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  const flight = particles.geometry.getAttribute('flight') as THREE.BufferAttribute;
  return { scene, ground, particles, flight, u: shader(ground).uniforms };
}
async function advance(frames: number) {
  for (let frame = 0; frame < frames; frame++) {
    clock.ticks = clock.ticks.filter(tick => tick(.05));
    if (!clock.ticks.length) clock.idle?.(.05);
    await Promise.resolve();
  }
}
beforeEach(() => {
  clock.ticks = []; clock.idle = null;
  vi.stubGlobal('fetch', () => new Promise<never>(() => {}));
});
afterEach(() => { view?.dispose(); vi.unstubAllGlobals(); });

describe('Full Mars scene interaction', () => {
  it('injects world-space light into the standard ground, instanced rocks and changing tile materials', () => {
    const { scene, ground, u } = setup();
    const rock = shader(scene.getObjectByName('MarsRocks') as THREE.Mesh);
    expect(rock.vertexShader).toContain('instanceMatrix * marsLocal');
    expect(rock.vertexShader).toContain('modelMatrix * marsLocal');
    expect(rock.fragmentShader).toContain('outgoingLight += (amber + ice)');
    expect(rock.fragmentShader).toContain('#include <tonemapping_fragment>');
    expect(rock.uniforms.marsLamp).toBe(u.marsLamp);
    expect(shader(ground).uniforms.marsDocks.value.x).toBeCloseTo(2*TILE);
    expect(u.marsBeacons.value.x).toBeCloseTo(2*TILE);
    const lit: THREE.Mesh[] = [];
    scene.traverse(o => { if (o instanceof THREE.Mesh && o.material.defines?.MARS_PANEL) lit.push(o); });
    expect(lit.length).toBeGreaterThan(0);
    expect(shader(lit[0]).uniforms.marsCharge).toBe(u.marsCharge);
  });
  it('drifts on the existing idle loop without refreshing shadows or allocating a wake', async () => {
    const { scene, particles, flight, u } = setup();
    const marker = scene.getObjectByName('BeaconMarker') as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
    const position = marker.position.clone(), before = marker.material.emissiveIntensity, version = flight.version;
    clock.shadow.needsUpdate = false;
    await advance(5);
    expect(particles.material.uniforms.marsTime.value).toBeCloseTo(.25);
    expect(marker.material.emissiveIntensity).not.toBe(before);
    expect(flight.version).toBe(version);
    view.signal(); await advance(1);
    expect(u.marsPulse.value.y).toBeGreaterThan(.8);
    expect(marker.position.equals(position)).toBe(true);
    expect(clock.shadow.needsUpdate).toBe(false);
    expect(clock.ticks).toHaveLength(0);
  });
  it('moves the beam, leaves paired wheel puffs and sweeps a finite wave on a successful drop', async () => {
    const { flight, particles, u } = setup();
    const positions = particles.geometry.getAttribute('position');
    const task = view.play(steps,true);
    await advance(5);
    expect(u.marsLamp.value.x).toBeCloseTo(TILE/2);
    expect(u.marsLamp.value.z).toBeCloseTo(1);
    expect(u.marsPulse.value.w).toBe(1);
    expect(flight.getW(160)).toBeGreaterThan(0);
    expect(positions.getZ(160)).toBeCloseTo(-positions.getZ(161));
    expect(positions.getX(160)).toBeLessThan(u.marsLamp.value.x);
    await advance(19);
    const wave = u.marsCharge.value as THREE.Vector4;
    expect(wave.x).toBeCloseTo(2*TILE);
    expect(wave.w).toBeGreaterThan(.9);
    expect(u.marsPulse.value.y).toBeGreaterThan(0);
    const first = wave.z;
    expect(flight.getW(flight.count-1)).toBeGreaterThan(0);
    await advance(4);
    expect(wave.z).toBeGreaterThan(first);
    await advance(30); await task;
    expect(wave.w).toBe(0);
    expect(wave.x).toBeCloseTo(2*TILE);
    expect(flight.count).toBe(208);
    view.reset();
    expect(wave.x).toBe(100);
    expect(flight.getW(160)).toBeLessThan(0);
    expect(flight.getW(207)).toBeLessThan(0);
    expect(u.marsPulse.value.w).toBe(0);
    expect(particles.geometry.getAttribute('flight')).toBe(flight);
  });
  it('rotates the pool and emits dust while turning; reset stops stale playback', async () => {
    const { u, flight } = setup();
    const task = view.play([steps[0], { did:'left', at:[0,0], facing:'n' }, ...steps.slice(1)],true);
    await advance(3);
    expect(u.marsLamp.value.z).toBeLessThan(1);
    expect(u.marsLamp.value.w).toBeLessThan(0);
    expect(flight.getW(160)).toBeGreaterThan(0);
    view.reset(); await advance(35); await task;
    expect(u.marsLamp.value.x).toBe(0);
    expect(u.marsLamp.value.z).toBeCloseTo(1);
    expect(u.marsCharge.value.w).toBe(0);
    expect(flight.getW(207)).toBeLessThan(0);
  });
  it('does not celebrate a miss and clears beacon locations on a new map', async () => {
    const { u, flight } = setup();
    const task = view.play([steps[0], {did:'drop', at:[0,0], facing:'e'}],false);
    await advance(15); await task;
    expect(u.marsCharge.value.w).toBe(0);
    expect(flight.getW(207)).toBeLessThan(0);
    view.setMap(marsLessons['mars-m1l1'].missions[4].map);
    expect(u.marsBeacons.value.toArray()).toEqual([100,100,100,100]);
    expect(u.marsDocks.value.z).not.toBe(100);
  });
  it('leaves the calm scene static without FX or an animation tick', async () => {
    const scene = mount(true);
    await view.play(steps,true); view.signal();
    expect(clock.idle).toBeNull();
    expect(clock.ticks).toHaveLength(0);
    expect(scene.getObjectByName('MarsStardust')).toBeUndefined();
    expect(scene.getObjectByName('MarsRockContacts')).toBeDefined();
    expect(shader(scene.getObjectByName('MarsRocks') as THREE.Mesh).uniforms.marsLamp).toBeUndefined();
  });
  it('keeps Showpiece on the existing look', () => {
    const scene = mount(false,false);
    expect(scene.getObjectByName('MarsStardust')).toBeUndefined();
    expect(shader(scene.getObjectByName('MarsRocks') as THREE.Mesh).uniforms.marsCharge).toBeUndefined();
  });
});
