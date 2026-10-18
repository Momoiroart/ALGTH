"""Refine the Owner-selected B source. Run in an isolated Blender process.

Preserves the option files and all accepted Nana assets. Outputs a separate
rigged candidate; runtime acceptance still belongs to Relief/Owner.
"""
import bpy, importlib.util, types, json, math
from pathlib import Path
HERE=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('safari',HERE/'author_first_look.py')
a=importlib.util.module_from_spec(spec);spec.loader.exec_module(a)
source=a.OUT.parent/'safari-pong-options'/'B-compact-scout.blend'
a.OUT=a.OUT.parent/'pong-b-refined';a.OUT.mkdir(parents=True,exist_ok=True)
with bpy.data.libraries.load(str(source),link=False) as (src,dst):dst.scenes=src.scenes
scene=dst.scenes[0];bpy.context.window.scene=scene
scene.name='Pong B Refined'
parts=[o for o in scene.objects if o.type=='MESH']
m=types.SimpleNamespace(name='Pong',scene=scene,parts=parts)
m.save=lambda milestone:bpy.data.libraries.write(str(a.OUT/('pong-'+milestone+'.blend')),{scene},fake_user=True,compress=True)

def weight(obj,name):
    obj.vertex_groups.clear()
    obj.vertex_groups.new(name=name).add(list(range(len(obj.data.vertices))),1,'REPLACE')

for obj in parts:
    if 'Small dark eye patch' in obj.name:
        from mathutils import Vector
        c=sum((v.co for v in obj.data.vertices),Vector())/len(obj.data.vertices)
        for v in obj.data.vertices:
            v.co.x=c.x+(v.co.x-c.x)*.82
            v.co.z=c.z+(v.co.z-c.z)*.82
    # Stable pose pivots for all limb pieces, not static body-weighted hands.
    center=sum((v.co.x for v in obj.data.vertices))/len(obj.data.vertices)
    if any(t in obj.name for t in ['shoulder','scout arm','fingertips']):
        weight(obj,'arm.L' if center<0 else 'arm.R')
    elif any(t in obj.name for t in ['hind foot','haunch']):
        weight(obj,'leg.L' if center<0 else 'leg.R')
    elif 'supporting tail' in obj.name:weight(obj,'tail')
    if 'Long upright sentry torso' in obj.name:
        # Paint restrained dorsal marks into the palette UVs, no raised geometry.
        uv=obj.data.uv_layers.active
        for poly in obj.data.polygons:
            c=poly.center
            if c.y>.11 and abs(c.x)<.12 and any(abs(c.z-z)<.018 for z in [.53,.65,.77]):
                for i,loop in enumerate(poly.loop_indices):
                    angle=i*math.tau/len(poly.loop_indices)
                    uv.data[loop].uv=(.875+.025*math.cos(angle),.625+.025*math.sin(angle))
        body=obj.vertex_groups.get('body');neck=obj.vertex_groups.new(name='neck')
        for v in obj.data.vertices:
            blend=max(0,min(1,(v.co.z-.97)/.20))
            if blend:
                body.add([v.index],1-blend,'REPLACE');neck.add([v.index],blend,'REPLACE')

# A single fitted colour surface avoids the old closed breast intersecting
# the torso at its lower edge (visible as scratch-like pinching in close-ups).
from mathutils import Vector
old=next(o for o in parts if 'Pale narrow breast' in o.name)
torso=next(o for o in parts if 'Long upright sentry torso' in o.name)
mat=old.data.materials[0];parts.remove(old);bpy.data.objects.remove(old,do_unlink=True)
verts=[];faces=[];segments=32;rings=8
for ring in range(rings+1):
    radius=max(.001,ring/rings)
    for j in range(segments):
        angle=j*math.tau/segments
        z=.75+.31*radius*math.sin(angle)
        x=.115*radius*math.cos(angle)*(1-.30*(z-.75))
        hit,point,normal,index=torso.ray_cast(Vector((x,-1,z)),Vector((0,1,0)))
        assert hit, (x,z)
        verts.append((x,point.y-.004,z))
for r in range(rings):
    for j in range(segments):
        faces.append((r*segments+j,r*segments+(j+1)%segments,(r+1)*segments+(j+1)%segments,(r+1)*segments+j))
