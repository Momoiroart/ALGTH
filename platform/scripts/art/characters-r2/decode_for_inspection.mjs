// Decode actual shipped meshopt/KTX2 bytes for offline Blender art inspection.
// Uses the same pinned Basis WASM as the application; no network/GPU dependency.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import { deflateSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';
const source=process.argv[2],target=process.argv[3];
execFileSync(process.execPath,[fileURLToPath(new URL('../journey/unpack.mjs',import.meta.url)),source,target]);
const base=new URL('../../../apps/web/node_modules/three/examples/jsm/libs/basis/',import.meta.url);
const js=new URL('basis_transcoder.js',base);
const factory=Function('require','__dirname',readFileSync(js,'utf8')+';return BASIS;')(createRequire(import.meta.url),dirname(fileURLToPath(js)));
const basis=await factory({wasmBinary:readFileSync(new URL('basis_transcoder.wasm',base))});basis.initializeBasis();
function crc(bytes){let c=0xffffffff;for(const b of bytes){c^=b;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;}
function chunk(name,data){const type=Buffer.from(name),out=Buffer.alloc(data.length+12);out.writeUInt32BE(data.length);type.copy(out,4);data.copy(out,8);out.writeUInt32BE(crc(Buffer.concat([type,data])),out.length-4);return out;}
function png(w,h,rgba){const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(w);ihdr.writeUInt32BE(h,4);ihdr[8]=8;ihdr[9]=6;const rows=Buffer.alloc((w*4+1)*h);for(let y=0;y<h;y++)Buffer.from(rgba.subarray(y*w*4,(y+1)*w*4)).copy(rows,y*(w*4+1)+1);return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',ihdr),chunk('IDAT',deflateSync(rows)),chunk('IEND',Buffer.alloc(0))]);}
const input=readFileSync(target),n=input.readUInt32LE(12),doc=JSON.parse(input.toString('utf8',20,20+n));let bin=input.subarray(28+n);
for(const image of doc.images??[]){
 if(image.mimeType!=='image/ktx2')continue;
 const v=doc.bufferViews[image.bufferView],ktx=new basis.KTX2File(new Uint8Array(bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength)));
 if(!ktx.isValid()||!ktx.startTranscoding())throw new Error('Invalid shipped KTX2');
 const w=ktx.getWidth(),h=ktx.getHeight(),rgba=new Uint8Array(ktx.getImageTranscodedSizeInBytes(0,0,0,13));
 if(!ktx.transcodeImage(rgba,0,0,0,13,0,-1,-1)||rgba.length!==w*h*4)throw new Error('Texture decode failed');
 ktx.close();ktx.delete();const bytes=png(w,h,rgba),offset=bin.length;bin=Buffer.concat([bin,bytes,Buffer.alloc((4-bytes.length%4)%4)]);
 doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length});image.bufferView=doc.bufferViews.length-1;image.mimeType='image/png';
}
for(const t of doc.textures??[])if(t.extensions?.KHR_texture_basisu){t.source=t.extensions.KHR_texture_basisu.source;delete t.extensions;}
for(const key of ['extensionsUsed','extensionsRequired'])doc[key]=doc[key]?.filter(x=>x!=='KHR_texture_basisu');
doc.buffers=[{byteLength:bin.length}];const raw=Buffer.from(JSON.stringify(doc)),json=Buffer.alloc(Math.ceil(raw.length/4)*4,32);json.set(raw);
const out=Buffer.alloc(28+json.length+bin.length);out.write('glTF');out.writeUInt32LE(2,4);out.writeUInt32LE(out.length,8);out.writeUInt32LE(json.length,12);out.write('JSON',16);json.copy(out,20);out.writeUInt32LE(bin.length,20+json.length);out.write('BIN\0',24+json.length);bin.copy(out,28+json.length);writeFileSync(target,out);
console.log('RUNTIME_DECODED',source);
