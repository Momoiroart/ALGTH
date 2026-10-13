"""Pin native harbor sources, source components and exact packed camera evidence."""
import argparse,hashlib,json
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--review',type=Path,required=True);a=p.parse_args()
folder=Path(__file__).resolve().parents[3]/'art/island-world-r12'
digest=lambda path:hashlib.sha256(path.read_bytes()).hexdigest()
names=['dock-authored.blend','dock-delivery.blend','dock-packed.glb','dock-manifest.json','dock-pack-report.json','dock-berth-check.json']
source=Path('D:/prototype1/review/2026-10-12_props-r3/authored-final/dock/dock-authored.blend')
provenance={'author':'Project-original harbor; native shoreline/landing refinement and deliberately composed original pier and leaf components',
 'originalDock':{'path':str(source),'sha256':digest(source)},'leafAndReviewRigSource':{'path':'meadow-authored.blend','sha256':digest(folder/'meadow-authored.blend')},
 'files':{n:{'sha256':digest(folder/n),'bytes':(folder/n).stat().st_size} for n in names},
 'sourceScene':'Harbor Dock R12 Authoring','deliveryScene':'Dock-Delivery','paidCalls':0,'textures':0,
 'reproduction':'platform/scripts/art/island-world-r12/DOCK.md','limits':'Offline art and geometry proof; runtime guest/lobby/device/auth/hosted checks are separate.'}
(folder/'dock-provenance.json').write_text(json.dumps(provenance,indent=2)+'\n',encoding='utf-8')
views=['reference','side','opposite','top','guest','guest-phone','lobby','lobby-phone']
images={n:{'file':f'dock-packed-{n}.png','sha256':digest(a.review/f'dock-packed-{n}.png')} for n in views}
verification={'modelSha256':digest(folder/'dock-packed.glb'),'images':images,
 'expected':'Lifebuoy attaches to a timber support; tapered steps and left lantern clear the lobby friend; eastern inlet clears the real boat; continuous path, rounded foliage and pier are legible in retained camera framing.',
 'limits':provenance['limits'],'supersedes':['dock-first','dock-qualified'],'inspection':'Eight exact packed views inspected; close guest phone deliberately crops the island sides as the existing camera does. No foreground actor/boat or runtime fog simulated.'}
(a.review/'verification.json').write_text(json.dumps(verification,indent=2)+'\n',encoding='utf-8')
print(json.dumps({'sha256':verification['modelSha256'],'images':len(images)}))
