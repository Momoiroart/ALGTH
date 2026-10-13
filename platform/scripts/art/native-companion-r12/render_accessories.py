"""Offline packed companion fit inspection, not application QA."""
import argparse,bpy,math,sys
from pathlib import Path
from mathutils import Vector
p=argparse.ArgumentParser();p.add_argument('--base',required=True);p.add_argument('--accessory',required=True);p.add_argument('--out',required=True);p.add_argument('--name',required=True);o=p.parse_args(sys.argv[sys.argv.index('--')+1:]);out=Path(o.out).resolve();out.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False);bpy.ops.import_scene.gltf(filepath=o.base)
base=set(bpy.context.scene.objects);rig=next((x for x in base if x.type=='ARMATURE'),None)
bpy.ops.import_scene.gltf(filepath=o.accessory);added=set(bpy.context.scene.objects)-base;details=[x for x in added if x.type=='MESH'];extraRig=next((x for x in added if x.type=='ARMATURE'),None)
for mesh in details:
 world=mesh.matrix_world.copy()
 if rig:
  mesh.parent=rig;mesh.matrix_world=world
  for mod in mesh.modifiers:
   if mod.type=='ARMATURE':mod.object=rig
 else:
  root=next((x for x in base if x.name.startswith('MokReaction')),None)
  mesh.parent=root;mesh.matrix_world=world
if extraRig:bpy.data.objects.remove(extraRig,do_unlink=True)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=8;scene.cycles.use_denoising=True;scene.render.resolution_x=320;scene.render.resolution_y=320;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.film_transparent=True;scene.view_settings.view_transform='Standard';scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.6
center=Vector((0,0,.95));size=2.9 if o.name=='mok' else 2.4
for xyz,power in [((-3,-4,6),350),((3,-4,2),180),((0,3,5),180)]:
 bpy.ops.object.light_add(type='AREA',location=xyz);light=bpy.context.object;light.data.energy=power;light.data.size=4;light.rotation_euler=(center-light.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add();cam=bpy.context.object;scene.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=size
if rig:
 rig.animation_data_create();rig.animation_data.action=None
 for track in rig.animation_data.nla_tracks:track.mute=True
for view,az in [('front',-90),('side',0),('back',90)]:
 a=math.radians(az);cam.location=center+Vector((math.cos(a)*4,math.sin(a)*4,.3));cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler()
 for form in ['base','earned']:
  for mesh in details:mesh.hide_render=form=='base'
  scene.render.filepath=str(out/(view+'-'+form+'.png'));bpy.ops.render.render(write_still=True)
for mesh in details:mesh.hide_render=False
cam.location=center+Vector((1,-4,.4));cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler()
if rig:
 for action in bpy.data.actions:
  rig.animation_data.action=action
  if action.slots:rig.animation_data.action_slot=action.slots[0]
  lo,hi=action.frame_range
  for f in [0,.25,.5,.75,1]:
   frame=lo+(hi-lo)*f;scene.frame_set(int(frame),subframe=frame-int(frame));scene.render.filepath=str(out/(action.name+'-'+str(f)+'.png'));bpy.ops.render.render(write_still=True)
print('PACKED_FIT_INSPECTION_DONE')
