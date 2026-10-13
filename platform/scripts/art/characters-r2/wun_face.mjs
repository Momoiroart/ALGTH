// Sparse facial deltas retain the original compressed body, UV and skin payload.
// Input is the reaction candidate and its decoded original geometry.
import {readFileSync,writeFileSync} from 'node:fs';
const [source,decoded,destination]=process.argv.slice(2);
const young=process.argv[5]==='young';
function read(path){const b=readFileSync(path),n=b.readUInt32LE(12);return {doc:JSON.parse(b.toString('utf8',20,20+n)),bin:b.subarray(28+n)};}
const asset=read(source),raw=read(decoded),d=asset.doc;let bin=asset.bin;
function view(data){const pad=Buffer.alloc((4-bin.length%4)%4);bin=Buffer.concat([bin,pad]);const i=d.bufferViews.length;d.bufferViews.push({buffer:0,byteOffset:bin.length,byteLength:data.length});bin=Buffer.concat([bin,data]);return i;}
function floats(values,type){const bytes=Buffer.alloc(values.length*4);values.forEach((v,i)=>bytes.writeFloatLE(v,i*4));const i=d.accessors.length;d.accessors.push({bufferView:view(bytes),componentType:5126,count:values.length/(type==='VEC3'?3:1),type});return i;}
const mesh=d.meshes[0],node=d.nodes.find(n=>n.mesh===0),position=raw.doc.accessors[0],v=raw.doc.bufferViews[position.bufferView];
const ease=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
mesh.extras={...mesh.extras,targetNames:['happy','puzzled']};mesh.weights=[0,0];
mesh.primitives[0].targets=[];
for(const expression of ['happy','puzzled']){
 const indices=[],values=[];
 for(let i=0;i<position.count;i++){
  const offset=(v.byteOffset??0)+(position.byteOffset??0)+i*(v.byteStride??6);
  const xyz=[0,2,4].map((o,k)=>raw.bin.readUInt16LE(offset+o)*node.scale[k]+node.translation[k]);
  const [x,y,z]=xyz,front=ease(young?.23:.25,young?.265:.42,z),eyeY=young?.49:.90,eyeX=young?.15:.16;
  const eye=(1-ease(.075,.14,Math.abs(Math.abs(x)-eyeX)))*(1-ease(.08,.15,Math.abs(y-eyeY)))*front;
  const mouth=(1-ease(.09,.21,Math.abs(x)))*(1-ease(.045,.105,Math.abs(y-(young?.325:.77))))*front;
  let dy=expression==='happy'?(-(y-eyeY)*.94+.014*(1-((Math.abs(x)-eyeX)/.075)**2))*eye+(.025*Math.abs(x)/.15-.012)*mouth:((x<0?.035:-.016)*eye+.026*mouth);
  if(Math.abs(dy)>1e-6){indices.push(i);values.push(0,dy/node.scale[1],0);}
 }
 const ib=Buffer.alloc(indices.length*2);indices.forEach((v,i)=>ib.writeUInt16LE(v,i*2));const vb=Buffer.alloc(values.length*4);values.forEach((v,i)=>vb.writeFloatLE(v,i*4));
 const min=[0,0,0],max=[0,0,0];values.forEach((value,i)=>{min[i%3]=Math.min(min[i%3],value);max[i%3]=Math.max(max[i%3],value);});
 const accessor=d.accessors.length;d.accessors.push({componentType:5126,count:position.count,type:'VEC3',min,max,sparse:{count:indices.length,indices:{bufferView:view(ib),componentType:5123},values:{bufferView:view(vb)}}});mesh.primitives[0].targets.push({POSITION:accessor});
 console.log(expression,indices.length);
}
for(const clip of d.animations.filter(a=>['fits','look','celebrate'].includes(a.name))){
 const duration=clip.name==='celebrate'?.9:.8,times=[0,.12,.24,duration-.15,duration],happy=clip.name!=='look';
 const input=floats(times,'SCALAR');d.accessors[input].min=[0];d.accessors[input].max=[duration];
 const output=floats([0,0,...(happy?[1,0,1,0,1,0]:[0,1,0,1,0,1]),0,0],'SCALAR');
 clip.channels.push({sampler:clip.samplers.length,target:{node:d.nodes.indexOf(node),path:'weights'}});clip.samplers.push({input,output,interpolation:'LINEAR'});
}
bin=Buffer.concat([bin,Buffer.alloc((4-bin.length%4)%4)]);d.buffers[0].byteLength=bin.length;
const j=Buffer.from(JSON.stringify(d)),p=Buffer.alloc(Math.ceil(j.length/4)*4,32);j.copy(p);const out=Buffer.alloc(28+p.length+bin.length);
out.write('glTF');out.writeUInt32LE(2,4);out.writeUInt32LE(out.length,8);out.writeUInt32LE(p.length,12);out.write('JSON',16);p.copy(out,20);out.writeUInt32LE(bin.length,20+p.length);out.write('BIN\0',24+p.length);bin.copy(out,28+p.length);writeFileSync(destination,out);


