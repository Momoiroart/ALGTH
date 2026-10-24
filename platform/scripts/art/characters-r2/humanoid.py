"""Dress the inspected private rigs; authored actions retain existing runtime names.

Blender Z-up, front -Y. Props are rigidly weighted to hands, never baked into skin.
No retargeting, service calls or changes to the immutable downloaded masters.
"""
import argparse,bpy,math,sys
from pathlib import Path
from mathutils import Matrix,Vector,Quaternion
ap=argparse.ArgumentParser();ap.add_argument('--name',choices=['tumtum','tao'],required=True);ap.add_argument('--raw',required=True);ap.add_argument('--out',required=True);o=ap.parse_args(sys.argv[sys.argv.index('--')+1:])
out=Path(o.out);out.mkdir(parents=True,exist_ok=True)
bpy.context.preferences.filepaths.save_version=0;bpy.context.preferences.filepaths.file_preview_type='NONE'
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=o.raw)
rig=next(p for p in bpy.context.scene.objects if p.type=='ARMATURE')
body=next(p for p in bpy.context.scene.objects if p.type=='MESH' and any(m.type=='ARMATURE' for m in p.modifiers))
rig.animation_data_create();rig.animation_data.action=None
for track in list(rig.animation_data.nla_tracks):
 if o.name=='tao':rig.animation_data.nla_tracks.remove(track)
 else:track.mute=True
for bone in rig.pose.bones:bone.matrix_basis=Matrix.Identity(4)
bpy.context.view_layer.update()
props=[]
def material(name,color):
 m=bpy.data.materials.new(name);m.use_nodes=True
 rgb=[int(color[i:i+2],16)/255 for i in (0,2,4)]
 rgb=[v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in rgb]
 bsdf=m.node_tree.nodes.get('Principled BSDF');bsdf.inputs['Base Color'].default_value=(*rgb,1);bsdf.inputs['Roughness'].default_value=.65
 return m
mats={n:material(n,c) for n,c in {'brass':'d6a640','amber':'ffcc73','wood':'8a5737','steel':'b8ced1','paper':'fff0c9','ink':'47636b','white':'fffdf5'}.items()}
def finish(p,name,mat,bone):
 p.name=name;p.data.materials.append(mats[mat]);bpy.context.view_layer.objects.active=p
 bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
 group=p.vertex_groups.new(name=bone);group.add(list(range(len(p.data.vertices))),1,'REPLACE')
 p.parent=rig;p.matrix_world=Matrix.Identity(4);mod=p.modifiers.new('Hand attachment','ARMATURE');mod.object=rig
 props.append(p);return p
def rod(name,a,b,r,mat,bone):
 a,b=Vector(a),Vector(b);bpy.ops.mesh.primitive_cylinder_add(vertices=10,radius=r,depth=(a-b).length,location=(a+b)/2)
 p=bpy.context.object;p.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler();return finish(p,name,mat,bone)
def ball(name,pos,scale,mat,bone):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,location=pos);p=bpy.context.object;p.scale=scale;return finish(p,name,mat,bone)
def box(name,pos,scale,mat,bone):
 bpy.ops.mesh.primitive_cube_add(size=1,location=pos);p=bpy.context.object;p.scale=scale
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 bevel=p.modifiers.new('Soft corners','BEVEL');bevel.width=.008;bevel.segments=2;bpy.ops.object.modifier_apply(modifier=bevel.name)
 return finish(p,name,mat,bone)
def hand(bone):return rig.matrix_world@rig.data.bones[bone].head_local
if o.name=='tumtum':
 h=hand('RightHand');h.y-=.035
 rod('Trowel wooden grip',h+Vector((0,0,-.09)),h+Vector((0,0,.14)),.022,'wood','RightHand')
 ball('Trowel blade',h+Vector((0,0,.22)),(.052,.014,.10),'steel','RightHand')
