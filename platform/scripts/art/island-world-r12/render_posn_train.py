"""Inspect exact packed authored Train, including the real fixed lesson rig."""
import argparse,math,sys
from pathlib import Path
import bpy
from mathutils import Vector
p=argparse.ArgumentParser();p.add_argument('--out',type=Path,required=True)
a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);a.out.mkdir(parents=True,exist_ok=True)
platform=Path(__file__).resolve().parents[3];source=bpy.data.scenes['POSN Train R12 Corrected Authoring']
scene=bpy.data.scenes.new('Packed-POSN-Train-Review');bpy.context.window.scene=scene
bpy.ops.import_scene.gltf(filepath=str(platform/'art/island-world-r12/posn-train-inspect.glb'))
scene.world=source.world
for original in source.objects:
    if original.type in {'CAMERA','LIGHT'}:
        obj=original.copy();obj.data=original.data.copy();scene.collection.objects.link(obj)
        if obj.type=='CAMERA':scene.camera=obj
scene.render.engine='CYCLES';scene.cycles.use_denoising=True;scene.render.film_transparent=True;scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast'
camera=scene.camera
for name in ['train-cargo','train-detector-lamp']:
    obj=next(o for o in scene.objects if o.name==name)
    for o in [obj,*obj.children_recursive]:o.hide_render=True
for name,eye,target,scale in [('reference',(23,-27,21),(3,1,0),38),('side',(-26,-10,10),(3,1,0),38),('opposite',(-23,26,21),(3,1,0),38),('top',(3,1,36),(3,1,0),38),('lesson-360',(.4,-4.736,3.038),(.4,-.2,1.35),None),('lesson-744',(.4,-4.736,3.038),(.4,-.2,1.35),None),('lesson-600',(.4,-4.736,3.038),(.4,-.2,1.35),None)]:
    camera.data.type='ORTHO' if scale else 'PERSP'
    if scale:camera.data.ortho_scale=scale
    else:camera.data.sensor_fit='VERTICAL';camera.data.sensor_height=24;camera.data.lens=24/(2*math.tan(math.radians(38)/2))
    camera.location=eye;camera.rotation_euler=(Vector(target)-camera.location).to_track_quat('-Z','Y').to_euler()
    scene.render.resolution_x=int(name.split('-')[1]) if name.startswith('lesson-') else 1024 if name=='reference' else 640
    scene.render.resolution_y=(300 if name=='lesson-600' else 168) if name.startswith('lesson-') else scene.render.resolution_x
    scene.cycles.samples=24 if name=='reference' else 16
    scene.render.filepath=str(a.out/f'posn-train-{name}.png');bpy.ops.render.render(write_still=True)
