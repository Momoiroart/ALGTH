"""Web delivery compression for the actual runtime model renders."""
import argparse,hashlib,json
from pathlib import Path
from PIL import Image
ap=argparse.ArgumentParser();ap.add_argument('--renders',type=Path,required=True);ap.add_argument('--only',choices=['wun','tumtum','tao','mok','young']);a=ap.parse_args()
assets=Path(__file__).resolve().parents[3]/'apps/web/src/features/auth/journey/assets';out=Path(__file__).resolve().parents[3]/'packages/lantern-art/assets/revised-stills';out.mkdir(exist_ok=True)
prior=json.loads((out/'manifest.json').read_text()) if a.only else None
rows=[]
for name in ([a.only] if a.only else ['wun','tumtum','tao','mok','young']):
 source=assets/('slime-r2' if name=='young' else 'characters-r2')/(name+('-redesign' if name in ('tumtum','mok') else '')+'.glb');picture=out/(name+'.webp')
 render=a.renders/(name+'.png');image=Image.open(render)
 image.save(picture,format='WEBP',quality=88,method=6)
 rows.append({'file':picture.name,'sha256':hashlib.sha256(picture.read_bytes()).hexdigest(),'bytes':picture.stat().st_size,'source':source.relative_to(assets).as_posix(),'sourceSha256':hashlib.sha256(source.read_bytes()).hexdigest(),'renderSha256':hashlib.sha256(render.read_bytes()).hexdigest(),'width':image.width,'height':image.height})
if prior:
 replacements={row['file']:row for row in rows};rows=[replacements.get(row['file'],row) for row in prior['assets']]
(out/'manifest.json').write_text(json.dumps({'renderer':'Blender Cycles 24 samples, evaluated idle pose; camera fits the silhouette to 88% of transparent 384px; WebP quality88','reproduce':'Decode runtime GLB with scripts/art/characters-r2/decode_for_inspection.mjs (or scripts/art/journey/unpack.mjs for WebP), render scripts/art/characters-r2/stills.py --decoded <decoded> --out <renders> --only <friend>; python scripts/art/characters-r2/stills_pack.py --renders <renders> --only <friend>','assets':rows},indent=2)+'\n',encoding='utf-8')
print('REVISED_STILLS_PACKED',sum(x['bytes'] for x in rows))
