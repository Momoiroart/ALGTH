"""Four-angle offline review of exact packed geometry and decoded delivery pixels.

Run Blender with garden-delivery-refined.blend, then this script -- --out <folder>.
This source does not start a browser or change runtime assets.
"""
import argparse
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

parser = argparse.ArgumentParser()
parser.add_argument('--out', type=Path, required=True)
parser.add_argument('--view', choices=['reference', 'side', 'opposite', 'top'])
parser.add_argument('--asset', default='garden-packed-inspect.glb')
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
args.out.mkdir(parents=True, exist_ok=True)
platform = Path(__file__).resolve().parents[3]
source = bpy.context.scene
scene = bpy.data.scenes.new('Packed-Garden-Review')
bpy.context.window.scene = scene
bpy.ops.import_scene.gltf(filepath=str(platform / 'art/island-world-r12' / args.asset))
scene.world = source.world
for name in ['R12-review-camera', 'R12-warm-key', 'R12-soft-fill']:
    original = bpy.data.objects[name]
    copy = original.copy()
    copy.data = original.data.copy()
    scene.collection.objects.link(copy)
    if copy.type == 'CAMERA':
        scene.camera = copy
scene.render.engine = 'CYCLES'
scene.cycles.use_denoising = True
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
camera = scene.camera
camera.data.type = 'ORTHO'

views = [('reference', None, None), ('side', 0, 13),
         ('opposite', 225, 35), ('top', -90, 88)]
for name, azimuth, elevation in views:
    if args.view and name != args.view:
        continue
    if name == 'reference':
        target = Vector((0, .2, .8))
        camera.location = (9, -12, 10)
        camera.data.ortho_scale = 12.2
        size, samples = 1024, 32
    else:
        target = Vector((0, .1, .9))
        a, e = math.radians(azimuth), math.radians(elevation)
        camera.location = target + Vector((14 * math.cos(e) * math.cos(a),
                                           14 * math.cos(e) * math.sin(a),
                                           14 * math.sin(e)))
        camera.data.ortho_scale = 12
        size, samples = 640, 16
    camera.rotation_euler = (target - camera.location).to_track_quat('-Z', 'Y').to_euler()
    scene.cycles.samples = samples
    scene.render.resolution_x = scene.render.resolution_y = size
    scene.render.filepath = str(args.out / f'garden-packed-{name}.png')
    bpy.ops.render.render(write_still=True)
