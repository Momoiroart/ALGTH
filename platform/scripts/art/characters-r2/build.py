"""Rebuild local derivatives from pinned private downloads. No service calls."""
import argparse,subprocess,sys
from pathlib import Path
ap=argparse.ArgumentParser();ap.add_argument('--review',type=Path,required=True);ap.add_argument('--blender',type=Path,required=True);ap.add_argument('--gltfpack',type=Path,required=True);o=ap.parse_args()
here=Path(__file__).resolve().parent;platform=here.parents[2];derived=o.review/'derived';derived.mkdir(parents=True,exist_ok=True)
subprocess.run([sys.executable,str(here/'merge_clips.py'),'--raw',str(o.review/'raw'),'--out',str(derived/'tumtum-merged.glb')],check=True)
for name in ['wun','mok','tumtum','tao']:
 source=derived/'tumtum-merged.glb' if name=='tumtum' else o.review/'raw'/(('tao-rig' if name=='tao' else name)+'.glb')
 script=here/('simple.py' if name in ['wun','mok'] else 'humanoid.py')
 p=subprocess.run([str(o.blender),'-b','--factory-startup','-t','2','--python',str(script),'--','--name',name,'--raw',str(source),'--out',str(derived)],stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
 (o.review/(name+'-derive.log')).write_bytes(p.stdout)
 assert p.returncode==0 and b'CHARACTER_READY' in p.stdout,name
subprocess.run([sys.executable,str(here/'pack.py'),'--derived',str(derived),'--out',str(platform/'apps/web/src/features/auth/journey/assets/characters-r2'),'--gltfpack',str(o.gltfpack)],check=True)
