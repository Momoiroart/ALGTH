"""Pin native route sources and exact-packed offline inspection evidence."""
import argparse, hashlib, json
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--review',type=Path,required=True);a=p.parse_args()
folder=Path(__file__).resolve().parents[3]/'art/island-world-r12'
digest=lambda path:hashlib.sha256(path.read_bytes()).hexdigest()
names=['route-authored.blend','route-delivery.blend','route-packed.glb','route-manifest.json','route-pack-report.json','route-camera-contract.json']
provenance={'author':'Original project-native Blender coast control cages, selected shoulder bevels and waterline buoy; deliberate ten-profile composition, no random scatter',
 'sourceScene':'Authored Route Coast','deliveryScene':'Route Delivery','paidCalls':0,'textures':0,
 'files':{n:{'sha256':digest(folder/n),'bytes':(folder/n).stat().st_size} for n in names},
 'reproduction':'platform/scripts/art/island-world-r12/ROUTE.md',
 'budget':'540 coast + 32 x 22 buoy + retained 3238 route FX = 4482, within unchanged 4500 reserve',
 'limits':'Offline packed-art checks; actual foreground composition, route lifecycle, browser/device/auth/hosted behavior are separate checks.'}
(folder/'route-provenance.json').write_text(json.dumps(provenance,indent=2)+'\n',encoding='utf-8')
views=['reference','side','opposite','top',*[f'stop-{i}' for i in range(6)],'phone-stop-1','phone-stop-4','travel-forward','travel-reverse','buoy']
images={v:{'file':f'route-{v}.png','sha256':digest(a.review/f'route-{v}.png')} for v in views}
verification={'modelSha256':digest(folder/'route-packed.glb'),'images':images,
 'expected':'Ten closed asymmetric ridges with softened selected corners; no cone peaks or bare posts. Buoy has broad teal body and honey crown. All coastline remains outside absX20 foreground band.',
 'inspection':'All fifteen pictures inspected. Broad shoulders replace pyramid silhouettes. Shore colors intentionally quiet. Buoy retains an angular low-poly crown; this is a distant marker, not a close hero prop.',
 'cameraLimits':'Six stop and two phone camera checks use the pinned route formula; two travel directions are composition diagnostics. No foreground islands/actors or runtime fog are rendered. Catalog water is review-only.',
 'limits':provenance['limits']}
(a.review/'verification.json').write_text(json.dumps(verification,indent=2)+'\n',encoding='utf-8')
print(json.dumps({'sha256':verification['modelSha256'],'verifiedImages':len(images)}))
