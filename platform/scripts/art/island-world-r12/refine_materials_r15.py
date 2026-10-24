"""Restore authored surface response on exact delivered meshes, without generating scenery.

Blender --background --python this.py -- --island meadow|garden|train
Input is a decoded copy of the accepted runtime GLB; geometry is unchanged.
"""
import argparse, json, sys
from pathlib import Path
import bpy
from mathutils import Vector

p=argparse.ArgumentParser();p.add_argument('--island',required=True);a=p.parse_args(sys.argv[sys.argv.index('--')+1:])
platform=Path(__file__).resolve().parents[3];folder=platform/'art/island-materials-r15';folder.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(folder/f'{a.island}-input.glb'))
scene=bpy.context.scene;scene.name=f'{a.island}-R15-authored-materials'
# Explicit authored material swatches: earth, timber, leaf, fruit, metal, glaze.
response=[(.94,0),(.73,0),(.59,0),(.48,0),(.34,.65),(.42,0)]
image=bpy.data.images.new('Authored surface response',width=24,height=4,alpha=False)
image.colorspace_settings.name='Non-Color'
image.pixels=[v for y in range(4) for x in range(24) for v in (1,response[x//4][0],response[x//4][1],1)]
image.pack()
palettes={
 'meadow':[(.29,.36,.32,0),(.64,.52,.30,0),(.29,.43,.24,0),(.48515,.57112,.53948,0),(.24,.145,.085,1),(.23,.42,.12,2),(.12,.28,.085,2),(.36,.52,.18,2),(.56,.34,.15,3),(.48,.285,.125,1),(.92,.85,.64,2)],
 'train':[(.24228,.31855,.39676,0),(.79130,.49693,.20864,1),(.26225,.49102,.30054,0),(.65141,.78354,.67954,0),(.1912,.10462,.08228,1),(.03434,.07227,.09531,4),(.48515,.57112,.53948,0),(.71569,.41254,.09759,4),(.08866,.26636,.28315,5)]}
counts={str(i):0 for i in range(6)}
for obj in scene.objects:
 if obj.type!='MESH':continue
 mesh=obj.data;uv=mesh.uv_layers.new(name='SurfaceResponse')
 colors=mesh.color_attributes.active_color
 for face in mesh.polygons:
  mat=mesh.materials[face.material_index];name=mat.name.lower()
  if a.island=='garden':
   category=4 if any(k in name for k in ['gold','metal']) else 5 if 'teal' in name else 1 if any(k in name for k in ['wood','bark','trunk']) else 2 if any(k in name for k in ['leaf','flower']) else 0
  elif colors:
   values=[colors.data[l if colors.domain=='CORNER' else mesh.loops[l].vertex_index].color for l in face.loop_indices]
   c=[sum(v[i] for v in values)/len(values) for i in range(3)]
   nearest=min(palettes[a.island],key=lambda q:sum((q[i]-c[i])**2 for i in range(3)))
   category=nearest[3] if sum((nearest[i]-c[i])**2 for i in range(3))<.012 else 0
  else:category=0
  counts[str(category)]+=len(face.vertices)-2
  for l in face.loop_indices:uv.data[l].uv=((category*4+2)/24,.5)
 for mat in mesh.materials:
  if mat.get('r15_response'):continue
  mat.use_nodes=True;nodes=mat.node_tree.nodes;bsdf=next(n for n in nodes if n.type=='BSDF_PRINCIPLED')
  uvnode=nodes.new('ShaderNodeUVMap');uvnode.uv_map='SurfaceResponse'
  tex=nodes.new('ShaderNodeTexImage');tex.image=image;tex.interpolation='Closest';tex.extension='EXTEND'
  separate=nodes.new('ShaderNodeSeparateColor');separate.mode='RGB'
  links=mat.node_tree.links;links.new(uvnode.outputs['UV'],tex.inputs['Vector']);links.new(tex.outputs['Color'],separate.inputs['Color'])
  links.new(separate.outputs['Green'],bsdf.inputs['Roughness']);links.new(separate.outputs['Blue'],bsdf.inputs['Metallic'])
  mat['r15_response']=True
bpy.ops.wm.save_as_mainfile(filepath=str(folder/f'{a.island}-materials.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(folder/f'{a.island}-raw.glb'),export_format='GLB',use_active_scene=True,export_cameras=False,export_lights=False,export_animations=False,export_all_vertex_colors=True)
(folder/f'{a.island}-surfaces.json').write_text(json.dumps({'triangleSurfaceCounts':counts,'response':response,'method':'Explicit authored palette assignment; no geometry generated or moved.'},indent=2))
