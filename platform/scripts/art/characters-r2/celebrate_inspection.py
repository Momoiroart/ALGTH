"""Offline multi-angle asset inspection; no browser or application QA.

Named inspect_asset so it cannot shadow Python's stdlib inspect module.
"""
import argparse, bpy, json, math, sys
from pathlib import Path
from mathutils import Vector

ap=argparse.ArgumentParser(); ap.add_argument('--file',required=True); ap.add_argument('--out',required=True)
ap.add_argument('--size',type=int,default=384)
ap.add_argument('--clips',action='store_true')
ap.add_argument('--clip',action='append',default=[],help='Render only these action names when --clips is set.')
ap.add_argument('--back-only',action='store_true',help='Refresh the rear angle without re-rendering existing clip evidence.')
opt=ap.parse_args(sys.argv[sys.argv.index('--')+1:]); out=Path(opt.out);out.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for action in list(bpy.data.actions):bpy.data.actions.remove(action)
bpy.ops.import_scene.gltf(filepath=opt.file)
bone_shapes={b.custom_shape for o in bpy.context.scene.objects if o.type=='ARMATURE' for b in o.pose.bones if b.custom_shape}
parts=[o for o in bpy.context.scene.objects if o.type=='MESH' and o.visible_get() and not o.hide_render and o not in bone_shapes]
points=[o.matrix_world@Vector(c) for o in parts for c in o.bound_box]
lo=Vector(tuple(min(p[i] for p in points) for i in range(3)))
hi=Vector(tuple(max(p[i] for p in points) for i in range(3)));center=(lo+hi)/2
size=max(hi-lo)
report={'bounds':[list(lo),list(hi)],'size':list(hi-lo),'triangles':sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in parts),
        'objects':[{'name':o.name,'vertices':len(o.data.vertices)} for o in parts],
        'actions':[a.name for a in bpy.data.actions]}
(out/'inspection.json').write_text(json.dumps(report,indent=2))
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=8;scene.cycles.use_denoising=True
scene.render.resolution_x=opt.size;scene.render.resolution_y=opt.size;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.film_transparent=True
scene.view_settings.view_transform='Standard';scene.view_settings.look='None'
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.8,.85,.9,1)
scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.6
dusk=Path(opt.file).parent.name=='environment'
if dusk:
    scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.24,.34,.55,1)
    scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.35
for name,xyz,power in [('key',(-3,-4,6),300),('fill',(3,-4,2),130),('rim',(0,3,5),180)]:
    bpy.ops.object.light_add(type='AREA', location=center+Vector(xyz)*size)
    o=bpy.context.object;o.name=name;o.data.energy=power*size*size;o.data.size=4*size
    if dusk:o.data.color=(1,.72,.45) if name=='key' else (.55,.7,1)
    o.rotation_euler=(center-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add();cam=bpy.context.object;scene.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=size*1.6
angles=[('front',-90,8),('reference',-45,55),('side',0,12),('back',90,15),('top',-90,88)]
for name,az,el in ([angles[3]] if opt.back_only else angles):
    a,e=math.radians(az),math.radians(el);cam.location=center+Vector((math.cos(e)*math.cos(a),math.cos(e)*math.sin(a),math.sin(e)))*size*4
    cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath=str(out/(name+'.png'));bpy.ops.render.render(write_still=True)
if dusk and not opt.back_only:
    a,e=math.radians(-55),math.radians(38)
    cam.location=center+Vector((math.cos(e)*math.cos(a),math.cos(e)*math.sin(a),math.sin(e)))*size*4
    cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.ortho_scale=size*1.35
    scene.render.resolution_x=768;scene.render.resolution_y=640
    scene.render.filepath=str(out/'scene.png');bpy.ops.render.render(write_still=True)
if opt.clips:
    # Offline pose/deformation sheet, not a browser check or task correctness test.
    pose_center=center+Vector((0,0,size*.15))
    cam.location=pose_center+Vector((.25,-1,.25)).normalized()*size*4
    cam.rotation_euler=(pose_center-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.ortho_scale=size*1.95
    owners=list(scene.objects)+[o.data.shape_keys for o in parts if o.data.shape_keys]
    tracks={}
    for owner in owners:
        if not owner.animation_data:continue
        owner.animation_data.action=None
        for track in owner.animation_data.nla_tracks:
            track.mute=True
            for strip in track.strips:tracks.setdefault(track.name,[]).append((owner,strip.action,strip.action_slot))
    for name,bindings in tracks.items():
        if opt.clip and name not in opt.clip:continue
        for owner in owners:
            if owner.animation_data:owner.animation_data.action=None
        for owner,action,slot in bindings:
            owner.animation_data.action=action
            if slot:owner.animation_data.action_slot=slot
        start=min(action.frame_range[0] for _,action,_ in bindings)
        end=max(action.frame_range[1] for _,action,_ in bindings)
        key=.375 if name in ['count','wave'] else .25 if name=='idle' else .5
        for view,offset in [('front',(0,-1,.15)),('side',(1,0,.15)),('three-quarter',(.55,-1,.2))]:
            cam.location=pose_center+Vector(offset).normalized()*size*4
            cam.rotation_euler=(pose_center-cam.location).to_track_quat('-Z','Y').to_euler()
            for seconds in [0,.04,.08,.16,.24,.45,.65,.79,.9]:
                frame=start+(end-start)*min(1,seconds/.9)
                scene.frame_set(int(frame),subframe=frame-int(frame))
                scene.render.filepath=str(out/(name+'-'+view+'-'+str(seconds)+'.png'));bpy.ops.render.render(write_still=True)
        if name=='hop' and Path(opt.file).stem=='wun':
            for label,t in [('rest',0),('take-off',.125),('rising',.25),('apex',.5),('falling',.75),('landing',.875),('settled',1)]:
                scene.frame_set(round(start+(end-start)*t))
                scene.render.filepath=str(out/('hop-phase-'+label+'.png'));bpy.ops.render.render(write_still=True)
print('ASSET_INSPECTION_COMPLETE',json.dumps(report))
