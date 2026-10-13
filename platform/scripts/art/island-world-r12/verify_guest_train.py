"""Pin native station sources and exact packed camera evidence, without runtime claims."""
import argparse, hashlib, json
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--review',type=Path,required=True);a=p.parse_args()
folder=Path(__file__).resolve().parents[3]/'art/island-world-r12'
digest=lambda path:hashlib.sha256(path.read_bytes()).hexdigest()
names=['guest-train-authored.blend','guest-train-delivery.blend','guest-train-packed.glb','guest-train-manifest.json','guest-train-pack-report.json']
original=Path('D:/prototype1/review/2026-10-12_props-r11/authored/train/train-authored.blend')
architecture=folder/'posn-train-final-authored.blend'
provenance={
 'author':'Project-original compact station; native measured roof/building reuse, fitted shore/platform and closed gable panels',
 'originalGuest':{'path':str(original),'sha256':digest(original)},
 'repairedArchitecture':{'path':architecture.name,'sha256':digest(architecture)},
 'files':{n:{'sha256':digest(folder/n),'bytes':(folder/n).stat().st_size} for n in names},
 'sourceScene':'Guest Train R12 Authoring','deliveryScene':'Guest-Train-Delivery',
 'paidCalls':0,'textures':0,'reproduction':'platform/scripts/art/island-world-r12/GUEST_TRAIN.md',
 'limits':'Offline native/packed geometry and camera proof. Dynamic actors/train, runtime guest/lobby/device/auth/hosted checks remain separate.'}
(folder/'guest-train-provenance.json').write_text(json.dumps(provenance,indent=2)+'\n',encoding='utf-8')
views=['reference','side','opposite','top','arrival','arrival-phone','demo','demo-phone']
images={n:{'file':f'guest-train-packed-{n}.png','sha256':digest(a.review/f'guest-train-packed-{n}.png')} for n in views}
verification={'modelSha256':digest(folder/'guest-train-packed.glb'),'images':images,
 'expected':'Closed house gables, clean repaired roof panels, supported canopy, uninterrupted track and clear Tao foreground; existing guest camera framing retained.',
 'limits':provenance['limits'],'supersedes':['guest-train-first'],
 'inspection':'Eight exact packed views inspected. Phone arrival crops island sides under the existing camera; no actors, train, fog or UI are simulated.'}
(a.review/'verification.json').write_text(json.dumps(verification,indent=2)+'\n',encoding='utf-8')
print(json.dumps({'sha256':verification['modelSha256'],'images':len(images)}))
