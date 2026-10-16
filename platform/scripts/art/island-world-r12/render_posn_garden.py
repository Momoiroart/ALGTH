"""Inspect decoded exact packed environment from five honest offline viewpoints."""
import argparse
import math
import sys
from pathlib import Path
import bpy
from mathutils import Vector

parser = argparse.ArgumentParser()
parser.add_argument('--out', type=Path, required=True)
parser.add_argument('--asset', default='posn-garden-packed-inspect.glb')
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
args.out.mkdir(parents=True, exist_ok=True)
platform = Path(__file__).resolve().parents[3]
source = bpy.data.scenes['POSN Garden Authored']
scene = bpy.data.scenes.new('Packed-POSN-Garden-Review')
bpy.context.window.scene = scene
bpy.ops.import_scene.gltf(filepath=str(platform / 'art/island-world-r12' / args.asset))
scene.world = source.world
for name in ['POSN-review-camera', 'POSN-warm-key', 'POSN-soft-fill']:
    original = source.objects[name]
    copy = original.copy(); copy.data = original.data.copy()
    scene.collection.objects.link(copy)
    if copy.type == 'CAMERA': scene.camera = copy
scene.render.engine = 'CYCLES'; scene.cycles.use_denoising = True
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = 'AgX'; scene.view_settings.look = 'AgX - Medium High Contrast'
camera = scene.camera
views = [
    ('overview', (27,-29,32), (0,9,.2), 48, 900,1100),
    ('side', (32,9,9), (0,9,.4), 46, 1100,650),
    ('opposite', (-27,42,30), (0,9,.2), 48, 900,1100),
    ('top', (0,9,50), (0,9,0), 45, 700,1100),
    ('corridor', (0,-4.9,2.9), (0,1.4,0), None, 1100,700),
]
for name, eye, target, scale, width, height in views:
    camera.data.type = 'ORTHO' if scale else 'PERSP'
    if scale: camera.data.ortho_scale = scale
    else:
        camera.data.sensor_fit = 'VERTICAL'; camera.data.sensor_height = 24
        camera.data.lens = 24 / (2 * math.tan(math.radians(38) / 2))
    camera.location = eye
    camera.rotation_euler = (Vector(target) - camera.location).to_track_quat('-Z','Y').to_euler()
    scene.render.resolution_x = width; scene.render.resolution_y = height
    scene.cycles.samples = 24 if name == 'overview' else 16
    scene.render.filepath = str(args.out / f'posn-garden-{name}.png')
    bpy.ops.render.render(write_still=True)
