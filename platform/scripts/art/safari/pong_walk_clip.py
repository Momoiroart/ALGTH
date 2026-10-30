"""Add Pong's looping in-place walk to the hop milestone. Run in an isolated Blender process.

Reads pong-hop/pong-authored.blend and writes a new milestone, pong-walk.
idle, wave, pop-point and hop are kept as they are. The root never moves: the
standing foot slides back at a constant speed, so a runtime carrying Pong
forward at WALK_SPEED keeps that foot planted on the ground.
"""
import bpy, importlib.util, json, math, types
from pathlib import Path
from mathutils import Quaternion, Vector
HERE=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('safari',HERE/'author_first_look.py')
a=importlib.util.module_from_spec(spec);spec.loader.exec_module(a)
source=a.OUT.parent/'pong-hop'/'pong-authored.blend'
a.OUT=a.OUT.parent/'pong-walk';a.OUT.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(source))
scene=bpy.context.scene;bpy.context.window.scene=scene
rig=next(o for o in scene.objects if o.type=='ARMATURE')
parts=[o for o in scene.objects if o.type=='MESH']
m=types.SimpleNamespace(name='Pong',scene=scene,parts=parts,rig=rig)
assert {t.name for t in rig.animation_data.nla_tracks}=={'idle','wave','pop-point','hop'}

# Delivery export runs at 24fps: one 24-frame loop is two steps in one second.
# Each foot stands for half the loop and swings for the other half. Pong faces -Y,
# so a standing foot travels +Y (backwards) at a constant 2*STRIDE per half loop.
FRAMES=24;STRIDE=.085;LIFT=.045
WALK_SPEED=2*STRIDE/(FRAMES/2/24)  # metres per second at native scale
def foot(t):
    """Foot offset (y, lift, toe pitch) at loop phase t in [0,1); it plants at the front at t=0."""
    if t<.5:return -STRIDE+2*STRIDE*t/.5,0,0
    u=(t-.5)/.5;arc=math.sin(math.pi*u)
    # Toes tip up during the swing; the lift keeps the heel above the ground.
    return STRIDE*math.cos(math.pi*u),LIFT*arc,-.2*arc
def pose(t):
    c=math.cos(2*math.pi*t);s=math.sin(2*math.pi*t);bob=-math.cos(4*math.pi*t)
    out={}
    for side,phase in [('L',t),('R',(t+.5)%1)]:
        y,lift,pitch=foot(phase)
        out['leg.'+side+'.move']=(0,y,lift);out['leg.'+side]=((1,0,0),pitch)
    # Body: low on each contact, high when passing; weight rolls over the standing
    # foot (L is -X) and the hips turn with the front foot.
    body=Quaternion((0,0,1),.04*c)@Quaternion((0,1,0),-.05*s)@Quaternion((1,0,0),.03)
    out['body']=body;out['body.move']=(0,0,.012*bob);out['tail.move']=(0,0,.012*bob)
    # Arms swing opposite the legs (+X turns an arm back); head and tail counter the roll.
    out['arm.L']=((1,0,0),.32*c);out['arm.R']=((1,0,0),-.32*c)
    out['head']=Quaternion((0,1,0),.035*s)@Quaternion((1,0,0),-.02*bob)
    out['tail']=Quaternion((0,0,1),.16*math.sin(2*math.pi*t-.6))
    return out

action=bpy.data.actions.new('walk');action.use_fake_user=True;rig.animation_data.action=action
for frame in range(1,FRAMES+2):
    changes=pose(((frame-1)/FRAMES)%1)
    for bone in rig.pose.bones:
        bone.location=(0,0,0);bone.rotation_quaternion=(1,0,0,0)
        q=bone.bone.matrix_local.to_quaternion()
        turn=changes.get(bone.name)
        if turn is not None:
            turn=turn if isinstance(turn,Quaternion) else Quaternion(*turn)
            bone.rotation_quaternion=q.inverted()@turn@q
        if bone.name+'.move' in changes:
            # Pose location is in the bone's rest axes; express the world offset there.
            bone.location=q.inverted()@Vector(changes[bone.name+'.move'])
        bone.keyframe_insert('rotation_quaternion',frame=frame)
        bone.keyframe_insert('location',frame=frame)
# A key on every frame: linear keeps the standing foot's speed exactly constant.
for layer in action.layers:
    for strip in layer.strips:
        for bag in strip.channelbags:
            for curve in bag.fcurves:
                for key in curve.keyframe_points:key.interpolation='LINEAR'
track=rig.animation_data.nla_tracks.new();track.name='walk'
strip=track.strips.new('walk',1,action);strip.action_slot=rig.animation_data.action_slot;track.mute=True
rig.animation_data.action=bpy.data.actions['idle'];scene.frame_set(1)
bpy.data.libraries.write(str(a.OUT/'pong-authored.blend'),{scene},fake_user=True,compress=True)
for frame in [1,7,13,19]:
    rig.animation_data.action=action;scene.frame_set(frame)
    a.inspection_angle(scene,305,12,(0,0,.8),5)
    scene.render.resolution_x=720;scene.render.resolution_y=900;scene.cycles.samples=20
    scene.render.filepath=str(a.OUT/(f'walk-{frame:03}-inspection.png'))
    bpy.ops.render.render(write_still=True)
rig.animation_data.action=bpy.data.actions['idle'];scene.frame_set(1)
clips=['idle','wave','pop-point','hop','walk']
walk={'frames':FRAMES+1,'fps':24,'loop_seconds':FRAMES/24,'steps_per_loop':2,'stride_m':round(2*STRIDE,4),
      'speed_m_per_s':round(WALK_SPEED,4),'speed_scratch_units_per_s_at_native_scale':round(WALK_SPEED*50,2)}
for low in [False,True]:
    report=a.export_model(m,low=low);report['clips']=clips;report['walk']=walk
    (a.OUT/('pong'+('-low' if low else '')+'-manifest.json')).write_text(json.dumps(report,indent=2))
print(json.dumps({'source':str(source),'clips':clips,'walk':walk}))
