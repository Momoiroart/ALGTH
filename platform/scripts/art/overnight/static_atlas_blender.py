import bpy,json,sys
from pathlib import Path
o=json.loads(Path(sys.argv[sys.argv.index('--')+1]).read_text());folder=Path(o['derived'])
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
mat=bpy.data.materials.new('shared-low-static-atlas');mat.use_nodes=True
bsdf=mat.node_tree.nodes.get('Principled BSDF');bsdf.inputs['Roughness'].default_value=.86;bsdf.inputs['Metallic'].default_value=0
im=bpy.data.images.load(o['atlas']);im.pack();tex=mat.node_tree.nodes.new('ShaderNodeTexImage');tex.image=im
mat.node_tree.links.new(tex.outputs['Color'],bsdf.inputs['Base Color'])
for i,name in enumerate(o['names']):
 old=set(bpy.context.scene.objects);bpy.ops.import_scene.gltf(filepath=str(folder/(name+'-normalized.glb')))
 parts=[p for p in bpy.context.scene.objects if p not in old and p.type=='MESH']
 bpy.ops.object.select_all(action='DESELECT')
 for p in parts:
  p.select_set(True);p.data.materials.clear();p.data.materials.append(mat)
  for f in p.data.polygons:f.material_index=0
  for loop in p.data.uv_layers.active.data:
   u,v=loop.uv;loop.uv=((i%3*320+8+u*304)/1024,1-(i//3*320+8+(1-v)*304)/1024)
 bpy.context.view_layer.objects.active=parts[0];bpy.ops.object.join();bpy.context.object.name=name
bpy.ops.export_scene.gltf(filepath=str(folder/'low-static-source.glb'),export_format='GLB',export_yup=True,export_animations=False)
print('SHARED_STATIC_ATLAS_READY')
