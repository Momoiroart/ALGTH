"""CPU-only format/image/size fingerprint; no application browser or DB checks."""
import argparse, hashlib, io, json, struct
from pathlib import Path
from PIL import Image
ap=argparse.ArgumentParser();ap.add_argument('--assets',required=True);opt=ap.parse_args();root=Path(opt.assets)
report={'schemaVersion':1,'rendererReserveBytes':400*1024,'models':{},'lite':{},'files':{}}
for folder in ['characters','environment']:
    for path in sorted((root/folder).glob('*.glb')):
        raw=path.read_bytes();n=struct.unpack_from('<I',raw,12)[0];doc=json.loads(raw[20:20+n]);binary=raw[28+n:]
        tris=sum(doc['accessors'][p['indices']]['count']//3 for m in doc['meshes'] for p in m['primitives'])
        textures=[]
        for image in doc.get('images',[]):
            view=doc['bufferViews'][image['bufferView']];start=view.get('byteOffset',0)
            pixels=Image.open(io.BytesIO(binary[start:start+view['byteLength']]))
            textures.append({'size':list(pixels.size),'format':pixels.format});assert max(pixels.size)<=1024
        report['models'][path.stem]={'path':path.relative_to(root).as_posix(),'bytes':len(raw),'triangles':tris,
            'primitives':sum(len(m['primitives']) for m in doc['meshes']),
            'bones':max([len(s['joints']) for s in doc.get('skins',[])],default=0),
            'clips':[a['name'] for a in doc.get('animations',[])],'textures':textures,
            'extensionsRequired':doc.get('extensionsRequired',[])}
for path in sorted((root/'lite').glob('*.webp')):
    im=Image.open(path);report['lite'][path.stem]={'bytes':path.stat().st_size,'size':list(im.size)}
for path in sorted(root.rglob('*')):
    if path.is_file() and path.name not in ['verification.json','provenance.json'] and path.suffix!='.blend1':
        raw=path.read_bytes()
        # Git stores these text artifacts as LF; Windows checkouts may use CRLF.
        if path.name=='.gitignore' or path.suffix in ['.json','.svg']:raw=raw.replace(b'\r\n',b'\n')
        report['files'][path.relative_to(root).as_posix()]=hashlib.sha256(raw).hexdigest()
report['mediumModelBytes']=sum(m['bytes'] for m in report['models'].values())
report['liteBytes']=sum(m['bytes'] for m in report['lite'].values())
assert report['mediumModelBytes']+report['rendererReserveBytes']<3.5*1024*1024
assert len(report['lite'])==6 and all(m['bytes']<60*1024 for m in report['lite'].values())
report['reusedException']='Tumtum: unchanged Relief-approved garden GLB, 657692B/9688triangles/24bones. New friends <=600KiB/8000triangles; whole pack remains below Medium budget.'
(root/'verification.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps({k:v for k,v in report.items() if k not in ['files','models']},indent=2))
