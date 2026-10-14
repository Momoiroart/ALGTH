// Append authored short reaction poses to an approved rig without changing its
// compressed geometry, texture, skeleton or existing animation payload.
// node tumtum_celebrate.mjs <original.glb> <unpacked.glb> <candidate.glb>
import { readFileSync, writeFileSync } from 'node:fs';
import { Quaternion, Vector3 } from '../../../apps/web/node_modules/three/build/three.module.js';
const [source, decoded, destination] = process.argv.slice(2);
function read(file) {
  const b = readFileSync(file), n = b.readUInt32LE(12);
  return { doc: JSON.parse(b.toString('utf8', 20, 20+n)), bin: b.subarray(28+n) };
}
const original = read(source), unpacked = read(decoded), doc = original.doc;
let bin = original.bin;
const components = { SCALAR:1, VEC2:2, VEC3:3, VEC4:4 };
function firstValue(index) {
  const a = unpacked.doc.accessors[index], v = unpacked.doc.bufferViews[a.bufferView];
  const count = components[a.type], start = (v.byteOffset ?? 0)+(a.byteOffset ?? 0);
  const kinds = {5120:['readInt8',1,127],5121:['readUInt8',1,255],5122:['readInt16LE',2,32767],5123:['readUInt16LE',2,65535],5126:['readFloatLE',4,1]};
  const [method,width,scale] = kinds[a.componentType];
  return Array.from({length:count},(_,i)=> {
    const value=unpacked.bin[method](start+i*width);
    return a.normalized ? Math.max(-1,value/scale) : value;
  });
}
function accessor(values,type) {
  const data=Buffer.alloc(values.length*4);values.forEach((v,i)=>data.writeFloatLE(v,i*4));
  const view=doc.bufferViews.length;doc.bufferViews.push({buffer:0,byteOffset:bin.length,byteLength:data.length});
  bin=Buffer.concat([bin,data]);
  const a={bufferView:view,componentType:5126,count:values.length/components[type],type};
  if(type==='SCALAR'){a.min=[Math.min(...values)];a.max=[Math.max(...values)];}
  doc.accessors.push(a);return doc.accessors.length-1;
}
const idle=unpacked.doc.animations.find(a=>a.name==='idle');
if(!idle)throw Error('Missing idle pose');
const rest=new Map(idle.channels.map(c=>[`${c.target.node}:${c.target.path}`,firstValue(idle.samplers[c.sampler].output)]));


const parent=new Map();doc.nodes.forEach((n,i)=>(n.children??[]).forEach(c=>parent.set(c,i)));
function worldQ(i){const q=new Quaternion(...(rest.get(`${i}:rotation`)??doc.nodes[i].rotation??[0,0,0,1]));return parent.has(i)?worldQ(parent.get(i)).multiply(q):q;}
const idx=n=>doc.nodes.findIndex(x=>x.name===n);
const duration=.9,times=[0,.04,.08,.16,.24,.65,.79,.9],envelope=[0,-.04,-.10,.45,1,1,.35,0];
const motions=[['RightArm',[0,0,1],-2.55],['LeftArm',[0,0,1],2.55],['RightForeArm',[1,0,0],-.25],['LeftForeArm',[1,0,0],-.25],['Head',[1,0,0],-.16]];
if(doc.animations.some(a=>a.name==='celebrate'))throw Error('celebrate already exists');
const input=accessor(times,'SCALAR'),animation={name:'celebrate',samplers:[],channels:[]};
for(const[bone,axis,angle]of motions){const i=idx(bone);if(i<0)throw Error(bone);const base=rest.get(`${i}:rotation`)??doc.nodes[i].rotation??[0,0,0,1];const localAxis=new Vector3(...axis).applyQuaternion(worldQ(i).invert());const values=envelope.flatMap(e=>new Quaternion(...base).multiply(new Quaternion().setFromAxisAngle(localAxis,angle*e)).normalize().toArray());animation.channels.push({sampler:animation.samplers.length,target:{node:i,path:'rotation'}});animation.samplers.push({input,output:accessor(values,'VEC4'),interpolation:'LINEAR'});}
doc.animations.push(animation);
doc.buffers[0].byteLength=bin.length;
const json=Buffer.from(JSON.stringify(doc)), padded=Buffer.alloc(Math.ceil(json.length/4)*4,32);json.copy(padded);
const output=Buffer.alloc(28+padded.length+bin.length);output.write('glTF');output.writeUInt32LE(2,4);output.writeUInt32LE(output.length,8);
output.writeUInt32LE(padded.length,12);output.write('JSON',16);padded.copy(output,20);output.writeUInt32LE(bin.length,20+padded.length);output.write('BIN\0',24+padded.length);bin.copy(output,28+padded.length);
writeFileSync(destination,output);
console.log(JSON.stringify({bytes:output.length,originalBinaryPreserved:bin.subarray(0,original.bin.length).equals(original.bin),duration}));
