"""Repack preserved R2/R4 character paint without ETC1S colour scratches.

No new geometry, service calls, spend, rig or clip edits. Wun's R9 contour is untouched.
python scripts/art/characters-r2/refine_surfaces.py --review D:/prototype1/review --gltfpack D:/prototype1/tmp/journey-p3-tools/gltfpack-v0.25/gltfpack.exe
"""
import argparse,json,shutil,subprocess,sys
from pathlib import Path

ap=argparse.ArgumentParser()
ap.add_argument('--review',type=Path,required=True)
ap.add_argument('--gltfpack',type=Path,required=True)
o=ap.parse_args()
platform=Path(__file__).resolve().parents[3]
assets=platform/'apps/web/src/features/auth/journey/assets/characters-r2'
scenes=platform/'courses/posn/src/components/scenes'
def read(path):return json.loads(path.read_text(encoding='utf8'))
def write(path,value):path.write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
for name,source,quality in [('tao','2026-10-12_character-quality-r2/derived',9),('tumtum','2026-10-12_login-quality-r4/tumtum',8),('mok','2026-10-12_mok-expression/derived',9)]:
 subprocess.run([sys.executable,str(Path(__file__).with_name('pack.py')),'--derived',str(o.review/source),'--out',str(assets),'--gltfpack',str(o.gltfpack),'--only',name,'--texture-codec','webp','--texture-quality',str(quality)],check=True)
manifest=read(assets/'manifest.json')
for row in manifest['assets']:
 if row['file']=='wun.glb':continue
 name=row['file'];folder='island-assets' if name=='tao.glb' else 'garden-assets'
 shutil.copyfile(assets/name,scenes/folder/name)
 path=scenes/folder/'provenance.json';p=read(path);target=p['files'][name] if folder=='island-assets' else p[name]
 target.update(bytes=row['bytes'],sha256=row['sha256'],source=f"apps/web/src/features/auth/journey/assets/characters-r2/{name}, byte-identical. R11 same corrected sculpt/rig/clips, 1024 WebP atlas replaces ETC1S colour scratches; source and pack flags pinned in character manifest. No new spend.")
 write(path,p)
p=read(assets/'provenance.json')
p['localChanges']['all']='One painted 1024 atlas including props, meshopt, 30fps and one primitive each. Wun retains corrected R9 contour and KTX2. R11 Tao/Tumtum/Mok use WebP to avoid ETC1S colour scratches; geometry, imported normals, corrected sources, rigs and clip names unchanged. Per-asset flags/codec are pinned in manifest.json. Source facets and sculpted straw remain intentional.'
p['tools']['inspection']='Actual GLB A/B at fixed camera/light, identical mesh/atlas UVs: double-sided material did not help; UASTC was too large; bounded 1024 WebP preserves cleaner source paint. See review/2026-10-12_quality-r11/atlas-webp8-pictures and mok-before/mok-after. No new service call or spend.'
write(assets/'provenance.json',p)
