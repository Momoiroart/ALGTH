"""Add Pong's looping in-place hop to the refined source. Run in an isolated Blender process.

Reads pong-b-refined/pong-authored.blend and writes a new milestone, pong-hop.
idle, wave and pop-point are kept as authored. The root never moves: body and
legs lift together, so the runtime carries Pong across the ground.
"""
import bpy, importlib.util, json, types
from pathlib import Path
from mathutils import Quaternion, Vector
HERE=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('safari',HERE/'author_first_look.py')
a=importlib.util.module_from_spec(spec);spec.loader.exec_module(a)
source=a.OUT.parent/'pong-b-refined'/'pong-authored.blend'
a.OUT=a.OUT.parent/'pong-hop';a.OUT.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(source))
scene=bpy.context.scene;bpy.context.window.scene=scene
rig=next(o for o in scene.objects if o.type=='ARMATURE')
parts=[o for o in scene.objects if o.type=='MESH']
m=types.SimpleNamespace(name='Pong',scene=scene,parts=parts,rig=rig)
assert {t.name for t in rig.animation_data.nla_tracks}=={'idle','wave','pop-point'}

# Scene 24fps, about 1 s loop: settle, crouch, push off, tuck at the top, land soft, settle.
# Each pose: bone -> (axis, angle) rotation and/or bone.lift metres straight up.
# Feet only turn in the air, so they never slide while touching the ground.
# The tail hangs from root, so it lifts with the body to stay attached.
crouch={'body':((1,0,0),.10),'body.lift':-.045,'tail.lift':-.045,
        'arm.L':((1,0,0),.45),'arm.R':((1,0,0),.45),'head':((1,0,0),-.06),'tail':((1,0,0),.10)}
push={'body':((1,0,0),-.04),'body.lift':.12,'tail.lift':.12,'leg.L':((1,0,0),.20),'leg.R':((1,0,0),.20),'leg.L.lift':.10,'leg.R.lift':.10,
      'arm.L':((1,0,0),-.55),'arm.R':((1,0,0),-.55),'head':((1,0,0),.03),'tail':((1,0,0),-.12)}
top={'body':((1,0,0),.02),'body.lift':.19,'tail.lift':.19,'leg.L':((1,0,0),.38),'leg.R':((1,0,0),.38),'leg.L.lift':.19,'leg.R.lift':.19,
     'arm.L':((1,0,0),-.35),'arm.R':((1,0,0),-.35),'tail':((1,0,0),-.20)}
land={'body':((1,0,0),.08),'body.lift':-.035,'tail.lift':-.035,
      'arm.L':((1,0,0),.25),'arm.R':((1,0,0),.25),'head':((1,0,0),-.05),'tail':((1,0,0),.14)}
keys=[(1,{}),(5,crouch),(9,push),(13,top),(17,{**push,'tail':((1,0,0),.05)}),(20,land),(25,{})]

action=bpy.data.actions.new('hop');action.use_fake_user=True;rig.animation_data.action=action
for frame,changes in keys:
    for bone in rig.pose.bones:
        bone.location=(0,0,0);bone.rotation_quaternion=(1,0,0,0)
        q=bone.bone.matrix_local.to_quaternion()
        if bone.name in changes:
            axis,angle=changes[bone.name]
            bone.rotation_quaternion=q.inverted()@Quaternion(axis,angle)@q
        if bone.name+'.lift' in changes:
            # Pose location is in the bone's rest axes; express a world-up lift there.
            bone.location=q.inverted()@Vector((0,0,changes[bone.name+'.lift']))
        bone.keyframe_insert('rotation_quaternion',frame=frame)
        bone.keyframe_insert('location',frame=frame)
for layer in action.layers:
    for strip in layer.strips:
        for bag in strip.channelbags:
            for curve in bag.fcurves:
                for key in curve.keyframe_points:
                    key.interpolation='BEZIER';key.handle_left_type='AUTO_CLAMPED';key.handle_right_type='AUTO_CLAMPED'
track=rig.animation_data.nla_tracks.new();track.name='hop'
strip=track.strips.new('hop',1,action);strip.action_slot=rig.animation_data.action_slot;track.mute=True
rig.animation_data.action=bpy.data.actions['idle'];scene.frame_set(1)
bpy.data.libraries.write(str(a.OUT/'pong-authored.blend'),{scene},fake_user=True,compress=True)
for frame in [1,5,13,20]:
    rig.animation_data.action=action;scene.frame_set(frame)
    a.inspection_angle(scene,305,12,(0,0,.8),5)
    scene.render.resolution_x=720;scene.render.resolution_y=900;scene.cycles.samples=20
    scene.render.filepath=str(a.OUT/(f'hop-{frame:03}-inspection.png'))
    bpy.ops.render.render(write_still=True)
rig.animation_data.action=bpy.data.actions['idle'];scene.frame_set(1)
clips=['idle','wave','pop-point','hop']
for low in [False,True]:
    report=a.export_model(m,low=low);report['clips']=clips
    (a.OUT/('pong'+('-low' if low else '')+'-manifest.json')).write_text(json.dumps(report,indent=2))
print(json.dumps({'source':str(source),'clips':clips,'hop_frames':keys[-1][0]}))
