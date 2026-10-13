"""Repair Tumtum fur normals with explicit face/costume protections.

Decode a shipped copy with journey/unpack.mjs first. The candidate retains the
original compressed payload and appends only normalized Int16 NORMAL attributes. No runtime
asset or source artwork is overwritten. Keep the baseline for reproducible comparisons.
"""
import argparse
from collections import defaultdict
import hashlib
import io
import json
import math
from pathlib import Path
import struct
from PIL import Image

parser = argparse.ArgumentParser()
parser.add_argument('--source', type=Path, required=True)
parser.add_argument('--decoded', type=Path, required=True)
parser.add_argument('--out', type=Path, required=True)
parser.add_argument('--name', choices=['tumtum'], default='tumtum')
args = parser.parse_args()
assert args.out.resolve() not in [args.source.resolve(), args.decoded.resolve()]

def read(path):
    data = path.read_bytes(); size = struct.unpack_from('<I', data, 12)[0]
    return json.loads(data[20:20 + size]), data[28 + size:]

doc, original = read(args.source)
original_document_sha = hashlib.sha256(json.dumps(doc, separators=(',', ':')).encode()).hexdigest()
original_accessors, original_views = len(doc['accessors']), len(doc['bufferViews'])
decoded, data = read(args.decoded)
binary = bytearray(original)
widths = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
formats = {5120: 'b', 5121: 'B', 5122: 'h', 5123: 'H', 5125: 'I', 5126: 'f'}

def values(index):
    accessor = decoded['accessors'][index]; view = decoded['bufferViews'][accessor['bufferView']]
    count, kind = widths[accessor['type']], accessor['componentType']
    fmt = '<' + formats[kind] * count
    stride = view.get('byteStride', struct.calcsize(fmt)); start = view.get('byteOffset', 0) + accessor.get('byteOffset', 0)
    rows = [struct.unpack_from(fmt, data, start + i * stride) for i in range(accessor['count'])]
    if accessor.get('normalized'):
        maximum = {5120: 127, 5121: 255, 5122: 32767, 5123: 65535}[kind]
        rows = [tuple(max(-1, x / maximum) for x in row) for row in rows]
    return rows

def unit(vector):
    length = math.sqrt(sum(x * x for x in vector))
    return tuple(x / length for x in vector) if length else (0, 1, 0)


