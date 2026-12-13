// CPU only: real Three meshes and projection, no GPU, downloads or game loop.
import { describe, expect, it, vi } from 'vitest';
import { DirectionalLight, InstancedMesh, Matrix4, Mesh, Scene, Vector3 } from 'three';
import { marsLessons } from '@algorithmics/posn/mars';
import { mountMarsScene, TILE } from './marsScene';

const drawn = vi.hoisted(() => ({ scene: null as Scene | null, shadows: { autoUpdate: true, needsUpdate: false } }));
vi.mock('three', async original => ({
  ...await original<typeof import('three')>(),
  WebGLRenderer: class {
    shadowMap = drawn.shadows;
    render(scene: Scene) { drawn.scene = scene; }
    dispose() {}
  },
}));
vi.mock('@algorithmics/stage3d', async original => ({
  ...await original<typeof import('@algorithmics/stage3d')>(),
  createRenderLoop: ({ draw }: { draw: () => void }) => ({ wake: draw, dispose() {} }),
}));

describe('Mars ground contact', () => {
  it.each([374, 885])('seats every rock and frames its shadow through map changes at width %i', clientWidth => {
    vi.stubGlobal('fetch', () => new Promise<never>(() => {}));
    const canvas = { clientWidth, clientHeight: 490, getContext: () => ({ texStorage2D() {} }) } as unknown as HTMLCanvasElement;
    drawn.shadows.autoUpdate = true;
    const view = mountMarsScene(canvas, { calm: true, onReady: vi.fn(), onFrame: vi.fn(), onLost: vi.fn() })!;
    try {
      for (const lesson of Object.values(marsLessons)) for (const { map } of lesson.missions) {
        drawn.shadows.needsUpdate = false;
        view.setMap(map);
        expect(drawn.shadows).toMatchObject({ autoUpdate: false, needsUpdate: true });
        const scene = drawn.scene!;
        const mesas = scene.children.filter(n => n.name === 'MarsMesa');
        expect(mesas).toHaveLength(6);
        expect(mesas.every(n => n.castShadow && n.receiveShadow)).toBe(true);
        const feet = scene.getObjectByName('MarsFootings') as InstancedMesh;
        expect(feet.castShadow && feet.receiveShadow).toBe(true);
        const cells = [...map.tiles, ...map.docks];
        expect(feet.count).toBe(cells.length);
        feet.geometry.computeBoundingBox();
        const foot = new Matrix4();
        cells.forEach(([x, y], i) => {
          feet.getMatrixAt(i, foot);
          const p = new Vector3().setFromMatrixPosition(foot);
          expect(p.x).toBeCloseTo(x * TILE);
          expect(p.z).toBeCloseTo(-y * TILE);
          const bounds = feet.geometry.boundingBox!.clone().applyMatrix4(foot);
          expect(bounds.min.y).toBeLessThan(-.074); // below even the deepest ripple
          expect(bounds.max.y).toBeGreaterThan(0); // meets the underside without moving the deck
          expect(bounds.max.y).toBeLessThan(.17);
        });
        const rocks = scene.getObjectByName('MarsRocks') as InstancedMesh;
        expect(rocks).toBeInstanceOf(InstancedMesh);
        expect(rocks.castShadow && rocks.receiveShadow).toBe(true);
        expect(rocks.count).toBeGreaterThan(10);
        const contact = scene.getObjectByName('MarsRockContacts') as Mesh;
        expect(contact.castShadow).toBe(false);
        const points = contact.geometry.getAttribute('position');
        const colours = contact.geometry.getAttribute('color');
        const perRock = points.count / rocks.count;
        expect(Number.isInteger(perRock)).toBe(true);
        expect(colours.getW(0)).toBeGreaterThan(0);
        expect(colours.getW(perRock - 1)).toBeCloseTo(0);
        const sun = scene.children.find(n => n instanceof DirectionalLight && n.castShadow) as DirectionalLight;
        expect(sun.shadow.mapSize.x).toBe(clientWidth < 720 ? 1024 : 2048);
        expect(sun.target.parent).toBe(scene);
        scene.updateMatrixWorld(true);
        sun.shadow.updateMatrices(sun);
        const camera = sun.shadow.camera;
        const matrix = new Matrix4(), v = new Vector3();
        let maxClip = 0;
        const checkClip = (point: Vector3) => {
          point.project(camera);
          maxClip = Math.max(maxClip, Math.abs(point.x), Math.abs(point.y), Math.abs(point.z));
        };
        for (const [x,y] of [...map.tiles, ...map.docks]) checkClip(v.set(x * TILE, 0, -y * TILE));
        const pos = rocks.geometry.getAttribute('position');
        for (let i = 0; i < rocks.count; i++) {
          rocks.getMatrixAt(i, matrix);
          v.setFromMatrixPosition(matrix);
          expect(points.getX(i * perRock)).toBeCloseTo(v.x);
          expect(points.getZ(i * perRock)).toBeCloseTo(v.z);
          const size = new Vector3().setFromMatrixScale(matrix).x;
          expect(colours.getW(i * perRock)).toBeCloseTo(size < .2 ? .5 : .42);
          let low = Infinity, high = -Infinity;
          for (let j = 0; j < pos.count; j++) {
            v.fromBufferAttribute(pos, j).applyMatrix4(matrix);
            const { x, z } = v;
            const sand = (Math.sin(x*.55)*Math.cos(z*.45) + Math.sin(x*1.7+z*1.3)*.35)*.04 + Math.max(0,-z-6)**2*.004 - .02;
            low = Math.min(low, v.y - sand);
            high = Math.max(high, v.y - sand);
            checkClip(v);
          }
          expect(low).toBeLessThan(0);
          expect(high).toBeGreaterThan(0);
        }
        expect(maxClip).toBeLessThan(1);
      }
    } finally { view.dispose(); vi.unstubAllGlobals(); }
  });
});
