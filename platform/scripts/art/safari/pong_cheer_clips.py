"""Add Pong's right-answer `cheer` and wrong-answer `look-again` one-shots to the walk milestone.

Run inside Blender with a UI (the Blender MCP session, or `blender --python this_file`): the inspection
renders aim the viewport too. Reads pong-walk/pong-authored.blend and writes a new milestone, pong-cheer.
idle, wave, pop-point, hop and walk are kept as they are. Both new clips start and end on the rest pose,
so the runtime can cross-fade from idle into them and back (cast3d.ts).

- cheer (P2-b "right"): a small crouch, a jump with both fists up, a soft landing, two fist pumps, then
  the arms come down. The root never moves: body, tail and legs lift together, as in the hop.
- look-again (P2-b "wrong"): calm, no shake. Pong leans in with a paw at his chin and looks at the
  trail, then turns to the child with one small nod ("try again"). The feet stay planted.
"""
import bpy, importlib.util, json, types
from pathlib import Path
from mathutils import Quaternion as Q, Vector
HERE=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('safari',HERE/'author_first_look.py')
a=importlib.util.module_from_spec(spec);spec.loader.exec_module(a)
source=a.OUT.parent/'pong-walk'/'pong-authored.blend'
a.OUT=a.OUT.parent/'pong-cheer';a.OUT.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(source))
# Called from an add-on timer (Blender MCP), the context has no window after the file opens; use the first one.
win=bpy.context.window or bpy.context.window_manager.windows[0]
scene=bpy.data.scenes['Pong B Refined'] if 'Pong B Refined' in bpy.data.scenes else win.scene;win.scene=scene
rig=next(o for o in scene.objects if o.type=='ARMATURE')
parts=[o for o in scene.objects if o.type=='MESH']
m=types.SimpleNamespace(name='Pong',scene=scene,parts=parts,rig=rig)
assert {t.name for t in rig.animation_data.nla_tracks}=={'idle','wave','pop-point','hop','walk'}

# Rotations are about armature axes (Pong faces -Y; +X turns an arm or the body forward and down).
# Arms are pre-bent at the elbow, so "fists up" lifts the upper arm forward and out (elbows wide).
def arms(lift,out,twist=0.):
    return {'arm.L':Q((0,0,1),-twist)@Q((0,1,0),-out)@Q((1,0,0),lift),'arm.R':Q((0,0,1),twist)@Q((0,1,0),out)@Q((1,0,0),lift)}
def up(m):
    """Body, tail and both legs lift together by m metres (the root stays put, as in the hop)."""
    return {'body.move':(0,0,m),'tail.move':(0,0,m),'leg.L.move':(0,0,max(m,0)),'leg.R.move':(0,0,max(m,0))}

# 24 fps delivery. cheer: 37 frames (1.5 s).
CHEER=[
    (1,{}),
    (5,{**arms(.30,.10),'body':Q((1,0,0),.10),'body.move':(0,0,-.04),'tail.move':(0,0,-.04),'head':Q((1,0,0),-.05),'tail':Q((1,0,0),.10)}),
    (9,{**arms(-1.4,.60,.40),**up(.12),'body':Q((1,0,0),-.04),'head':Q((1,0,0),-.12),'leg.L':Q((1,0,0),.20),'leg.R':Q((1,0,0),.20),'tail':Q((1,0,0),-.15)}),
    (12,{**arms(-2.1,.85,.60),**up(.17),'body':Q((1,0,0),-.06),'head':Q((1,0,0),-.18),'leg.L':Q((1,0,0),.30),'leg.R':Q((1,0,0),.30),'tail':Q((1,0,0),-.30)}),
    (16,{**arms(-2.1,.85,.60),**up(.07),'body':Q((1,0,0),-.02),'head':Q((1,0,0),-.15),'leg.L':Q((1,0,0),.12),'leg.R':Q((1,0,0),.12),'tail':Q((1,0,0),-.10)}),
    (19,{**arms(-1.9,.85,.60),'body':Q((1,0,0),.07),'body.move':(0,0,-.035),'tail.move':(0,0,-.035),'head':Q((1,0,0),-.08),'tail':Q((1,0,0),.12)}),
    (23,{**arms(-2.25,.90,.60),'body':Q((1,0,0),-.03),'body.move':(0,0,.015),'tail.move':(0,0,.015),'head':Q((1,0,0),-.16),'tail':Q((1,0,0),-.15)}),
    (27,{**arms(-1.75,.80,.55),'body':Q((1,0,0),.02),'head':Q((1,0,0),-.10),'tail':Q((1,0,0),.05)}),
    (31,{**arms(-2.15,.90,.60),'body':Q((1,0,0),-.02),'body.move':(0,0,.01),'tail.move':(0,0,.01),'head':Q((1,0,0),-.14),'tail':Q((1,0,0),-.12)}),
    (37,{}),
]
# look-again: 49 frames (2 s). Every change takes a third of a second or more: no shake.
THINK={'arm.R':Q((0,0,1),.5)@Q((0,1,0),-.5)@Q((1,0,0),-1.8),'arm.L':Q((0,1,0),.35)@Q((1,0,0),-.55)}
LOOK=[
    (1,{}),
    (10,{**THINK,'body':Q((0,1,0),.03)@Q((1,0,0),.12),'head':Q((0,1,0),.22)@Q((1,0,0),.12),'tail':Q((0,0,1),.10)}),
    (19,{**THINK,'body':Q((0,1,0),.04)@Q((1,0,0),.14),'head':Q((0,1,0),.26)@Q((1,0,0),.16),'tail':Q((0,0,1),.14)}),
    (27,{**THINK,'body':Q((0,1,0),.03)@Q((1,0,0),.13),'head':Q((0,1,0),.16)@Q((1,0,0),.18),'tail':Q((0,0,1),.08)}),
    (35,{**arms(-.9,.20),'body':Q((1,0,0),.03),'head':Q((0,1,0),-.10)@Q((1,0,0),.14),'tail':Q((0,0,1),-.04)}),
    (41,{**arms(-.9,.20),'body':Q((1,0,0),.02),'head':Q((0,1,0),-.10)@Q((1,0,0),.02),'tail':Q((0,0,1),-.06)}),
    (49,{}),
]

