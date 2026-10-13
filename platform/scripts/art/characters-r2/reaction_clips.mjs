// Append authored short reaction poses to an approved rig without changing its
// compressed geometry, texture, skeleton or existing animation payload.
// node reaction_clips.mjs <original.glb> <unpacked.glb> <name> <candidate.glb>
import { readFileSync, writeFileSync } from 'node:fs';
import { Quaternion, Vector3 } from '../../../apps/web/node_modules/three/build/three.module.js';
const [source, decoded, character, destination] = process.argv.slice(2);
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
const spec = {
  wun:{look:[.8,'body',[0,1,0],.13],fits:[.7,'body',[1,0,0],-.10],celebrate:[.9,'body',[0,1,0],-.18]},
  young:{look:[.8,'body',[0,1,0],.16],fits:[.7,'body',[1,0,0],-.12]},
  tao:{focus:[.6,'Head',[0,0,1],.11],fits:[.7,'Head',[1,0,0],.16],celebrate:[.9,'Spine02',[0,0,1],.14]},
  traveller:{look:[.8,'Head',[0,0,1],.15],fits:[.7,'Head',[1,0,0],.17]},
}[character];
// Secondary motion makes success distinct from a look-again head movement.
// These are local rig axes; modest amplitudes keep held props clear of faces.
const secondary = {
  wun: {celebrate:[['sprout',[0,0,1],.25]], fits:[['sprout',[1,0,0],.16]]},
  young: {fits:[['sprout',[0,0,1],.25]]},
  tao: {celebrate:[['RightForeArm',[1,0,0],-.35],['Head',[1,0,0],-.10]]},
  traveller: {fits:[['RightForeArm',[1,0,0],-.35],['LeftForeArm',[1,0,0],-.25]]},
};
if(!spec)throw Error('Unknown character');
for(const [name,[duration,bone,axis,angle]] of Object.entries(spec)) {
  if(doc.animations.some(a=>a.name===name))throw Error(`Existing clip ${name}`);
  const node=doc.nodes.findIndex(n=>n.name===bone);if(node<0)throw Error(`Missing ${bone}`);
  const poses=new Map(rest), key=`${node}:rotation`;
  if(!poses.has(key))poses.set(key,doc.nodes[node].rotation??[0,0,0,1]);
  const moving = new Map([[key,{axis,angle}]]);
  for(const [part,axis,angle] of secondary[character]?.[name]??[]) {
    const index=doc.nodes.findIndex(n=>n.name===part);
    if(index<0)throw Error(`Missing secondary bone ${part}`);
    const binding=`${index}:rotation`;
    if(!poses.has(binding))poses.set(binding,doc.nodes[index].rotation??[0,0,0,1]);
    moving.set(binding,{axis,angle});
  }
  const frames=Math.round(duration*30), times=Array.from({length:frames+1},(_,i)=>i*duration/frames);
  const input=accessor(times,'SCALAR'), restInput=accessor([0,duration],'SCALAR'), animation={name,samplers:[],channels:[]};
  // Two soft lobes: anticipation then the readable pose, easing to the exact
  // initial idle pose. Feet/root translations never change during these beats.
  const envelope=t=>t<.2?-.2*Math.sin(Math.PI*t/.2)**2:Math.sin(Math.PI*(t-.2)/.8)**2;
  for(const [binding,base] of poses) {
    const [target,path]=binding.split(':');
    const motion=moving.get(binding);
    const values=(motion?times:[0,duration]).flatMap(t=>motion
      ? new Quaternion(...base).multiply(new Quaternion().setFromAxisAngle(new Vector3(...motion.axis),motion.angle*envelope(t/duration))).normalize().toArray()
      : base);
    animation.channels.push({sampler:animation.samplers.length,target:{node:Number(target),path}});
    animation.samplers.push({input:motion?input:restInput,output:accessor(values,path==='rotation'?'VEC4':'VEC3'),interpolation:'LINEAR'});
  }
  doc.animations.push(animation);
}
doc.buffers[0].byteLength=bin.length;
const json=Buffer.from(JSON.stringify(doc)), padded=Buffer.alloc(Math.ceil(json.length/4)*4,32);json.copy(padded);
const output=Buffer.alloc(28+padded.length+bin.length);output.write('glTF');output.writeUInt32LE(2,4);output.writeUInt32LE(output.length,8);
output.writeUInt32LE(padded.length,12);output.write('JSON',16);padded.copy(output,20);output.writeUInt32LE(bin.length,20+padded.length);output.write('BIN\0',24+padded.length);bin.copy(output,28+padded.length);
writeFileSync(destination,output);
console.log(JSON.stringify({character,added:Object.keys(spec),bytes:output.length,originalBinaryPreserved:bin.subarray(0,original.bin.length).equals(original.bin)}));
