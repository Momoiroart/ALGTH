"""Compress local prop meshes with pinned gltfpack; preserve named library parts."""
import argparse,hashlib,json,subprocess,struct
from pathlib import Path
ap=argparse.ArgumentParser();ap.add_argument('--raw',type=Path,required=True);ap.add_argument('--out',type=Path,required=True);ap.add_argument('--gltfpack',type=Path,required=True)
args=ap.parse_args();args.out.mkdir(parents=True,exist_ok=True)
source=json.loads((args.raw/'manifest.json').read_text());rows={}
for name,row in source['assets'].items():
 raw=args.raw/row['file'];target=args.out/raw.name
 # Only dense tiny basket / roof fittings need simplification. Error bound keeps
 # building silhouettes clean; no aggressive target-ratio or texture rebake.
 flags=['-cc','-kn','-vp','14','-vn','10']
 if name in ['train','meadow']:flags+=['-si','0.48' if name=='train' else '0.60','-se','0.012' if name=='train' else '0.006','-sp']
 subprocess.run([str(args.gltfpack),'-i',str(raw),'-o',str(target),*flags],check=True)
 data=target.read_bytes();n=struct.unpack_from('<I',data,12)[0];doc=json.loads(data[20:20+n]);primitives=[p for m in doc['meshes'] for p in m['primitives']]
 triangles=sum(doc['accessors'][p['indices']]['count']//3 for p in primitives)
 assert not doc.get('images');assert not doc.get('textures');assert len(data)<500_000
 rows[name]={**row,'sha256':hashlib.sha256(data).hexdigest(),'bytes':len(data),'triangles':triangles,'primitives':len(primitives),'rawSha256':hashlib.sha256(raw.read_bytes()).hexdigest(),'rawTriangles':row['triangles'],'flags':flags}
 print(name,triangles,len(data),flush=True)
source['assets']=rows;source['tool']={'name':'gltfpack0.25','sha256':hashlib.sha256(args.gltfpack.read_bytes()).hexdigest()}
source['generatorSha256']=hashlib.sha256(Path(__file__).with_name('build_props.py').read_bytes()).hexdigest()
(args.out/'manifest.json').write_text(json.dumps(source,indent=2)+'\n')