import numpy as np
pr=doc['meshes'][0]['primitives'][0];a=pr['attributes'];ps=np.array(values(a['POSITION']),float);ns=np.array(values(a['NORMAL']),float);uvs=np.array(values(a['TEXCOORD_0']),float);faces=np.array(values(pr['indices']),int).reshape(-1,3)
js=values(a['JOINTS_0']) if 'JOINTS_0'in a else [()]*len(ps);ws=values(a['WEIGHTS_0'])if 'WEIGHTS_0'in a else[()]*len(ps)
node=next(n for n in doc['nodes']if n.get('mesh')==0);world=ps*np.array(node.get('scale',[1,1,1]))+np.array(node.get('translation',[0,0,0]))
t=doc['materials'][pr['material']]['pbrMetallicRoughness']['baseColorTexture'];tx=doc['textures'][t['index']];im=doc['images'][tx.get('source',tx.get('extensions',{}).get('EXT_texture_webp',{}).get('source'))];v=doc['bufferViews'][im['bufferView']];atlas=Image.open(io.BytesIO(original[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGB');tr=t.get('extensions',{}).get('KHR_texture_transform',{});uvs=uvs*np.array(tr.get('scale',[1,1]))+np.array(tr.get('offset',[0,0]));xy=np.rint(uvs*np.array([atlas.width-1,atlas.height-1])).astype(int);xy[:,0]=np.clip(xy[:,0],0,atlas.width-1);xy[:,1]=np.clip(xy[:,1],0,atlas.height-1);rgb=np.array([atlas.getpixel(tuple(z))for z in xy],float);r,g,b=rgb.T;x,y,z=world.T
assert args.name=='tumtum'
# Original brown fur plus UV-edge tolerance, restricted to the body below the hat.
brown=(r>50)&(r<165)&(r>1.1*g)&(r<1.85*g)&(g>.9*b)&(g<1.75*b)
head=(abs(x)<.57)&(y>.83)&(y<1.29)
arms=(abs(x)>.34)&(y>.27)&(y<.94)
# Explicit immutable feature/costume regions, not inferred from all brown pixels.
eye=(abs(abs(x)-.15)<.065)&(y>1.075)&(y<1.19)&(z>.43)
muzzle=(abs(x)<.21)&(y>.82)&(y<1.03)&(z>.45)
hat=y>=1.29
apron=(abs(x)<.335)&(y<.865)&(z>.14)
protected=eye|muzzle|hat|apron|(y<.25)
initial=brown&(head|arms)&~protected
# Bridge duplicate UV corners of the same skin-weighted surface without touching
# any protected feature. A position-equivalent corner is not a new geometric edge.
groups={};keys=[]
for i,pos in enumerate(ps):
 key=(tuple(pos),tuple(js[i]),tuple(ws[i]));groups.setdefault(key,[]).append(i);keys.append(key)
mask=initial.copy()
for inds in groups.values():
 if initial[inds].any() and not protected[inds].any():mask[inds]=True
# The explicit padded feature regions already provide their own protection.
# A whole extra triangle ring would erase most cheeks on this coarse head.
acc=np.zeros_like(ns);neighbours=[set()for i in ps]
for face in faces:
 p0,p1,p2=ps[face];normal=np.cross(p1-p0,p2-p0)
 for i in face:acc[i]+=normal;neighbours[i].update(int(j)for j in face if j!=i)
result=ns.copy()
for inds in groups.values():
 if not mask[inds].all():continue
 total=acc[inds].sum(axis=0);length=np.linalg.norm(total)
 if length<1e-9:continue
 normal=total/length
 # Avoid changing a protected strong fold/back-facing surface by reconstruction.
 if min(float(np.dot(normal,unit(ns[i])))for i in inds)<.5:continue
 for i in inds:result[i]=normal
# Two local normal-field smoothing passes. Only accepted semantic vertices move;
# 60degree neighbourhood barrier preserves intentional creases; positions never move.
for _ in range(2):
 prev=result.copy()
 for inds in groups.values():
  if not mask[inds].all():continue
  near=set().union(*(neighbours[i]for i in inds));near=[j for j in near if mask[j] and np.dot(prev[inds[0]],prev[j])>.5]
  if not near:continue
  mean=np.mean(prev[near],axis=0);vec=prev[inds[0]]*.6+mean*.4;vec/=np.linalg.norm(vec)
  for i in inds:result[i]=vec
# Final strict angular guard includes smoothing passes, not only reconstruction.
# Reject a whole compatible seam group together so no new seam is introduced.
for inds in groups.values():
 if any(np.dot(unit(result[i]),unit(ns[i]))<math.cos(math.radians(60)) for i in inds):result[inds]=ns[inds]
changed=np.linalg.norm(result-ns,axis=1)>1e-6
assert not np.any(changed & ~mask)
# Exact original binary retained; only appended normalized16-bit NORMAL binding.
quant=np.rint(np.clip(result,-1,1)*32767).astype('<i2');padded=np.zeros((len(quant),4),dtype='<i2');padded[:,:3]=quant;payload=padded.tobytes();binary+=b'\0'*(-len(binary)%4);offset=len(binary);binary+=payload;binary+=b'\0'*(-len(binary)%4)
doc['bufferViews'].append({'buffer':0,'byteOffset':offset,'byteLength':len(payload),'byteStride':8,'target':34962});doc['accessors'].append({'bufferView':len(doc['bufferViews'])-1,'componentType':5122,'normalized':True,'count':len(ps),'type':'VEC3'});pr['attributes']['NORMAL']=len(doc['accessors'])-1;doc['buffers'][0]['byteLength']=len(binary)
raw=json.dumps(doc,separators=(',',':')).encode();raw+=b' '*(-len(raw)%4);packed=struct.pack('<III',0x46546c67,2,28+len(raw)+len(binary))+struct.pack('<II',len(raw),0x4e4f534a)+raw+struct.pack('<II',len(binary),0x004e4942)+binary;args.out.write_bytes(packed)
args.out.with_suffix('.json').write_text(json.dumps({'name':args.name,'maskVertices':int(mask.sum()),'changedNormalVertices':int(changed.sum()),'maskIndices':np.where(mask)[0].tolist(),'changedIndices':np.where(changed)[0].tolist(),'sourceSha':hashlib.sha256(args.source.read_bytes()).hexdigest(),'candidateSha':hashlib.sha256(packed).hexdigest(),'sourceBytes':args.source.stat().st_size,'candidateBytes':len(packed),'originalBinaryPrefixIdentical':binary[:len(original)]==original,'int16ComponentErrorMaximum':float(np.max(abs(quant.astype(float)/32767-result))),'normalMethod':'Area weighted triangle normals grouped by exact position and skin; explicit padded eye/muzzle/hat/apron regions, brown seam bridging; two local0.4 normal-field passes and final60degree original-normal guard; original positions UV skins clips textures untouched.'},indent=2))
print(args.name,len(packed),int(mask.sum()),int(changed.sum()))
