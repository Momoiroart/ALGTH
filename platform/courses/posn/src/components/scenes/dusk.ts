// The Lantern Isles' dusk, shared by every 3D island (moved from the garden's world, v3 plan §2.1, playbook D3, D6, D7):
// a gradient sky with a crescent moon and stars, a warm low sun and the moon's cool light, water, and far hills in two
// layers of haze. Fixed scenery: nothing here depends on the table, a value or the answer. Low skips the halo and stars.
import * as THREE from 'three';
import type { Stage } from './stage3d.ts';

/** The dusk palette (D7: moon-blue). The fog colour is the horizon's, so far things melt into the sky. */
export const SKY_TOP = 0x27386b, SKY_MID = 0x6f7fb8, HORIZON = 0xe9c3b4, FOG = 0xb7b6d6;

export interface DuskContext {
  stage: Stage; group: THREE.Group; own: <T extends { dispose(): void }>(made: T) => T; rand: () => number;
  low: boolean; rich: THREE.Object3D[]; soft: THREE.Texture; dummy: THREE.Object3D;
}

export function buildDusk({ stage, group, own, rand, low, rich, soft, dummy }: DuskContext): void {
  const { scene, toon } = stage;
  // Sky: a gradient dome (deep moon-blue overhead, dusk glow at the horizon), a moon with a halo, and stars.
  scene.background = new THREE.Color(SKY_MID);
  scene.fog = new THREE.FogExp2(FOG, 0.042);
  const sky = new THREE.Mesh(own(new THREE.SphereGeometry(100, 24, 12)), own(new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(SKY_TOP) }, mid: { value: new THREE.Color(SKY_MID) }, low: { value: new THREE.Color(HORIZON) } },
    vertexShader: 'varying float h; void main() { h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 low; varying float h; void main() { vec3 c = h > 0.18 ? mix(mid, top, smoothstep(0.18, 0.75, h)) : mix(low, mid, smoothstep(-0.02, 0.18, h)); gl_FragColor = vec4(c, 1.0); }',
  })));
  sky.renderOrder = -10; group.add(sky);
  const glowMat = (color: number, opacity: number) => own(new THREE.SpriteMaterial({ map: soft, color, transparent: true, opacity, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  // A crescent (a plain disc read as an unexplained white plane, the Owner 10:03), drawn once on a small canvas.
  const crescent = (() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128; const g = canvas.getContext('2d'); if (!g) return null;
    g.fillStyle = '#fff3d0'; g.beginPath(); g.arc(64, 64, 56, 0, Math.PI * 2); g.fill();
    g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(88, 50, 50, 0, Math.PI * 2); g.fill();
    const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; return own(tex);
  })();
  const moon = new THREE.Mesh(own(new THREE.PlaneGeometry(6.4, 6.4)), own(new THREE.MeshBasicMaterial({ color: 0xffffff, map: crescent, transparent: true, depthWrite: false, fog: false })));
  moon.position.set(16, 13, -58); moon.lookAt(0, 0, 0); group.add(moon);
  // Low (≤ 60 draw calls, plan §1.7) keeps the moon but not its halo, the stars, the flowers or the trees' top crowns.
  if (!low) { const moonHalo = new THREE.Sprite(glowMat(0xffe9b8, 0.55)); moonHalo.position.copy(moon.position); moonHalo.scale.setScalar(14); group.add(moonHalo); rich.push(moonHalo); }
  const starCount = low ? 60 : 140; const stars = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const yaw = rand() * Math.PI * 2, pitch = 0.32 + rand() * 1.1;
    stars.set([Math.cos(yaw) * Math.cos(pitch) * 90, Math.sin(pitch) * 90, Math.sin(yaw) * Math.cos(pitch) * 90], i * 3);
  }
  const starGeo = own(new THREE.BufferGeometry()); starGeo.setAttribute('position', new THREE.BufferAttribute(stars, 3));
  if (!low) { const starPoints = new THREE.Points(starGeo, own(new THREE.PointsMaterial({ map: soft, color: 0xffffff, size: 0.9, transparent: true, depthWrite: false, fog: false }))); group.add(starPoints); rich.push(starPoints); }

  // Light: a warm low sun behind the hills on the left, the moon's cool light from the right, a blue sky dome.
  scene.add(new THREE.HemisphereLight(0xbcc6f4, 0x4f5f44, 1.1));
  const sun = new THREE.DirectionalLight(0xffbf8f, 1.15); sun.position.set(-8, 6, -6); scene.add(sun);
  const moonLight = new THREE.DirectionalLight(0xa9bcff, 0.85); moonLight.position.set(7, 9, 5); scene.add(moonLight);

  // Water around the island with a pale foam rim, and far hills in two layers of haze (D3, D6).
  const water = new THREE.Mesh(own(new THREE.CircleGeometry(90, 48)), toon(0x5a76a8)); water.rotation.x = -Math.PI / 2; water.position.y = -0.32; group.add(water);
  const hillGeo = own(new THREE.ConeGeometry(1, 1, 7));
  const hills = (count: number, ring: number, height: number, color: number) => {
    const mesh = new THREE.InstancedMesh(hillGeo, toon(color), count);
    for (let i = 0; i < count; i++) {
      const yaw = -Math.PI * 0.95 + (i / (count - 1)) * Math.PI * 0.9 + (rand() - 0.5) * 0.12;
      const r = height * (0.7 + rand() * 0.6);
      dummy.position.set(Math.cos(yaw) * ring, r / 2 - 0.4, Math.sin(yaw) * ring - 10); dummy.scale.set(r * 1.4, r, r * 1.4); dummy.rotation.set(0, rand() * 3, 0); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
    }
    group.add(mesh);
  };
  hills(9, 34, 9, 0x6b78a8); hills(11, 52, 14, 0x5d6898);
}
