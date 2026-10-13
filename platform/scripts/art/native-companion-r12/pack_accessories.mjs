// Keep the exact approved rig/bind space while delivering only earned geometry.
// node pack_accessories.mjs <authored.glb> <base.glb> <unpacked-base.glb> <out.glb>
import {readFileSync,writeFileSync} from 'node:fs';
import {Matrix3,Matrix4,Quaternion,Vector3} from '../../../apps/web/node_modules/three/build/three.module.js';
const [authored,basePath,decodedPath,outPath]=process.argv.slice(2);
function read(p){const b=readFileSync(p),n=b.readUInt32LE(12);return {d:JSON.parse(b.toString('utf8',20,20+n)),b:b.subarray(28+n)}}
const raw=read(authored),base=read(basePath),decoded=read(decodedPath),d=raw.d;
function parents(doc){const m=new Map();doc.nodes.forEach((n,i)=>(n.children??[]).forEach(c=>m.set(c,i)));return m}
function world(doc,index){const n=doc.nodes[index],local=n.matrix?new Matrix4().fromArray(n.matrix):new Matrix4().compose(new Vector3(...(n.translation??[0,0,0])),new Quaternion(...(n.rotation??[0,0,0,1])),new Vector3(...(n.scale??[1,1,1])));const p=parents(doc).get(index);return p===undefined?local:world(doc,p).multiply(local)}
function values(doc,bin,index){const a=doc.accessors[index],v=doc.bufferViews[a.bufferView],components={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type];const types={5126:['readFloatLE',4],5123:['readUInt16LE',2],5121:['readUInt8',1]};const [method,width]=types[a.componentType];return Array.from({length:a.count},(_,i)=>Array.from({length:components},(_,k)=>bin[method]((v.byteOffset??0)+(a.byteOffset??0)+i*(v.byteStride??width*components)+k*width)))}
function overwrite(index,data){const a=d.accessors[index],v=d.bufferViews[a.bufferView],width=a.componentType===5126?4:a.componentType===5123?2:1,method=a.componentType===5126?'writeFloatLE':a.componentType===5123?'writeUInt16LE':'writeUInt8';data.forEach((row,i)=>row.forEach((val,k)=>raw.b[method](val,(v.byteOffset??0)+(a.byteOffset??0)+i*(v.byteStride??row.length*width)+k*width)));if(a.type==='VEC3'){a.min=[0,1,2].map(k=>Math.min(...data.map(r=>r[k])));a.max=[0,1,2].map(k=>Math.max(...data.map(r=>r[k])));}}
const meshIndex=d.nodes.findIndex(n=>n.mesh!==undefined),baseIndex=base.d.nodes.findIndex(n=>n.mesh!==undefined),oldSkin=d.skins?.[0];
if(oldSkin){
 const transform=world(base.d,baseIndex).invert().multiply(world(d,meshIndex));
 for(const p of d.meshes[0].primitives){overwrite(p.attributes.POSITION,values(d,raw.b,p.attributes.POSITION).map(v=>new Vector3(...v).applyMatrix4(transform).toArray()));
 if(p.attributes.NORMAL!==undefined){const normalMatrix=new Matrix3().getNormalMatrix(transform);overwrite(p.attributes.NORMAL,values(d,raw.b,p.attributes.NORMAL).map(v=>new Vector3(...v).applyMatrix3(normalMatrix).normalize().toArray()));}
 if(p.attributes.TANGENT!==undefined){overwrite(p.attributes.TANGENT,values(d,raw.b,p.attributes.TANGENT).map(v=>[...new Vector3(...v.slice(0,3)).transformDirection(transform).toArray(),v[3]]));}
 const jointNames=oldSkin.joints.map(i=>d.nodes[i].name),targetNames=base.d.skins[0].joints.map(i=>base.d.nodes[i].name);
 overwrite(p.attributes.JOINTS_0,values(d,raw.b,p.attributes.JOINTS_0).map(v=>v.map(i=>{const found=targetNames.indexOf(jointNames[i]);if(found<0)throw Error('Missing socket '+jointNames[i]);return found;})));
 }
 const ibm=values(decoded.d,decoded.b,decoded.d.skins[0].inverseBindMatrices).flat();const data=Buffer.alloc(ibm.length*4);ibm.forEach((v,i)=>data.writeFloatLE(v,i*4));while(raw.b.length%4)raw.b=Buffer.concat([raw.b,Buffer.alloc(1)]);const view=d.bufferViews.length;d.bufferViews.push({buffer:0,byteOffset:raw.b.length,byteLength:data.length});raw.b=Buffer.concat([raw.b,data]);const ai=d.accessors.length;d.accessors.push({bufferView:view,componentType:5126,count:ibm.length/16,type:'MAT4'});
 d.nodes=structuredClone(base.d.nodes);for(const n of d.nodes){delete n.mesh;delete n.skin;delete n.weights;}d.nodes[baseIndex].mesh=0;d.nodes[baseIndex].skin=0;d.nodes[baseIndex].name='EarnedBindSurface';d.scenes=structuredClone(base.d.scenes);d.scene=base.d.scene??0;d.skins=[{...structuredClone(base.d.skins[0]),inverseBindMatrices:ai}];
}
delete d.animations;d.buffers[0].byteLength=raw.b.length;
const json=Buffer.from(JSON.stringify(d)),pad=Buffer.alloc(Math.ceil(json.length/4)*4,32);json.copy(pad);const result=Buffer.alloc(28+pad.length+raw.b.length);result.write('glTF');result.writeUInt32LE(2,4);result.writeUInt32LE(result.length,8);result.writeUInt32LE(pad.length,12);result.write('JSON',16);pad.copy(result,20);result.writeUInt32LE(raw.b.length,20+pad.length);result.write('BIN\0',24+pad.length);raw.b.copy(result,28+pad.length);writeFileSync(outPath,result);
console.log('Exact rig grafted',outPath,result.length);

