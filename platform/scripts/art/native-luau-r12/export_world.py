"""Export saved, editable Luau art by semantic ownership; never generates scenery."""
from pathlib import Path
import bpy
from mathutils import Matrix
folder=Path(__file__).resolve().parents[3]/'art/native-luau-r12'
source=bpy.data.scenes['Luau Workshop R12 Authoring'];bpy.context.window.scene=source
bpy.context.view_layer.update();deps=bpy.context.evaluated_depsgraph_get()
groups={o['semantic']:[] for o in source.objects if 'semantic' in o}
for obj in source.objects:
    if obj.type not in {'MESH','CURVE'} or obj.hide_render:continue
    ancestor=obj.parent
    while ancestor and 'semantic' not in ancestor:ancestor=ancestor.parent
    if ancestor is None:raise RuntimeError('Unowned art: '+obj.name)
    mesh=bpy.data.meshes.new_from_object(obj.evaluated_get(deps),depsgraph=deps)
    mesh.transform(obj.matrix_world)
    colors=mesh.color_attributes.active_color
    if colors is None:
        colors=mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER')
        for face in mesh.polygons:
            rgba=mesh.materials[face.material_index].diffuse_color
            for loop in face.loop_indices:colors.data[loop].color=rgba
    colors.name='Color';groups[ancestor['semantic']].append(mesh)
material=bpy.data.materials.new('Luau authored vertex palette');material.use_nodes=True
shader=material.node_tree.nodes.get('Principled BSDF');shader.inputs['Roughness'].default_value=.8
vertex=material.node_tree.nodes.new('ShaderNodeVertexColor');vertex.layer_name='Color'
material.node_tree.links.new(vertex.outputs['Color'],shader.inputs['Base Color'])
scene=bpy.data.scenes.new('Luau Delivery');bpy.context.window.scene=scene
nodes={}
for name in groups:
    node=bpy.data.objects.new(name,None);scene.collection.objects.link(node);nodes[name]=node
    if name in ['Platform','Platform2']:node.parent=nodes['Bridge']
    if not groups[name]:continue
    bpy.ops.object.select_all(action='DESELECT');objects=[]
    for mesh in groups[name]:
        mesh.materials.clear();mesh.materials.append(material)
        for face in mesh.polygons:face.material_index=0
        obj=bpy.data.objects.new('Saved authored part',mesh);scene.collection.objects.link(obj);obj.select_set(True);objects.append(obj)
    bpy.context.view_layer.objects.active=objects[0]
    if len(objects)>1:bpy.ops.object.join()
    obj=objects[0];obj.name=name+'Surfaces';obj.parent=node;obj.matrix_world=Matrix.Identity(4)
bpy.data.libraries.write(str(folder/'luau-delivery.blend'),{scene},fake_user=True,compress=True)
bpy.ops.export_scene.gltf(filepath=str(folder/'luau-raw.glb'),export_format='GLB',use_active_scene=True,export_yup=True,export_animations=False,export_cameras=False,export_lights=False)
