"""Package the private slime revision and record its paid/local provenance."""
import argparse,hashlib,json,subprocess,sys,shutil
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent.parent/'journey'))
from runtime import read_glb
ap=argparse.ArgumentParser();ap.add_argument('--derived',type=Path,required=True);ap.add_argument('--raw',type=Path,required=True);ap.add_argument('--gltfpack',type=Path,required=True);a=ap.parse_args()
platform=Path(__file__).resolve().parents[3];assets=platform/'apps/web/src/features/auth/journey/assets';out=assets/'slime-r2';out.mkdir(exist_ok=True)
source=a.derived/'young-source.glb';target=out/'young.glb'
packed=a.derived/'packed'
subprocess.run([sys.executable,str(Path(__file__).with_name('pack.py')),'--derived',str(a.derived),'--out',str(packed),'--gltfpack',str(a.gltfpack),'--only','young','--texture-size','512'],check=True)
shutil.copyfile(packed/'young.glb',target)
flags=json.loads((packed/'manifest.json').read_text())['flags']
digest=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
doc,_=read_glb(target)
report={'file':'young.glb','sha256':digest(target),'bytes':target.stat().st_size,'triangles':sum(doc['accessors'][p['indices']]['count']//3 for m in doc['meshes'] for p in m['primitives']),'clips':[x['name'] for x in doc['animations']],'flags':flags,
'approval':'Owner directly: Approve private upload and 30 credits; TEAM_CHAT 2026-10-12 10:41','privateApiOnly':True,'communityPublication':False,'task':'01a12e32-8074-70dd-9854-c3ffd89a42b3','aiModel':'meshy-7.1','generation':'standard, textured 2K, no paid remesh or rig','credits':{'cap':30,'consumed':30,'remaining':0},
'reference':{'file':'sources/young-master.png','sha256':digest(assets/'sources/young-master.png')},'raw':{'file':'review/2026-10-12_login-quality-r4/slime/raw/young.glb','sha256':digest(a.raw)},'derivedSha256':digest(source),'localChanges':'Meshy body rejected: flat outline (depth 0.03 vs width1.59). Painted sprout retained; solid scalloped jelly body, raised eyes/glints/cheeks/smile sculpted locally. Grounded body/sprout rig; idle/hop/wave. Meshopt/KTX2 512px. Original generation retained.'}
(out/'manifest.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8');print({k:report[k] for k in ['bytes','triangles','clips','credits']})
