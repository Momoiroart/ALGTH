import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { describe, it, expect } from 'vitest';
import { AnimationMixer, Box3, Vector3 } from '../../../apps/web/node_modules/three/build/three.module.js';
import { GLTFLoader } from '../../../apps/web/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../../../apps/web/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';

const root=fileURLToPath(new URL('../../../apps/web/src/features/auth/journey/assets/',import.meta.url));
const legacy=fileURLToPath(new URL('../../../art/legacy-inputs/journey/',import.meta.url));
const input=file=>(file.startsWith('characters/')||file.startsWith('environment/'))?legacy+file:root+file;
const hash=b=>createHash('sha256').update(b).digest('hex');
const artifactHash=(file,bytes)=>hash(/(?:^|\/)\.gitignore$|\.(?:json|svg)$/.test(file)?bytes.toString('utf8').replaceAll('\r\n','\n'):bytes);
function glb(path) {
  const bytes=readFileSync(input(path)), jsonLength=bytes.readUInt32LE(12);
  expect(bytes.toString('ascii',0,4)).toBe('glTF');expect(bytes.readUInt32LE(4)).toBe(2);
  expect(bytes.readUInt32LE(8)).toBe(bytes.length);
  return {bytes,doc:JSON.parse(bytes.toString('utf8',20,20+jsonLength)),bin:bytes.subarray(28+jsonLength)};
}
// Load real geometry, skin and animations in Three.js without a GPU or DOM.
// Texture pixels are validated separately by the offline image/atlas report.
function withoutTextures({doc,bin}) {
  doc=structuredClone(doc);delete doc.images;delete doc.textures;delete doc.samplers;doc.materials=[];
  for(const mesh of doc.meshes)for(const p of mesh.primitives)delete p.material;
  doc.extensionsRequired=doc.extensionsRequired?.filter(x=>x!=='EXT_texture_webp');
  const json=Buffer.from(JSON.stringify(doc));const n=Math.ceil(json.length/4)*4;
  const bytes=Buffer.alloc(28+n+bin.length,32);bytes.write('glTF');bytes.writeUInt32LE(2,4);bytes.writeUInt32LE(bytes.length,8);
  bytes.writeUInt32LE(n,12);bytes.write('JSON',16);json.copy(bytes,20);
  bytes.writeUInt32LE(bin.length,20+n);bytes.write('BIN\0',24+n);bin.copy(bytes,28+n);
  return bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length);
}
const clips={wun:['idle','count','hop','wave'],tao:['idle','load','timetable','wave'],young:['idle','hop','wave'],tumtum:['idle','plant','fits','look','wave']};
describe('P2 asset contract',()=>{
  it.each(['dock','meadow','garden','train','fog','beacon','engine','carriage','boat'])('%s scenery loads with finite geometry and usable depth',async name=>{
    const packed=glb(`environment/${name}.glb`);
    const asset=await new GLTFLoader().parseAsync(withoutTextures(packed),'');
    asset.scene.updateMatrixWorld(true);
    const bounds=new Box3().setFromObject(asset.scene).getSize(new Vector3());
    expect(bounds.toArray().every(n=>Number.isFinite(n)&&n>.1)).toBe(true);
    let meshes=0,wheels=0;
    asset.scene.traverse(o=>{
      expect(o.matrixWorld.elements.every(Number.isFinite)).toBe(true);
      if(!o.isMesh)return;
      meshes++;if(o.name.startsWith('wheel-'))wheels++;
      for(const a of Object.values(o.geometry.attributes))expect(Array.from(a.array).every(Number.isFinite)).toBe(true);
    });
    expect(meshes).toBeGreaterThan(0);
    if(name==='engine'||name==='carriage')expect(wheels).toBe(4);
  });
  it('keeps new friends within geometry, skin and transfer budgets; reused Tumtum stays byte exact',()=>{
    for(const name of Object.keys(clips)) {
      const {bytes,doc}=glb(`characters/${name}.glb`);
      const tris=doc.meshes.flatMap(m=>m.primitives).reduce((n,p)=>n+doc.accessors[p.indices].count/3,0);
      expect(doc.skins[0].joints.length).toBeLessThanOrEqual(40);
      if(name==='tumtum') {expect(hash(bytes)).toBe('3a8669ed780262353bafd1483137619f1efb2789c62734fe4dbcaa20125f40be');expect(tris).toBe(9688);}
      else {expect(bytes.length).toBeLessThan(600*1024);expect(tris).toBeLessThanOrEqual(8000);}
      expect(doc.animations.map(a=>a.name).sort()).toEqual([...clips[name]].sort());
    }
  });
  it.each(Object.keys(clips))('%s loads and animates with finite skins and full depth',async name=>{
    await MeshoptDecoder.ready;
    const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const asset=await loader.parseAsync(withoutTextures(glb(`characters/${name}.glb`)),'');
    const bounds=new Box3().setFromObject(asset.scene).getSize(new Vector3());
    expect(bounds.z/bounds.y).toBeGreaterThan(.2); // Reject the flat Tao milestone.
    const mixer=new AnimationMixer(asset.scene);
    for(const clip of asset.animations) {
      const action=mixer.clipAction(clip).play();
      for(const t of [0,.2,.4,Math.max(0,clip.duration-.001)]) {
        mixer.setTime(t);asset.scene.updateMatrixWorld(true);
        asset.scene.traverse(o=>expect(o.matrixWorld.elements.every(Number.isFinite)).toBe(true));
      }
      if(name!=='tumtum') {
        // Every local clip comes home; root motion cannot drift the journey actor.
        for(const track of clip.tracks) {
          const size=track.getValueSize();
          for(let i=0;i<size;i++)expect(Math.abs(track.values[i]-track.values[track.values.length-size+i])).toBeLessThan(.0001);
        }
      }
      action.stop();mixer.stopAllAction();
    }
    if(name==='wun'||name==='tao') {
      expect(asset.animations.find(c=>c.name==='idle').duration).toBe(3);
      expect(asset.animations.find(c=>c.name===(name==='wun'?'hop':'load')).duration).toBeCloseTo(.8);
      expect(asset.animations.find(c=>c.name==='wave').duration).toBeCloseTo(1.2);
    }
    if(name==='wun') {
      const body=asset.scene.getObjectByName('body');
      const action=mixer.clipAction(asset.animations.find(c=>c.name==='hop')).play();
      mixer.setTime(0);asset.scene.updateMatrixWorld(true);const start=body.getWorldPosition(new Vector3());
      mixer.setTime(.4);asset.scene.updateMatrixWorld(true);const change=body.getWorldPosition(new Vector3()).sub(start);
      expect(change.y).toBeGreaterThan(.2);expect(Math.abs(change.x)+Math.abs(change.z)).toBeLessThan(.0001);
      expect(asset.scene.getObjectByName('left-arm')).toBeUndefined();
      // Inspect the exported rig in world space: ground compression, airborne stretch, rest.
      const pose=t=>{
        mixer.setTime(t);asset.scene.updateMatrixWorld(true);
        const origin=body.getWorldPosition(new Vector3());
        const rest=body.matrixWorld.clone();
        // Bone-local Z is Blender's vertical axis (glTF scene transforms it to world Y).
        const height=new Vector3(0,0,1).applyMatrix4(rest).sub(origin).length();
        return {y:origin.y,height};
      };
      const base=pose(0);
      for(const t of [.1,.7]) {const p=pose(t);expect(p.y).toBeCloseTo(base.y,4);expect(p.height).toBeLessThan(base.height*.95);}
      for(const t of [.2,.4,.6]) {const p=pose(t);expect(p.y).toBeGreaterThan(base.y+.05);expect(p.height).toBeGreaterThan(base.height*1.02);}
      expect(pose(.8).height).toBeCloseTo(base.height,4);
      action.stop();
    }
  });
  it('ships all six Lite plates within budget and total Medium assets below 3.5MiB',()=>{
    let total=0;for(const folder of ['characters','environment'])for(const f of readdirSync(legacy+folder))if(f.endsWith('.glb'))total+=readFileSync(legacy+folder+'/'+f).length;
    expect(total+400*1024).toBeLessThan(3.5*1024*1024); // Reserve renderer/decoder transfer.
    let lite=0;for(const name of ['dock','meadow','garden','train','fog','beacon']) {
      const bytes=readFileSync(root+`lite/${name}.webp`);expect(bytes.toString('ascii',8,12)).toBe('WEBP');
      expect(bytes.length).toBeLessThan(60*1024);lite+=bytes.length;
    }
    expect(lite).toBeLessThan(400*1024);
  });
  const fingerprints=JSON.parse(readFileSync(root+'verification.json','utf8')).files;
  it.each(Object.entries(fingerprints))('pins packed artifact %s to its offline fingerprint',(file,expected)=>{
    expect(artifactHash(file,readFileSync(input(file)))).toBe(expected);
  });
  it('accepts Git LF and Windows CRLF text checkouts without hiding content changes or binary corruption',()=>{
    const report=JSON.parse(readFileSync(root+'verification.json','utf8'));
    for(const file of ['.gitignore','characters/tumtum-source-provenance.json','sources/wun-master.svg']) {
      const lf=readFileSync(input(file),'utf8').replaceAll('\r\n','\n');
      for(const text of [lf,lf.replaceAll('\n','\r\n')])expect(artifactHash(file,Buffer.from(text))).toBe(report.files[file]);
      expect(artifactHash(file,Buffer.from(lf+'changed'))).not.toBe(report.files[file]);
    }
    expect(artifactHash('characters/wun.glb',Buffer.from('a\r\nb'))).not.toBe(artifactHash('characters/wun.glb',Buffer.from('a\nb')));
  });
});
