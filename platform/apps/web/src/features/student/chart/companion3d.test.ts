import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { bindEarnedCompanion, EARNED_COMPANION_URLS, frameCompanion } from './companion3d';

function rig(names = ['body', 'sprout', 'basket']) {
  const root = new THREE.Group();
  const bones = names.map((name, index) => { const bone = new THREE.Bone(); bone.name = name; bone.position.y = index; root.add(bone); return bone; });
  root.updateMatrixWorld(true);
  const geometry = new THREE.BoxGeometry(1, 2, 1), mesh = new THREE.SkinnedMesh(geometry, new THREE.MeshStandardMaterial());
  const skeleton = new THREE.Skeleton(bones); mesh.bind(skeleton); root.add(mesh); root.updateMatrixWorld(true);
  return {root,mesh,bones,skeleton};
}
describe('earned companion attachment contract', () => {
  it('restricts earned URLs to the four authored delivery names', () => {
    expect(Object.keys(EARNED_COMPANION_URLS).sort()).toEqual(['mok','tao','tumtum','wun']);
    for (const [friend, url] of Object.entries(EARNED_COMPANION_URLS)) if (url) expect(url).toContain(`${friend}.glb`);
  });
  it('rebinds by name, preserving accessory order and original base rig', () => {
    const base = rig(), earned = rig();
    const original = earned.mesh.skeleton;
    // Reorder accessory joints and inverse binds together, as a real exporter may do.
    original.bones.reverse(); original.boneInverses.reverse();
    const detach = bindEarnedCompanion(base.root,earned.root,'wun');
    expect(earned.mesh.skeleton.bones).toEqual([...base.bones].reverse());
    expect(base.mesh.skeleton).toBe(base.skeleton);
    expect(earned.mesh.skeleton).not.toBe(base.skeleton);
    detach(); detach(); expect(earned.mesh.skeleton).toBe(original);
  });
  it.each(['missing','duplicate','rest','inverse','mesh-space'] as const)('rejects %s mismatch before mutation', fault => {
    const base = rig(), earned = rig(), previous = earned.mesh.skeleton;
    if (fault === 'missing') earned.bones[0]!.name = 'unknown';
    if (fault === 'duplicate') earned.bones[0]!.name = 'sprout';
    if (fault === 'rest') earned.bones[0]!.position.x = 1;
    if (fault === 'inverse') earned.skeleton.boneInverses[0]!.elements[12] = 1;
    if (fault === 'mesh-space') earned.mesh.position.x = 1;
    expect(()=>bindEarnedCompanion(base.root,earned.root,'wun')).toThrow();
    expect(earned.mesh.skeleton).toBe(previous); expect(base.mesh.skeleton).toBe(base.skeleton);
  });
  it('rejects rigid details on a moving rig and skinned detail on unrigged Mok', () => {
    const base=rig(), accessory=new THREE.Group(); accessory.add(new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial()));
    expect(()=>bindEarnedCompanion(base.root,accessory,'wun')).toThrow();
    expect(()=>bindEarnedCompanion(base.root,rig().root,'mok')).toThrow();
    expect(()=>bindEarnedCompanion(new THREE.Group(),accessory,'mok')()).not.toThrow();
  });
  it.each([[800,400],[390,440],[834,400]])('frames actual bounds without clipping at %s x %s', (width,height)=>{
    const camera=new THREE.PerspectiveCamera(38), bounds=new THREE.Box3(new THREE.Vector3(-2,-1,-.6),new THREE.Vector3(1,4,.8));
    frameCompanion(camera,bounds,width,height);
    for (const x of [bounds.min.x,bounds.max.x]) for (const y of [bounds.min.y,bounds.max.y]) for (const z of [bounds.min.z,bounds.max.z]) {
      const point=new THREE.Vector3(x,y,z).project(camera); expect(Math.abs(point.x)).toBeLessThan(1); expect(Math.abs(point.y)).toBeLessThan(1); expect(Math.abs(point.z)).toBeLessThan(1);
    }
  });
});
