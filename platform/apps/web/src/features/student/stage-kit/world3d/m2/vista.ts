import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { StagePicture } from '../../types';
import { DRAGON_OFFSET_Z, FLARE_MS, RELAY_MS, ROOF, SANCTUARY_Z } from '../../dragonMotion';
import { dimensions, type M2Site, type M2Slot } from './assets';
import { createFantasyFloorPBR, createRoyalCarpetPBR, createSunSealPBR } from './fantasyFloors';

const soil = -0.21;
const palette = {
  pass: [0xa77458, 0xffd9b7, 0x9489a1, 0x8a5e52, 0xffc364],
  snow: [0x9ebcd3, 0xebf5ff, 0x568dce, 0x6f94b0, 0x7be0f5],
  hall: [0x464e70, 0x97a4cf, 0x2b3662, 0x393f61, 0xffc466],
  summit: [0xc3a082, 0xffcca0, 0x634183, 0x8a5b69, 0xffb347],
} as const;

type Prop = (key: M2Slot, height: number) => T.Group | undefined;

// Static opaque masonry and terrain trim share one vertex-colored draw
// (`castShadow = receiveShadow = true`). Animated flames, relay orbs, PBR discs, and GLBs stay separate.
function masonry(scene: T.Scene) {
  const parts: T.BufferGeometry[] = [];

  function piece(source: T.BufferGeometry, tint: number, x: number, y: number, z: number, angleZ = 0, angleY = 0) {
    const g = source.index ? source.toNonIndexed() : source;
    if (source !== g) source.dispose();
    for (const attr of Object.keys(g.attributes)) {
      if (attr !== 'position' && attr !== 'normal') g.deleteAttribute(attr);
    }
    if (angleY) g.rotateY(angleY);
    if (angleZ) g.rotateZ(angleZ);
    g.translate(x, y, z);
    const c = new T.Color(tint);
    const rgb = new T.BufferAttribute(new Float32Array(g.getAttribute('position').count * 3), 3);
    for (let i = 0; i < rgb.count; i++) rgb.setXYZ(i, c.r, c.g, c.b);
    g.setAttribute('color', rgb);
    parts.push(g);
  }

  function box(color: number, x: number, y: number, z: number, w: number, h: number, d: number, angleZ = 0, angleY = 0) {
    piece(new RoundedBoxGeometry(w, h, d, 1, Math.min(0.04, Math.min(w, h, d) * 0.25)), color, x, y, z, angleZ, angleY);
  }

  function drum(x: number, z: number, base: number, h: number, top: number, foot: number, color: number, n = 10) {
    piece(new T.CylinderGeometry(top, foot, h, n), color, x, soil + base + h / 2, z);
  }

  function bake() {
    if (!parts.length) return;
    const geometry = mergeGeometries(parts);
    for (const g of parts) g.dispose();
    parts.length = 0;
    const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
    mesh.name = 'M2 • landmark';
    mesh.receiveShadow = mesh.castShadow = true;
    scene.add(mesh);
  }

  return { piece, box, drum, bake };
}

