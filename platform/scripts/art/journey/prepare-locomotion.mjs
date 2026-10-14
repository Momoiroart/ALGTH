// Strip non-animation resources before gltfpack compacts only the walk/run payload.
// Usage: node prepare-locomotion.mjs original-luau.glb locomotion-only.glb
import { readFileSync, writeFileSync } from 'node:fs';
const bytes=readFileSync(process.argv[2]),n=bytes.readUInt32LE(12),doc=JSON.parse(bytes.subarray(20,20+n)),bin=bytes.subarray(28+n);
doc.animations=doc.animations.filter(a=>['walk','run'].includes(a.name));
if(doc.animations.length!==2)throw Error('Expected original walk and run');
for(const key of ['images','textures','samplers','materials','meshes','skins'])delete doc[key];
for(const node of doc.nodes){delete node.mesh;delete node.skin;}
for(const key of ['extensionsUsed','extensionsRequired'])doc[key]=(doc[key]??[]).filter(e=>!['KHR_texture_basisu','EXT_texture_webp'].includes(e));
const raw=Buffer.from(JSON.stringify(doc)),json=Buffer.alloc(Math.ceil(raw.length/4)*4,32);json.set(raw);
const out=Buffer.alloc(28+json.length+bin.length);out.write('glTF');out.writeUInt32LE(2,4);out.writeUInt32LE(out.length,8);out.writeUInt32LE(json.length,12);out.write('JSON',16);json.copy(out,20);out.writeUInt32LE(bin.length,20+json.length);out.write('BIN\0',24+json.length);bin.copy(out,28+json.length);writeFileSync(process.argv[3],out);