mesh=bpy.data.meshes.new('Fitted cream breast');mesh.from_pydata(verts,[],faces);mesh.update()
obj=bpy.data.objects.new('Fitted cream breast',mesh);scene.collection.objects.link(obj)
bpy.ops.object.select_all(action='DESELECT');obj.select_set(True);bpy.context.view_layer.objects.active=obj
m.mat=mat;a.Model.finish(m,obj,obj.name,'cream')
body=obj.vertex_groups.get('body');neck=obj.vertex_groups.new(name='neck')
for v in obj.data.vertices:
    blend=max(0,min(1,(v.co.z-.97)/.20))
    if blend:body.add([v.index],1-blend,'REPLACE');neck.add([v.index],blend,'REPLACE')

rig=a.rig_character(m)
# Fit rest joints to B, rather than retaining the rejected Pong's pivots.
bpy.context.view_layer.objects.active=rig
bpy.ops.object.mode_set(mode='EDIT')
for side,sign in [('L',-1),('R',1)]:
    b=rig.data.edit_bones['arm.'+side];b.head=(sign*.172,0,.966);b.tail=(sign*.135,-.18,.77)
    b=rig.data.edit_bones['leg.'+side];b.head=(sign*.125,0,.25);b.tail=(sign*.138,-.09,.07)
b=rig.data.edit_bones['neck'];b.head=(0,0,1.05);b.tail=(0,0,1.20)
b=rig.data.edit_bones['head'];b.head=(0,0,1.20);b.tail=(0,0,1.46)
b=rig.data.edit_bones['tail'];b.head=(0,.10,.28);b.tail=(0,.60,.07)
bpy.ops.object.mode_set(mode='OBJECT')
# Re-key against the fitted rest axes. Keeping the old local quaternions after
# fitting the rest bones points the hand down instead of making it wave.
from mathutils import Quaternion
rig.animation_data.action=None
for track in list(rig.animation_data.nla_tracks):rig.animation_data.nla_tracks.remove(track)
for name in ['idle','wave','pop-point']:
    old=bpy.data.actions.get(name)
    if old:bpy.data.actions.remove(old)
clips={
 'idle':[(1,{}),(24,{'neck':((0,1,0),-.018),'tail':((0,0,1),.05)}),(50,{'neck':((0,1,0),.018),'head':((1,0,0),.015),'tail':((0,0,1),-.05)}),(81,{})],
 'wave':[(1,{}),(14,{'head':((0,1,0),-.045)}),(30,{'arm.R':((0,1,0),-2.35)}),(42,{'arm.R':((0,1,0),-2.65),'head':((0,1,0),-.04)}),(54,{'arm.R':((0,1,0),-2.35)}),(66,{'arm.R':((0,1,0),-2.6)}),(82,{'arm.R':((0,1,0),-.8)}),(101,{})],
 'pop-point':[(1,{}),(12,{'head':((1,0,0),.10)}),(28,{'arm.R':((0,1,0),-1.7),'head':((0,0,1),-.15)}),(48,{'arm.R':((0,1,0),-1.8),'head':((0,0,1),-.19)}),(67,{'arm.R':((0,1,0),-1.7),'head':((0,0,1),-.16)}),(84,{'arm.R':((0,1,0),-.5)}),(105,{})]
}
for name,keys in clips.items():
    action=bpy.data.actions.new(name);action.use_fake_user=True;rig.animation_data.action=action
    for frame,changes in keys:
        for bone in rig.pose.bones:
            bone.location=(0,0,0);bone.rotation_quaternion=(1,0,0,0)
            if bone.name in changes:
                axis,angle=changes[bone.name];q=bone.bone.matrix_local.to_quaternion()
                bone.rotation_quaternion=q.inverted()@Quaternion(axis,angle)@q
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
rig.animation_data.action=bpy.data.actions['idle']
scene.frame_set(1);m.save('authored')
report={'source':str(source),'owner_choice':'B compact scout','parts':len(parts),'bones':len(rig.data.bones),'clips':['idle','wave','pop-point'],'status':'candidate, motion inspection pending'}
(a.OUT/'refinement.json').write_text(json.dumps(report,indent=2))
for name,frame in [('idle',1),('wave',35),('pop-point',38)]:
    rig.animation_data.action=bpy.data.actions[name];scene.frame_set(frame)
    a.inspection_angle(scene,305,12,(0,0,.8),5)
    scene.render.resolution_x=720;scene.render.resolution_y=900;scene.cycles.samples=20
    scene.render.filepath=str(a.OUT/(name+'-inspection.png'))
    bpy.ops.render.render(write_still=True)
rig.animation_data.action=bpy.data.actions['idle'];scene.frame_set(1)
a.export_model(m)
a.export_model(m,low=True)
print(json.dumps(report))
