"""Pack the separate contact-color candidate without resampling original paint."""
import argparse
import hashlib
import io
import json
import subprocess
import sys
from pathlib import Path
from PIL import Image

platform=Path(__file__).resolve().parents[3]
sys.path.insert(0,str(platform/'scripts/art/journey'))
from runtime import read_glb,write_glb,append_view
parser=argparse.ArgumentParser();parser.add_argument('--gltfpack',type=Path,required=True);args=parser.parse_args()
folder=platform/'art/island-world-r12'
old,old_binary=read_glb(folder/'garden-packed.glb')
doc,binary=read_glb(folder/'garden-seams-raw.glb')
for material in doc.get('materials',[]):
    if material.get('name','').endswith('-delivery'):material['name']=material['name'][:-9]
texture_hashes=[]
for image in doc.get('images',[]):
    source=next(i for i in old['images'] if i['name']==image['name'])
    view=old['bufferViews'][source['bufferView']];start=view.get('byteOffset',0)
    pixels=old_binary[start:start+view['byteLength']]
    image['bufferView']=append_view(doc,binary,pixels);image['mimeType']='image/webp'
    texture_hashes.append(hashlib.sha256(pixels).hexdigest())
for texture in doc.get('textures',[]):
    texture.setdefault('extensions',{})['EXT_texture_webp']={'source':texture.pop('source')}
for key in ['extensionsUsed','extensionsRequired']:
    if 'EXT_texture_webp' not in doc.setdefault(key,[]):doc[key].append('EXT_texture_webp')
prepared=folder/'garden-seams-prepared.glb';write_glb(prepared,doc,binary)
target=folder/'garden-seams-packed.glb'
subprocess.run([str(args.gltfpack),'-i',str(prepared),'-o',str(target),'-cc','-vn','10','-kn','-r',str(folder/'garden-seams-pack-report.json')],check=True)
inspect=folder/'garden-seams-inspect.glb'
subprocess.run(['node',str(platform/'scripts/art/journey/unpack.mjs'),str(target),str(inspect)],check=True)
doc,binary=read_glb(inspect)
colored = [doc['materials'][p['material']].get('name') for m in doc['meshes'] for p in m['primitives'] if 'COLOR_0' in p['attributes']]
assert colored and set(colored) <= {'grass','Authored warm soil','stone-light','wood-light'}, 'Contact shading must not affect shore sides or other materials'
for item in doc.get('images',[]):
    view=doc['bufferViews'][item['bufferView']];start=view.get('byteOffset',0)
    pixels=binary[start:start+view['byteLength']]
    assert hashlib.sha256(pixels).hexdigest() in texture_hashes,'Original texture bytes changed'
    with Image.open(io.BytesIO(pixels)) as image:
        stream=io.BytesIO();image.save(stream,format='PNG')
        item['bufferView']=append_view(doc,binary,stream.getvalue());item['mimeType']='image/png'
write_glb(inspect,doc,binary)
report=json.loads((folder/'garden-seams-pack-report.json').read_text())
assert report['render']['triangleCount']==26908
assert report['render']['drawCount']==21
manifest={'status':'separate trunk-seam and contact candidate; runtime approval pending','sha256':hashlib.sha256(target.read_bytes()).hexdigest(),
    'bytes':target.stat().st_size,'triangles':26908,'draws':21,'textures':len(doc.get('images',[])),'originalTextureBytesPreserved':True,
    'textureHashes':texture_hashes,'rgbaMipBytesConservative':sum(1024*1024*4*4//3 for _ in doc.get('images',[])),'newTextureBytes':0,
    'oldAcceptedModelSha256':hashlib.sha256((folder/'garden-packed.glb').read_bytes()).hexdigest(),
    'nativeSource':'garden-seams-delivery.blend','colorAttribute':'COLOR_0','coloredMaterials':colored,
    'limits':'Two inherited trunk root seams are capped; 164 triangles added. No actor or directional shadows; short-range static contact shading preserved. Existing accepted model and native artist source remain unchanged.'}
(folder/'garden-seams-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
print(json.dumps(manifest,indent=2))
