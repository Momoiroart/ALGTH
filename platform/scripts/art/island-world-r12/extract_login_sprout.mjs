// Select the existing authored lesson template; gltfpack prunes unused payloads afterwards.
import { readFileSync, writeFileSync } from 'node:fs';
const source = readFileSync(process.argv[2]), length = source.readUInt32LE(12);
const doc = JSON.parse(source.toString('utf8', 20, 20 + length));
const root = doc.nodes.findIndex(node => node.name === 'activity-sprout');
if (root < 0) throw new Error('Missing authored sprout');
const selected = [], visit = index => { selected.push(index); for (const child of doc.nodes[index].children ?? []) visit(child); };
visit(root);
doc.nodes = selected.map(index => ({ ...doc.nodes[index], ...(doc.nodes[index].children ? { children: doc.nodes[index].children.map(child => selected.indexOf(child)) } : {}) }));
doc.scenes = [{ nodes: [0] }]; doc.scene = 0;
const json = Buffer.from(JSON.stringify(doc)), padded = Buffer.alloc(Math.ceil(json.length / 4) * 4, 32); json.copy(padded);
const binary = source.subarray(20 + length), header = Buffer.alloc(20);
header.writeUInt32LE(0x46546c67); header.writeUInt32LE(2, 4); header.writeUInt32LE(20 + padded.length + binary.length, 8);
header.writeUInt32LE(padded.length, 12); header.writeUInt32LE(0x4e4f534a, 16);
writeFileSync(process.argv[3], Buffer.concat([header, padded, binary]));
