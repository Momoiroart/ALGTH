import * as THREE from 'three';

export type CameraView = 'story' | 'birdseye';

/** Fit the playable volume at every angle, including during a reversed move.
 * The engine supplies the canvas below the lesson bar. Only the dock overlays it. */
export function stageLens(scene: THREE.Scene, cols: number, rows: number, kit: number, cave: boolean,
  full: boolean, cameraView: CameraView = 'story', field?: 'oasis' | 'court') {
  const camera = new THREE.PerspectiveCamera(34, 1, .12, 155);
  const fog = new THREE.Fog(cave ? 0x487caa : 0xf0a06c, 14, 32);
  scene.fog = fog;
  const corner = new THREE.Vector3();
  const inverse = new THREE.Quaternion();
  const axis = new THREE.Vector3();
  const pivot = new THREE.Vector3(0, 0, 0);

  let width = 0, height = 0;
  let blend = cameraView === 'birdseye' ? 1 : 0;
  let target = blend, start = blend, startedAt = 0;

  function frame() {
    if (width <= 0 || height <= 0) return;
    const portrait = width < height;
    const stacked = typeof matchMedia === 'function' ? matchMedia('(max-width: 760px)').matches : width <= 760;
    const pad = stacked ? 12 : 16;
    const top = (stacked ? 112 : 96) + pad;
    const bottom = height - (stacked ? 152 : 110) - pad;
    // Keep the sky above the ridges in Story. In the overhead view centre
    // the map in the available space, without re-counting the lesson bar.
    const mix = THREE.MathUtils.lerp;
    const story = field
      ? Math.min(height * (portrait ? .695 : .688), bottom - height * (portrait ? .085 : .11))
      : Math.min(height * (portrait ? .595 : .642), bottom - height * .15);
    const centre = mix(story, top + (bottom - top) * .54, blend);
    const halfWidth = Math.min(.46, .5 - pad / width);
    const above = Math.max(.1, (centre - top) / height);
    const below = Math.max(.08, (bottom - centre) / height);
    const pitch = THREE.MathUtils.degToRad(mix(17.3, 60, blend));
    const yaw = THREE.MathUtils.degToRad(mix(portrait ? 13 : 16, 3, blend));
    camera.fov = mix(portrait ? 42 : 38, 38, blend);
    camera.setViewOffset(width, height, 0, height / 2 - centre, width, height);
    axis.set(-Math.sin(yaw), Math.tan(pitch), Math.cos(yaw)).normalize();
    camera.position.copy(axis);
    camera.lookAt(pivot);
    inverse.copy(camera.quaternion).invert();
    const scale = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const span = cols <= 6 ? 5.84 : 6.39;
    let distance = mix(span, 4.8, blend) / scale, back = 0;
    for (const x of [-1, 1]) for (const z of [-1, 1]) for (const y of [-.21, kit + .1]) {
      corner.set(x * (cols / 2), y, z * (rows / 2)).applyQuaternion(inverse);
      const vertical = Math.abs(corner.y) / (corner.y > 0 ? above : below);
      distance = Math.max(distance, corner.z + Math.max(vertical,
        Math.abs(corner.x) / (halfWidth * camera.aspect)) / scale);
      back = Math.max(back, -corner.z);
    }
    camera.position.copy(axis).multiplyScalar(distance);
    camera.far = distance + 108;
    camera.updateProjectionMatrix();
    fog.near = distance + back + .6;
    fog.far = fog.near + (cave ? 18 : 29);
  }
  function resize(w: number, h: number) {
    width = w;
    height = h;
    frame();
  }

  function setCameraView(view: CameraView) {
    const next = view === 'birdseye' ? 1 : 0;
    if (target === next) return;
    target = next;
    if (!full) {
      blend = target;
      frame();
      return;
    }
    start = blend;
    startedAt = performance.now();
  }

  // The host drives this from its existing loop. Use wall time because the
  // actor's time step is clamped and can stretch a transition on slow frames.
  function tickCamera(maxBlendStep = 1) {
    if (blend === target) return;
    const t = THREE.MathUtils.smoothstep(performance.now() - startedAt, 0, 360);
    const next = t === 1 ? target : THREE.MathUtils.lerp(start, target, t);
    blend = THREE.MathUtils.clamp(next, blend - maxBlendStep, blend + maxBlendStep);
    frame();
  }
  return { camera, resize, setCameraView, tickCamera };
}
