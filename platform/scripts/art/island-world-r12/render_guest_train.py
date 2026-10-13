"""Review only: exact packed authored guest station, source-derived cameras."""
import argparse, math, sys
from pathlib import Path
import bpy
from mathutils import Vector

p = argparse.ArgumentParser()
p.add_argument('--out', type=Path, required=True)
a = p.parse_args(sys.argv[sys.argv.index('--') + 1:])
a.out.mkdir(parents=True, exist_ok=True)
platform = Path(__file__).resolve().parents[3]
with bpy.data.libraries.load(str(platform/'art/island-world-r12/meadow-authored.blend'), link=False) as (library, loaded):
    loaded.scenes = ['Longan Meadow Authoring']
source = loaded.scenes[0]
scene = bpy.data.scenes.new('Packed-Guest-Train-Review')
bpy.context.window.scene = scene
bpy.ops.import_scene.gltf(filepath=str(platform/'art/island-world-r12/guest-train-inspect.glb'))
scene.world = source.world
for original in source.objects:
    if original.type in {'CAMERA', 'LIGHT'}:
        obj = original.copy(); obj.data = original.data.copy()
        scene.collection.objects.link(obj)
        if obj.type == 'CAMERA': scene.camera = obj
scene.render.engine = 'CYCLES'; scene.cycles.use_denoising = True
scene.render.film_transparent = True; scene.render.resolution_percentage = 100
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
camera = scene.camera; camera.data.type = 'ORTHO'; camera.data.ortho_scale = 13
for name, eye, target in [
    ('reference', (9,-12,8), (0,0,1)), ('side', (-13,-4,5), (0,0,1)),
    ('opposite', (-9,12,8), (0,0,1)), ('top', (0,0,17), (0,0,0))]:
    camera.location = eye
    camera.rotation_euler = (Vector(target)-camera.location).to_track_quat('-Z','Y').to_euler()
    scene.render.resolution_x = scene.render.resolution_y = 1024 if name == 'reference' else 640
    scene.cycles.samples = 32 if name == 'reference' else 16
    scene.render.filepath = str(a.out/f'guest-train-packed-{name}.png')
    bpy.ops.render.render(write_still=True)

# Three.js X,Y,Z -> Blender X,-Z,Y. These are scene.ts settled arrival/demo
# cameras; character poses, dynamic trains, captions, fog remain runtime checks.
camera.data.type = 'PERSP'; camera.data.sensor_fit = 'VERTICAL'; camera.data.sensor_height = 24
phone_z = max(9, 6/(2*math.tan(math.radians(48)/2)*(390/640)))
views = [
 ('arrival', (4.05,-10.2,3.15), (-.45,-2.7,1.35), 960,540,0),
 ('arrival-phone', (2.75,-13.2,2.15), (-.45,-2.7,1.35), 390,640,-.18),
 ('demo', (4.5,-10.3,4.55), (1.8,-.3,1.35), 960,540,0),
 ('demo-phone', (.5,-(.3+phone_z),3.15), (0,-.3,1.35), 390,640,-.18),
]
for name, eye, target, width, height, shift in views:
    camera.data.lens = 24/(2*math.tan(math.radians(48)/2)); camera.data.shift_y = shift
    camera.location = eye
    camera.rotation_euler = (Vector(target)-camera.location).to_track_quat('-Z','Y').to_euler()
    scene.render.resolution_x = width; scene.render.resolution_y = height; scene.cycles.samples = 16
    scene.render.filepath = str(a.out/f'guest-train-packed-{name}.png')
    bpy.ops.render.render(write_still=True)
