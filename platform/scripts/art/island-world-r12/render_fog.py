"""Render the decoded exact packed Fog, without modifying authoring data."""
import argparse,math,sys
from pathlib import Path
import bpy
from mathutils import Vector
p=argparse.ArgumentParser();p.add_argument('--out',type=Path,required=True)
a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);a.out.mkdir(parents=True,exist_ok=True)
platform=Path(__file__).resolve().parents[3]
with bpy.data.libraries.load(str(platform/'art/island-world-r12/meadow-authored.blend'),link=False) as (library,loaded):
    loaded.scenes=['Longan Meadow Authoring']
source=loaded.scenes[0]  # Reuse the accepted native art review lighting, not its meshes.
scene=bpy.data.scenes.new('Packed-Fog-Review');bpy.context.window.scene=scene
bpy.ops.import_scene.gltf(filepath=str(platform/'art/island-world-r12/fog-inspect.glb'))
scene.world=source.world
for original in source.objects:
    if original.type in {'CAMERA','LIGHT'}:
        obj=original.copy();obj.data=original.data.copy();scene.collection.objects.link(obj)
        if obj.type=='CAMERA':scene.camera=obj
scene.render.engine='CYCLES';scene.cycles.use_denoising=True
scene.render.film_transparent=True;scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast'
camera=scene.camera;camera.data.type='ORTHO';camera.data.ortho_scale=12.2
for name,eye,target in [('reference',(9,-12,8),(0,0,1)),('side',(-13,-4,5),(0,0,1)),('opposite',(-9,12,8),(0,0,1)),('top',(0,0,17),(0,0,0))]:
    camera.location=eye;camera.rotation_euler=(Vector(target)-camera.location).to_track_quat('-Z','Y').to_euler()
    scene.render.resolution_x=scene.render.resolution_y=1024 if name=='reference' else 640
    scene.cycles.samples=32 if name=='reference' else 16
    scene.render.filepath=str(a.out/f'fog-packed-{name}.png');bpy.ops.render.render(write_still=True)

camera.data.type='PERSP';camera.data.sensor_fit='VERTICAL';camera.data.sensor_height=24
for name,eye,target,fov,width,height,shift in [
 ('guest',(4.5,-8.7,3.15),(0,-1.2,1.35),48,960,540,0),
 ('guest-phone',(3.2,-11.7,2.15),(0,-1.2,1.35),48,390,640,-.18),
 ('focus',(2.4,-6.0,1.95),(1.45,-1.2,1.35),48,960,540,0),
 ('lobby',(8,-13,6),(0,1,1),40,960,540,0),
 ('lobby-phone',(8,-17,6),(0,1,1),40,390,390,0)]:
 root=bpy.data.objects.get('fog-environment')
 if name.startswith('lobby'):
  root.location=(-2,8.5,-.15);root.scale=(.85,.85,.85)
 camera.data.lens=24/(2*math.tan(math.radians(fov)/2));camera.data.shift_y=shift;camera.location=eye;camera.rotation_euler=(Vector(target)-camera.location).to_track_quat('-Z','Y').to_euler();scene.render.resolution_x=width;scene.render.resolution_y=height;scene.cycles.samples=16;scene.render.filepath=str(a.out/f'fog-packed-{name}.png');bpy.ops.render.render(write_still=True)
