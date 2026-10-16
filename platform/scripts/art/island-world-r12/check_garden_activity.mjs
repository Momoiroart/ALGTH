// Read-only packed template bounds/budget contract. No browser or backend access.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import * as THREE from '../../../apps/web/node_modules/three/build/three.module.js';
import { GLTFLoader } from '../../../apps/web/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../../../apps/web/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';
const folder = new URL('../../../art/island-world-r12/', import.meta.url);
const bytes = readFileSync(new URL('garden-activity-packed.glb', folder));
const doc = JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
if (doc.images?.length || doc.textures?.length) throw new Error('Activity kit must add zero texture memory');
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const asset = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
asset.scene.updateMatrixWorld(true);
const specs = {
  plot: { min:[-.62,-.005,-.62], max:[.62,.125,.62] },
  seed: { min:[-.105,.075,-.105], max:[.105,.285,.105] },
  sprout: { min:[-.28,-.025,-.16], max:[.28,.645,.16] },
  'look-stake': { min:[-.185,.04,-.045], max:[.185,.77,.045] },
  'bed-stake': { min:[-.03,0,-.03], max:[.03,.84,.03] },
  bed: { min:[-.905,-.025,-.905], max:[.905,.065,.905] },
  link: { min:[-.755,-.025,-.505], max:[.755,.065,.505] },
  step: { min:[-.245,-.005,-.245], max:[.245,.065,.245] },
  lantern: { min:[-.16,-.18,-.16], max:[.16,.18,.16] },
};
const models = {};
for (const [name,allowed] of Object.entries(specs)) {
  const full='activity-'+name, matches=[];
  asset.scene.traverse(o=>{if(o.name===full)matches.push(o);});
  if(matches.length!==1)throw new Error(`Missing/duplicate ${full}`);
  const node=matches[0];
  if(!node.matrix.equals(new THREE.Matrix4()))throw new Error(`Template root must be identity: ${full}`);
  const bounds=new THREE.Box3().setFromObject(node), min=bounds.min.toArray(),max=bounds.max.toArray();
  if(min.some((v,i)=>v<allowed.min[i])||max.some((v,i)=>v>allowed.max[i]))throw new Error(`Bounds wrong ${full}: ${min} / ${max}`);
  let triangles=0,primitives=0;
  node.traverse(o=>{if(o.isMesh){primitives++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;if(!o.geometry.getAttribute('color'))throw new Error(`Missing authored palette ${full}`);}});
  if(primitives!==1)throw new Error(`Expected one primitive per template: ${full}`);
  models[name]={triangles,primitives,min,max};
}
const t=name=>models[name].triangles;
const estimate=n=> n*(t('plot')+t('seed')+Math.max(t('sprout'),t('look-stake'))+t('bed')+t('bed-stake'))
  + Math.max(0,n-1)*t('link')+Math.max(0,2*n-2)*t('step')+(n+1)*t('lantern');
const manifest={
  sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length,
  templates:models,textureCount:0,sharedMaterials:doc.materials.length,
  instanceEstimate16:estimate(16),instanceEstimate100:estimate(100),
  lowEnvironmentAndActors:16247+14775+9174,
  low16IncludingKit:16247+14775+9174+estimate(16),
  medium16IncludingBothCharacterOutlines:31880+2*(14775+9174)+estimate(16),
  limits:'16 is the renderer visible window, not a learner-data clamp. The 100-instance estimate is an artificial stress comparison, not a reachable worksheet claim. Sprout and look states are mutually exclusive; bed/stake/link and finale counts intentionally overestimate simultaneously visible geometry. Excludes remaining sprites/FX; integration must verify renderer counters.',
};
if(manifest.low16IncludingKit>=60000)throw new Error('16-visible conservative estimate exceeds Low budget');
writeFileSync(new URL('garden-activity-manifest.json',folder),JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify(manifest,null,2));
