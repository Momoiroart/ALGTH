"""Package only the checked first-look assets, leaving accepted Nana unchanged."""
import json,shutil,hashlib
from pathlib import Path
from pack_and_check import inspect,canonical_socket_names
ROOT=Path(__file__).resolve().parents[3]/'art'
OUT=ROOT/'safari-delivery';OUT.mkdir(exist_ok=True)
shutil.copyfile(ROOT/'waterhole-final/CREDITS.md',OUT/'CREDITS.md')
reports=[]
for name,folder,clips in [('nana','safari-first-look',['idle','wave','write-log']),('pong','pong-b-refined',['idle','wave','pop-point']),('waterhole','waterhole-final',[])]:
    for low in [False,True]:
        source=ROOT/folder/(name+('-low' if low else '-packed')+'.glb')
        if name=='waterhole':canonical_socket_names(source)
        target=OUT/(name+('-low' if low else '')+'.glb');shutil.copyfile(source,target)
        report=inspect(target,clips);report['source']=str(source.relative_to(ROOT));reports.append(report)
by_name={r['file']:r for r in reports}
low=by_name['waterhole-low.glb']['triangles']+2*(by_name['nana-low.glb']['triangles']+by_name['pong-low.glb']['triangles'])
assert low<60000,low
manifest={'assets':reports,'low_stage_with_two_character_outline_passes':low,'estimated_mesh_draws':5,
 'remaining_triangle_budget_for_rover_herd_fx':60000-low,
 'limits':'Offline asset structure only. Actual app cel lighting, draw calls, memory, frame rate, animation blending and role flows require Relief. No runtime wiring or deployment.'}
(OUT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
print(json.dumps(manifest,indent=2))
