"""Reproducible offline turntables and Lite plates, not the Relief review deck."""
import argparse, bpy, json, runpy, sys
from pathlib import Path
ap=argparse.ArgumentParser();ap.add_argument('--assets',required=True);ap.add_argument('--out',required=True)
ap.add_argument('--characters-only',action='store_true')
ap.add_argument('--environment-only',action='store_true')
ap.add_argument('--back-only',action='store_true')
opt=ap.parse_args(sys.argv[sys.argv.index('--')+1:]);assets=Path(opt.assets);out=Path(opt.out)
script=Path(__file__).with_name('inspect_asset.py');reports={}
if opt.characters_only and (out/'catalog.json').exists():reports=json.loads((out/'catalog.json').read_text())
for folder in (['characters'] if opt.characters_only else ['environment'] if opt.environment_only else ['characters','environment']):
    for file in sorted((assets/folder).glob('*.glb')):
        if file.stem=='tumtum':continue # Existing Meshopt pack is verified separately.
        target=out/file.stem
        sys.argv=[str(script),'--','--file',str(file),'--out',str(target),'--size','384']
        if opt.back_only:sys.argv.append('--back-only')
        elif folder=='characters':sys.argv.append('--clips')
        runpy.run_path(str(script),run_name='__main__')
        reports[file.stem]=json.loads((target/'inspection.json').read_text())
(out/'catalog.json').write_text(json.dumps(reports,indent=2))
