"""Bind the approved private slime generation to a local jelly/sprout rig.
Idle breathes; hop has anticipation, flight and landing; wave moves the sprout.
No paid rig or animation service. Recover the generated painted sprout; replace its rejected flat body locally.
"""
import argparse,bpy,bmesh,math,sys
from pathlib import Path
from mathutils import Vector,Matrix
ap=argparse.ArgumentParser();ap.add_argument('--raw',type=Path,required=True);ap.add_argument('--out',type=Path,required=True);a=ap.parse_args(sys.argv[sys.argv.index('--')+1:]);a.out=a.out.resolve();a.out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.context.preferences.filepaths.save_version=0;bpy.context.preferences.filepaths.file_preview_type='NONE'
bpy.ops.import_scene.gltf(filepath=str(a.raw.resolve()))
parts=[p for p in bpy.context.scene.objects if p.type=='MESH']
points=[p.matrix_world@v.co for p in parts for v in p.data.vertices]
lo=Vector([min(v[i] for v in points) for i in range(3)]);hi=Vector([max(v[i] for v in points) for i in range(3)]);center=(lo+hi)/2;scale=1.15/(hi.z-lo.z)
for p in parts:
 matrix=p.matrix_world.copy();p.parent=None;p.matrix_world=Matrix.Identity(4)
 for v in p.data.vertices:v.co=(matrix@v.co-Vector((center.x,center.y,lo.z)))*scale
 bpy.context.view_layer.objects.active=p
 # The generated body is a rejected flat outline. Recover only its painted sprout.
 bm=bmesh.new();bm.from_mesh(p.data);bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z<.79 or (v.co.z<.88 and abs(v.co.x)>.025)],context='VERTS');bm.to_mesh(p.data);bm.free()
 for v in p.data.vertices:v.co.y*=4
 d=p.modifiers.new('sprout LOD','DECIMATE');d.ratio=min(1,700/max(1,len(p.data.polygons)));bpy.ops.object.modifier_apply(modifier=d.name)
 p.data.normals_split_custom_set([(0,0,0)]*len(p.data.loops))
 for f in p.data.polygons:f.use_smooth=True
 for m in p.data.materials:
  if m.use_nodes:
   bsdf=m.node_tree.nodes.get('Principled BSDF');bsdf.inputs['Roughness'].default_value=.6;bsdf.inputs['Metallic'].default_value=0
   for n in m.node_tree.nodes:
    if n.type=='TEX_IMAGE' and n.image:n.image.scale(512,512);n.image.pack()
# Sculpt a solid jelly body with a broad soft base and three gentle skirt lobes.
# This is original local geometry, not a claim that the failed Meshy body was usable.
def material(name,color,rough=.5):
 m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF')
 rgb=[int(color[i:i+2],16)/255 for i in (0,2,4)];linear=[c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4 for c in rgb]
 b.inputs['Base Color'].default_value=(*linear,1);b.inputs['Roughness'].default_value=rough;return m
purple=material('lavender jelly','b19bdc',.38);ink=material('soft charcoal eyes','293641',.3);pink=material('rose cheeks','d995b0',.6);white=material('eye light','fffdf4',.25)
verts=[];faces=[];segments=48
levels=[(.012,.04),(.026,.55),(.046,.85),(.08,.96),(.14,1),(.24,1),(.36,.98),(.47,.91),(.57,.8),(.66,.65),(.73,.46),(.78,.25),(.8,.04)]
for z,r in levels:
 for j in range(segments):
  angle=j*math.tau/segments;wave=.012*math.cos(3*angle)*max(0,1-z/.16)
  verts.append((.47*r*math.cos(angle),.32*r*math.sin(angle),z+wave))
for k in range(len(levels)-1):
 for j in range(segments):
  n=(j+1)%segments;faces.append((k*segments+j,k*segments+n,(k+1)*segments+n,(k+1)*segments+j))
faces.append(tuple(reversed(range(segments))));faces.append(tuple((len(levels)-1)*segments+j for j in range(segments)))
mesh=bpy.data.meshes.new('scalloped full-volume jelly');mesh.from_pydata(verts,[],faces);mesh.update();body=bpy.data.objects.new('young-jelly',mesh);bpy.context.collection.objects.link(body);body.data.materials.append(purple);parts.append(body)
for f in body.data.polygons:f.use_smooth=True
# Raised eyes, highlights, cheeks and a soft smile remain readable from side views.
def oval(name,xyz,scale,mat):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,location=xyz);p=bpy.context.object;p.name=name;p.scale=scale
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);p.data.materials.append(mat)
 for f in p.data.polygons:f.use_smooth=True
 parts.append(p)
