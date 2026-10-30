"""Non-destructive Waterhole material/rock test, using recorded licensed sources."""
import bpy, importlib.util
from pathlib import Path
from mathutils import Vector
HERE=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('safari',HERE/'author_first_look.py')
a=importlib.util.module_from_spec(spec);spec.loader.exec_module(a)
folder=a.OUT.parent/'waterhole-sourcing'
with bpy.data.libraries.load(str(folder/'asset-audition.blend'),link=False) as (src,dst):
    dst.scenes=src.scenes;dst.materials=[n for n in src.materials if n=='brown_mud_dry']
assets=dst.scenes[0];soil=dst.materials[0]
with bpy.data.libraries.load(str(a.OUT.parent/'waterhole-revision'/'waterhole-terrain-study.blend'),link=False) as (src,dst):dst.scenes=src.scenes
scene=dst.scenes[0];scene.name='Waterhole sourced material test';bpy.context.window.scene=scene
for source_name,pos,size,angle in [
    ('Object_4',(.3,2.75,.85),1.4,.3),('Object_14',(1.1,2.7,.8),1.05,-.4),
    ('Object_24',(3.8,-1.2,.28),.45,.1),('Object_24',(3.9,-.6,.30),.32,.8),
    ('Object_14',(1.1,.3,.34),.50,.9),('Object_24',(-3.8,-1.2,.38),.48,-.4)]:
    src=assets.objects.get(source_name)
    if src is None:raise RuntimeError('Missing licensed rock '+source_name)
    obj=src.copy();obj.data=src.data.copy();obj.parent=None;scene.collection.objects.link(obj)
    # Bake imported hierarchy to mesh, then place by its ground centre.
    transform=src.matrix_world.copy()
    for v in obj.data.vertices:v.co=transform@v.co
    lo=Vector(tuple(min(v.co[i] for v in obj.data.vertices) for i in range(3)))
    hi=Vector(tuple(max(v.co[i] for v in obj.data.vertices) for i in range(3)))
    origin=Vector(((lo.x+hi.x)/2,(lo.y+hi.y)/2,lo.z))
    factor=size/max(hi-lo)
    for v in obj.data.vertices:v.co=(v.co-origin)*factor
    obj.matrix_world.identity();obj.location=pos;obj.rotation_euler.z=angle
    obj.name='Licensed sandstone '+source_name
for obj in scene.objects:
    if obj.name.startswith('Lion '):obj.hide_render=True;obj.hide_viewport=True
    if obj.name.startswith('Terrain slopes into basin'):
        obj.data.materials.clear();obj.data.materials.append(soil)
        uv=obj.data.uv_layers.active
        for loop in obj.data.loops:
            co=obj.data.vertices[loop.vertex_index].co
            uv.data[loop.index].uv=(co.x/3,co.y/3)
for node in soil.node_tree.nodes:
    if node.type=='NORMAL_MAP':node.inputs['Strength'].default_value=.12
    if node.type=='BUMP':node.inputs['Strength'].default_value=.08
bsdf=next(n for n in soil.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
base=bsdf.inputs['Base Color']
if base.is_linked:
    original=base.links[0].from_socket
    mix=soil.node_tree.nodes.new('ShaderNodeMixRGB');mix.name='Restrained ochre soil detail'
    mix.inputs[0].default_value=.16
    mix.inputs[1].default_value=(.53,.35,.16,1)
    soil.node_tree.links.new(original,mix.inputs[2]);soil.node_tree.links.new(mix.outputs[0],base)
scene.view_settings.view_transform='AgX'
scene.render.resolution_x=1100;scene.render.resolution_y=850
scene.cycles.samples=24;scene.cycles.use_denoising=True
a.inspection_angle(scene,305,38,(0,0,.4),15)
bpy.data.libraries.write(str(folder/'waterhole-sourced-test.blend'),{scene},fake_user=True,compress=True)
scene.render.filepath=str(folder/'waterhole-sourced-test.png')
bpy.ops.render.render(write_still=True)
