"""Batch existing authored Fog cove pieces; no scenery generation or placement."""
from pathlib import Path
import bpy
from mathutils import Matrix

folder=Path(__file__).resolve().parents[3]/'art/island-world-r12'
source=bpy.data.scenes['Mok Mist Cove Authoring'];bpy.context.window.scene=source
bpy.context.view_layer.update();depsgraph=bpy.context.evaluated_depsgraph_get()
groups={'fog-ground':[],'fog-decoration':[],'fog-lantern-glow':[]}
for obj in source.objects:
    if obj.type not in {'MESH','CURVE'} or obj.hide_get() or obj.hide_render:continue
    mesh=bpy.data.meshes.new_from_object(obj.evaluated_get(depsgraph),depsgraph=depsgraph)
    mesh.transform(obj.matrix_world)
    color=mesh.color_attributes.active_color
    if color is None:
        color=mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER')
        for face in mesh.polygons:
            rgba=mesh.materials[face.material_index].diffuse_color
            for loop in face.loop_indices:color.data[loop].color=rgba
    color.name='Color'
    group='fog-ground' if obj.name.startswith(('fog-grass','fog-sand','fog-shelf')) else 'fog-lantern-glow' if obj.name.startswith('warm-lantern-core') else 'fog-decoration'
    groups[group].append(mesh)
material=bpy.data.materials.new('Authored mist cove vertex palette');material.use_nodes=True
nodes=material.node_tree.nodes;vertex=nodes.new('ShaderNodeVertexColor');vertex.layer_name='Color'
shader=nodes.get('Principled BSDF');shader.inputs['Roughness'].default_value=.86
material.node_tree.links.new(vertex.outputs['Color'],shader.inputs['Base Color'])
glow=material.copy();glow.name='Warm wayfinder lantern glass'
glow.node_tree.nodes.get('Principled BSDF').inputs['Emission Color'].default_value=(1,.63,.2,1)
glow.node_tree.nodes.get('Principled BSDF').inputs['Emission Strength'].default_value=.7
scene=bpy.data.scenes.new('Fog-Delivery');bpy.context.window.scene=scene
root=bpy.data.objects.new('fog-environment',None);scene.collection.objects.link(root)
for name,meshes in groups.items():
    bpy.ops.object.select_all(action='DESELECT');objects=[]
    for mesh in meshes:
        mesh.materials.clear();mesh.materials.append(glow if name=='fog-lantern-glow' else material)
        for face in mesh.polygons:face.material_index=0
        obj=bpy.data.objects.new('evaluated-authored-part',mesh);scene.collection.objects.link(obj);obj.select_set(True);objects.append(obj)
    bpy.context.view_layer.objects.active=objects[0]
    if len(objects)>1:bpy.ops.object.join()
    obj=objects[0];obj.name=name;obj.parent=root;obj.matrix_world=Matrix.Identity(4);obj.data.validate(clean_customdata=False)
bpy.data.libraries.write(str(folder/'fog-delivery.blend'),{scene},fake_user=True,compress=True)
bpy.ops.export_scene.gltf(filepath=str(folder/'fog-raw.glb'),export_format='GLB',use_active_scene=True,
    export_yup=True,export_animations=False,export_cameras=False,export_lights=False)
print('Exported saved native Fog cove: ground plus decorative palette, no characters or lesson answers.')
