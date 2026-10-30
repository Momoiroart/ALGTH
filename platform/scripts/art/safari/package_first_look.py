"""Package only the checked first-look assets, leaving accepted Nana unchanged.

Also writes provenance.json: the source, licence and hashes behind every delivered GLB.
"""
import json,shutil,hashlib
from pathlib import Path
from pack_and_check import inspect,canonical_socket_names
ROOT=Path(__file__).resolve().parents[3]/'art'
OUT=ROOT/'safari-delivery';OUT.mkdir(exist_ok=True)
WATERHOLE='waterhole-cc0';PONG='pong-walk'
shutil.copyfile(ROOT/WATERHOLE/'CREDITS.md',OUT/'CREDITS.md')
reports=[]
for name,folder,clips in [('nana','safari-first-look',['idle','wave','write-log']),('pong',PONG,['idle','wave','pop-point','hop','walk']),('waterhole',WATERHOLE,[])]:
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
 # The walk is in place: move Pong forward (Pong's -Y, glTF +Z) at this speed, times Pong's scale and the clip's time scale.
 'pong_walk':json.loads((ROOT/PONG/'pong-manifest.json').read_text())['walk'],
 'limits':'Offline asset structure only. Actual app cel lighting, draw calls, memory, frame rate, animation blending and role flows require Relief. No runtime wiring or deployment.'}
(OUT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')

ORIGINAL={'origin':'original project artwork','author':'Algorithmics Thailand art pipeline (Blender scripts in platform/scripts/art/safari)','license':'project-owned'}
swap=json.loads((ROOT/WATERHOLE/'rock-swap.json').read_text())
AUTHORS={'namaqualand_boulder_03':['Jenelle van Heerden (modelling)','Dario Barresi (photography)'],
         'namaqualand_boulder_04':['Jenelle van Heerden'],
         'namaqualand_boulder_05':['Jenelle van Heerden (modelling)','Dario Barresi (photography)']}
boulders=[{'name':asset,'origin':'Poly Haven','page':f'https://polyhaven.com/a/{asset}',
           'license':'CC0 1.0','license_url':'https://polyhaven.com/license','authors':AUTHORS[asset],
           'downloaded':{'gltf':f'https://dl.polyhaven.org/file/ph-assets/Models/gltf/1k/{asset}/{asset}_1k.gltf',
                         'gltf_sha256':files['gltf_sha256'],
                         'bin':f'https://dl.polyhaven.org/file/ph-assets/Models/gltf/8k/{asset}/{asset}.bin',
                         'bin_sha256':files['bin_sha256'],'textures':'not downloaded'},
           'used_as':[r['object'] for r in swap['rocks'] if r['asset']==asset],
           'modified':'geometry only: welded, decimated, fitted to an earlier rock placement, painted with the project palette'}
          for asset,files in sorted(swap['downloads'].items())]
mud={'name':'brown_mud_dry','origin':'Poly Haven','page':'https://polyhaven.com/a/brown_mud_dry','license':'CC0 1.0',
     'license_url':'https://polyhaven.com/license','authors':['Rob Tuytel'],'modified':'mixed at 16% into the ochre soil colour, baked into the atlas'}
sources={'nana':[{'name':'Nana',**ORIGINAL,'milestone':'safari-first-look'}],
         'pong':[{'name':'Pong',**ORIGINAL,'milestone':PONG,'clips':['idle','wave','pop-point','hop','walk']}],
         'waterhole':[{'name':'Waterhole landform, water, vegetation and props',**ORIGINAL,'milestone':WATERHOLE},*boulders,mud]}
provenance={'policy':'CC0 first; provenance for every asset. No CC BY, paid or generated (Meshy) sources in this delivery.',
            'assets':[{'file':r['file'],'sha256':r['sha256'],'packed_from':r['source'],'sources':sources[r['file'].split('-')[0].split('.')[0]]} for r in reports],
            'superseded':{'Sketchfab Low Poly Stylized Rocks (CC BY 4.0, Erdem Dağdelen)':'removed from this delivery; still present only in ../waterhole-final and older study sources, which keep their credit'}}
(OUT/'provenance.json').write_text(json.dumps(provenance,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
print(json.dumps(manifest,indent=2))
