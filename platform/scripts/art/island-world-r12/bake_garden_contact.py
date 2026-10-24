"""Bake short-range static contact shading onto the exact packed garden mesh.

No generated scenery, topology change, texture bake, actors or runtime change.
The existing accepted model/source remains untouched; this writes an AO candidate.
"""
import hashlib
import json
import math
from pathlib import Path
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

folder = Path(__file__).resolve().parents[3] / 'art/island-world-r12'
scene = bpy.data.scenes.new('Garden-Contact-Delivery')
bpy.context.window.scene = scene
bpy.ops.import_scene.gltf(filepath=str(folder / 'garden-packed-inspect.glb'))
bpy.context.view_layer.update()
objects = [o for o in scene.objects if o.type == 'MESH']
vertices, faces = [], []
for obj in objects:
    offset = len(vertices)
    vertices.extend(obj.matrix_world @ v.co for v in obj.data.vertices)
    faces.extend(tuple(offset+i for i in face.vertices) for face in obj.data.polygons)
tree = BVHTree.FromPolygons(vertices, faces, all_triangles=False)
radius, strength, floor, sample_count = .60, .62, .72, 32
directions = []
for i in range(sample_count):
    r = math.sqrt((i+.5)/sample_count)
    theta = i * 2.399963229728653
    directions.append(Vector((r*math.cos(theta),r*math.sin(theta),math.sqrt(1-r*r))))
factors = []
for obj in objects:
    mesh = obj.data
    old = mesh.color_attributes.get('ContactAO')
    if old: mesh.color_attributes.remove(old)
    color = mesh.color_attributes.new(name='ContactAO',type='BYTE_COLOR',domain='POINT')
    mesh.color_attributes.active_color = color
    normal_matrix = obj.matrix_world.to_3x3().inverted().transposed()
    contact_materials = {'grass','Authored warm soil','stone-light','wood-light'}
    eligible = {v for p in mesh.polygons if mesh.materials[p.material_index].name in contact_materials for v in p.vertices}
    for vertex in mesh.vertices:
        point = obj.matrix_world @ vertex.co
        normal = (normal_matrix @ vertex.normal).normalized()
        if vertex.index not in eligible or normal.z <= .65:
            color.data[vertex.index].color = (1,1,1,1)
            factors.append(1)
            continue
        rotation = Vector((0,0,1)).rotation_difference(normal)
        occlusion = 0
        for direction in directions:
            ray = rotation @ direction
            hit, _, _, distance = tree.ray_cast(point+normal*.005,ray,radius)
            if hit is not None: occlusion += (1-distance/radius)**2
        orientation = min(1,(normal.z-.65)/.25)
        factor = max(floor,1-strength*orientation*occlusion/sample_count)
        color.data[vertex.index].color = (factor,factor,factor,1)
        factors.append(color.data[vertex.index].color[0])
    obj['contact_shading'] = 'Static COLOR_0;32 cosine rays;radius0.60m;floor0.72;preserves material paint'
bpy.ops.object.select_all(action='SELECT')
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'garden-contact-delivery.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(folder/'garden-contact-raw.glb'),export_format='GLB',
    use_active_scene=True,export_yup=True,export_animations=False,export_cameras=False,
    export_lights=False,export_vertex_color='NAME',export_vertex_color_name='ContactAO',export_all_vertex_colors=False)
report = {'sourcePackedSha256':hashlib.sha256((folder/'garden-packed.glb').read_bytes()).hexdigest(),
    'sourceInspectionSha256':hashlib.sha256((folder/'garden-packed-inspect.glb').read_bytes()).hexdigest(),
    'samples':sample_count,'radiusMetres':radius,'strength':strength,'floor':floor,
    'vertexCount':len(factors),'triangleCount':sum(len(p.vertices)-2 for o in objects for p in o.data.polygons),
    'minimum':min(factors),'mean':sum(factors)/len(factors),'below0_98':sum(x<.98 for x in factors),
    'statistics':'Stored normalized BYTE_COLOR values; only upward-facing grass/soil/paver/bench contacts. Shore sides, foam, foliage, flowers and glow excluded.',
    'limits':'Static candidate only. Short-range contacts, no directional shadow/actor shadow; originals retained. No extra textures or topology edits.'}
(folder/'garden-contact-bake.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
