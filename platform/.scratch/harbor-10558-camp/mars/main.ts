// Scratch harness (Owner #10624): renders the code-built Mars island (buildMarsIsland, the same group the 3D Lobby sea
// draws) as a transparent 512px three-quarter picture for the Lite / no-WebGL sea, matching the other island pictures.
import * as THREE from 'three';
import { buildMarsIsland } from '../../../apps/web/src/features/student/harbor/harborIslands';

const size = 512;
const canvas = document.querySelector<HTMLCanvasElement>('#mars')!;
const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
gl.setPixelRatio(1); gl.setSize(size, size, false); gl.setClearColor(0x000000, 0);
gl.outputColorSpace = THREE.SRGBColorSpace; gl.toneMapping = THREE.ACESFilmicToneMapping;
gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const island = buildMarsIsland();
island.rotation.y = -Math.PI / 4; // the sea's three-quarter turn (harborScene prepare)
island.traverse(node => { if (node instanceof THREE.Mesh) { node.castShadow = true; node.receiveShadow = true; } });
scene.add(island);
const box = new THREE.Box3().setFromObject(island), centre = box.getCenter(new THREE.Vector3()), dims = box.getSize(new THREE.Vector3());
const key = new THREE.DirectionalLight(0xfff1dc, 2.6); key.position.set(centre.x - 6, centre.y + 10, centre.z + 6); key.target.position.copy(centre);
key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
const reach = Math.max(dims.x, dims.y, dims.z);
Object.assign(key.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.1, far: 60 });
const fill = new THREE.DirectionalLight(0xbcd6ff, 0.45); fill.position.set(centre.x + 10, centre.y + 6, centre.z - 8);
scene.add(key, key.target, fill, new THREE.HemisphereLight(0xdbeeff, 0xc98a5a, 0.7));
// Orthographic three-quarter view (pitch ~35° above the horizon, as the sea-map pictures), fitted at 97% of the canvas.
const pitch = THREE.MathUtils.degToRad(35);
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
camera.position.set(centre.x, centre.y + Math.sin(pitch) * 50, centre.z + Math.cos(pitch) * 50); camera.lookAt(centre);
camera.updateMatrixWorld();
const corners: THREE.Vector3[] = [];
for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) corners.push(new THREE.Vector3(x, y, z).applyMatrix4(camera.matrixWorldInverse));
const half = Math.max(...corners.map(c => Math.max(Math.abs(c.x), Math.abs(c.y)))) / 0.97;
Object.assign(camera, { left: -half, right: half, top: half, bottom: -half }); camera.updateProjectionMatrix();
gl.render(scene, camera);
(window as unknown as Record<string, unknown>).marsReady = true;
