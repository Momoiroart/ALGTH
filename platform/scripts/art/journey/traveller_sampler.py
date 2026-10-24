"""Make the reviewed traveller-only minification candidate without touching any binary data."""
import argparse, hashlib, json, struct
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--source',type=Path,required=True);p.add_argument('--out',type=Path,required=True);args=p.parse_args()
assert args.source.resolve()!=args.out.resolve(), 'Preserve the source milestone'
b=args.source.read_bytes();n=struct.unpack_from('<I',b,12)[0];d=json.loads(b[20:20+n]);binary=b[28+n:]
assert len(d['textures'])==1 and len(d['images'])==1
index=d['textures'][0]['sampler'];before=dict(d['samplers'][index])
# Mip levels blend the densely neighboring original atlas islands into colored seams.
# Keep linear magnification and all original image/UV/model bytes; do not affect other assets.
d['samplers'][index]['minFilter']=9729
raw=json.dumps(d,separators=(',',':')).encode();raw+=b' '*(-len(raw)%4)
packed=struct.pack('<III',0x46546c67,2,28+len(raw)+len(binary))+struct.pack('<II',len(raw),0x4e4f534a)+raw+struct.pack('<II',len(binary),0x004e4942)+binary
args.out.parent.mkdir(parents=True,exist_ok=True);args.out.write_bytes(packed)
report={'sourceSha256':hashlib.sha256(b).hexdigest(),'sha256':hashlib.sha256(packed).hexdigest(),'bytes':len(packed),'binarySha256':hashlib.sha256(binary).hexdigest(),'wholeBinaryByteIdentical':True,'sampler':index,'before':before,'after':d['samplers'][index],'reason':'Scoped atlas mip/filter bleed repair, not repaint. Texture/UV/geometry/normals/skin/clips unchanged.'}
args.out.with_suffix('.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
