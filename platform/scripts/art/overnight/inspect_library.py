"""Extract named library parts for offline five-angle art inspection."""
import argparse,subprocess,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent.parent/'journey'))
from runtime import read_glb,write_glb
ap=argparse.ArgumentParser();ap.add_argument('--root',type=Path,required=True);ap.add_argument('--blender',type=Path,required=True);o=ap.parse_args()
here=Path(__file__).parent;platform=here.parents[2];base=o.root/'review/2026-10-12_overnight-art';derived=base/'derived'
source=platform/'art/overnight/low-static-library.glb';unpacked=derived/'low-static-unpacked.glb'
subprocess.run(['node',str(here.parent/'journey/unpack.mjs'),str(source),str(unpacked)],check=True)
for name in ['station-building','canopy','detector','plants','signal']:
 doc,binary=read_glb(unpacked);node=next(i for i,n in enumerate(doc['nodes']) if n.get('name')==name)
 doc['scenes']=[{'nodes':[node]}];doc['scene']=0;path=derived/('low-'+name+'.glb');write_glb(path,doc,binary)
 result=subprocess.run([str(o.blender),'-b','--factory-startup','-t','2','-P',str(here.parent/'journey/inspect_asset.py'),'--','--file',str(path),'--out',str(base/'inspect'/('low-'+name)),'--size','384'],capture_output=True,text=True)
 (base/('low-'+name+'-inspect.log')).write_text(result.stdout+result.stderr,encoding='utf-8')
 if result.returncode or 'ASSET_INSPECTION_COMPLETE' not in result.stdout:raise RuntimeError(name+' inspection incomplete')
 print('LOW_INSPECTED',name,flush=True)
