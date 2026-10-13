"""Batch the saved native station; no scenery generation or placement."""
from pathlib import Path
import bpy
from mathutils import Matrix

folder=Path(__file__).resolve().parents[3]/'art/island-world-r12'
source=bpy.data.scenes['POSN Train R12 Corrected Authoring'];bpy.context.window.scene=source
depsgraph=bpy.context.evaluated_depsgraph_get()
groups={name:[] for name in ['train-ground','train-decoration','train-detector','train-cargo','train-detector-lamp']}
for obj in source.objects:
    template=obj.name in {'train-cargo-source','train-detector-lamp-source'}
    if obj.type not in {'MESH','CURVE'} or (not template and (obj.hide_get() or obj.hide_render)):continue
    mesh=bpy.data.meshes.new_from_object(obj.evaluated_get(depsgraph),depsgraph=depsgraph)
    mesh.transform(obj.matrix_world)
    color=mesh.color_attributes.active_color
    if color is None:
        color=mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER')
        for face in mesh.polygons:
            rgba=mesh.materials[face.material_index].diffuse_color
            for loop in face.loop_indices:color.data[loop].color=rgba
    color.name='Color'
    name=obj.name.replace('-source','') if template else 'train-detector' if obj.name=='train-source-detector' else 'train-ground' if obj.name in {'train-grass','train-sand','train-shelf'} else 'train-decoration'
    groups[name].append(mesh)
for name in [*groups,'train-environment']:
    previous=bpy.data.objects.get(name)
    if previous:previous.name='previous-delivery-'+name
material=bpy.data.materials.new('Authored station vertex palette');material.use_nodes=True
vertex=material.node_tree.nodes.new('ShaderNodeVertexColor');vertex.layer_name='Color'
shader=material.node_tree.nodes.get('Principled BSDF');shader.inputs['Roughness'].default_value=.84
material.node_tree.links.new(vertex.outputs['Color'],shader.inputs['Base Color'])
scene=bpy.data.scenes.new('POSN-Train-Delivery');bpy.context.window.scene=scene
root=bpy.data.objects.new('train-environment',None);scene.collection.objects.link(root)
for name,meshes in groups.items():
    bpy.ops.object.select_all(action='DESELECT');objects=[]
    for mesh in meshes:
        mesh.materials.clear();mesh.materials.append(material)
        for face in mesh.polygons:face.material_index=0
        obj=bpy.data.objects.new('evaluated-authored-station-part',mesh);scene.collection.objects.link(obj);obj.select_set(True);objects.append(obj)
    bpy.context.view_layer.objects.active=objects[0]
    if len(objects)>1:bpy.ops.object.join()
    obj=objects[0];obj.name=name;obj.parent=None if name in {'train-cargo','train-detector-lamp'} else root;obj.matrix_world=Matrix.Identity(4);obj.data.validate(clean_customdata=False)
bpy.data.libraries.write(str(folder/'posn-train-delivery.blend'),{scene},fake_user=True,compress=True)
bpy.ops.export_scene.gltf(filepath=str(folder/'posn-train-raw.glb'),export_format='GLB',use_active_scene=True,export_yup=True,export_animations=False,export_cameras=False,export_lights=False)
print('Exported saved authored Train, independent learner cargo/lamp, no actors or answers.')
