import * as THREE from 'three';
import type { StagePicture } from '../types';

/** Ceramic cap, light-catching bevel, reveal groove and a stone footing
 * with one batch per finish. The stage still owns visibility, rise, reset and actors. */
export function ceramic(cave: boolean, finish?: 'oasis' | 'court' | 'grass') {
  const positions: number[] = [], colours: number[] = [];
  const corners = [[-1,-.82],[-.82,-1],[.82,-1],[1,-.82],[1,.82],[.82,1],[-.82,1],[-1,.82]];
  const cuts: [number,number,number][] = [
    [-.21,.485,0x4a3128],[-.198,.455,0x452722],[-.18,.449,0x75412c],
    [-.17,.464,0xbd8156],[-.16,.45,0x8b5437],[-.135,.45,0x794636],
    [-.119,.477,0xbc9477],[-.055,.477,0xb57a52],[-.012,.445,0xffedbd],
    [-.012,.426,0xffefd1],[-.017,.388,0x603829],[0,.378,0xffe9bd],[0,0,0xf1d3a3],
  ];
  const cool = [0x272845,0x323254,0x465685,0x83aac7,0x32415f,0x2b3352,
    0x65789a,0x8397c2,0xe0f7ff,0xe5f4ff,0x304163,0xd4e6fd,0xc3d3e7];
  for (let j = 1; j < cuts.length; j++) {
    const [y0, r0] = cuts[j - 1], [y1, r1, warm] = cuts[j];
    const tint = new THREE.Color(cave ? cool[j] : warm);
    if (finish === 'court') {
      tint.setHex(j === 12 ? 0xefeae0 : j === 11 ? 0xf5f0e5 : j === 10 ? 0x6e7880 : j >= 8 ? 0xe9e6dc : 0x687480);
    }
    if (finish === 'grass' && j >= 7) tint.setHex(j >= 11 ? 0x93d66c : j === 10 ? 0x325332 : 0x55984f);
    for (let i = 0; i < corners.length; i++) {
      const [x, z] = corners[i], [u, v] = corners[(i + 1) % corners.length];
      positions.push(x*r0,y0,z*r0, x*r1,y1,z*r1, u*r0,y0,v*r0);
      if (r1) positions.push(u*r0,y0,v*r0, x*r1,y1,z*r1, u*r1,y1,v*r1);
      for (let k = 0; k < (r1 ? 6 : 3); k++) colours.push(tint.r, tint.g, tint.b);
    }
  }
  const mesh = new THREE.BufferGeometry();
  mesh.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  mesh.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  mesh.computeVertexNormals();
  return mesh;
}

export function dressPath(scene: THREE.Scene, first: StagePicture, cave: boolean) {
  const geometry = ceramic(cave);
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78 });
  const lit = material.clone();
  lit.emissive.setHex(cave ? 0xffb35a : 0xff9a4a);
  lit.emissiveIntensity = .18;

  // The shared stage creates each path as a top-level group with a rounded
  // footing followed by its cap. Match both the path coordinates and footing
  // contract once, after assembly. Never replace a character or an obstacle.
  const rows = first.cells.length, cols = first.cells[0].length;
  const fixed: THREE.Group[] = [], revealed: THREE.Group[] = [];
  for (const group of scene.children) {
    if (!(group instanceof THREE.Group)) continue;
    const [foot, cap] = group.children;
    if (!(foot instanceof THREE.Mesh) || foot.geometry.type !== 'RoundedBoxGeometry' || !cap) continue;
    const x = group.position.x + (cols - 1) / 2, y = group.position.z + (rows - 1) / 2;
    const cell = first.cells[y]?.[x];
    if (!cell?.tile) continue;
    foot.visible = cap.visible = false;
    (cell.sunk ? revealed : fixed).push(group);
  }

  // Read the host's rise/visibility after its update. Hidden tiles contribute
  // neither depth nor shadow. No buffer uploads while the road is at rest.
  function batch(groups: THREE.Group[], paint: THREE.Material) {
    if (!groups.length) return;
    const tiles = new THREE.InstancedMesh(geometry, paint, groups.length);
    tiles.castShadow = tiles.receiveShadow = true;
    tiles.frustumCulled = false; // The lens always fits the entire board.
    tiles.name = 'Ceramic path';
    geometry.addEventListener('dispose', () => tiles.dispose());
    scene.add(tiles);
    const matrix = new THREE.Matrix4();
    const heights: number[] = [];
    return () => {
      let changed = false;
      for (let i = 0; i < groups.length; i++) {
        const group = groups[i];
        const height = group.visible ? group.position.y : -Infinity;
        if (heights[i] !== height) {
          heights[i] = height;
          changed = true;
        }
      }
      if (!changed) return;
      let count = 0;
      for (const group of groups) {
        if (!group.visible) continue;
        const { x, y, z } = group.position;
        tiles.setMatrixAt(count++, matrix.makeTranslation(x, y, z));
      }
      tiles.count = count;
      tiles.instanceMatrix.needsUpdate = true;
    };
  }
  const normal = batch(fixed, material), warm = batch(revealed, lit);
  return () => { normal?.(); warm?.(); };
}
