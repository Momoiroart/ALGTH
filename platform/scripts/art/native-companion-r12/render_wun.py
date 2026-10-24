"""Inspect exact decoded packed details with unchanged original textured base."""
import bpy,sys,argparse
from pathlib import Path
from mathutils import Vector
p=argparse.ArgumentParser();p.add_argument('--out',type=Path,required=True);p.add_argument('--base',type=Path,required=True);a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);a.out.mkdir(parents=True,exist_ok=True)
platform=Path(__file__).resolve().parents[3]
s=bpy.data.scenes.new('Wun packed inspection');bpy.context.window.scene=s
bpy.ops.import_scene.gltf(filepath=str(a.base))
before=set(s.objects)
bpy.ops.import_scene.gltf(filepath=str(platform/'art/native-companion-r12/wun/wun-inspect.glb'))
earned=[o for o in s.objects if o not in before and o.type=='MESH']
# glTF importer can leave a generated helper sphere; it is not delivered art.
for o in s.objects:
    if o.name.startswith('Icosphere'):o.hide_render=True
s.render.engine='CYCLES';s.cycles.samples=24;s.cycles.use_denoising=True
s.render.resolution_x=s.render.resolution_y=640;s.render.resolution_percentage=100
s.world=bpy.data.worlds.new('Soft studio');s.world.color=(.3,.3,.3)
s.view_settings.view_transform='AgX';s.render.film_transparent=True
for loc,power,size in [((3,-4,5),300,4),((-3,-2,3),150,3),((1,4,4),220,3)]:
    data=bpy.data.lights.new('Softbox','AREA');data.energy=power;data.shape='DISK';data.size=size;o=bpy.data.objects.new('Softbox',data);s.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,.8))-o.location).to_track_quat('-Z','Y').to_euler()
data=bpy.data.cameras.new('Camera');cam=bpy.data.objects.new('Camera',data);s.collection.objects.link(cam);s.camera=cam;data.type='ORTHO';data.ortho_scale=1.9
for mode in ['base','earned']:
    for o in earned:o.hide_render=mode=='base'
    for name,eye in [('front',(0,-5,1.9)),('side',(4,-2,1.8)),('back',(0,5,1.8)),('top',(0,-.1,6))]:
        cam.location=eye;cam.rotation_euler=(Vector((0,0,.8))-cam.location).to_track_quat('-Z','Y').to_euler()
        s.render.filepath=str(a.out/f'{mode}-{name}.png');bpy.ops.render.render(write_still=True)
