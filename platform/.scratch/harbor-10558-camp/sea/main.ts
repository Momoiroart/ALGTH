// Scratch harness (Director #10786 item 1): renders the Lobby's own water shader (harborWater, the Full sea) from straight
// above with the three islands and the dock at their picture-sea places (LOBBY_SLOTS / HARBOR_DOCK, percent of the
// chart), so the Lite / no-WebGL sea shows the same three tones, shore foam and glints, lined up with its island pictures.
import * as THREE from 'three';
import { harborWater } from '../../../apps/web/src/features/student/harbor/harborWater';
import { HARBOR_DOCK, HARBOR_SEA, LOBBY_SLOTS } from '../../../apps/web/src/features/student/harbor/harborLayout';

const params = new URLSearchParams(location.search);
const width = Number(params.get('w') ?? 1600), height = Number(params.get('h') ?? 1000);
const canvas = document.querySelector<HTMLCanvasElement>('#sea')!;
canvas.width = width; canvas.height = height;
const gl = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
gl.setPixelRatio(1); gl.setSize(width, height, false); gl.outputColorSpace = THREE.SRGBColorSpace;
const css = getComputedStyle(document.documentElement);
const token = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
const water = harborWater({
  size: 80,
  deep: token('--map-lobby-sea-deep', '#223d65'), mid: token('--map-lobby-sea-mid', '#3f78a8'),
  shallow: token('--map-lobby-sea-lagoon', '#5fc6cf'), foam: token('--map-lobby-sea-foam', '#f1f6ff'),
});
const at = ([x, y]: readonly [number, number]) => ({ x: (x / 100 - .5) * HARBOR_SEA.width, z: (y / 100 - .5) * HARBOR_SEA.depth });
// Shore radii in sea units, read off the island pictures (the island fills about a third of its 23%-wide picture box).
const islands = [
  { ...at(LOBBY_SLOTS['coding-knight']!), radius: 2.05, aspect: .72 },
  { ...at(LOBBY_SLOTS.mars!), radius: 1.75, aspect: .8 },
  { ...at(LOBBY_SLOTS['hkico-papers']!), radius: 1.85, aspect: .78 },
  { ...at(HARBOR_DOCK), radius: 1.8, aspect: .78 },
];
water.setIslands(islands);
water.tick(Number(params.get('t') ?? 14.5));
const scene = new THREE.Scene();
scene.add(water.mesh);
// Straight down over the chart; the chart's percent axes map onto the sea plane one to one.
const camera = new THREE.OrthographicCamera(-HARBOR_SEA.width / 2, HARBOR_SEA.width / 2, HARBOR_SEA.depth / 2, -HARBOR_SEA.depth / 2, .1, 100);
camera.position.set(0, 40, 0); camera.up.set(0, 0, -1); camera.lookAt(0, 0, 0);
gl.render(scene, camera);
(window as unknown as Record<string, unknown>).seaReady = true;
