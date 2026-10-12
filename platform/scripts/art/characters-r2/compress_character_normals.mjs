import{readFileSync,writeFileSync}from'node:fs';import{createHash}from'node:crypto';
const {MeshoptEncoder}=await import(process.env.MESHOPT_ENCODER_URL ?? new URL('../../../node_modules/.pnpm/meshoptimizer@1.1.1/node_modules/meshoptimizer/meshopt_encoder.js',import.meta.url).href);
import{MeshoptDecoder}from'../../../apps/web/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready]);
const base=process.argv[2];if(!base)throw Error('Usage: node compress_character_normals.mjs <candidate directory>');const records=[];
function read(file){const b=readFileSync(file),size=b.readUInt32LE(12);return{doc:JSON.parse(b.subarray(20,20+size)),bin:b.subarray(28+size),bytes:b.length};}
for(const name of (process.argv.length>3?process.argv.slice(3):['wun','mok','tao'])){
const source=read(`${base}/${name}-current.glb`),candidate=read(`${base}/${name}-masked.glb`),d=candidate.doc,a=d.accessors.at(-1),v=d.bufferViews.at(-1),normals=candidate.bin.subarray(v.byteOffset,v.byteOffset+v.byteLength);
let input=normals,filter; if(name==='tumtum'){const values=new Float32Array(a.count*4);for(let i=0;i<a.count;i++)for(let j=0;j<3;j++)values[i*4+j]=normals.readInt16LE(i*8+j*2)/32767;input=MeshoptEncoder.encodeFilterOct(values,a.count,8,11);filter='OCTAHEDRAL';}
const compressed=MeshoptEncoder.encodeGltfBuffer(input,a.count,8,'ATTRIBUTES',0);const decoded=new Uint8Array(a.count*8);MeshoptDecoder.decodeGltfBuffer(decoded,a.count,8,compressed,'ATTRIBUTES',filter);let error=0;for(let i=0;i<a.count;i++)for(let j=0;j<3;j++)error=Math.max(error,Math.abs(Buffer.from(decoded).readInt16LE(i*8+j*2)-normals.readInt16LE(i*8+j*2))/32767);if(error>(filter?.006:0))throw Error('normal decode mismatch '+error);
const dummy=d.buffers.length;d.buffers.push({byteLength:normals.length,extensions:{EXT_meshopt_compression:{fallback:true}}});v.buffer=dummy;v.byteOffset=0;v.extensions={EXT_meshopt_compression:{buffer:0,byteOffset:source.bin.length,byteLength:compressed.length,byteStride:8,count:a.count,mode:'ATTRIBUTES',...(filter?{filter}: {})}};
const bin=Buffer.concat([source.bin,compressed,Buffer.alloc((-compressed.length)&3)]);d.buffers[0].byteLength=bin.length;const json=Buffer.from(JSON.stringify(d));const pad=Buffer.alloc((4-json.length%4)%4,32);const head=Buffer.alloc(20);head.writeUInt32LE(0x46546c67,0);head.writeUInt32LE(2,4);head.writeUInt32LE(28+json.length+pad.length+bin.length,8);head.writeUInt32LE(json.length+pad.length,12);head.writeUInt32LE(0x4e4f534a,16);const bh=Buffer.alloc(8);bh.writeUInt32LE(bin.length,0);bh.writeUInt32LE(0x004e4942,4);const b=Buffer.concat([head,json,pad,bh,bin]);writeFileSync(`${base}/${name}-masked-packed.glb`,b);
records.push({name,bytes:b.length,addedBytes:b.length-source.bytes,sha256:createHash('sha256').update(b).digest('hex'),originalPayloadIdenticalPrefix:bin.subarray(0,source.bin.length).equals(source.bin),decodedNormalsByteIdentical:!filter,normalFilter:filter,maximumComponentEncodingError:error,normalPayloadSha256:createHash('sha256').update(decoded).digest('hex'),compressedNormalBytes:compressed.length,rawNormalBytes:normals.length,encoder:'meshoptimizer1.1.1,ATTRIBUTESversion0',decoder:'actualThreeMeshoptDecoder'});
}
writeFileSync(`${base}/masked-packed-invariants.json`,JSON.stringify(records,null,2));console.log(JSON.stringify(records,null,2));



