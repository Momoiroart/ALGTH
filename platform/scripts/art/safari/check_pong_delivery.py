"""Offline checks and pose renders of the full/Low delivery, not browser QA.

Optional: -- --folder <milestone> (default pong-b-refined) and --checks-only.
"""
import bpy,sys,json,importlib.util
from pathlib import Path
HERE=Path(__file__).resolve().parent
argv=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
OUT=HERE.parents[2]/'art'/(argv[argv.index('--folder')+1] if '--folder' in argv else 'pong-b-refined')
CLIPS=json.loads((OUT/'pong-manifest.json').read_text())['clips']
# In-air clips: feet may rise but never slide, sink, or end off the ground.
AIRBORNE={'hop'}
spec=importlib.util.spec_from_file_location('safari',HERE/'author_first_look.py')
a=importlib.util.module_from_spec(spec);spec.loader.exec_module(a)
sys.path.insert(0,str(Path.home()/'.claude/skills/blender-asset-qa/scripts'))
import qa_check,review_shots
for tier in ['','-low']:
    bpy.ops.wm.open_mainfile(filepath=str(OUT/('pong'+tier+'-delivery.blend')))
    scene=bpy.context.scene
    meshes=[o for o in scene.objects if o.type=='MESH'];rig=next(o for o in scene.objects if o.type=='ARMATURE')
    qa=qa_check.run(objects=[o.name for o in meshes],profile='game')
    (OUT/('qa'+tier+'.json')).write_text(json.dumps(qa,indent=2))
    print(tier or 'full',qa['errors'])
    a.setup_inspection(scene,(0,0,.8),5,2.1);a.inspection_angle(scene,305,12,(0,0,.8),5)
    scene.render.resolution_x=360;scene.render.resolution_y=450;scene.cycles.samples=8
    for track in rig.animation_data.nla_tracks:track.mute=True
    checks=[]
    rest=[tuple(rig.data.bones[n].head_local) for n in ['leg.L','leg.R']]
    for clip in CLIPS:
        action=bpy.data.actions.get(clip)
        assert action,clip
        rig.animation_data.action=action
        duration=int(action.frame_range[1]);prior=None;max_delta=0;max_rise=0;min_rise=0
        for frame in range(1,duration+1):
            scene.frame_set(frame)
            feet=[tuple(rig.pose.bones[n].matrix.translation) for n in ['leg.L','leg.R']]
            axes=2 if clip in AIRBORNE else 3
            if prior:
                max_delta=max(max_delta,max(abs(a-b) for row,old in zip(feet,prior) for a,b in zip(row[:axes],old[:axes])))
            rise=[row[2]-base[2] for row,base in zip(feet,rest)]
            max_rise=max(max_rise,*rise);min_rise=min(min_rise,*rise)
            if clip in AIRBORNE and frame in (1,duration):assert max(abs(r) for r in rise)<.001,(clip,'not grounded',frame,rise)
            prior=feet
        assert max_delta<.001,(clip,'foot drift',max_delta)
        check={'clip':clip,'frames':duration,'maximum_frame_foot_displacement':max_delta}
        if clip in AIRBORNE:
            assert min_rise>-.001,(clip,'foot below rest',min_rise)
            check.update({'drift_axes':'x,y','maximum_foot_rise':round(max_rise,4),'grounded_at_loop_ends':True})
        checks.append(check)
        for frame in ([] if '--checks-only' in sys.argv else sorted({1,int(duration*.32),int(duration*.52),int(duration*.78),duration})):
            scene.frame_set(frame);scene.render.filepath=str(OUT/(f'{tier or "-full"}-{clip}-{frame:03}.png'))
            bpy.ops.render.render(write_still=True)
    (OUT/('motion-checks'+tier+'.json')).write_text(json.dumps(checks,indent=2))
    scene.frame_set(1)
    if '--checks-only' not in sys.argv:
        review_shots.run(objects=[o.name for o in meshes],out=str(OUT/('topology'+tier+'.png')),views=['front','right','back','top'],mode='wire',res=256)
