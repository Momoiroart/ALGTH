"""Offline boat composition from decoded shipped files. No application QA."""
import argparse, bpy, math, sys
from pathlib import Path
from mathutils import Vector

parser=argparse.ArgumentParser();parser.add_argument('--derived',required=True);parser.add_argument('--out',required=True)
args=parser.parse_args(sys.argv[sys.argv.index('--')+1:]);out=Path(args.out);out.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def load(name):
    before=set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=str(Path(args.derived)/(name+'.glb')))
    objects=set(bpy.context.scene.objects)-before
    root=bpy.data.objects.new(name+'-placement',None);bpy.context.collection.objects.link(root)
    for obj in objects:
        if obj.parent not in objects:obj.parent=root
    return root,objects
boat,_=load('boat');boat.rotation_euler.z=math.pi
traveller,objects=load('traveller');bpy.context.view_layer.update()
depsgraph=bpy.context.evaluated_depsgraph_get()
bone_shapes={b.custom_shape for o in objects if o.type=='ARMATURE' for b in o.pose.bones if b.custom_shape}
points=[o.matrix_world@v.co for o in objects if o.type=='MESH' and not o.hide_render and o not in bone_shapes for v in o.evaluated_get(depsgraph).data.vertices]
bottom=min(v.z for v in points);height=max(v.z for v in points)-bottom
traveller.scale=(1.15/height,)*3;traveller.location=(0,.12,.265-bottom*1.15/height);traveller.rotation_euler.z=math.pi
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=12;scene.cycles.use_denoising=True
scene.render.resolution_x=720;scene.render.resolution_y=640;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.view_settings.view_transform='Standard'
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.19,.27,.35,1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value=.6
target=Vector((0,0,.7))
for position,power in [((-3,-4,6),650),((3,2,4),500)]:
    bpy.ops.object.light_add(type='AREA',location=position);lamp=bpy.context.object;lamp.data.energy=power;lamp.data.size=5
    lamp.rotation_euler=(target-lamp.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add();camera=bpy.context.object;scene.camera=camera;camera.data.type='ORTHO';camera.data.ortho_scale=4.8
for name,position in [('front',(3,5,3)),('back',(-3,-5,3)),('side',(5,0,2)),('top',(0,-.1,7))]:
    camera.location=position;camera.rotation_euler=(target-camera.location).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath=str(out/(name+'.png'));bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'composition.blend'))
