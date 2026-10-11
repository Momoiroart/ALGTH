"""Nonhumanoid character derivatives. Preserve Wun's proven hop/count rig and basket.

Raw private generations are immutable. Blender Z-up, front -Y, export glTF +Z.
"""
import argparse,bpy,math,sys
from pathlib import Path
from mathutils import Matrix,Vector
ap=argparse.ArgumentParser();ap.add_argument('--name',choices=['wun','mok'],required=True);ap.add_argument('--raw',required=True);ap.add_argument('--out',required=True);o=ap.parse_args(sys.argv[sys.argv.index('--')+1:])
out=Path(o.out);out.mkdir(parents=True,exist_ok=True);platform=Path(__file__).resolve().parents[3]
bpy.context.preferences.filepaths.save_version=0
bpy.context.preferences.filepaths.file_preview_type='NONE'
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
rig=None
if o.name=='wun':
 bpy.ops.import_scene.gltf(filepath=str(platform/'apps/web/src/features/auth/journey/assets/characters/wun.glb'))
 rig=next(p for p in bpy.context.scene.objects if p.type=='ARMATURE')
 for p in list(bpy.context.scene.objects):
  if p.type=='MESH' and p.name!='wun-basket':bpy.data.objects.remove(p,do_unlink=True)
 rig.animation_data.action=None
 for track in rig.animation_data.nla_tracks:track.mute=True
 for bone in rig.pose.bones:bone.matrix_basis=Matrix.Identity(4)
before=set(bpy.context.scene.objects)
bpy.ops.import_scene.gltf(filepath=o.raw)
meshes=[p for p in bpy.context.scene.objects if p not in before and p.type=='MESH']
for p in meshes:
 for v in p.data.vertices:v.co=p.matrix_world@v.co
 p.parent=None;p.matrix_world=Matrix.Identity(4)
points=[v.co for p in meshes for v in p.data.vertices]
low=Vector(tuple(min(v[i] for v in points) for i in range(3)));high=Vector(tuple(max(v[i] for v in points) for i in range(3)))
scale=(1.55 if o.name=='wun' else 1.75)/(high.z-low.z);center=(low+high)/2
for p in meshes:
 p.name=o.name+'-sculpt'
 for v in p.data.vertices:v.co=(v.co-Vector((center.x,center.y,low.z)))*scale
 for f in p.data.polygons:f.use_smooth=True
 for m in p.data.materials:
  if m and m.use_nodes:
   bsdf=m.node_tree.nodes.get('Principled BSDF')
   if bsdf:bsdf.inputs['Roughness'].default_value=.63;bsdf.inputs['Metallic'].default_value=0
 if rig:
  body=p.vertex_groups.new(name='body');sprout=p.vertex_groups.new(name='sprout')
  for v in p.data.vertices:
   t=max(0,min(1,(v.co.z-1.13)/.12));t=t*t*(3-2*t)
   if t<1:body.add([v.index],1-t,'REPLACE')
   if t>0:sprout.add([v.index],t,'REPLACE')
  p.parent=rig;p.matrix_world=Matrix.Identity(4);mod=p.modifiers.new('Preserved jelly and sprout rig','ARMATURE');mod.object=rig
if rig:
 for track in rig.animation_data.nla_tracks:track.mute=False
bpy.context.scene.frame_set(0)
bpy.ops.wm.save_as_mainfile(filepath=str(out/(o.name+'.blend')))
bpy.ops.export_scene.gltf(filepath=str(out/(o.name+'-source.glb')),export_format='GLB',export_yup=True,export_animations=bool(rig),export_nla_strips=True,export_animation_mode='NLA_TRACKS',export_force_sampling=True)
print('CHARACTER_READY',o.name)