def author(name,keys):
    action=bpy.data.actions.new(name);action.use_fake_user=True;rig.animation_data.action=action
    for frame,changes in keys:
        for bone in rig.pose.bones:
            bone.location=(0,0,0);bone.rotation_quaternion=(1,0,0,0)
            q=bone.bone.matrix_local.to_quaternion()
            turn=changes.get(bone.name)
            if turn is not None:bone.rotation_quaternion=q.inverted()@turn@q
            if bone.name+'.move' in changes:
                # Pose location is in the bone's rest axes; express the world offset there.
                bone.location=q.inverted()@Vector(changes[bone.name+'.move'])
            bone.keyframe_insert('rotation_quaternion',frame=frame)
            bone.keyframe_insert('location',frame=frame)
    for layer in action.layers:
        for strip in layer.strips:
            for bag in strip.channelbags:
                for curve in bag.fcurves:
                    for key in curve.keyframe_points:
                        key.interpolation='BEZIER';key.handle_left_type='AUTO_CLAMPED';key.handle_right_type='AUTO_CLAMPED'
    track=rig.animation_data.nla_tracks.new();track.name=name
    strip=track.strips.new(name,1,action);strip.action_slot=rig.animation_data.action_slot;track.mute=True
    return action

made={'cheer':author('cheer',CHEER),'look-again':author('look-again',LOOK)}
rig.animation_data.action=bpy.data.actions['idle'];scene.frame_set(1)
bpy.data.libraries.write(str(a.OUT/'pong-authored.blend'),{scene},fake_user=True,compress=True)
for name,frames in [('cheer',[5,12,19,23]),('look-again',[10,19,35,41])]:
    for frame in frames:
        rig.animation_data.action=made[name];scene.frame_set(frame)
        with bpy.context.temp_override(window=win,screen=win.screen,scene=scene):
            a.inspection_angle(scene,290,12,(0,0,.8),5)
            scene.render.resolution_x=720;scene.render.resolution_y=900;scene.cycles.samples=20
            scene.render.filepath=str(a.OUT/(f'{name}-{frame:03}-inspection.png'))
            bpy.ops.render.render(write_still=True)
rig.animation_data.action=bpy.data.actions['idle'];scene.frame_set(1)
clips=['idle','wave','pop-point','hop','walk','cheer','look-again']
gestures={'cheer':{'frames':CHEER[-1][0],'fps':24,'seconds':round((CHEER[-1][0]-1)/24,3),'one_shot':True,'for':'right answer','max_lift_m':.17},
          'look-again':{'frames':LOOK[-1][0],'fps':24,'seconds':round((LOOK[-1][0]-1)/24,3),'one_shot':True,'for':'wrong answer','feet':'planted'}}
for low in [False,True]:
    with bpy.context.temp_override(window=win,screen=win.screen,scene=scene):
        report=a.export_model(m,low=low)
    # Keep the walk speed contract from the previous milestone (check_pong_delivery.py reads it).
    walk=json.loads((source.parent/('pong'+('-low' if low else '')+'-manifest.json')).read_text())['walk']
    report['clips']=clips;report['walk']=walk;report['gestures']=gestures
    (a.OUT/('pong'+('-low' if low else '')+'-manifest.json')).write_text(json.dumps(report,indent=2))
print(json.dumps({'source':str(source),'clips':clips,'gestures':gestures}))
