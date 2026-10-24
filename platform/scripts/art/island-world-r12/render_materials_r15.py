"""Four-angle exact packed material proof; no source mutation."""
import bpy,sys,argparse
from pathlib import Path
from mathutils import Vector
p=argparse.ArgumentParser();p.add_argument('--island',required=True);a=p.parse_args(sys.argv[sys.argv.index('--')+1:])
platform=Path(__file__).resolve().parents[3];out=Path('D:/prototype1/review/2026-10-13_materials-r15');out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(platform/f'art/island-materials-r15/{a.island}-inspect.glb'))
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=16;scene.cycles.use_denoising=True
scene.render.resolution_x=scene.render.resolution_y=640;scene.render.resolution_percentage=100
scene.world=bpy.data.worlds.new('Neutral studio');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.19,.24,.28,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.6
for name,pos,energy,size,color in [('key',(4,-6,9),1200,7,(1,.85,.69)),('fill',(-6,-2,5),650,6,(.65,.8,1)),('rim',(0,7,8),1000,5,(1,.94,.79))]:
 d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector((0,0,0))-o.location).to_track_quat('-Z','Y').to_euler()
d=bpy.data.cameras.new('Proof');o=bpy.data.objects.new('Proof',d);scene.collection.objects.link(o);scene.camera=o;d.type='ORTHO';d.ortho_scale=13
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast'
for name,eye in [('reference',(9,-12,12)),('side',(13,0,3)),('opposite',(-9,12,9)),('top',(0,0,20))]:
 o.location=eye;o.rotation_euler=(Vector((0,0,1))-o.location).to_track_quat('-Z','Y').to_euler();scene.render.filepath=str(out/f'{a.island}-{name}.png');bpy.ops.render.render(write_still=True)
