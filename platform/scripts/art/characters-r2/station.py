"""Compose the login station from the latest overnight building and canopy.

The earlier flat-roof station is never imported. Only the original island shore
helpers are reused; the new platform leaves the train visible in front.
Inputs are decoded copies of art/overnight/{station-building,canopy}.glb.
"""
import argparse,bpy,sys,subprocess
from pathlib import Path
from mathutils import Vector,Matrix
ap=argparse.ArgumentParser();ap.add_argument('--decoded',type=Path,required=True);ap.add_argument('--out',type=Path,required=True)
args=ap.parse_args(sys.argv[sys.argv.index('--')+1:]);args.out=args.out.resolve();args.out.mkdir(parents=True,exist_ok=True)
args.decoded=args.decoded.resolve()
helper=Path(__file__).resolve().parent.parent/'journey/environment.py'
# Load the established shore authoring helpers, without generating six islands.
sys.argv=['environment.py','--','--out',str(args.out),'--only','train']
scope={'__file__':str(helper)}
exec(compile(helper.read_text(encoding='utf-8').split('for kind in ([opt.only]')[0],str(helper),'exec'),scope)
scope['reset']();scope['shore']('train')
box=scope['box']
for j in range(17):box('track-sleeper',(j*.48-3.8,-.45,.38),(.18,1.25,.12),'wood')
for y in [-.85,-.05]:box('rail',(0,y,.48),(8.4,.07,.1),'ink')
box('platform',(0,1.25,.45),(7.7,2.25,.4),'rock')
box('platform-edge',(0,.1,.67),(7.7,.12,.08),'cream')
scope['export']('station-base')
# The tiny palette image allows all shore colours to batch into one material.
base=args.out/'station-base.glb'
subprocess.run(['python','-c','from pathlib import Path;from runtime import read_glb,write_glb,swatch_atlas;import sys;p=Path(sys.argv[1]);d,b=read_glb(p);swatch_atlas(d,b);write_glb(p,d,b)',str(base)],cwd=str(helper.parent),check=True)
scope['reset']();bpy.ops.import_scene.gltf(filepath=str(base))
painted=[]
for name,height,x,y in [('station-building',2.6,-2.45,1.3),('canopy',2.6,1.45,1.25)]:
 before=set(bpy.context.scene.objects);bpy.ops.import_scene.gltf(filepath=str(args.decoded/(name+'.glb')))
 parts=[p for p in bpy.context.scene.objects if p not in before and p.type=='MESH']
 points=[p.matrix_world@v.co for p in parts for v in p.data.vertices]
 low=Vector([min(v[i] for v in points) for i in range(3)]);high=Vector([max(v[i] for v in points) for i in range(3)])
 scale=height/(high.z-low.z);center=(low+high)/2
 for p in parts:
  transform=p.matrix_world.copy();p.parent=None;p.matrix_world=Matrix.Identity(4)
  for v in p.data.vertices:v.co=(transform@v.co-Vector((center.x,center.y,low.z)))*scale+Vector((x,y,.66))
  p.name='revised-'+name;painted.append(p)
  # Retain the painted UVs; simplify only the dense generation's geometry.
  # Keep the UV seams intact here; the packer simplifies with UV-aware error metrics.
  # Vertex transforms and the LOD invalidate imported split normals.
  p.data.normals_split_custom_set([(0,0,0)]*len(p.data.loops))
  for face in p.data.polygons:face.use_smooth=True
# Bake the preserved paint onto a new low-poly UV atlas; collapsing source UV
# seams directly produces jagged painted triangles even when geometry looks sound.
bpy.ops.object.select_all(action='DESELECT')
for p in painted:p.select_set(True)
bpy.context.view_layer.objects.active=painted[0];bpy.ops.object.join();original=bpy.context.object
lod=original.copy();lod.data=original.data.copy();bpy.context.collection.objects.link(lod);lod.name='revised-station-baked'
bpy.ops.object.select_all(action='DESELECT');lod.select_set(True);bpy.context.view_layer.objects.active=lod
modifier=lod.modifiers.new('paint-preserving delivery LOD','DECIMATE');modifier.ratio=.18;bpy.ops.object.modifier_apply(modifier=modifier.name)
lod.data.normals_split_custom_set([(0,0,0)]*len(lod.data.loops))
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.012);bpy.ops.object.mode_set(mode='OBJECT')
atlas=bpy.data.images.new('revised-station-atlas',width=1024,height=1024,alpha=False)
mat=bpy.data.materials.new('revised station painted atlas');mat.use_nodes=True
texture=mat.node_tree.nodes.new('ShaderNodeTexImage');texture.image=atlas;mat.node_tree.nodes.active=texture
bsdf=mat.node_tree.nodes.get('Principled BSDF');bsdf.inputs['Roughness'].default_value=.8
lod.data.materials.clear();lod.data.materials.append(mat)
for face in lod.data.polygons:face.material_index=0
original.select_set(True);bpy.context.view_layer.objects.active=lod
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=16
scene.render.bake.use_selected_to_active=True;scene.render.bake.cage_extrusion=.08;scene.render.bake.max_ray_distance=.25;scene.render.bake.margin=8
bpy.ops.object.bake(type='DIFFUSE',pass_filter={'COLOR'})
mat.node_tree.links.new(texture.outputs['Color'],bsdf.inputs['Base Color']);atlas.pack()
bpy.data.objects.remove(original,do_unlink=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.wm.save_as_mainfile(filepath=str(args.out/'station.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(args.out/'station-source.glb'),export_format='GLB',export_yup=True,export_animations=False,export_image_format='AUTO')
print('REVISED_STATION_COMPOSED')
