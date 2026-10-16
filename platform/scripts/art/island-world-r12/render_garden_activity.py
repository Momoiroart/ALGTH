"""Four-angle exact packed model inspection; layout is review-only, never runtime."""
import argparse
import sys
from pathlib import Path
import bpy
from mathutils import Vector

parser = argparse.ArgumentParser(); parser.add_argument('--out', type=Path, required=True)
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:]); args.out.mkdir(parents=True, exist_ok=True)
platform = Path(__file__).resolve().parents[3]
for obj in list(bpy.data.objects):
    if obj.name.startswith('activity-'): obj.name = 'preserved-' + obj.name
scene = bpy.data.scenes.new('Packed-Activity-Review'); bpy.context.window.scene = scene
bpy.ops.import_scene.gltf(filepath=str(platform / 'art/island-world-r12/garden-activity-inspect.glb'))
positions = {
    'plot': (-2.2,-1.8,0), 'seed': (0,-1.8,0), 'sprout': (2.2,-1.8,0),
    'look-stake': (-2.2,0,0), 'bed-stake': (0,0,0), 'lantern': (2.2,0,.2),
    'bed': (-2.2,1.8,0), 'link': (0,1.8,0), 'step': (2.2,1.8,0),
}
for name, position in positions.items(): scene.objects['activity-'+name].location = position
world = bpy.data.worlds.new('Warm activity studio'); world.use_nodes = True
world.node_tree.nodes['Background'].inputs[0].default_value = (.6,.65,.7,1)
world.node_tree.nodes['Background'].inputs[1].default_value = .5; scene.world = world
for name, eye, energy, size in [('key',(-4,-5,9),900,7),('fill',(4,3,7),650,6)]:
    light = bpy.data.lights.new(name,'AREA'); light.energy=energy; light.shape='DISK'; light.size=size
    obj=bpy.data.objects.new(name,light); scene.collection.objects.link(obj); obj.location=eye
    obj.rotation_euler=(-obj.location).to_track_quat('-Z','Y').to_euler()
data=bpy.data.cameras.new('Activity review camera'); camera=bpy.data.objects.new('Activity review camera',data)
scene.collection.objects.link(camera);scene.camera=camera;data.type='ORTHO';data.ortho_scale=7.1
scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=True
scene.render.film_transparent=True;scene.render.resolution_x=scene.render.resolution_y=1000;scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast'
for name,eye in [('reference',(5,-8,8)),('side',(8,-4,3)),('opposite',(-5,7,6)),('top',(0,0,12))]:
    camera.location=eye;camera.rotation_euler=(Vector((0,0,.2))-camera.location).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath=str(args.out/f'activity-{name}.png');bpy.ops.render.render(write_still=True)
