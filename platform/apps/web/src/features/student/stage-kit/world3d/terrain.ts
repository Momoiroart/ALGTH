import * as THREE from 'three';

// Keep the path tops at 0. The continuous clearing hides the entire structural skirt,
// even for boards with deep plinths. The hidden route never affects the terrain.
export const SOIL = -.21;

type Foot = { x: number; z: number; rx: number; rz: number };

export function terrain(scene: THREE.Scene, cols: number, rows: number, cave: boolean, field?: 'oasis' | 'court') {
  const feet: Foot[] = [];
  const surface = new THREE.PlaneGeometry(2, 2, 96, 88).rotateX(-Math.PI / 2);
  const positions = surface.getAttribute('position');
  const tint = new THREE.BufferAttribute(new Float32Array(positions.count * 3), 3);
  const color = new THREE.Color();
  const sand = new THREE.Color(cave ? 0x465d83 : 0xcd8552);
  const rim = new THREE.Color(cave ? 0x283859 : 0xb96046);
  const wall = new THREE.Color(cave ? 0x304363 : 0xc6653e);
  if (field === 'oasis') { sand.setHex(0xf2ba77); rim.setHex(0xd88754); }
  if (field === 'court') { sand.setHex(0x674e36); rim.setHex(0xc4ad8d); wall.setHex(0xb29879); }
  // Concentrate samples near the path and spread the outskirts to the fog horizon.
  function spread(u: number) { return 10 * u + 82 * u ** 7; }
  function height(x: number, z: number) {
    if (field === 'court') {
      if (z >= -10) return SOIL;
      const drop = -1.38 * THREE.MathUtils.smoothstep(-z, 10, 18);
      const far = THREE.MathUtils.smoothstep(-z, 23, 29) *
        (1.6 + Math.cos(.46 * x + .22 * z) * .77 + Math.sin(z * .56) * .46);
      return SOIL + drop + far;
    }
    if (field === 'oasis') {
      const front = rows / 2 + .65;
      if (z > -7.6 && z < front && Math.abs(x) < Math.max(6.8, cols / 2 + 2.4)) return SOIL;
      if (z >= front && Math.abs(x) < 12) {
        const fade = THREE.MathUtils.smoothstep(z, front, front + 3.2);
        const ripple = .075 * Math.sin(x * .88 + z * 1.15) + .045 * Math.cos(z * 2.05 - x * .55);
        return SOIL + fade * (.05 + ripple);
      }
    }
    const reach = Math.max(Math.abs(x) - cols / 2, Math.abs(z) - rows / 2);
    const back = -z - rows / 2;
    const shoulder = THREE.MathUtils.smoothstep(reach, .25, 4.2);
    // Crosswind sculpts the ground beyond the path. Keep the foreground
    // below the lens on the one-row tasks, even on very tall displays.
    const fold = Math.sin(x * 1.4 + Math.sin(z * .66));
    const ridge = .19 * Math.sin(x * 1.1 + z * .55) + .14 * Math.cos(2 * z - x * .65);
    const wind = Math.sin(.92 * z + Math.sin(.84 * x) * .86 + x * .36);
    const rise = THREE.MathUtils.smoothstep(back, 2.1, 6.5);
    return SOIL + shoulder * (.1 + ridge * .64) + rise *
      (.34 + .23 * fold + (cave ? .28 : .56) * Math.pow(.5 + .5 * wind, 3));
  }
  for (let i = 0; i < positions.count; i++) {
    const x = spread(positions.getX(i)), z = spread(positions.getZ(i));
    positions.setXYZ(i, x, height(x, z), z);
  }
  surface.computeVertexNormals();
  const ground = new THREE.Mesh(surface, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: cave ? .88 : .94, flatShading: true,
  }));
  ground.name = field === 'court' ? 'Practice court' : field === 'oasis' ? 'Palm shore' : cave ? 'Mineral basin' : 'Wind-carved red sand';
  ground.receiveShadow = true;
  scene.add(ground);

  // Bake the ambient contact into the receiving mesh once. Unlike a decal this follows
  // the actual slope and cannot hover, clip or show through a hidden route.
  function finish() {
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i);
      let occlusion = 0;
      for (const foot of feet) {
        const distance = ((x - foot.x) / foot.rx) ** 2 + ((z - foot.z) / foot.rz) ** 2;
        if (distance < 2.4) occlusion = Math.max(occlusion, (1 - distance / 2.4) ** 2);
      }
      const stripe = Math.sin(z * 3.1 + Math.sin(x * 1.45) + x * .5);
      const fleck = Math.sin(53 * x + 29 * z) * Math.cos(67 * z);
      color.copy(sand).lerp(rim, THREE.MathUtils.smoothstep(y, SOIL, .55))
        .lerp(wall, THREE.MathUtils.smoothstep(y, .6, 2.4))
        .multiplyScalar((1 - occlusion * .69) * (1 + .04 * stripe + .035 * fleck));
      tint.setXYZ(i, color.r, color.g, color.b);
    }
    surface.setAttribute('color', tint);
  }
  function contact(x: number, z: number, rx: number, rz: number) { feet.push({ x, z, rx, rz }); }
  return { height, contact, finish };
}
