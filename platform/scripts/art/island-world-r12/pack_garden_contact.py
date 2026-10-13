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
doc,binary=read_glb(folder/'garden-contact-raw.glb')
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
prepared=folder/'garden-contact-prepared.glb';write_glb(prepared,doc,binary)
target=folder/'garden-contact-packed.glb'
subprocess.run([str(args.gltfpack),'-i',str(prepared),'-o',str(target),'-cc','-vn','10','-kn','-r',str(folder/'garden-contact-pack-report.json')],check=True)
inspect=folder/'garden-contact-inspect.glb'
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
report=json.loads((folder/'garden-contact-pack-report.json').read_text())
assert report['render']['triangleCount']==26744
assert report['render']['drawCount']==19
manifest={'status':'separate static-contact candidate; runtime approval pending','sha256':hashlib.sha256(target.read_bytes()).hexdigest(),
    'bytes':target.stat().st_size,'triangles':26744,'draws':19,'textures':2,'originalTextureBytesPreserved':True,
    'textureHashes':texture_hashes,'rgbaMipBytesConservative':11184810,'newTextureBytes':0,
    'oldAcceptedModelSha256':hashlib.sha256((folder/'garden-packed.glb').read_bytes()).hexdigest(),
    'nativeSource':'garden-contact-delivery.blend','colorAttribute':'COLOR_0','coloredMaterials':colored,
    'limits':'No actor or directional shadows; only short-range static contact shading. Existing accepted model and native artist source remain unchanged.'}
(folder/'garden-contact-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
print(json.dumps(manifest,indent=2))
