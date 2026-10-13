"""KTX2 delivery copies of the revised train art. No model redesign or API calls."""
import argparse,hashlib,json,subprocess
from pathlib import Path
ap=argparse.ArgumentParser();ap.add_argument('--derived',type=Path,required=True);ap.add_argument('--gltfpack',type=Path,required=True);o=ap.parse_args()
platform=Path(__file__).resolve().parents[3]
target=platform/'apps/web/src/features/auth/journey/assets/train-r2';target.mkdir(exist_ok=True)
report={'reason':'Overnight revised engine/open cart, painted atlas at 512px for engine and repeated carts for the smaller login vehicles, KTX2 delivery. Cart uses a local LOD so five simultaneous copies fit the 60k Low budget; engine geometry unchanged. No new generation.','assets':[]}
for name in ['engine','cart']:
 source=o.derived/(name+'-atlas.glb');original=platform/'art/overnight'/(name+'.glb');dest=target/(name+'.glb')
 flags=['-cc','-tc','-tl','512','-tq','8']
 if name=='cart':flags+=['-si','0.28','-se','0.03','-sp']
 subprocess.run([str(o.gltfpack),'-i',str(source),'-o',str(dest),*flags],check=True)
 digest=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
 report['assets'].append({'file':dest.name,'source':str(source),'sourceSha256':digest(source),'latestPackFile':original.relative_to(platform).as_posix(),'latestPackBlob':subprocess.check_output(['git','hash-object',str(original)],text=True).strip(),'latestPackSha256':digest(original),'sha256':digest(dest),'bytes':dest.stat().st_size,'flags':flags})
(target/'manifest.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
print([(r['file'],r['bytes']) for r in report['assets']])
