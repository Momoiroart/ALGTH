"""Render production friend stills from the actual decoded runtime GLBs.
No redraw or alternate character design; preserves the same silhouette and paint.
"""
import argparse,bpy,math,sys
from pathlib import Path
from mathutils import Vector
ap=argparse.ArgumentParser();ap.add_argument('--decoded',type=Path,required=True);ap.add_argument('--out',type=Path,required=True);ap.add_argument('--only',choices=['wun','tumtum','tao','mok','young']);o=ap.parse_args(sys.argv[sys.argv.index('--')+1:]);o.out=o.out.resolve();o.decoded=o.decoded.resolve();o.out.mkdir(parents=True,exist_ok=True)
for name in ([o.only] if o.only else ['wun','tumtum','tao','mok','young']):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.ops.import_scene.gltf(filepath=str(o.decoded/(name+'.glb')))
 scene=bpy.context.scene
 for rig in [p for p in scene.objects if p.type=='ARMATURE']:
  rig.animation_data.action=None
  for track in rig.animation_data.nla_tracks:track.mute=track.name!='idle'
 scene.frame_set(0);bpy.context.view_layer.update()
 deps=bpy.context.evaluated_depsgraph_get()
 points=[p.matrix_world@v.co for p in scene.objects if p.type=='MESH' for v in p.evaluated_get(deps).data.vertices]
 low=Vector([min(v[i] for v in points) for i in range(3)]);high=Vector([max(v[i] for v in points) for i in range(3)]);center=(low+high)/2;size=max(high-low)
 scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=True
 scene.render.resolution_x=384;scene.render.resolution_y=384;scene.render.resolution_percentage=100
 scene.render.film_transparent=True;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
 scene.view_settings.view_transform='Standard';scene.view_settings.look='None'
 world=bpy.data.worlds.new('Soft neutral studio');scene.world=world;world.use_nodes=True
 world.node_tree.nodes['Background'].inputs['Color'].default_value=(.8,.85,.9,1);world.node_tree.nodes['Background'].inputs['Strength'].default_value=.6
 for xyz,power in [((-3,-4,6),300),((3,-4,2),130),((0,3,5),180)]:
  bpy.ops.object.light_add(type='AREA',location=center+Vector(xyz)*size);light=bpy.context.object;light.data.energy=power*size*size;light.data.size=4*size;light.rotation_euler=(center-light.location).to_track_quat('-Z','Y').to_euler()
 bpy.ops.object.camera_add();camera=bpy.context.object;scene.camera=camera;camera.data.type='ORTHO';camera.data.ortho_scale=size*1.16
 camera.location=center+Vector((.15,-1,.12)).normalized()*size*4;camera.rotation_euler=(center-camera.location).to_track_quat('-Z','Y').to_euler()
 scene.render.filepath=str(o.out/(name+'.png'));bpy.ops.render.render(write_still=True)
 # Fit the evaluated rendered pose, including rig-deformed extremities. Reframe
 # the camera and render again; never crop or stretch the character bitmap.
 result=bpy.data.images.load(scene.render.filepath,check_existing=False)
 pixels=list(result.pixels);visible=[(i%384,i//384) for i in range(384*384) if pixels[i*4+3]>.08]
 xs=[p[0] for p in visible];ys=[p[1] for p in visible]
 width=max(xs)-min(xs)+1;height=max(ys)-min(ys)+1
 offset=Vector((((min(xs)+max(xs))/2-191.5)*camera.data.ortho_scale/384,((min(ys)+max(ys))/2-191.5)*camera.data.ortho_scale/384,0))
 camera.location+=camera.matrix_world.to_quaternion()@offset
 camera.data.ortho_scale*=max(width,height)/(384*.88)
 bpy.data.images.remove(result);bpy.ops.render.render(write_still=True)
 print('REVISED_STILL',name)
