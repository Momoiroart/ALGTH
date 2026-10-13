"""Export only the saved earned mesh and compatible rest skeleton, never base art."""
from pathlib import Path
import bpy
folder=Path(__file__).resolve().parents[3]/'art/native-companion-r12/wun'
source=bpy.data.scenes['Wun Earned R12 Authoring']
bpy.context.window.scene=source
base=next(o for o in source.objects if o.type=='ARMATURE')
detail=source.objects['Wun Earned Details']
scene=bpy.data.scenes.new('Wun Earned Delivery');bpy.context.window.scene=scene
rig=base.copy();rig.data=base.data.copy();rig.animation_data_clear();rig.name='WunEarnedSkeleton'
scene.collection.objects.link(rig)
for bone in rig.pose.bones:
    bone.matrix_basis.identity()
mesh=detail.copy();mesh.data=detail.data.copy();scene.collection.objects.link(mesh)
mesh.parent=rig
for modifier in mesh.modifiers:
    if modifier.type=='ARMATURE':modifier.object=rig
bpy.context.view_layer.update()
bpy.data.libraries.write(str(folder/'wun-delivery.blend'),{scene},fake_user=True,compress=True)
bpy.ops.export_scene.gltf(filepath=str(folder/'wun-raw.glb'),export_format='GLB',use_active_scene=True,export_yup=True,export_animations=False,export_cameras=False,export_lights=False)
