"""Hash the exact original inputs, private concept chain and web derivatives."""
import argparse,hashlib,json
from pathlib import Path
ap=argparse.ArgumentParser();ap.add_argument('--root',type=Path,required=True);o=ap.parse_args()
platform=Path(__file__).resolve().parents[3];base=o.root/'review/2026-10-12_overnight-art';station=o.root/'review/2026-10-11_train-game/meshy'
def record(p):
 return {'file':p.relative_to(o.root).as_posix(),'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'bytes':p.stat().st_size} if p.exists() else {'file':p.relative_to(o.root).as_posix(),'status':'not downloaded'}
specs=[
 ('canopy','01a12c30-089f-7136-8a68-7588498a3450','01a12c34-bcc5-722e-acd3-aca3aff31272'),
 ('engine','01a12c36-4ed7-77f7-90bc-357cb4b23c01','01a12c39-d9f0-7668-bdf0-205399b20392'),
 ('cart','01a12c36-5bb6-7018-9137-d050dd19ea0c','01a12c39-f05d-7535-b338-e24f0d489d32'),
 ('detector','01a12c3a-7fc1-7395-82e0-6d141921ffde','01a12c3c-f0b5-744e-bea0-eba1e820a9a5'),
 ('plants','01a12c3a-8c45-73f4-a02a-9c3817e11a93','01a12c3d-0552-70a4-94fe-6b023dcb5665'),
 ('signal','01a12c3a-9893-72cc-a5fe-4428411be64a','01a12c3d-1b36-7418-bd4d-473aba4afc3f'),
 ('player','01a12c3a-a7d3-71c2-98a7-039a4ca17310','01a12c3d-2d2a-75c4-9934-61ef96cea9ac')]
rows=[]
for name,concept,model in specs:
 refs=[station/'station-concept.png']
 if name in ['engine','cart']:refs.insert(0,base/'references'/('carriage.png' if name=='cart' else 'engine.png'))
 if name=='player':refs=[base/'references/human-master.png']
 rows.append({'name':name,'privateApiOnly':True,'communityPublication':False,'originalReferences':[record(p) for p in refs],
  'concept':{'task':concept,'model':'nano-banana-pro','credits':9,**record(base/'concepts'/(name+'.png'))},
  'model':{'task':model,'model':'meshy-7.1','credits':30,**record(base/'raw'/(name+'.glb'))}})
report={'approval':'Owner directly: Approve private art uploads, up to 300 credits; TEAM_CHAT2026-10-12 01:17',
 'additionalCap':300,'quotedConceptAndModelCredits':273,'remainingBeforeAnyRig':27,
 'sharedBalanceBeforeAdditional':580,'sharedExpectedAfterSuccessfulPairs':307,
 'assets':rows,'stationReused':{'conceptTask':'01a12c1b-1ffc-76cb-a261-c06be9d0bc58','modelTask':'01a12c1c-29b4-74a5-a855-d96abf92f785','creditsByClaude':39,'concept':record(station/'station-concept.png'),'raw':record(station/'station-building-raw.glb')},
 'mok':{'privateTask':'01a12c20-c010-72e1-a30d-14b40a25d6db','creditsOutsideAdditionalCap':30,'raw':record(base/'raw/mok.glb'),'decision':'Rejected thin extrusion. Runtime is original local cloud sculpture from FriendArt, not this Meshy result. No paid retry.','reference':record(platform/'apps/web/src/features/auth/journey/assets/runtime/mok.png'),'sculpt':record(base/'derived/mok-sculpt.glb')},
 'playerAnimation':{'rigTask':'01a12c41-2914-76a9-a111-ef4a77266f30','rigCredits':5,'includedFree':['walk','run'],'idleTask':'01a12c42-f96b-7291-a5e7-a25c050c1889','idleAction':0,'idleCredits':3,'waveTask':'01a12c43-0381-734d-8a0a-c8a94c89acc3','waveAction':28,'waveCredits':3,'privateApiOnly':True,'catalog':'https://docs.meshy.ai/en/api/animation-library','rawFiles':[record(base/'raw'/('player-'+name+'.glb')) for name in ['rig','walk','run','idle','wave']],'derivative':record(base/'derived/player-animated-source.glb'),'changes':'Merge only matching named bones/rest transforms; remove horizontal Hips root motion; gltfpack0.25 30fps,24bones,7786tri,one atlas.'},
 'finalCredits':{'additionalApproved':300,'additionalSpent':284,'additionalUnspent':16,'mokSeparatelySpent':30,'claudeStationSeparatelySpent':39,'sharedOpening':649,'sharedFinalVerified':296},
 'tooling':{'blender':'5.2.2 LTS','packing':'pack.json','renderScript':'scripts/art/journey/inspect_asset.py','inspection':'Offline five-angle and animation-pose renders only; not browser, accessibility, device or integration approval.'}}
(platform/'art/overnight/provenance.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
print('PROVENANCE_WRITTEN',len(rows))