export function buildVista(site: M2Site, scene: T.Scene, cols: number, rows: number, prop: Prop) {
  const [, horizon, zenith, rim, accent] = palette[site];
  const snow = site === 'snow';
  const hall = site === 'hall';
  const pass = site === 'pass';
  const summit = site === 'summit';
  const { piece, box, drum, bake } = masonry(scene);

  if (scene.fog instanceof T.Fog) scene.fog.color.setHex(horizon);

  const sky = new T.Mesh(
    new T.SphereGeometry(80, 32, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { low: { value: new T.Color(horizon) }, high: { value: new T.Color(zenith) } },
      vertexShader: `varying vec3 ray;
        void main(){ ray=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec3 ray; uniform vec3 low,high;
        void main(){
          vec3 d=normalize(ray);
          vec3 color=mix(low,high,smoothstep(-.03,.24,d.y));
          float r=distance(d,normalize(vec3(.46,.09,-1.)));
          color+=vec3(1.,.82,.48)*(.32*exp(-12.*r)+1.-smoothstep(.038,.042,r));
          gl_FragColor=vec4(color,1.);
          #include <colorspace_fragment>
        }`,
    })
  );
  sky.onBeforeRender = (_renderer, _scene, camera) => {
    sky.position.copy(camera.position);
    sky.updateMatrixWorld();
  };
  sky.frustumCulled = false;
  scene.add(sky);

  // Continuous Stylized Fantasy PBR ground with world-space UVs across +-87u (zero synthetic border rails).
  const floorPBR = createFantasyFloorPBR(site);
  const floor = new T.PlaneGeometry(2, 2, 104, 88).rotateX(-Math.PI / 2);
  const p = floor.getAttribute('position');
  const uv = floor.getAttribute('uv');
  const rgb = new T.BufferAttribute(new Float32Array(3 * p.count), 3);
  const aoEdge = new T.Color(hall ? 0x9aa4c2 : 0xd8cec6);
  const aoCenter = new T.Color(0xffffff);
  const c = new T.Color();
  const spread = (u: number) => 10 * u + 77 * u ** 7;
  for (let i = 0; i < p.count; i++) {
    const x = spread(p.getX(i));
    const z = spread(p.getZ(i));
    const outside = Math.max(Math.abs(x) - cols / 2, Math.abs(z) - rows / 2);
    const bank = T.MathUtils.smoothstep(outside, 0.3, 5);
    const wave = Math.sin(2 * x + z) * 0.5 + 0.5 * Math.cos(3 * z - x);
    const rise = snow ? bank * (0.11 + 0.085 * wave) : 0;
    p.setXYZ(i, x, soil + rise, z);
    uv.setXY(i, x * floorPBR.repeatScale, z * floorPBR.repeatScale);
    const contactAO = 1 - 0.24 * Math.exp(-4.8 * Math.max(0, outside));
    c.copy(aoCenter).lerp(aoEdge, 0.28 * bank).multiplyScalar(contactAO);
    rgb.setXYZ(i, c.r, c.g, c.b);
  }
  floor.computeVertexNormals();
  floor.setAttribute('color', rgb);
  const ground = new T.Mesh(
    floor,
    new T.MeshStandardMaterial({
      vertexColors: true,
      map: floorPBR.map,
      normalMap: floorPBR.normalMap,
      normalScale: new T.Vector2(floorPBR.normalScale, floorPBR.normalScale),
      roughnessMap: floorPBR.roughnessMap,
      roughness: floorPBR.roughness,
      metalness: 0.02,
    })
  );
  ground.name = 'stage-shadow-ground';
  ground.receiveShadow = true;
  ground.castShadow = false;
  scene.add(ground);

  const emitters: T.PointLight[] = [];
  const bowls: { fire: T.Group; light: T.PointLight; disc?: T.Mesh }[] = [];
  const relayOrbs: T.Mesh[] = [];
  let relayTargets: T.Vector3[] = [];
  let hearthPos: T.Vector3 | undefined;

  function light(x: number, y: number, z: number, intensity = 2.4, range = 4.2) {
    const lamp = new T.PointLight(accent, intensity, range, 1.45);
    lamp.position.set(x, y, z);
    scene.add(lamp);
    emitters.push(lamp);
    return lamp;
  }

  function mount(key: M2Slot, height: number, x: number, z: number, burial = 0, yaw = 0, yBase = soil) {
    const root = prop(key, height);
    if (!root) return false;
    root.position.set(x, yBase - burial, z);
    root.rotation.y = yaw;
    scene.add(root);
    return true;
  }

  // Runtime stylized flame FX driven on top of unlit G7 charcoal bowls (#16, #19, #21, #22).
  function addBowlFire(x: number, yFlame: number, z: number, scale: number, register = false, floorDiscY?: number) {
    const fire = new T.Group();
    fire.name = 'm2-bowl-fire';
    fire.position.set(x, yFlame, z);
    const core = new T.Mesh(
      new T.CylinderGeometry(0.012, 0.16 * scale, 0.42 * scale, 7),
      new T.MeshBasicMaterial({ color: 0xffd65b })
    );
    core.position.y = 0.2 * scale;
    fire.add(core);
    for (const side of [-1, 1]) {
      const tongue = new T.Mesh(
        new T.CylinderGeometry(0.008, 0.1 * scale, 0.26 * scale, 7),
        new T.MeshBasicMaterial({ color: 0xff7e22 })
      );
      tongue.position.set(side * 0.1 * scale, 0.12 * scale, 0);
      tongue.rotation.z = -side * 0.26;
      fire.add(tongue);
    }
    scene.add(fire);

    const pt = light(x, yFlame + 0.18 * scale, z + 0.08, 2.2, 4.2);
    let disc: T.Mesh | undefined;
    if (floorDiscY !== undefined) {
      disc = new T.Mesh(
        new T.CircleGeometry(1.42 * scale, 20),
        new T.MeshBasicMaterial({ color: 0xffb457, transparent: true, opacity: 0.16, depthWrite: false })
      );
      disc.rotation.x = -Math.PI / 2;
      disc.position.set(x, floorDiscY + 0.012, z);
      scene.add(disc);
    }
    if (register) bowls.push({ fire, light: pt, disc });
  }

  function addBrazier(x: number, z: number, yBase: number, height: number, stoneCol: number, trimCol: number, register = false) {
    const s = height / 1.38;
    const w = 0.78 * s;
    piece(new T.CylinderGeometry(0.32 * s, 0.4 * s, 0.16 * s, 8), stoneCol, x, yBase + 0.08 * s, z);
    piece(new T.CylinderGeometry(0.27 * s, 0.31 * s, 0.06 * s, 8), trimCol, x, yBase + 0.19 * s, z);
    piece(new T.CylinderGeometry(0.17 * s, 0.24 * s, 0.48 * s, 8), stoneCol, x, yBase + 0.46 * s, z);
    piece(new T.CylinderGeometry(0.26 * s, 0.2 * s, 0.07 * s, 8), trimCol, x, yBase + 0.74 * s, z);
    piece(new T.CylinderGeometry(0.36 * s, 0.2 * s, 0.2 * s, 8), 0x242b36, x, yBase + 0.87 * s, z);
    piece(new T.CylinderGeometry(w * 0.52, w * 0.49, 0.07 * s, 8), trimCol, x, yBase + 0.99 * s, z);
    addBowlFire(x, yBase + 1.02 * s, z, s, register, yBase);
  }

  function addBanner(x: number, y: number, z: number, w: number, h: number, clothCol: number, trimCol: number) {
    box(clothCol, x, y, z, w, h, 0.06);
    box(trimCol, x, y + h * 0.48, z + 0.02, w + 0.06, 0.07, 0.05);
    box(trimCol, x, y - h * 0.05, z + 0.035, w * 0.44, w * 0.44, 0.035, Math.PI / 4);
  }

  // Distant horizon ridges framing 1440x900 edge-to-edge without entering the playable route.
  for (let i = -7; i <= 7; i++) {
    const top = 3.2 + Math.sin(i * 4) * 1.4;
    const ridge = new T.CylinderGeometry(snow ? 0.1 : 1.2, 5.9, top + 1, 7);
    ridge.rotateY(i * 0.63);
    piece(ridge, rim, i * 5.8, top / 2 - 0.5, -19 - 3 * Math.cos(i * 1.12));
  }

  for (const sign of [-1, 1]) {
    const side = Math.max(cols / 2 + 1.65, 5.2);
    mount(pass ? 'sand' : 'basalt', snow ? 0.94 : 1.36, sign * side, -rows / 2 - 1.3, 0.1, sign * 0.71);
    mount(pass ? 'sand' : 'basalt', 0.45, sign * (cols / 2 + 0.88), rows / 2 + 0.21, 0.09, sign * 0.35);
  }

  if (pass) {
    for (let i = 0; i < 5; i++) {
      box(0xd59665, 0, soil + 0.08 + i * 0.15, -4.1 - 0.54 * i, 6.3 - i * 0.29, 0.22, 0.59);
    }
    if (!mount('shrine', dimensions.shrine, 0, -6)) {
      for (const sign of [-1, 1]) {
        const x = sign * 4.2;
        if (!mount('column', 3.6, x, -5.8)) {
          piece(new T.CylinderGeometry(0.42, 0.52, 3.6, 10), 0xd2c3ae, x, soil + 1.8, -5.8);
          for (const y of [0.2, 0.5, 3.05, 3.4]) {
            piece(new T.CylinderGeometry(0.64, 0.64, 0.24, 10), y === 0.5 || y === 3.05 ? 0xffc466 : 0x536573, x, soil + y, -5.8);
          }
        }
      }
      box(0x536573, 0, 3.45, -6, 9.5, 0.46, 1.44);
      box(0x9b4e38, 0, 3.84, -6, 10.2, 0.32, 1.78);
    }
    for (const s of [-1, 1]) {
      box(0x8b6758, s * 11.4, soil + 0.52, -5.8, 13.5, 1.04, 0.64);
      box(0xd2c3ae, s * 11.4, soil + 1.1, -5.8, 13.7, 0.14, 0.78);
      for (const px of [9.5, 13.5, 17.5]) {
        box(0xd2c3ae, s * px, soil + 0.74, -5.8, 0.68, 1.48, 0.76);
      }
    }
    for (const [mx, mz, h] of [
      [-5.7, -4.3, 4.6], [5.7, -4.3, 4.6],
      [-8.2, -7.8, 4.2], [8.2, -7.8, 4.2],
      [-10.8, -6.2, 4.4], [10.8, -6.2, 4.4],
      [-14.2, -9.0, 4.0], [14.2, -9.0, 4.0],
    ] as const) {
      if (!mount('maple', h, mx, mz)) {
        const s = h / 4.6;
        piece(new T.CylinderGeometry(0.18 * s, 0.33 * s, 2.5 * s, 8), 0x4b3c3c, mx, soil + 1.25 * s, mz);
        const clusters = [
          [-1.08, 2.9, 0.16, 1.44],
          [1.08, 2.88, -0.14, 1.42],
          [-0.42, 3.5, 0.3, 1.52],
          [0.45, 3.55, -0.22, 1.5],
          [0, 3.96, 0.02, 1.62],
        ];
        clusters.forEach(([cx, cy, cz, r], idx) => {
          const leaf = new T.DodecahedronGeometry(r * 0.52 * s).scale(1.15, 0.94, 1.05);
          piece(leaf, [0xaa443a, 0xcf6d45, 0xf39e4c, 0xbd533d, 0xe88948][idx % 5], mx + cx * s, soil + cy * s, mz + cz * s, idx * 0.3);
        });
      }
    }
    const yawRad = T.MathUtils.degToRad(16);
    const fgZ = rows / 2 + 0.72;
    const screenX = (cols / 2) * Math.cos(yawRad) + 0.62;
    for (const sx of [-1, 1]) {
      const fx = (sx * screenX - fgZ * Math.sin(yawRad)) / Math.cos(yawRad);
      if (!mount('outerLantern', dimensions.outerLantern, fx, fgZ)) {
        drum(fx, fgZ, 0, 0.62, 0.23, 0.31, 0x536573, 8);
        drum(fx, fgZ, 0.62, 0.42, 0.21, 0.22, 0xffd365, 8);
        drum(fx, fgZ, 1.04, 0.18, 0.11, 0.36, 0xac8269, 8);
      }
      light(fx, soil + 0.92, fgZ, 2.1, 3.6);
      box(0x8b6758, fx + sx * 0.72, soil + 0.09, fgZ + 0.14, 0.72, 0.18, 0.48);
    }
  } else if (snow) {
    for (const [sx, sz, sw] of [
      [-5.6, 1.8, 3.2], [5.6, 1.8, 3.2],
      [-6.6, -1.6, 2.8], [6.6, -1.6, 2.8],
      [-10.4, -0.8, 3.8], [10.4, -0.8, 3.8],
      [-14.6, -3.2, 4.4], [14.6, -3.2, 4.4],
    ]) {
      const drift = new T.IcosahedronGeometry(0.5, 1).scale(sw, 0.55, 2.1);
      piece(drift, 0xf3ede2, sx, soil + 0.02, sz);
    }
    for (const [px, pz] of [[-2.65, -3.2], [2.65, -3.2]]) {
      if (!mount('pennant', dimensions.pennant, px, pz)) {
        drum(px, pz, 0, 1.54, 0.055, 0.07, 0x644835, 8);
        box(0xd84c3d, px + 0.25, soil + 1.26, pz, 0.52, 0.32, 0.05);
      }
    }
    if (!mount('snowSign', dimensions.snowSign, 1.2, -3.8)) {
      drum(1.2, -3.8, 0, 1.1, 0.07, 0.08, 0x6f4b37, 8);
      box(0x9b6d47, 1.2, soil + 0.98, -3.75, 1.22, 0.44, 0.12);
      box(0xf3ede2, 1.2, soil + 1.04, -3.68, 0.28, 0.24, 0.04);
    }
    for (const cx of [-3.55, 3.55]) {
      if (!mount('crystalBank', dimensions.crystalBank, cx, -2.8)) {
        for (const [ox, oz, h, rz] of [[-0.26, 0.1, 0.85, 0.22], [0, 0, 1.2, -0.05], [0.28, -0.1, 0.76, -0.25]]) {
          piece(new T.CylinderGeometry(0.03, 0.22, h, 5), 0x63d6ea, cx + ox, soil + h / 2, -2.8 + oz, rz);
        }
      }
    }
    const fgZ6 = rows / 2 + 0.72;
    for (const side of [-1, 1]) {
      for (const offset of [cols / 2 + 0.95, cols / 2 + 2.5]) {
        const px = side * offset;
        drum(px, fgZ6, 0, 0.68, 0.07, 0.12, 0x644835, 8);
        drum(px, fgZ6, 0.54, 0.09, 0.09, 0.09, 0xffc466, 8);
        drum(px, fgZ6, 0.68, 0.12, 0.04, 0.11, 0xe7faff, 8);
      }
    }
  } else if (hall) {
    // Full-width G7 #11 sandstone arcade bays (-21..+21) across 1440x900
    for (let i = -7; i <= 7; i++) {
      const x = i * 3;
      if (mount('arcade', dimensions.arcade, x, -6.95) || mount('window', dimensions.arcade, x, -6.95)) continue;
      box(0x4d5478, x - 1.5, 1.75, -6.95, 0.34, 2.9, 0.56);
      for (let k = 0; k < 14; k++) {
        const an = ((k + 0.5) * Math.PI) / 14;
        box(k % 2 ? 0xe5c899 : 0xba8b63, x + 1.51 * Math.cos(an), 1.84 + 1.51 * Math.sin(an), -6.95, 0.32, 0.35, 0.54, an);
      }
      if (i % 2 === 0) {
        addBanner(x - 1.5, 2.18, -6.58, 0.56, 1.88, 0x263f80, 0xffc466);
      }
    }
    for (const [wx, wz] of [[-5.8, -9], [5.8, -9], [-12.8, -9.5], [12.8, -9.5]] as const) {
      if (!mount('watchtower', dimensions.watchtower, wx, wz)) {
        drum(wx, wz, 0, 5.0, 1.05, 1.18, 0x56607a, 10);
        drum(wx, wz, 5.0, 0.28, 1.24, 1.14, 0xd2c3ae, 10);
        for (let b = 0; b < 8; b++) {
          const a = (b * Math.PI) / 4;
          box(0xd2c3ae, wx + Math.sin(a) * 1.06, soil + 5.4, wz + Math.cos(a) * 1.06, 0.34, 0.36, 0.28);
        }
        box(0xffc364, wx, soil + 3.7, wz + 1.1, 0.26, 0.72, 0.08);
      }
    }
  } else if (summit) {
    // Carved Bas-Relief Sun-Dragon Courtyard Medallion flush in marble courtyard (no synthetic curb blocks)
    const sealPBR = createSunSealPBR();
    const sealGeom = new T.CylinderGeometry(3.46, 3.52, 0.024, 48);
    const sealPos = sealGeom.getAttribute('position');
    const sealUv = sealGeom.getAttribute('uv');
    for (let i = 0; i < sealPos.count; i++) {
      sealUv.setXY(i, sealPos.getX(i) / 6.96 + 0.5, sealPos.getZ(i) / 6.96 + 0.5);
    }
    const sealMesh = new T.Mesh(
      sealGeom,
      new T.MeshStandardMaterial({
        map: sealPBR.map,
        normalMap: sealPBR.normalMap,
        normalScale: new T.Vector2(sealPBR.normalScale, sealPBR.normalScale),
        roughnessMap: sealPBR.roughnessMap,
        roughness: sealPBR.roughness,
      })
    );
    sealMesh.position.set(0, soil + 0.012, 0);
    sealMesh.receiveShadow = sealMesh.castShadow = true;
    sealMesh.name = 'dragon-sun-seal';
    scene.add(sealMesh);

    // Cliff Stone Balustrade spanning full 1440x900 width
    box(0xac8269, 0, soil + 0.19, -3.7, 48, 0.42, 0.44);
    box(0xd2c3ae, 0, soil + 0.43, -3.7, 48.2, 0.09, 0.52);
    for (let mx = -22; mx <= 22; mx += 1.6) {
      if (Math.abs(mx) < 1.3) continue;
      box(0xd2c3ae, mx, soil + 0.59, -3.7, 0.44, 0.24, 0.34);
    }
    // 3-Layer Sunset Sea of Clouds spanning x=-30..+30 (billowing right behind the sanctuary & outer balustrade) + G7 #24 Cloud Bridge spans
    for (let j = 0; j < 29; j++) {
      const cx = j * 2.1 - 29.4;
      const cz = Math.abs(cx) > 6.4 ? -6.2 + Math.cos(j) * 0.65 : -8.4 + Math.cos(j) * 0.7;
      const cy = Math.abs(cx) > 6.4 ? -0.18 + Math.sin(j * 1.7) * 0.14 : -0.45 + Math.sin(j * 2) * 0.2;
      const cloud = new T.IcosahedronGeometry(1, 1).scale(2.7, 0.72 + Math.sin(j * 2) * 0.22, 2.05);
      piece(cloud, 0xf6e3d3, cx, cy, cz);
    }
    for (let j = 0; j < 23; j++) {
      const cloud = new T.IcosahedronGeometry(1, 1).scale(3.2, 0.88 + Math.cos(j) * 0.25, 2.2);
      piece(cloud, 0xebbfb9, j * 2.7 - 29.7, 0.02, -12.6 + Math.sin(j * 1.4) * 1.0);
    }
    for (let j = 0; j < 21; j++) {
      const cloud = new T.IcosahedronGeometry(1, 1).scale(3.8, 1.05, 2.5);
      piece(cloud, 0xc895ad, j * 3.0 - 30, 0.55, -19.2 + Math.cos(j) * 1.1);
    }
    let bridgeMounted = false;
    for (const bx of [-4.0, 0, 4.0]) {
      if (mount('cloudBridge', dimensions.cloudBridge, bx, -14, 0, 0, 0.15)) bridgeMounted = true;
    }
    if (!bridgeMounted) {
      box(0x806280, 0, 2.15, -14, 13.6, 0.38, 1.4);
      for (const bx of [-5.2, -1.8, 1.8, 5.2]) box(0x414565, bx, 0.85, -14, 0.65, 2.7, 1.15);
    }
    // Reactive Sacred Signal Bowls (#21 unlit charcoal -> runtime fire FX) + Foreground Braziers (#22 locked H=1.08m)
    for (const bx of [-2.6, 2.6]) {
      if (mount('signalBowl', dimensions.signalBowl, bx, -2.9)) {
        addBowlFire(bx, soil + 1.26, -2.9, 0.96, true, soil);
      } else {
        addBrazier(bx, -2.9, soil, dimensions.signalBowl, 0xac8269, 0xffc466, true);
      }
    }
    const yawRad8 = T.MathUtils.degToRad(9);
    const fgZ8 = rows / 2 + 0.65;
    const screenX8 = Math.max((cols / 2) * Math.cos(yawRad8) + 0.55, 4.4);
    for (const sx of [-1, 1]) {
      const fx = (sx * screenX8 - fgZ8 * Math.sin(yawRad8)) / Math.cos(yawRad8);
      if (mount('fgBrazier', dimensions.fgBrazier, fx, fgZ8)) {
        addBowlFire(fx, soil + 1.02, fgZ8, 0.82, true, soil);
      } else {
        addBrazier(fx, fgZ8, soil, dimensions.fgBrazier, 0x606981, 0xffc466, true);
      }
    }
  }

  function restStops(first: StagePicture) {
    const gold = 0xffbf59;
    const wood = 0x824238;
    const ink = 0x42335b;
    if (pass) {
      for (const side of [-1, 1]) {
        const x = 2.5 * side;
        const z = -3.1;
        if (!mount('stoneLamp', dimensions.stoneLamp, x, z)) {
          drum(x, z, 0, 0.2, 0.31, 0.37, 0x536573, 8);
          drum(x, z, 0.2, 0.43, 0.21, 0.22, 0xffd365, 8);
          for (const u of [-1, 1]) box(0x536573, x + u * 0.21, soil + 0.41, z, 0.06, 0.48, 0.06);
          drum(x, z, 0.63, 0.18, 0.11, 0.36, 0xac8269, 8);
          drum(x, z, 0.81, 0.14, 0.04, 0.1, gold, 8);
        }
        light(x, soil + 0.62, z + 0.16, 2.3, 3.2);
      }
    } else if (snow) {
      const x = -0.9;
      const z = -6.3;
      const snowcap = 0xe7faff;
      if (!mount('lodge', dimensions.lodge, x, z)) {
        box(wood, x, soil + 0.9, z, 2.86, 1.8, 2.15);
        box(ink, x, soil + 1.79, z, 2.8, 0.14, 2.22);
        const gable = new T.BufferGeometry();
        gable.setAttribute('position', new T.Float32BufferAttribute([-1.42, 0, 0, 1.42, 0, 0, 0, 0.99, 0], 3));
        gable.computeVertexNormals();
        piece(gable, wood, x, soil + 1.81, z + 1.09);
        for (const side of [-1, 1]) {
          box(ink, x + side * 0.81, soil + 2.22, z, 2.14, 0.2, 2.63, -side * 0.55);
          box(snowcap, x + side * 0.87, soil + 2.34, z, 2.14, 0.2, 2.68, -side * 0.55);
          const wx = x + side * 0.72;
          box(ink, wx, soil + 1.03, z + 1.16, 0.87, 0.85, 0.1);
          box(gold, wx, soil + 1.03, z + 1.22, 0.7, 0.7, 0.04);
        }
        box(0x684553, x + 0.96, soil + 2.39, z - 0.4, 0.38, 1.22, 0.46);
        box(snowcap, x + 0.96, soil + 3, z - 0.4, 0.48, 0.14, 0.56);
      }
      light(x, soil + 1.15, z + 1.45, 2.4, 5.2);
    } else if (hall) {
      // Woven Cobalt & Gold Royal Damask Carpet (0, -4.45) with beveled border + tassel fringe
      const carpetPBR = createRoyalCarpetPBR();
      const carpetMesh = new T.Mesh(
        new RoundedBoxGeometry(2.34, 0.026, 4.44, 1, 0.008),
        new T.MeshStandardMaterial({
          map: carpetPBR.map,
          normalMap: carpetPBR.normalMap,
          normalScale: new T.Vector2(carpetPBR.normalScale, carpetPBR.normalScale),
          roughnessMap: carpetPBR.roughnessMap,
          roughness: carpetPBR.roughness,
        })
      );
      carpetMesh.position.set(0, soil + 0.018, -4.45);
      carpetMesh.castShadow = carpetMesh.receiveShadow = true;
      carpetMesh.name = 'castle-royal-carpet';
      scene.add(carpetMesh);
      for (const ez of [-6.71, -2.19]) {
        box(0xffd269, 0, soil + 0.015, ez, 2.26, 0.012, 0.1);
      }
      if (!mount('chartDesk', dimensions.chartDesk, -2.35, -4.35)) {
        const dx0 = -2.35;
        const dz0 = -4.35;
        for (const sx of [-0.72, 0.72]) {
          for (const sz of [-0.32, 0.32]) box(0x6f4b32, dx0 + sx, soil + 0.36, dz0 + sz, 0.11, 0.72, 0.11);
        }
        box(0x9b6b42, dx0, soil + 0.74, dz0, 1.88, 0.09, 0.92);
        box(0x294488, dx0, soil + 0.79, dz0, 0.74, 0.015, 0.94);
        box(0xf3ede2, dx0 - 0.08, soil + 0.805, dz0 + 0.02, 0.92, 0.014, 0.56);
        for (const rx of [-0.54, 0.38]) {
          piece(new T.CylinderGeometry(0.04, 0.04, 0.62, 10).rotateX(Math.PI / 2), 0xd2c3ae, dx0 + rx, soil + 0.835, dz0 + 0.02);
        }
      }
      if (!mount('treasury', dimensions.treasury, 2.35, -4.35)) {
        const tx0 = 2.35;
        const tz0 = -4.35;
        box(0x606981, tx0, soil + 0.09, tz0, 1.44, 0.18, 0.9);
        box(0x8b5638, tx0, soil + 0.43, tz0, 1.18, 0.5, 0.72);
        piece(new T.CylinderGeometry(0.36, 0.36, 1.18, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), 0x9a6242, tx0, soil + 0.68, tz0);
        for (const bx of [-0.42, 0.42]) box(gold, tx0 + bx, soil + 0.44, tz0, 0.08, 0.54, 0.76);
        box(gold, tx0, soil + 0.61, tz0 + 0.37, 0.18, 0.2, 0.06);
      }
      for (const side of [-1, 1]) {
        const ax = side * 3.55;
        const az = -4.85;
        if (!mount('armorStand', dimensions.armorStand, ax, az, 0, -side * 0.28)) {
          drum(ax, az, 0, 0.16, 0.36, 0.42, 0x414565, 8);
          box(0xac8269, ax, soil + 0.19, az, 0.64, 0.06, 0.56);
          drum(ax, az, 0.22, 0.66, 0.06, 0.08, 0x4b5769, 8);
          box(0xc6cfd9, ax, soil + 0.88, az, 0.46, 0.48, 0.3);
          box(gold, ax, soil + 0.72, az, 0.48, 0.07, 0.32);
          drum(ax, az, 1.13, 0.25, 0.14, 0.16, 0xc6cfd9, 10);
          box(0x2a4b92, ax, soil + 1.48, az - 0.02, 0.08, 0.16, 0.28);
          box(0x263f80, ax + side * 0.26, soil + 0.68, az + 0.16, 0.36, 0.52, 0.06);
          box(gold, ax + side * 0.26, soil + 0.7, az + 0.2, 0.14, 0.14, 0.03, Math.PI / 4);
        }
      }
      // G7 #16 Stone Fire Braziers (unlit charcoal bowls -> driven by runtime fire FX)
      for (const [bx, bz, h] of [[-1.6, -2.85, 1.38], [1.6, -2.85, 1.38], [-4.65, -2.6, 1.32], [4.65, -2.6, 1.32]] as const) {
        if (mount('brazier', h, bx, bz)) {
          addBowlFire(bx, soil + h * 0.94, bz, h / 1.38, false, soil);
        } else {
          addBrazier(bx, bz, soil, h, 0x606981, 0xffc466);
        }
      }
      const fgX = Math.max(cols / 2 + 1.05, 4.15);
      for (const sx of [-1, 1]) {
        const fx = sx * fgX;
        const fz = rows / 2 + 0.65;
        if (mount('brazier', 0.96, fx, fz)) {
          addBowlFire(fx, soil + 0.9, fz, 0.7, false, soil);
        } else {
          addBrazier(fx, fz, soil, 0.96, 0x606981, 0xffc466);
        }
      }
    } else if (first.tower) {
      // #19 ck-dragon-sanctuary.glb sits at (0, -0.21, -5.60) in dragonScene.ts;
      // drive runtime signal flames right inside its two unlit front door charcoal bowls & ground all 4 #20 Sky Spires on the terrace.
      const tx = 0;
      const tz = SANCTUARY_Z;
      for (const s of [-1, 1]) {
        addBowlFire(tx + s * 1.26, soil + 0.48, tz + 2.04, 0.52, true);
      }
      for (const [sx, sz, h] of [[-4.2, tz - 0.95, dimensions.spire], [4.2, tz - 0.95, dimensions.spire], [-8.8, tz - 0.45, 4.9], [8.8, tz - 0.45, 4.9]] as const) {
        if (!mount('spire', h, sx, sz)) {
          drum(sx, sz, 0, 3.7, 0.72, 0.92, 0x606981, 10);
          drum(sx, sz, 3.7, 0.22, 0.88, 0.82, 0xd2c3ae, 10);
          drum(sx, sz, 3.92, 1.65, 0.08, 0.96, 0x263f80, 10);
          drum(sx, sz, 5.56, 0.24, 0.02, 0.14, gold, 10);
          addBanner(sx, soil + 1.55, sz + 0.92, 0.46, 1.15, 0xb63a3e, gold);
        }
      }
      relayTargets = [
        new T.Vector3(-2.6, 1.35, -2.9),
        new T.Vector3(2.6, 1.35, -2.9),
        new T.Vector3(0, ROOF + 0.45, tz + DRAGON_OFFSET_Z),
      ];
      for (let idx = 0; idx < 24; idx++) {
        const orb = new T.Mesh(
          new T.SphereGeometry(0.14 - (idx % 8) * 0.011, 10, 8),
          new T.MeshBasicMaterial({ color: idx % 2 ? 0xfff0a3 : 0xffaa38 })
        );
        orb.visible = false;
        scene.add(orb);
        relayOrbs.push(orb);
      }
    }
  }

  const score: T.MeshStandardMaterial[] = [];

  function layout(first: StagePicture) {
    restStops(first);
    let count = 0;
    first.cells.forEach((row, y) =>
      row.forEach((cell, x) => {
        if (cell.guardian) count++;
        if (cell.hearth) hearthPos = new T.Vector3(x - (cols - 1) / 2, 0.85, y - (rows - 1) / 2);
        if (cell.bridge) {
          const u = x - (cols - 1) / 2;
          const v = y - (rows - 1) / 2;
          box(0x281c3a, u, -0.157, v, 0.995, 0.1, 0.985);
          for (const side of [-1, 1]) box(0xea9f3d, u, -0.085, v + 0.455 * side, 0.96, 0.053, 0.06);
        }
      })
    );
    for (let j = 0; j < count; j++) {
      const gx = (j - (count - 1) / 2) * 0.92;
      const gy = soil + 2.42;
      const gz = -5.08;
      drum(gx, gz, 2.24, 0.14, 0.18, 0.22, 0x536573, 8);
      const material = new T.MeshStandardMaterial({ color: 0x654267, emissive: accent });
      const gem = new T.Mesh(new T.OctahedronGeometry(0.22), material);
      gem.castShadow = gem.receiveShadow = true;
      gem.position.set(gx, gy, gz);
      scene.add(gem);
      score.push(material);
    }
    bake();
  }

  const motes = new T.BufferGeometry();
  const points = new Float32Array(72 * 3);
  for (let i = 0; i < 72; i++) {
    points[3 * i] = Math.sin(i * 6.69) * 9;
    points[3 * i + 1] = 0.1 + ((i * 13) % 31) / 7;
    points[3 * i + 2] = -2.2 - (i % 13) * 0.52;
  }
  motes.setAttribute('position', new T.BufferAttribute(points, 3));
  const dust = new T.Points(
    motes,
    new T.PointsMaterial({ color: snow ? 0xffffff : accent, size: snow ? 0.071 : 0.048, transparent: true, opacity: 0.82, depthWrite: false })
  );
  scene.add(dust);

  function update(now: StagePicture, time: number) {
    dust.position.x = 0.24 * Math.sin(0.7 * time);
    dust.position.y = (snow ? -0.38 : 0.21) * Math.sin(0.84 * time);
    for (const l of emitters) l.intensity = 2.2 + 0.18 * Math.sin(time * 4.8);

    if (score.length) {
      let cleared = 0;
      for (const row of now.cells) for (const cell of row) if (cell.guardian?.cleared) cleared++;
      score.forEach((m, i) => {
        m.emissiveIntensity = i < cleared ? 1.65 : 0;
      });
    }

    if (summit && bowls.length) {
      let lit = false;
      for (const row of now.cells) for (const cell of row) if (cell.hearth?.lit) lit = true;
      const beat = now.tower?.beat;
      const age = time > 0 && beat ? Math.max(0, performance.now() - beat.start) : RELAY_MS + FLARE_MS;
      const relayPhase = time > 0 && beat && age >= FLARE_MS && age < FLARE_MS + RELAY_MS
        ? (age - FLARE_MS) / RELAY_MS
        : 0;
      const hot = lit || relayPhase >= 0.45;
      for (const b of bowls) {
        b.fire.scale.setScalar(hot ? (time > 0 ? 1.56 + 0.08 * Math.sin(time * 9) : 1.56) : 0.96);
        b.light.intensity = hot ? 4.6 : 2.1;
        if (b.disc) (b.disc.material as T.MeshBasicMaterial).opacity = hot ? 0.34 : 0.14;
      }
      if (relayPhase > 0 && hearthPos && relayTargets.length === 3) {
        relayOrbs.forEach((orb, idx) => {
          const targetIdx = Math.floor(idx / 8);
          const stepIdx = idx % 8;
          const p = Math.max(0, Math.min(1, relayPhase * 1.24 - stepIdx * 0.08));
          if (p <= 0 || p >= 1) {
            orb.visible = false;
            return;
          }
          orb.visible = true;
          orb.position.copy(hearthPos!).lerp(relayTargets[targetIdx], p);
          orb.position.y += Math.sin(p * Math.PI) * 1.45;
        });
      } else {
        for (const orb of relayOrbs) orb.visible = false;
      }
    }
  }

  return { layout, update };
}