# Join the recovered leaf stem into the crown so it cannot float above the jelly.
green=material('sprout stem','547f63',.6)
oval('rooted stem',(0,0,.827),(.012,.014,.075),green)
for x in [-.15,.15]:
 oval('eye',(x,-.279,.49),(.044,.034,.069),ink)
 oval('eye-glint',(x-.009,-.311,.509),(.012,.009,.017),white)
for x in [-.275,.275]:oval('cheek',(x,-.264,.352),(.065,.014,.03),pink)
curve=bpy.data.curves.new('smile','CURVE');curve.dimensions='3D';curve.bevel_depth=.015;curve.bevel_resolution=2;curve.resolution_u=10
spline=curve.splines.new('BEZIER');spline.bezier_points.add(4)
for i,b in enumerate(spline.bezier_points):
 t=i/4;b.co=(-.105+.21*t,-.319,.35-.05*math.sin(math.pi*t));b.handle_left_type='AUTO';b.handle_right_type='AUTO'
o=bpy.data.objects.new('smile',curve);bpy.context.collection.objects.link(o);o.data.materials.append(ink);bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.convert(target='MESH');parts.append(bpy.context.object)
# Bake each new object's transform before attaching the shared rig.
for p in parts:
 matrix=p.matrix_world.copy()
 for v in p.data.vertices:v.co=matrix@v.co
 p.matrix_world=Matrix.Identity(4)
bpy.ops.object.select_all(action='DESELECT');bpy.ops.object.armature_add();rig=bpy.context.object;rig.name='young-rig'
bpy.ops.object.mode_set(mode='EDIT');rig.data.edit_bones.remove(rig.data.edit_bones[0])
body=rig.data.edit_bones.new('body');body.head=(0,0,0);body.tail=(0,.3,0)
sprout=rig.data.edit_bones.new('sprout');sprout.head=(0,0,.82);sprout.tail=(0,.15,.82);sprout.parent=body
bpy.ops.object.mode_set(mode='OBJECT')
for p in parts:
 p.name='young-sculpt';body=p.vertex_groups.new(name='body');sprout=p.vertex_groups.new(name='sprout')
 for v in p.data.vertices:
  t=max(0,min(1,(v.co.z-.76)/.12));t=t*t*(3-2*t)
  if t<1:body.add([v.index],1-t,'REPLACE')
  if t>0:sprout.add([v.index],t,'REPLACE')
 p.parent=rig;p.matrix_world=Matrix.Identity(4);mod=p.modifiers.new('Jelly and sprout','ARMATURE');mod.object=rig
sys.path.insert(0,str(Path(__file__).parent.parent/'journey'))
from wun_hop import pose as hop_pose
scene=bpy.context.scene;scene.render.fps=30;rig.animation_data_create()
def neutral():
 for b in rig.pose.bones:b.rotation_mode='XYZ';b.location=(0,0,0);b.rotation_euler=(0,0,0);b.scale=(1,1,1)
for name,duration in [('idle',3),('hop',.8),('wave',1.2)]:
 neutral();action=bpy.data.actions.new(name);rig.animation_data.action=action;frames=round(duration*30)
 for f in range(frames+1):
  neutral();t=f/frames;body=rig.pose.bones['body'];sprout=rig.pose.bones['sprout'];loop=math.sin(2*math.pi*t)
  if name=='idle':body.scale=(1+.015*loop,1+.015*loop,1-.02*loop);sprout.rotation_euler.y=.05*loop
  if name=='hop':body.location.z,body.scale=hop_pose(t);sprout.rotation_euler.y=.12*math.sin(4*math.pi*t)*math.sin(math.pi*t)
  if name=='wave':sprout.rotation_euler.y=.4*math.sin(4*math.pi*t)*math.sin(math.pi*t);body.rotation_euler.y=.025*loop
  for b in rig.pose.bones:
   for prop in ['location','rotation_euler','scale']:b.keyframe_insert(data_path=prop,frame=f,group=b.name)
 track=rig.animation_data.nla_tracks.new();track.name=name;track.strips.new(name,0,action);track.mute=True
rig.animation_data.action=None;neutral();scene.frame_set(0)
bpy.ops.wm.save_as_mainfile(filepath=str(a.out/'young.blend'),compress=True)
for track in rig.animation_data.nla_tracks:track.mute=False
bpy.ops.export_scene.gltf(filepath=str(a.out/'young-source.glb'),export_format='GLB',export_yup=True,export_animations=True,export_animation_mode='NLA_TRACKS',export_force_sampling=True)
print('SLIME_R2_LOCAL_RIG_READY')
