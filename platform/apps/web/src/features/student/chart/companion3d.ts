// Optional earned adornments and the companion inspection stage share one strict binding contract.
import * as THREE from 'three';
import { antialiasFor, createRenderLoop, type RenderLoop } from '@algorithmics/stage3d';
import { createModelDecoder, disposeModels, loadModels } from '../../auth/journey/models';
import type { Companion } from './companionProgress';

const earnedFiles = import.meta.glob('../../auth/journey/assets/earned-r12/{wun,tumtum,mok,tao}.glb', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const EARNED_COMPANION_URLS: Readonly<Record<Companion, string | null>> = {
  wun: earnedFiles['../../auth/journey/assets/earned-r12/wun.glb'] ?? null,
  tumtum: earnedFiles['../../auth/journey/assets/earned-r12/tumtum.glb'] ?? null,
  mok: earnedFiles['../../auth/journey/assets/earned-r12/mok.glb'] ?? null,
  tao: earnedFiles['../../auth/journey/assets/earned-r12/tao.glb'] ?? null,
};

/** Optional adornment: failures leave the base intact. Dispose before the base request. */
export function requestEarnedCompanion(renderer: THREE.WebGLRenderer, base: THREE.Object3D, friend: Companion, earned: boolean) {
  const abort = new AbortController();
  let disposed = false, accessory: THREE.Object3D | undefined, detach: (() => void) | undefined;
  const dispose = () => { if (disposed) return; disposed = true; abort.abort(); detach?.(); accessory?.removeFromParent(); if (accessory) disposeModels([accessory]); };
  const promise = (async () => {
    const url = earned ? EARNED_COMPANION_URLS[friend] : null;
    if (!url) return false;
    const timeout = setTimeout(() => abort.abort(), 8000);
    let decoder: ReturnType<typeof createModelDecoder> | undefined;
    try {
      decoder = createModelDecoder(renderer);
      const response = await fetch(url, { signal: abort.signal, credentials: 'omit' });
      if (!response.ok) return false;
      const parsed = await decoder.parse(await response.arrayBuffer());
      accessory = parsed.scene;
      if (disposed) { disposeModels([accessory]); accessory = undefined; return false; }
      detach = bindEarnedCompanion(base, accessory, friend);
      if (friend === 'mok') {
        const reaction = base.getObjectByName('MokReaction');
        if (!reaction) throw new Error('mok-reaction-missing');
        reaction.attach(accessory);
      } else base.attach(accessory);
      return true;
    } catch { detach?.(); detach = undefined; accessory?.removeFromParent(); if (accessory) disposeModels([accessory]); accessory = undefined; return false; }
    finally { clearTimeout(timeout); decoder?.dispose(); }
  })();
  return { promise, dispose,
    withoutAccessory<T>(run: () => T): T {
      const parent = accessory?.parent;
      accessory?.removeFromParent();
      try { return run(); } finally { if (parent && accessory) parent.add(accessory); }
    },
  };
}
const near = (a: THREE.Matrix4, b: THREE.Matrix4) => a.elements.every((n, i) => Math.abs(n - b.elements[i]!) <= 1e-4);

/** Bind by name and verified bind space, never joint index. Call BEFORE transforming/animating the base.
 * The accessory retains ownership of its old rig; detach restores it before asset disposal.
 */
export function bindEarnedCompanion(base: THREE.Object3D, accessory: THREE.Object3D, friend: Companion) {
  base.updateMatrixWorld(true); accessory.updateMatrixWorld(true);
  const baseMeshes: THREE.SkinnedMesh[] = [], meshes: THREE.Mesh[] = [];
  base.traverse(node => { if ((node as THREE.SkinnedMesh).isSkinnedMesh) baseMeshes.push(node as THREE.SkinnedMesh); });
  accessory.traverse(node => { if ((node as THREE.Mesh).isMesh) meshes.push(node as THREE.Mesh); });
  if (!meshes.length) throw new Error('empty-earned-companion');
  const replacements: { mesh: THREE.SkinnedMesh; previous: THREE.Skeleton; next: THREE.Skeleton }[] = [];
  if (friend !== 'mok') {
    const reference = baseMeshes[0]; if (!reference) throw new Error('base-rig-missing');
    const bones = new Map<string, { bone: THREE.Bone; inverse: THREE.Matrix4 }>();
    reference.skeleton.bones.forEach((bone, i) => {
      if (!bone.name || bones.has(bone.name)) throw new Error('ambiguous-base-joint');
      bones.set(bone.name, { bone, inverse: reference.skeleton.boneInverses[i]! });
    });
    // Validate all meshes first so rejection cannot leave a partially rebound package.
    for (const node of meshes) {
      const mesh = node as THREE.SkinnedMesh;
      if (!mesh.isSkinnedMesh || !near(mesh.matrixWorld, reference.matrixWorld) || !near(mesh.bindMatrix, reference.bindMatrix)) throw new Error('earned-bind-space-mismatch');
      if (!mesh.skeleton.bones.length) throw new Error('empty-earned-rig');
      const names = new Set<string>();
      for (const [i, bone] of mesh.skeleton.bones.entries()) {
        const match = bones.get(bone.name);
        if (!match || names.has(bone.name) || !near(mesh.skeleton.boneInverses[i]!, match.inverse) || !near(bone.matrixWorld, match.bone.matrixWorld)) throw new Error('earned-joint-mismatch');
        names.add(bone.name);
      }
    }
    for (const node of meshes) {
      const mesh = node as THREE.SkinnedMesh, previous = mesh.skeleton;
      const next = new THREE.Skeleton(previous.bones.map(bone => bones.get(bone.name)!.bone), previous.boneInverses.map(matrix => matrix.clone()));
      mesh.bind(next, mesh.bindMatrix); replacements.push({ mesh, previous, next });
    }
  } else if (meshes.some(mesh => (mesh as THREE.SkinnedMesh).isSkinnedMesh)) throw new Error('unexpected-mok-rig');
  let detached = false;
  return () => { if (detached) return; detached = true;
    for (const {mesh, previous, next} of replacements) { mesh.bind(previous, mesh.bindMatrix); next.dispose(); }
  };
}

/** Centered front inspection framing from actual loaded geometry, including accessory detail. */
export function frameCompanion(camera: THREE.PerspectiveCamera, bounds: THREE.Box3, width: number, height: number) {
  if (bounds.isEmpty()) throw new Error('empty-companion-bounds');
  const size = bounds.getSize(new THREE.Vector3()), center = bounds.getCenter(new THREE.Vector3());
  camera.aspect = Math.max(.1, width / Math.max(1, height));
  const halfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const distance = Math.max(size.y / 2, size.x / (2 * camera.aspect)) * 1.2 / halfFov + size.z / 2;
  camera.position.copy(center).add(new THREE.Vector3(0, 0, Math.max(1, distance)));
  camera.near = .01; camera.far = Math.max(100, distance * 4); camera.lookAt(center); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
}

export type CompanionStage = { setPaused(value: boolean): void; greet(): void; dispose(): void };
/** Caller owns visibility, reduced-motion preference and canonical form selection; this writes no progress.
 * Lazy-import this module only for an intentional substantial inspection, never for every small portrait.
 */
export function mountCompanion(host: HTMLElement, options: { friend: Companion; form: 'base' | 'evolved'; paused: boolean;
  ready: (earnedVisible: boolean) => void; failed: () => void; earnedUnavailable?: () => void }): CompanionStage {
  const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: antialiasFor(), alpha: true, powerPreference: 'low-power' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, .01, 100);
  const key = new THREE.DirectionalLight('#fff0d1', 2.4); key.position.set(-5, 8, 9);
  scene.add(key, new THREE.HemisphereLight('#d5e5f3', '#5c6c67', 2.2));
  let loop: RenderLoop | undefined, disposed = false, paused = options.paused;
  let baseRequest: ReturnType<typeof loadModels<Companion>> | undefined;
  let earnedRequest: ReturnType<typeof requestEarnedCompanion> | undefined;
  let mixer: THREE.AnimationMixer | undefined, base: THREE.Object3D | undefined;
  let idle: THREE.AnimationAction | undefined, greeting: THREE.AnimationAction | undefined, greetingActive = false;
  const abort = new AbortController();
  const dispose = () => { if (disposed) return; disposed = true; abort.abort(); clearTimeout(timeout);
    mixer?.stopAllAction(); if (base) mixer?.uncacheRoot(base);
    earnedRequest?.dispose(); baseRequest?.dispose();
    if (loop) loop.dispose(); else { renderer.forceContextLoss(); renderer.dispose(); }
    canvas.remove();
  };
  const fail = () => { if (!disposed) { dispose(); options.failed(); } };
  const timeout = setTimeout(fail, 20000); host.appendChild(canvas);
  const tick = (dt: number) => mixer?.update(Math.min(.1, dt));
  try { baseRequest = loadModels(renderer, [options.friend]); } catch { fail(); return { dispose, setPaused() {}, greet() {} }; }
  void baseRequest!.promise.then(async models => {
    if (disposed) return;
    const asset = models[options.friend]; base = asset.scene;
    earnedRequest = requestEarnedCompanion(renderer, base, options.friend, options.form === 'evolved');
    const earnedVisible = await earnedRequest.promise;
    if (!earnedVisible && options.form === 'evolved' && !disposed) options.earnedUnavailable?.();
    if (disposed) return;
    clearTimeout(timeout); scene.add(base);
    mixer = new THREE.AnimationMixer(base);
    const clip = asset.animations.find(item => item.name === 'idle') ?? asset.animations[0];
    if (clip) { idle = mixer.clipAction(clip); idle.play(); }
    const wave = asset.animations.find(item => item.name === 'wave');
    if (wave) { greeting = mixer.clipAction(wave).setLoop(THREE.LoopOnce, 1); greeting.clampWhenFinished = true; }
    mixer.addEventListener('finished', event => { if (event.action === greeting) { greetingActive = false; idle?.reset().play().crossFadeFrom(greeting!, .25, false); } });
    mixer.update(0); scene.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(base);
    const resize = (w: number, h: number) => frameCompanion(camera, bounds, w, h);
    resize(host.clientWidth || 480, host.clientHeight || 400);
    loop = createRenderLoop({ canvas, renderer, draw: () => renderer.render(scene, camera), resize,
      deferProbe: true, onReady: () => { if (!disposed) options.ready(earnedVisible); }, onLost: fail });
    loop.idle(paused ? null : tick); loop.probe();
  }).catch(fail);
  return { dispose,
    setPaused(value) { if (disposed) return; paused = value; loop?.idle(value ? null : tick); loop?.wake(); },
    greet() { if (disposed || paused || !greeting || greetingActive) return; greetingActive = true;
      greeting.reset().play(); if (idle) greeting.crossFadeFrom(idle, .25, false); loop?.wake(); },
  };
}
