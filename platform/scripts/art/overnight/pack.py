"""Reproducible web packaging. Run only on derived GLBs, never raw masters.

Requires the existing pinned gltfpack0.25, Pillow and offline art inputs. No API.
"""
import argparse,hashlib,json,subprocess,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent.parent/'journey'))
from runtime import read_glb,write_glb,swatch_atlas
ap=argparse.ArgumentParser();ap.add_argument('--derived',type=Path,required=True);ap.add_argument('--platform',type=Path,required=True);ap.add_argument('--gltfpack',type=Path,required=True);o=ap.parse_args()
target=o.platform/'art/overnight';target.mkdir(parents=True,exist_ok=True)
runtime=o.platform/'apps/web/src/features/auth/journey/assets/runtime'
def hash(p):return hashlib.sha256(p.read_bytes()).hexdigest()
report={'tool':'gltfpack0.25','toolSha256':hash(o.gltfpack),'assets':[]}
specs=[('mok',2.6,8000,60,.35),('station-building',5.2,12000,600,.35),('canopy',7.2,8000,600,.3),('engine',2.2,8000,600,.25),('cart',2.2,6000,450,.25),('detector',4.8,6000,450,.06),('plants',3.0,8000,600,.2),('signal',1.2,6000,450,.08),('player',1.6,8000,600,.2),('player-animated',1.6,8000,600,.2)]
for name,width,triangles,kib,depth in specs:
 source=o.derived/('mok-sculpt.glb' if name=='mok' else 'player-animated-source.glb' if name=='player-animated' else name+'-normalized.glb')
 if not source.exists():continue
 dest=runtime/'mok.glb' if name=='mok' else target/(name+'.glb')
 flags=['-cc','-tc' if name=='mok' else '-tw','-tl','512' if name=='mok' else '1024','-tq','10' if name=='mok' else '9','-tj','2']
 if name=='player-animated':flags+=['-si','0.94','-af','30']
 doc,binary=read_glb(source);swatch_atlas(doc,binary)
 intermediate=o.derived/(name+'-atlas.glb');write_glb(intermediate,doc,binary)
 subprocess.run([str(o.gltfpack),'-i',str(intermediate),'-o',str(dest),*flags],check=True)
 packed,_=read_glb(dest)
 report['assets'].append({'name':name,'source':source.name,'sourceSha256':hash(source),'path':dest.relative_to(o.platform).as_posix(),'sha256':hash(dest),'bytes':dest.stat().st_size,'triangles':sum(packed['accessors'][p['indices']]['count']//3 for m in packed['meshes'] for p in m['primitives']),'primitives':sum(len(m['primitives']) for m in packed['meshes']),'extensionsRequired':packed.get('extensionsRequired',[]),'width':width,'maxTriangles':triangles,'maxKiB':kib,'minDepthRatio':depth,'flags':flags})
report['libraries']=[]
for name,triangles,kib in [('low-static-library',25000,600),('static-library',40000,900)]:
 p=target/(name+'.glb')
 if p.exists():
  d,_=read_glb(p)
  report['libraries'].append({'name':name,'path':p.relative_to(o.platform).as_posix(),'sha256':hash(p),'bytes':p.stat().st_size,'triangles':sum(d['accessors'][v['indices']]['count']//3 for m in d['meshes'] for v in m['primitives']),'maxTriangles':triangles,'maxKiB':kib,'source':'low-static-source.glb','sourceSha256':hash(o.derived/'low-static-source.glb'),'parts':['station-building','canopy','detector','plants','signal'],'materials':len(d['materials']),'texturePixels':1024,'placement':'library only; bake final scene transforms and merge static geometry to get one draw call'})
(target/'pack.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8',newline='\n')
print(json.dumps(report,indent=2))
