"""Record private task lineage without signed URLs or credentials."""
import argparse,hashlib,json,os
from pathlib import Path
ap=argparse.ArgumentParser();ap.add_argument('--review',type=Path,required=True);ap.add_argument('--mok-derived',type=Path);ap.add_argument('--wun-derived',type=Path);ap.add_argument('--tumtum-derived',type=Path);o=ap.parse_args()
platform=Path(__file__).resolve().parents[3];assets=platform/'apps/web/src/features/auth/journey/assets/characters-r2'
def record(p):return {'file':Path(os.path.relpath(p,o.review)).as_posix(),'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'bytes':p.stat().st_size}
tasks=json.loads((o.review/'tasks.json').read_text());rows=[]
for row in tasks['tasks']:
 name=row['name'];rows.append({'name':name,'prompt':row['prompt'],'references':[record(o.review/'references'/r) for r in row['refs']],
 'concept':{'task':row['concept'],'credits':9,'model':'nano-banana-pro',**record(o.review/'concepts'/(name+'.png'))},
 'model':{'task':row['model'],'credits':30,'model':'meshy-7.1',**record(o.review/'raw'/(name+'.glb'))},'derivative':record((getattr(o,name+'_derived',None) or o.review/'derived')/(name+'-source.glb'))})
rigs=[{'name':n,'task':t,'credits':5,'includedFree':['walk','run'],**record(o.review/'raw'/(n+'-rig.glb'))} for n,t in [('tumtum','01a12d18-efda-749d-afae-5a6c2500aad4'),('tao','01a12d19-06bf-7051-8ec7-8a3678d8489c')]]
clips=[{'name':n,'task':t,'actionId':a,'credits':3,**record(o.review/'raw'/('tumtum-'+n+'.glb'))} for n,t,a in [('idle','01a12d19-fd11-740a-8ee7-517e322c403a',415),('plant','01a12d1a-0807-73a5-9c8d-4a0642055098',274),('fits','01a12d1a-1058-759d-b866-01959fd6d618',44),('wave','01a12d1a-1887-77fc-ab4b-92b7aca33a22',28)]]
report={'approval':'Owner directly: Approve private uploads and up to 180 additional credits; relayed TEAM_CHAT 2026-10-12 05:26','privateApiOnly':True,'communityPublication':False,
 'credits':{'cap':180,'concepts':36,'models':120,'rigs':10,'clips':12,'spent':178,'unspent':2,'sharedOpening':296,'sharedFinalVerified':83,'otherSharedMovementUnattributed':35,'previous300AllowanceUnspentSeparate':16},
 'sourceBase':'e1b8506779f94221c8dc31f6588f4462b88d7fec','reviewFolder':'review/2026-10-12_character-quality-r2','assets':rows,'rigs':rigs,'tumtumClips':clips,
 'localChanges':{'wun':'New full-volume sculpt bound to existing body/sprout rig; original separate basket and idle/count/hop/wave retained. Lower front below 0.66 m follows the undamaged back curvature mirrored about Y = 0.05, eliminating the shelf left by the former cylindrical warp. Original face, sprout, back, UVs and paint preserved. Local 12 October contour correction; no service call or new spend.',
 'tumtum':'New rig; separate rigid hand trowel; local look and walk actions. Merge matching rest transforms, remove horizontal root motion, close final15% loops. Plant trunk/head flexion limited35% because original human crouch pushes oversized head below ground. Walk locally authored for movement between real soil beds; no paid task.',
 'tao':'New rig with separate lantern/timetable. Locally authored idle/load/timetable/wave. Included walk/run not used or charged again.',
 'mok':'New full-volume cloud; runtime group float only, no paid humanoid rig. Original cloud volume and painted atlas retained. Local smooth brow warp raises inner tips for worried expression; imported normals recomputed. No new service task or spend.',
 'all':'Smooth shading; one painted1024 atlas including props; meshopt/KTX2,30fps,one primitive each; old models and manifests preserved.'},
 'tools':{'blender':'5.2.2 LTS','packing':'manifest.json','inspection':'Decode actual shipped Meshopt and KTX2 with application decoders, offline Blender five angles and clip poses. Not browser/application QA.'}}
(assets/'provenance.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf8')
print('CHARACTER_PROVENANCE',len(rows),'178/180')
