"""Inspect decoded shipped assets and every named action, without browser QA.

Named inspect_runtime to avoid shadowing Python's inspect module.
"""
import argparse,subprocess
from pathlib import Path
ap=argparse.ArgumentParser();ap.add_argument('--review',type=Path,required=True);ap.add_argument('--blender',type=Path,required=True);o=ap.parse_args()
here=Path(__file__).resolve().parent;platform=here.parents[2];assets=platform/'apps/web/src/features/auth/journey/assets/characters-r2'
(o.review/'decoded').mkdir(parents=True,exist_ok=True)
for name in ['wun','tumtum','mok','tao']:
 target=o.review/'decoded'/(name+'.glb')
 subprocess.run(['node',str(here/'decode_for_inspection.mjs'),str(assets/(name+'.glb')),str(target)],check=True)
 p=subprocess.run([str(o.blender),'-b','--factory-startup','-t','2','--python',str(here.parent/'journey/inspect_asset.py'),'--','--file',str(target),'--out',str(o.review/'inspect'/('runtime-'+name)),'--size','448',*(['--clips'] if name!='mok' else [])],stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
 (o.review/(name+'-runtime-inspection.log')).write_bytes(p.stdout)
 assert p.returncode==0 and b'ASSET_INSPECTION_COMPLETE' in p.stdout,name
 print('RUNTIME_INSPECTED',name,flush=True)
