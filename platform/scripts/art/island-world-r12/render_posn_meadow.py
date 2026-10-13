"""Inspect exact packed lesson Meadow and its independent dynamic prop."""
import argparse,math,sys
from pathlib import Path
import bpy
from mathutils import Vector
p=argparse.ArgumentParser();p.add_argument('--out',type=Path,required=True)
a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);a.out.mkdir(parents=True,exist_ok=True)
platform=Path(__file__).resolve().parents[3];source=bpy.data.scenes['POSN Meadow Authoring']
scene=bpy.data.scenes.new('Packed-POSN-Meadow-Review');bpy.context.window.scene=scene
bpy.ops.import_scene.gltf(filepath=str(platform/'art/island-world-r12/posn-meadow-inspect.glb'))
scene.world=source.world
for original in source.objects:
    if original.type in {'CAMERA','LIGHT'}:
        obj=original.copy();obj.data=original.data.copy();scene.collection.objects.link(obj)
        if obj.type=='CAMERA':scene.camera=obj
scene.render.engine='CYCLES';scene.cycles.use_denoising=True
scene.render.film_transparent=True;scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast'
camera=scene.camera
tag=next(o for o in scene.objects if o.name.startswith('meadow-message-tag'))
tag_objects=[tag,*tag.children_recursive]
for obj in tag_objects:obj.hide_render=True
for name,eye,target,scale in [('reference',(15,-18,13),(0,1,1),23),('side',(-20,-6,8),(0,1,1),23),('opposite',(-15,20,13),(0,1,1),23),('top',(0,1,25),(0,1,0),23),('lesson-480',(0,-4.796,3.018),(0,1,.75),None),('lesson-702',(0,-4.796,3.018),(0,1,.75),None),('tag',(0,-1,.35),(0,0,.04),.55)]:
    if name=='tag':
        for o in scene.objects:
            if o.type=='MESH':o.hide_render=o not in tag_objects
        for o in tag_objects:o.hide_render=False
    camera.data.type='ORTHO' if scale else 'PERSP'
    if scale:camera.data.ortho_scale=scale
    else:camera.data.sensor_fit='VERTICAL';camera.data.sensor_height=24;camera.data.lens=24/(2*math.tan(math.radians(38)/2))
    camera.location=eye;camera.rotation_euler=(Vector(target)-camera.location).to_track_quat('-Z','Y').to_euler()
    scene.render.resolution_x=int(name.split('-')[1]) if name.startswith('lesson-') else 1024 if name=='reference' else 640
    scene.render.resolution_y=187 if name.startswith('lesson-') else scene.render.resolution_x
    scene.cycles.samples=24 if name=='reference' else 16
    scene.render.filepath=str(a.out/f'posn-meadow-{name}.png');bpy.ops.render.render(write_still=True)
