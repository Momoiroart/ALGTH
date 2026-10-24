"""Pin final native/delivery provenance and every exact-packed offline view."""
import argparse,hashlib,json
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--review',type=Path,required=True);a=p.parse_args()
platform=Path(__file__).resolve().parents[3];folder=platform/'art/island-world-r12'
digest=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
names=['posn-train-final-authored.blend','posn-train-delivery.blend','posn-train-packed.glb','posn-train-manifest.json','posn-train-pack-report.json']
source=Path('D:/prototype1/review/2026-10-12_props-r11/authored/station-library/station-library-authored.blend')
provenance={'author':'Project-original authored Lantern Station level; native Blender components and deliberate fixed composition','originalComponents':{'source':str(source),'sha256':digest(source)},'files':{name:{'sha256':digest(folder/name),'bytes':(folder/name).stat().st_size} for name in names},'reproduction':'platform/scripts/art/island-world-r12/POSN_TRAIN.md','paidCalls':0,'textures':0,'sourceScene':'POSN Train R12 Corrected Authoring','delivery':'Static environment and independent neutral cargo/lamp templates; no actors, answers or progression baked','limits':'Offline actual packed-art inspection only; runtime integration/device/auth/hosted checks are separate'}
(folder/'posn-train-provenance.json').write_text(json.dumps(provenance,indent=2)+'\n',encoding='utf-8')
views=['reference','side','opposite','top','lesson-360','lesson-744','lesson-600']
images={name:{'file':f'posn-train-{name}.png','sha256':digest(a.review/f'posn-train-{name}.png')} for name in views}
verification={'modelSha256':digest(folder/'posn-train-packed.glb'),'images':images,'camera':{'eye':[.4,3.038,4.736],'target':[.4,1.35,.2],'verticalFov':38},'expected':'Roof seams clean; fixed gate and Tao lane clear; rails supported beyond bank; full shoreline connected; lesson camera holds inspector without front scenery obstruction','limits':provenance['limits']}
(a.review/'verification.json').write_text(json.dumps(verification,indent=2)+'\n',encoding='utf-8')
print(json.dumps({'sha256':verification['modelSha256'],'verifiedImageCount':len(images),'sourceCount':len(names)}))
