"""Exact packed coast views; review water only, no foreground or runtime-fog claims."""
import argparse,json,math,sys
from pathlib import Path
import bpy
from mathutils import Vector
p=argparse.ArgumentParser();p.add_argument('--out',type=Path,required=True);a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);a.out.mkdir(parents=True,exist_ok=True)
platform=Path(__file__).resolve().parents[3];folder=platform/'art/island-world-r12'
source=bpy.data.scenes['Authored Route Coast'];scene=bpy.data.scenes.new('Exact Packed Route Review');bpy.context.window.scene=scene
bpy.ops.import_scene.gltf(filepath=str(folder/'route-inspect.glb'));scene.world=source.world
for original in source.objects:
    if original.type in {'CAMERA','LIGHT'}:
        obj=original.copy();obj.data=original.data.copy();scene.collection.objects.link(obj)
        if obj.type=='CAMERA':scene.camera=obj
buoy=next(o for o in scene.objects if o.name=='route-buoy');buoy.hide_render=True
scene.render.engine='CYCLES';scene.cycles.samples=8;scene.cycles.use_denoising=True;scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.render.film_transparent=True
camera=scene.camera
views=[dict(name='reference',eye=(140,-80,130),target=(0,85,0),scale=250),dict(name='side',eye=(-140,60,40),target=(0,85,0),scale=235),dict(name='opposite',eye=(-130,210,100),target=(0,85,0),scale=250),dict(name='top',eye=(0,85,250),target=(0,85,0),scale=250)]
for view in views:
    camera.data.type='ORTHO';camera.data.ortho_scale=view['scale'];camera.location=view['eye'];camera.rotation_euler=(Vector(view['target'])-camera.location).to_track_quat('-Z','Y').to_euler();scene.render.resolution_x=768;scene.render.resolution_y=768;scene.render.filepath=str(a.out/f"route-{view['name']}.png");bpy.ops.render.render(write_still=True)
# This plane is only review context for the unchanged runtime sea, never exported.
bpy.ops.mesh.primitive_plane_add(size=1,location=(0,80,-.12));water=bpy.context.object;water.scale=(400,500,1)
mat=bpy.data.materials.new('Review water only');mat.diffuse_color=(.20,.36,.48,1);mat.use_nodes=True;mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=mat.diffuse_color;mat.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.7;water.data.materials.append(mat)
contract=json.loads((folder/'route-camera-contract.json').read_text());camera.data.type='PERSP';camera.data.sensor_fit='VERTICAL';camera.data.sensor_height=24;camera.data.lens=24/(2*math.tan(math.radians(48)/2));scene.render.film_transparent=False
for view in contract['views']:
    camera.location=(view['eye'][0],-view['eye'][2],view['eye'][1]);target=Vector((view['target'][0],-view['target'][2],view['target'][1]));camera.rotation_euler=(target-camera.location).to_track_quat('-Z','Y').to_euler();camera.data.shift_y=view['shift'];scene.render.resolution_x=view['width'];scene.render.resolution_y=view['height'];scene.render.filepath=str(a.out/f"route-{view['name']}.png");bpy.ops.render.render(write_still=True)
for obj in scene.objects:
    if obj.type=='MESH':obj.hide_render=obj!=buoy
buoy.hide_render=False;camera.data.type='ORTHO';camera.data.shift_y=0;camera.data.ortho_scale=.95;camera.location=(.9,-1.2,.8);camera.rotation_euler=(Vector((0,0,.3))-camera.location).to_track_quat('-Z','Y').to_euler();scene.render.resolution_x=512;scene.render.resolution_y=512;scene.render.film_transparent=True;scene.render.filepath=str(a.out/'route-buoy.png');bpy.ops.render.render(write_still=True)
