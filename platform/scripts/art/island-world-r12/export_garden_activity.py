"""Batch saved editable activity forms into one vertex-colored primitive each.

This evaluates native control cages and packs material colors; it does not create
props, learner rows, answers, scenery, or runtime state.
"""
from pathlib import Path
import bpy
from mathutils import Matrix

folder = Path(__file__).resolve().parents[3] / 'art/island-world-r12'
source = bpy.data.scenes['Garden Activity Authoring']
bpy.context.window.scene = source
# Tiny repeated props use a measured delivery LOD. Editable subdivision/bevel
# settings are restored after evaluation; the artist source remains intact.
restore = []
for obj in source.objects:
    for modifier in obj.modifiers:
        if modifier.type == 'SUBSURF':
            restore.append((modifier, 'levels', modifier.levels)); modifier.levels = 0
        elif modifier.type == 'BEVEL':
            restore.append((modifier, 'segments', modifier.segments)); modifier.segments = 1
            if obj.name.startswith('lantern-'):
                restore.append((modifier, 'show_viewport', modifier.show_viewport)); modifier.show_viewport = False
    if obj.type == 'CURVE':
        restore += [(obj.data, 'resolution_u', obj.data.resolution_u),
                    (obj.data, 'bevel_resolution', obj.data.bevel_resolution)]
        obj.data.resolution_u = 2; obj.data.bevel_resolution = 0
bpy.context.view_layer.update()
depsgraph = bpy.context.evaluated_depsgraph_get()
groups = {}
for root in [o for o in source.objects if o.type == 'EMPTY' and o.name.startswith('activity-')]:
    assert root.matrix_world == Matrix.Identity(4)
    items = []
    for obj in root.children_recursive:
        if obj.type not in {'MESH', 'CURVE'}: continue
        mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(depsgraph), depsgraph=depsgraph)
        mesh.transform(obj.matrix_world)
        color = mesh.color_attributes.new(name='Color', type='BYTE_COLOR', domain='CORNER')
        for face in mesh.polygons:
            rgba = mesh.materials[face.material_index].diffuse_color
            for loop in face.loop_indices: color.data[loop].color = rgba
        items.append(mesh)
    assert items, root.name
    groups[root.name] = items
assert len(groups) == 9
for owner, attribute, value in restore: setattr(owner, attribute, value)
material = bpy.data.materials.new('Authored activity vertex palette')
material.use_nodes = True
nodes = material.node_tree.nodes
vertex = nodes.new('ShaderNodeVertexColor'); vertex.layer_name = 'Color'
shader = nodes.get('Principled BSDF'); shader.inputs['Roughness'].default_value = .84
material.node_tree.links.new(vertex.outputs['Color'], shader.inputs['Base Color'])
scene = bpy.data.scenes.new('Garden-Activity-Delivery')
bpy.context.window.scene = scene
for name, meshes in groups.items():
    bpy.data.objects[name].name = 'source-' + name
    bpy.ops.object.select_all(action='DESELECT')
    copies = []
    for mesh in meshes:
        mesh.materials.clear(); mesh.materials.append(material)
        for face in mesh.polygons: face.material_index = 0
        obj = bpy.data.objects.new('delivery-control-cage', mesh)
        scene.collection.objects.link(obj); obj.select_set(True); copies.append(obj)
    bpy.context.view_layer.objects.active = copies[0]
    bpy.ops.object.join()
    copies[0].name = name; copies[0].matrix_world = Matrix.Identity(4)
    copies[0].data.validate(clean_customdata=False)
bpy.data.libraries.write(str(folder / 'garden-activity-delivery.blend'), {scene}, fake_user=True, compress=True)
bpy.ops.export_scene.gltf(filepath=str(folder / 'garden-activity-raw.glb'), export_format='GLB',
                         use_active_scene=True, export_yup=True, export_animations=False,
                         export_cameras=False, export_lights=False)
print('Exported nine identity-root vertex-colored activity templates.')
