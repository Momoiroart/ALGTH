"""Low-tier shared atlas library; transforms/merging remain scene-builder work.

No paid calls. Uses only the inspected normalized masters. All named objects
share one material, so the builder can bake placement transforms and merge them.
"""
import argparse,io,json,subprocess,sys
from pathlib import Path
from PIL import Image
sys.path.insert(0,str(Path(__file__).parent.parent/'journey'))
from runtime import read_glb
ap=argparse.ArgumentParser();ap.add_argument('--derived',type=Path,required=True);ap.add_argument('--platform',type=Path,required=True)
ap.add_argument('--blender',type=Path,required=True);ap.add_argument('--gltfpack',type=Path,required=True);o=ap.parse_args()
names=['station-building','canopy','detector','plants','signal'];atlas=Image.new('RGB',(1024,1024),'#e7e0cc')
for i,name in enumerate(names):
 d,b=read_glb(o.derived/(name+'-normalized.glb'));v=d['bufferViews'][d['images'][0]['bufferView']];start=v.get('byteOffset',0)
 im=Image.open(io.BytesIO(b[start:start+v['byteLength']])).convert('RGB').resize((304,304),Image.Resampling.LANCZOS)
 x=(i%3)*320+8;y=(i//3)*320+8
 # Replicate the texture edge into the eight-pixel gutter for mip filtering.
 tile=im.resize((320,320),Image.Resampling.NEAREST);tile.paste(im,(8,8));atlas.paste(tile,((i%3)*320,(i//3)*320))
atlas.save(o.derived/'low-static-atlas.png')
config={'names':names,'derived':str(o.derived.resolve()),'atlas':str((o.derived/'low-static-atlas.png').resolve())}
(o.derived/'static-atlas-config.json').write_text(json.dumps(config))
subprocess.run([str(o.blender),'-b','--factory-startup','-t','2','-P',str(Path(__file__).with_name('static_atlas_blender.py')),'--',str(o.derived/'static-atlas-config.json')],check=True)
for name,flags in [('low-static-library',['-tq','7','-si','0.4']),('static-library',['-tq','9'])]:
 subprocess.run([str(o.gltfpack),'-i',str(o.derived/'low-static-source.glb'),'-o',str(o.platform/'art/overnight'/(name+'.glb')),'-cc','-tw','-tl','1024','-tj','2','-kn',*flags],check=True)