else:
 h=hand('RightHand');h.y-=.045
 # A real open handle connects the hand to the hexagonal lantern cage.
 c=h+Vector((0,0,-.22))
 for i in range(6):
  a=math.tau*i/6;b=math.tau*(i+1)/6
  p=c+Vector((math.cos(a)*.077,math.sin(a)*.06,0));q=c+Vector((math.cos(b)*.077,math.sin(b)*.06,0))
  rod('Lantern upright',p+Vector((0,0,-.08)),p+Vector((0,0,.08)),.008,'brass','RightHand')
  for z in [-.08,.08]:rod('Lantern rim',p+Vector((0,0,z)),q+Vector((0,0,z)),.012,'brass','RightHand')
 ball('Lantern amber glass',c,(.061,.046,.069),'amber','RightHand')
 for s in [-1,1]:rod('Lantern handle',h+Vector((0,0,.02)),c+Vector((s*.065,0,.08)),.009,'brass','RightHand')
 h=hand('LeftHand')+Vector((0,-.055,.035))
 box('Timetable board',h,(.18,.025,.23),'wood','LeftHand');box('Timetable paper',h+Vector((0,-.016,0)),(.156,.005,.201),'paper','LeftHand')
 for i in range(4):box('Timetable line',h+Vector((0,-.021,.058-i*.04)),(.10,.002,.008),'ink','LeftHand')

# Smooth shading retains the authored silhouette while eliminating triangle facets.
for p in [body,*props]:
 for face in p.data.polygons:face.use_smooth=True
 for m in p.data.materials:
  if m and m.use_nodes:
   b=m.node_tree.nodes.get('Principled BSDF')
   if b:b.inputs['Roughness'].default_value=.65;b.inputs['Metallic'].default_value=0
# One skin can batch body and rigid props after atlas packing.
bpy.ops.object.select_all(action='DESELECT')
for p in [body,*props]:p.select_set(True)
bpy.context.view_layer.objects.active=body;bpy.ops.object.join();body.name=o.name+'-character'

def rotate(name,axis,angle):
 bone=rig.pose.bones[name];rest=(rig.matrix_world@bone.bone.matrix_local).to_quaternion()
 bone.rotation_mode='QUATERNION';bone.rotation_quaternion=bone.rotation_quaternion@(rest.inverted()@Quaternion(Vector(axis),angle)@rest)
def author(name,duration):
 action=bpy.data.actions.new(name);rig.animation_data.action=action
 n=round(duration*30)
 for frame in range(n+1):
  t=frame/n;pulse=math.sin(math.pi*t)**2
  for b in rig.pose.bones:b.matrix_basis=Matrix.Identity(4)
  if name=='look':rotate('Head',(0,0,1),math.sin(math.tau*t)*.18);rotate('Head',(0,1,0),math.sin(math.tau*t)*.09)
  elif name=='walk':
   stride=math.sin(math.tau*t)
   for side,sign in [('Left',1),('Right',-1)]:
    rotate(side+'UpLeg',(1,0,0),stride*.32*sign)
    rotate(side+'Leg',(1,0,0),max(0,-stride*sign)*.42)
    rotate(side+'Arm',(1,0,0),-stride*.16*sign)
   rotate('Spine',(0,0,1),stride*.025)
  elif name=='idle':rotate('Head',(0,0,1),math.sin(math.tau*t)*.035)
  elif name=='load':
   rotate('LeftArm',(1,0,0),-.5*pulse);rotate('RightArm',(1,0,0),-.5*pulse);rotate('Head',(1,0,0),.10*pulse)
  elif name=='timetable':
   rotate('LeftArm',(0,1,0),-.45*pulse);rotate('LeftForeArm',(1,0,0),-.4*pulse);rotate('Head',(0,0,1),-.13*pulse)
  elif name=='wave':
   rotate('RightArm',(0,1,0),.8*pulse);rotate('RightForeArm',(0,0,1),math.sin(math.tau*t*3)*.22*pulse)
  for b in rig.pose.bones:b.keyframe_insert(data_path='rotation_quaternion',frame=frame,group=b.name)
 track=rig.animation_data.nla_tracks.new();track.name=name;track.strips.new(name,0,action);track.mute=True
 rig.animation_data.action=None
for name,duration in ([('look',2.4),('walk',.9)] if o.name=='tumtum' else [('idle',3),('load',1.2),('timetable',2.5),('wave',2)]):author(name,duration)
for b in rig.pose.bones:b.matrix_basis=Matrix.Identity(4)
for track in rig.animation_data.nla_tracks:track.mute=False
bpy.context.scene.render.fps=30;bpy.context.scene.frame_set(0)
bpy.ops.wm.save_as_mainfile(filepath=str(out/(o.name+'.blend')))
bpy.ops.export_scene.gltf(filepath=str(out/(o.name+'-source.glb')),export_format='GLB',export_yup=True,export_animations=True,export_nla_strips=True,export_animation_mode='NLA_TRACKS',export_force_sampling=True)
print('CHARACTER_READY',o.name)
