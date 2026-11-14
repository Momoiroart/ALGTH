"""Renders Pong's 2D game frames from Blender (P2 games, 14 Nov 2026). The render setup recorded from the session that made
the committed sprite-src frames, so the sheet can be made again.

Run inside Blender (Blender MCP or the command line), on the committed pong-delivery.blend; it does not save the file:
  blender -b art/pong-cheer/pong-delivery.blend --python scripts/art/pong_sprite_frames.py -- art/pong-cheer/sprite-src
Then pack the strips with pong_sprites.py (same folder).

Setup: camera PicCam (70 mm, at 1.79, -4.02, 1.2), three area lights (Key, Fill, Rim), world grey at 0.3, EEVEE 64 samples,
AgX, transparent film, 640x900 at 45% cropped to the border x .10-.87, y .09-.86. Every second frame of each clip (24 fps
clip, so 12 fps in the game): idle-01 is the rest pose; walk-01..12 with Pong turned 1.2 rad to face right; cheer-01..19;
look-again-01..25.
"""
import sys
from pathlib import Path

import bpy

CLIPS = {'walk': (12, 1.2), 'cheer': (19, 0.0), 'look-again': (25, 0.0)}
LIGHTS = {
    'Key': ((-2.2, -2.6, 3.0), (1.0183, 0.0, -0.7023), 420.0, (1.0, 0.93, 0.82), 2.0),
    'Fill': ((2.6, -2.0, 1.6), (1.3606, 0.0, 0.9151), 70.0, (0.82, 0.88, 1.0), 2.5),
    'Rim': ((0.8, 2.6, 2.6), (1.0122, 0.0, 2.8431), 220.0, (1.0, 0.95, 0.9), 1.5),
}


def setup(scene: bpy.types.Scene) -> None:
    cam = bpy.data.objects.get('PicCam')
    if cam is None:
        cam = bpy.data.objects.new('PicCam', bpy.data.cameras.new('PicCam'))
        scene.collection.objects.link(cam)
    cam.location = (1.789641, -4.0196, 1.2)
    cam.rotation_euler = (1.504103, 0.0, 0.409823)
    cam.data.type, cam.data.lens = 'PERSP', 70.0
    scene.camera = cam
    for name, (loc, rot, energy, color, size) in LIGHTS.items():
        light = bpy.data.objects.get(name)
        if light is None:
            light = bpy.data.objects.new(name, bpy.data.lights.new(name, 'AREA'))
            scene.collection.objects.link(light)
        light.location, light.rotation_euler = loc, rot
        light.data.energy, light.data.color, light.data.size, light.data.shape = energy, color, size, 'SQUARE'
    world = scene.world or bpy.data.worlds.new('W')
    scene.world = world
    world.use_nodes = True
    background = world.node_tree.nodes.get('Background')
    background.inputs[0].default_value = (0.8, 0.78, 0.75, 1.0)
    background.inputs[1].default_value = 0.3
    render = scene.render
    render.engine = 'BLENDER_EEVEE'
    scene.eevee.taa_render_samples = 64
    scene.view_settings.view_transform, scene.view_settings.look, scene.view_settings.exposure = 'AgX', 'None', 0.0
    render.resolution_x, render.resolution_y, render.resolution_percentage = 640, 900, 45
    render.use_border, render.use_crop_to_border = True, True
    render.border_min_x, render.border_max_x, render.border_min_y, render.border_max_y = 0.10, 0.87, 0.09, 0.86
    render.film_transparent = True
    render.fps = 24
    render.image_settings.file_format, render.image_settings.color_mode = 'PNG', 'RGBA'


def shoot(scene: bpy.types.Scene, path: Path) -> None:
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)


def main(out: Path) -> None:
    out.mkdir(parents=True, exist_ok=True)
    scene = bpy.context.scene
    setup(scene)
    rig = next(o for o in scene.objects if o.type == 'ARMATURE')
    rig.animation_data_create()
    rig.animation_data.action = None
    for bone in rig.pose.bones:
        bone.location, bone.rotation_quaternion, bone.rotation_euler, bone.scale = (0, 0, 0), (1, 0, 0, 0), (0, 0, 0), (1, 1, 1)
    rig.rotation_euler = (0.0, 0.0, 0.0)
    scene.frame_set(1)
    shoot(scene, out / 'idle-01.png')
    for clip, (count, turn) in CLIPS.items():
        rig.animation_data.action = bpy.data.actions[clip]
        rig.rotation_euler = (0.0, 0.0, turn)
        for index in range(count):
            scene.frame_set(1 + index * 2)
            shoot(scene, out / f'{clip}-{index + 1:02d}.png')
    rig.rotation_euler = (0.0, 0.0, 0.0)


if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['art/pong-cheer/sprite-src']
    main(Path(argv[0]))
