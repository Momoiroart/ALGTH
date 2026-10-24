"""Batch the existing hand-shaped native route models; never generates scenery."""
from pathlib import Path
import bpy
from mathutils import Matrix
folder=Path(__file__).resolve().parents[3]/'art/island-world-r12'
source=bpy.data.scenes['Authored Route Coast'];bpy.context.window.scene=source
depsgraph=bpy.context.evaluated_depsgraph_get()
groups={'route-coast':[o for o in source.objects if o.name.startswith('headland-')],'route-buoy':[bpy.data.objects['authored-route-buoy']]}
for name in groups:
    previous=bpy.data.objects.get(name)
    if previous:previous.name='previous-delivery-'+name
scene=bpy.data.scenes.new('Route Delivery');bpy.context.window.scene=scene
for name,originals in groups.items():
    objects=[];bpy.ops.object.select_all(action='DESELECT')
    for original in originals:
        mesh=bpy.data.meshes.new_from_object(original.evaluated_get(depsgraph),depsgraph=depsgraph)
        obj=bpy.data.objects.new('evaluated-native-route-part',mesh);obj.data.transform(original.matrix_world);obj.matrix_world=Matrix.Identity(4)
        scene.collection.objects.link(obj);obj.select_set(True);objects.append(obj)
    bpy.context.view_layer.objects.active=objects[0]
    if len(objects)>1:bpy.ops.object.join()
    objects[0].name=name
bpy.data.libraries.write(str(folder/'route-delivery.blend'),{scene},fake_user=True,compress=True)
bpy.ops.export_scene.gltf(filepath=str(folder/'route-raw.glb'),export_format='GLB',use_active_scene=True,export_yup=True,export_animations=False,export_cameras=False,export_lights=False)
print('Exported existing authored route: ten ridges plus one separate buoy.')
