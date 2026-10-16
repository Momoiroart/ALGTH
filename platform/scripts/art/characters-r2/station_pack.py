"""Pack the composed revised station, preserving source identity and UV paint."""
import argparse,hashlib,io,json,subprocess,sys
from pathlib import Path
from PIL import Image
sys.path.insert(0,str(Path(__file__).parent.parent/'journey'))
from runtime import read_glb,write_glb,append_view
ap=argparse.ArgumentParser();ap.add_argument('--source',type=Path,required=True);ap.add_argument('--gltfpack',type=Path,required=True);ap.add_argument('--rendered',type=Path);o=ap.parse_args()
platform=Path(__file__).resolve().parents[3];target=platform/'apps/web/src/features/auth/journey/assets/train-r2/station.glb'
d,b=read_glb(o.source)
for image in d.get('images',[]):
 if image.get('mimeType')=='image/webp':
  view=d['bufferViews'][image['bufferView']];start=view.get('byteOffset',0)
  pixels=Image.open(io.BytesIO(b[start:start+view['byteLength']]));stream=io.BytesIO();pixels.save(stream,format='PNG')
  image['bufferView']=append_view(d,b,stream.getvalue());image['mimeType']='image/png'
for texture in d.get('textures',[]):
 if texture.get('extensions',{}).get('EXT_texture_webp'):
  texture['source']=texture['extensions']['EXT_texture_webp']['source'];del texture['extensions']['EXT_texture_webp']
for key in ['extensionsRequired','extensionsUsed']:
 if key in d:d[key]=[x for x in d[key] if x!='EXT_texture_webp']
intermediate=o.source.with_name('station-pack-source.glb');write_glb(intermediate,d,b)
flags=['-cc','-tc','-tl','512','-tq','8']
subprocess.run([str(o.gltfpack),'-i',str(intermediate),'-o',str(target),*flags],check=True)
digest=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
sources=[]
for name in ['station-building','canopy']:
 p=platform/'art/overnight'/(name+'.glb');sources.append({'file':p.relative_to(platform).as_posix(),'sha256':digest(p),'blob':subprocess.check_output(['git','hash-object',str(p)],text=True).strip()})
doc,_=read_glb(target)
report={'file':'station.glb','sources':sources,'composition':'station.py: shore/rails, revised building and canopy, 18% local LOD with paint rebaked from original onto 512px delivery atlas; old canopy excluded','sha256':digest(target),'bytes':target.stat().st_size,'triangles':sum(doc['accessors'][p['indices']]['count']//3 for m in doc['meshes'] for p in m['primitives']),'flags':flags}
target.with_name('station-manifest.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
print(report)

if o.rendered:
 image=Image.open(o.rendered).convert('RGBA');image.thumbnail((384,384));plate=Image.new('RGB',image.size,'#c1d1e0');plate.paste(image,(0,0),image)
 picture=target.with_suffix('.webp');plate.save(picture,quality=88,method=6)
 picture.with_name('station-still.json').write_text(json.dumps({'file':picture.name,'sha256':digest(picture),'source':'station.glb','sourceSha256':digest(target)},indent=2)+'\n',encoding='utf-8')
