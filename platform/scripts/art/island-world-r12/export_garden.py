"""Blender background export of the saved authored delivery scene (no generator).

blender --background platform/art/island-world-r12/garden-delivery-refined.blend \
  --python platform/scripts/art/island-world-r12/export_garden.py
"""
import contextlib
import io
from pathlib import Path

import bpy

platform = Path(__file__).resolve().parents[3]
scene = bpy.data.scenes['R12-Garden-Delivery']
bpy.context.window.scene = scene
bpy.ops.object.select_all(action='DESELECT')
model = scene.objects['GardenAuthored']
assert len([o for o in scene.objects if o.type == 'MESH']) == 1, 'Unexpected geometry in delivery scene'
model.select_set(True)
bpy.context.view_layer.objects.active = model
target = platform / 'art/island-world-r12/garden-authored-raw.glb'
with contextlib.redirect_stdout(io.StringIO()):
    bpy.ops.export_scene.gltf(filepath=str(target), export_format='GLB',
                             use_selection=True, use_active_scene=True,
                             export_apply=True, export_cameras=False,
                             export_lights=False, export_materials='EXPORT')
print(f'Exported {target} ({target.stat().st_size} bytes)')
