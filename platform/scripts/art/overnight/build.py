"""Offline-only art build. Paid task creation is deliberately not automated.

Raw masters and inspection renders live in the ignored dated review folder.
Pass --inspect to render five angles, then inspect them before accepting art.
"""
import argparse,subprocess,sys
from pathlib import Path
ap=argparse.ArgumentParser();ap.add_argument('--root',type=Path,required=True)
ap.add_argument('--blender',type=Path,required=True);ap.add_argument('--gltfpack',type=Path,required=True)
ap.add_argument('--asset',action='append',required=True);ap.add_argument('--inspect',action='store_true');o=ap.parse_args()
here=Path(__file__).parent;platform=here.parents[2];review=o.root/'review/2026-10-12_overnight-art'
widths={'station-building':5.2,'canopy':7.2,'engine':2.2,'cart':2.2,'detector':4.8,'plants':3.0,'signal':1.2,'player':1.6}
for name in o.asset:
 source=(o.root/'review/2026-10-11_train-game/meshy/station-building-raw.glb') if name=='station-building' else review/'raw'/(name+'.glb')
 cmd=[str(o.blender),'-b','--factory-startup','-t','2','-P',str(here/'derive.py'),'--','--input',str(source),'--out',str(review/'derived'),'--name',name,'--width',str(widths[name])]
 if name=='station-building':cmd.append('--wordless-board')
 log=subprocess.run(cmd,capture_output=True,text=True);(review/(name+'-build.log')).write_text(log.stdout+log.stderr,encoding='utf-8')
 if log.returncode or 'DERIVATIVE_READY' not in log.stdout:raise RuntimeError(name+' derivative failed; see log')
 if o.inspect:
  cmd=[str(o.blender),'-b','--factory-startup','-t','2','-P',str(here.parent/'journey/inspect_asset.py'),'--','--file',str(review/'derived'/(name+'-normalized.glb')),'--out',str(review/'inspect'/name),'--size','384']
  log=subprocess.run(cmd,capture_output=True,text=True);(review/(name+'-inspect.log')).write_text(log.stdout+log.stderr,encoding='utf-8')
  if log.returncode or 'ASSET_INSPECTION_COMPLETE' not in log.stdout:raise RuntimeError(name+' inspection failed; see log')
 print('DERIVED',name,flush=True)
subprocess.run([sys.executable,str(here/'pack.py'),'--derived',str(review/'derived'),'--platform',str(platform),'--gltfpack',str(o.gltfpack)],check=True)
