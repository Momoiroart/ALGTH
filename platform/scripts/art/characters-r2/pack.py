"""One painted atlas plus padded colour swatches per character; private masters stay intact."""
import argparse,hashlib,io,json,struct,subprocess,sys
from pathlib import Path
from PIL import Image
sys.path.insert(0,str(Path(__file__).parent.parent/'journey'))
from runtime import read_glb,write_glb,append_view
ap=argparse.ArgumentParser();ap.add_argument('--derived',type=Path,required=True);ap.add_argument('--out',type=Path,required=True);ap.add_argument('--gltfpack',type=Path,required=True);ap.add_argument('--only',choices=['wun','tumtum','mok','tao','young']);ap.add_argument('--texture-codec',choices=['etc1s','webp'],default='etc1s');ap.add_argument('--texture-quality',type=int,choices=range(1,11),default=10);o=ap.parse_args()
o.out.mkdir(parents=True,exist_ok=True)
flags=['-cc','-tw' if o.texture_codec=='webp' else '-tc','-tl','1024','-tq',str(o.texture_quality),'-af','30','-kn','-si','0.88']
report={'tool':'gltfpack 0.25','toolSha256':hashlib.sha256(o.gltfpack.read_bytes()).hexdigest(),'flags':flags,'assets':[]}
def srgb(v):return round(255*(12.92*v if v<=.0031308 else 1.055*v**(1/2.4)-.055))
prior=json.loads((o.out/'manifest.json').read_text()) if o.only and (o.out/'manifest.json').exists() else None
for name in ([o.only] if o.only else ['wun','tumtum','mok','tao']):
 source=o.derived/(name+'-source.glb');doc,binary=read_glb(source)
 materials=doc['materials'];painted=[i for i,m in enumerate(materials) if 'baseColorTexture' in m.get('pbrMetallicRoughness',{})]
 assert len(painted)==1,(name,painted)
 mat=materials[painted[0]]['pbrMetallicRoughness'];assert mat.get('baseColorFactor',[1]*4)==[1]*4
 texture=doc['textures'][mat['baseColorTexture']['index']];image=doc['images'][texture['source']];view=doc['bufferViews'][image['bufferView']];start=view.get('byteOffset',0)
 painted_image=Image.open(io.BytesIO(binary[start:start+view['byteLength']])).convert('RGB')
 atlas_size=1024;paint_size=896;pixel_scale=32
 atlas=Image.new('RGB',(atlas_size,atlas_size),'white');atlas.paste(painted_image.resize((paint_size,paint_size),Image.Resampling.LANCZOS),(0,0))
 for i,m in enumerate(materials):
  factor=m.get('pbrMetallicRoughness',{}).get('baseColorFactor',[1]*4)
  atlas.paste(tuple(srgb(v) for v in factor[:3]),(i*pixel_scale,29*pixel_scale,(i+1)*pixel_scale,30*pixel_scale))
 for mesh in doc['meshes']:
  for p in mesh['primitives']:
   mi=p.get('material',0);count=doc['accessors'][p['attributes']['POSITION']]['count']
   if mi in painted:
    uv=doc['accessors'][p['attributes']['TEXCOORD_0']];assert uv['componentType']==5126
    v=doc['bufferViews'][uv['bufferView']];start=v.get('byteOffset',0)+uv.get('byteOffset',0);stride=v.get('byteStride',8)
    # glTF texture coordinates start at the TOP, unlike Blender's native UVs.
    coords=[tuple(x*.875 for x in struct.unpack_from('<ff',binary,start+j*stride)) for j in range(count)]
   else:coords=[((mi*32+16)/1024,944/1024)]*count
   vi=append_view(doc,binary,b''.join(struct.pack('<ff',*v) for v in coords),34962)
   doc['accessors'].append({'bufferView':vi,'componentType':5126,'count':count,'type':'VEC2'})
   p['attributes']['TEXCOORD_0']=len(doc['accessors'])-1;p['material']=0
 stream=io.BytesIO();atlas.save(stream,format='PNG');vi=append_view(doc,binary,stream.getvalue())
 doc['images']=[{'bufferView':vi,'mimeType':'image/png','name':name+'-atlas'}]
 doc['samplers']=[{'magFilter':9729,'minFilter':9987,'wrapS':33071,'wrapT':33071}];doc['textures']=[{'sampler':0,'source':0}]
 doc['materials']=[{'name':name+'-painted','pbrMetallicRoughness':{'baseColorTexture':{'index':0},'metallicFactor':0,'roughnessFactor':.65}}]
 # Preserve skeleton/action names, but allow unnamed rigid submeshes to batch.
 for n in doc['nodes']:
  if 'mesh' in n:n.pop('name',None)
 unpacked=o.derived/(name+'-atlas.glb');write_glb(unpacked,doc,binary)
 target=o.out/(name+'.glb');subprocess.run([str(o.gltfpack),'-i',str(unpacked),'-o',str(target),*flags],check=True)
 packed,_=read_glb(target)
 row={'file':target.name,'sha256':hashlib.sha256(target.read_bytes()).hexdigest(),'bytes':target.stat().st_size,'sourceSha256':hashlib.sha256(source.read_bytes()).hexdigest(),'triangles':sum(packed['accessors'][p['indices']]['count']//3 for m in packed['meshes'] for p in m['primitives']),'primitives':sum(len(m['primitives']) for m in packed['meshes']),'clips':[a['name'] for a in packed.get('animations',[])]}
 row['flags']=flags;row['texture']={'codec':o.texture_codec,'quality':o.texture_quality,'width':1024,'height':1024}
 report['assets'].append(row);print(row)
if prior:
 rows={r['file']:r for r in report['assets']}
 report['assets']=[rows.pop(r['file'],r) for r in prior['assets']]+list(rows.values())
 # Per-asset flags remain authoritative when only one member is repacked.
 report['flags']=prior.get('flags',flags)
(o.out/'manifest.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf8')
