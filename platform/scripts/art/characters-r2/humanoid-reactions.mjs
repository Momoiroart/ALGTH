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


// Facial shape keys use sparse position deltas, preserving the base mesh payload.
const meshNode=doc.nodes.findIndex(n=>n.mesh!==undefined),mn=doc.nodes[meshNode],mesh=doc.meshes[mn.mesh];
const posA=unpacked.doc.accessors[unpacked.doc.meshes[0].primitives[0].attributes.POSITION],posV=unpacked.doc.bufferViews[posA.bufferView];
function sparseMorph(kind){const indices=[],values=[];const smooth=(a,b,x)=>{let t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
for(let i=0;i<posA.count;i++){
 const raw=[0,1,2].map(k=>unpacked.bin.readUInt16LE((posV.byteOffset??0)+(posA.byteOffset??0)+i*(posV.byteStride??6)+k*2));
 const [x,y,z]=raw.map((v,k)=>v*mn.scale[k]+mn.translation[k]);
 const eyeY=character==='tao'?1.12:1.27,eyeX=character==='tao'?.17:.15;
 const w=(1-smooth(.045,.10,Math.abs(Math.abs(x)-eyeX)))*(1-smooth(.04,.095,Math.abs(y-eyeY)))*smooth(.22,.38,z);
 const mouth=(1-smooth(.06,.19,Math.abs(x)))*(1-smooth(.025,.07,Math.abs(y-(eyeY-.17))))*smooth(.22,.35,z);
 const dy=kind==='happy'?(-(y-eyeY)*.8*w + (.035*Math.abs(x)/.13-.012)*mouth):(.045*(x<0?1:-.3)*w-.018*mouth);
 if(Math.abs(dy)>.0001){indices.push(i);values.push(0,dy/mn.scale[1],0);}
}
const addView=data=>{while(bin.length%4)bin=Buffer.concat([bin,Buffer.alloc(1)]);const index=doc.bufferViews.length;doc.bufferViews.push({buffer:0,byteOffset:bin.length,byteLength:data.length});bin=Buffer.concat([bin,data]);return index;};
const ib=Buffer.alloc(indices.length*2);indices.forEach((v,i)=>ib.writeUInt16LE(v,i*2));const vb=Buffer.alloc(values.length*4);values.forEach((v,i)=>vb.writeFloatLE(v,i*4));
const a=doc.accessors.length;doc.accessors.push({componentType:5126,count:posA.count,type:'VEC3',min:[0,Math.min(0,...values),0],max:[0,Math.max(0,...values),0],sparse:{count:indices.length,indices:{bufferView:addView(ib),componentType:5123},values:{bufferView:addView(vb)}}});while(bin.length%4)bin=Buffer.concat([bin,Buffer.alloc(1)]);console.log(kind,indices.length);return {POSITION:a};}
mesh.primitives[0].targets=[sparseMorph('happy'),sparseMorph('puzzled')];mesh.weights=[0,0];mesh.extras={...mesh.extras,targetNames:['happy','puzzled']};
const parent=new Map();doc.nodes.forEach((n,i)=>(n.children??[]).forEach(c=>parent.set(c,i)));
function worldQ(i){const q=new Quaternion(...(rest.get(`${i}:rotation`)??doc.nodes[i].rotation??[0,0,0,1]));return parent.has(i)?worldQ(parent.get(i)).multiply(q):q;}
const idx=n=>doc.nodes.findIndex(x=>x.name===n);
const sets={
 focus:[.7,[['Head',[0,1,0],-.48],['Spine02',[1,0,0],.15],['RightArm',[1,0,0],-.4]]],
 act:[.8,[['RightArm',[0,0,1],-1.0],['RightForeArm',[1,0,0],-.6],['Head',[0,1,0],-.25]]],
 fits:[.8,[['RightArm',[0,0,1],-1.9],['LeftArm',[0,0,1],1.35],['Head',[1,0,0],-.18]]],
 look:[.8,[['Head',[0,0,1],.30],['Spine02',[1,0,0],.25],['RightArm',[1,0,0],-1.0],['RightForeArm',[0,0,1],-1.6]]],
 celebrate:[.9,[['RightArm',[0,0,1],-2.0],['LeftArm',[0,0,1],2.0],['Head',[1,0,0],-.2]]],
};
function smooth(t){t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);}
for(const [name,[duration,motions]] of Object.entries(sets)){
 const poses=new Map(rest),moving=new Map();
 for(const [bone,axis,angle]of motions){const i=idx(bone),key=`${i}:rotation`;if(i<0)throw Error(bone);if(!poses.has(key))poses.set(key,doc.nodes[i].rotation??[0,0,0,1]);moving.set(key,{axis:new Vector3(...axis).applyQuaternion(worldQ(i).invert()),angle});}
 const hip=idx('Hips'),hipKey=`${hip}:translation`;if(!poses.has(hipKey))poses.set(hipKey,doc.nodes[hip].translation);
 const times=Array.from({length:28},(_,i)=>i*duration/27),input=accessor(times,'SCALAR'),animation={name,samplers:[],channels:[]};
 // Peak from 220 to 660 ms: 440 ms held victory, then settle. Other actions hold briefly.
 const env=t=> t<.09?-.10*Math.sin(Math.PI*t/.09):t<.22?smooth((t-.09)/.13):t<(name==='celebrate'?.66:.48)?1:1-smooth((t-(name==='celebrate'?.66:.48))/(duration-(name==='celebrate'?.66:.48)));
 for(const [binding,base]of poses){const[target,path]=binding.split(':'),motion=moving.get(binding);if(!motion && binding!==hipKey)continue;
 const active=Boolean(motion)||binding===hipKey;const trackTimes=active?times:[0,duration];const values=trackTimes.flatMap(t=>{const e=env(t);if(motion)return new Quaternion(...base).multiply(new Quaternion().setFromAxisAngle(motion.axis,motion.angle*e)).normalize().toArray();if(binding===hipKey){const v=[...base];v[1]+=(name==='fits'?22:name==='celebrate'?32:name==='look'?-8:0)*e;return v;}return base;});
 animation.channels.push({sampler:animation.samplers.length,target:{node:Number(target),path}});animation.samplers.push({input:active?input:accessor([0,duration],'SCALAR'),output:accessor(values,path==='rotation'?'VEC4':'VEC3'),interpolation:'LINEAR'});
 }
 
 const weightValues=times.flatMap(t=>[name==='fits'||name==='celebrate'?Math.max(0,env(t)):0,name==='look'?Math.max(0,env(t)):0]);
 animation.channels.push({sampler:animation.samplers.length,target:{node:meshNode,path:'weights'}});animation.samplers.push({input,output:accessor(weightValues,'SCALAR'),interpolation:'LINEAR'});
 doc.animations=doc.animations.filter(a=>a.name!==name);doc.animations.push(animation);
}
doc.buffers[0].byteLength=bin.length;
const json=Buffer.from(JSON.stringify(doc)), padded=Buffer.alloc(Math.ceil(json.length/4)*4,32);json.copy(padded);
const output=Buffer.alloc(28+padded.length+bin.length);output.write('glTF');output.writeUInt32LE(2,4);output.writeUInt32LE(output.length,8);
output.writeUInt32LE(padded.length,12);output.write('JSON',16);padded.copy(output,20);output.writeUInt32LE(bin.length,20+padded.length);output.write('BIN\0',24+padded.length);bin.copy(output,28+padded.length);
writeFileSync(destination,output);
console.log(JSON.stringify({character,added:Object.keys(sets),bytes:output.length,originalBinaryPreserved:bin.subarray(0,original.bin.length).equals(original.bin)}));




