"""Batch an existing authored POSN garden. No scenery is generated here.

Open posn-garden-authored.blend and run this script in Blender. Source control
cages remain in the authoring file; only evaluated delivery copies are joined.
"""
from pathlib import Path

import bpy
from mathutils import Matrix

folder = Path(__file__).resolve().parents[3] / 'art/island-world-r12'
source = bpy.data.scenes['POSN Garden Authored']
bpy.context.window.scene = source
objects = list(source.objects)
depsgraph = bpy.context.evaluated_depsgraph_get()

def ancestry(obj, name):
    while obj:
        if obj.name == name:
            return True
        obj = obj.parent
    return False

groups = {'garden-ground': [], 'garden-rich': [], 'garden-static-decor': []}
lamps = []
for obj in objects:
    if obj.type not in {'MESH', 'CURVE'} or obj.hide_render:
        continue
    evaluated = obj.evaluated_get(depsgraph)
    mesh = bpy.data.meshes.new_from_object(evaluated, depsgraph=depsgraph)
    item = (obj.name, mesh, obj.matrix_world.copy())
    if obj.name.startswith('garden-lantern-'):
        lamps.append(item)
    elif ancestry(obj, 'garden-ground'):
        groups['garden-ground'].append(item)
    elif ancestry(obj, 'garden-rich'):
        groups['garden-rich'].append(item)
    else:
        groups['garden-static-decor'].append(item)
assert len(lamps) == 8

# Preserve source nodes in this separate delivery document without name clashes.
for name in ['garden-environment', 'garden-ground', 'garden-rich'] + [x[0] for x in lamps]:
    bpy.data.objects[name].name = 'source-' + name
delivery = bpy.data.scenes.new('POSN-Garden-Delivery')
bpy.context.window.scene = delivery
root = bpy.data.objects.new('garden-environment', None)
delivery.collection.objects.link(root)
for name, items in groups.items():
    bpy.ops.object.select_all(action='DESELECT')
    copies = []
    for original_name, mesh, matrix in items:
        mesh.transform(matrix)
        copy = bpy.data.objects.new('delivery-' + original_name, mesh)
        delivery.collection.objects.link(copy)
        copy.select_set(True)
        copies.append(copy)
    bpy.context.view_layer.objects.active = copies[0]
    bpy.ops.object.join()
    copies[0].name = name
    copies[0].parent = root
    copies[0].matrix_world = Matrix.Identity(4)
    copies[0].data.validate(clean_customdata=False)
for name, mesh, matrix in lamps:
    lamp = bpy.data.objects.new(name, mesh)
    delivery.collection.objects.link(lamp)
    lamp.parent = root
    lamp.matrix_world = matrix
bpy.data.libraries.write(str(folder / 'posn-garden-delivery.blend'), {delivery},
                         fake_user=True, compress=True)
bpy.ops.export_scene.gltf(filepath=str(folder / 'posn-garden-raw.glb'),
                         export_format='GLB', use_active_scene=True,
                         export_animations=False, export_yup=True,
                         export_cameras=False, export_lights=False)
print('Exported three material-batched groups and eight independent glow nodes.')
