"""Explicitly place/re-proportion existing authored furniture; no generated scenery.
Run after refine_materials_r15.py, before packing. Saved native inputs stay intact.
"""
import bpy,sys,argparse,json
from pathlib import Path
from mathutils import Vector,Matrix
p=argparse.ArgumentParser();p.add_argument('--island',required=True,choices=['meadow','train']);a=p.parse_args(sys.argv[sys.argv.index('--')+1:])
platform=Path(__file__).resolve().parents[3];folder=platform/'art/island-materials-r15'
bpy.ops.wm.open_mainfile(filepath=str(folder/f'{a.island}-materials.blend'))
target=bpy.context.scene
with bpy.data.libraries.load(str(platform/'art/island-world-r12/meadow-authored.blend'),link=False) as (src,dst):dst.scenes=['Longan Meadow Authoring']
orchard=dst.scenes[0]
with bpy.data.libraries.load(str(platform/'art/island-world-r12/guest-train-authored.blend'),link=False) as (src,dst):dst.scenes=['Guest Train R12 Authoring']
station=dst.scenes[0]
slat=next(o for o in station.objects if o.name.startswith('bench-seat-slat'))
material=next(o for o in target.objects if o.type=='MESH').data.materials[0]
added=[]
def part(original,name,center,size,color,category=1):
 mesh=original.data.copy();mesh.materials.clear();mesh.materials.append(material)
 lo=Vector(tuple(min(v.co[i] for v in mesh.vertices) for i in range(3)));hi=Vector(tuple(max(v.co[i] for v in mesh.vertices) for i in range(3)));mid=(lo+hi)/2
 for v in mesh.vertices:
  v.co=Vector(tuple((v.co[i]-mid[i])*size[i]/max(hi[i]-lo[i],1e-6)+center[i] for i in range(3)))
 for attr in list(mesh.color_attributes):mesh.color_attributes.remove(attr)
 c=mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER')
 for item in c.data:item.color=(*color,1)
 for layer in list(mesh.uv_layers):mesh.uv_layers.remove(layer)
 uv=mesh.uv_layers.new(name='SurfaceResponse')
 for item in uv.data:item.uv=((category*4+2)/24,.5)
 for face in mesh.polygons:face.material_index=0
 obj=bpy.data.objects.new(name,mesh);target.collection.objects.link(obj);added.append(obj)
 return obj
def ground(x,y):
 bpy.context.window.scene=target;bpy.context.view_layer.update()
 hit,loc,*_=target.ray_cast(bpy.context.evaluated_depsgraph_get(),Vector((x,y,8)),Vector((0,0,-1)))
 assert hit,(x,y)
 return loc.z
timber=(.48,.285,.125);cream=(.92,.85,.64);teal=(.08866,.26636,.28315)
if a.island=='meadow':
 # Sorting bench behind the accepted picking crate, clear of Wun/slime footprint.
 x,y=-2.8,.85;z=ground(x,y)
 part(slat,'r15-sorting-seat',(x,y,z+.52),(1.05,.45,.09),timber)
 part(slat,'r15-sorting-leg-left',(x-.41,y,z+.255),(.1,.34,.51),timber)
 part(slat,'r15-sorting-leg-right',(x+.41,y,z+.255),(.1,.34,.51),timber)
 part(slat,'r15-sorting-lower-brace',(x,y,z+.16),(.89,.08,.10),timber)
 # One shallow sorting tray on the bench, assembled from the existing slat cage.
 part(slat,'r15-sorting-tray-base',(x-.12,y,z+.61),(.52,.30,.07),cream)
 part(slat,'r15-sorting-tray-front',(x-.12,y-.15,z+.70),(.56,.05,.18),timber)
 part(slat,'r15-sorting-tray-back',(x-.12,y+.15,z+.70),(.56,.05,.18),timber)
 part(slat,'r15-sorting-tray-left',(x-.40,y,z+.70),(.05,.30,.18),timber)
 part(slat,'r15-sorting-tray-right',(x+.16,y,z+.70),(.05,.30,.18),timber)
else:
 # Timetable in the gap between house and canopy, off the moving track.
 x,y=-.05,.95;z=ground(x,y)
 part(slat,'r15-timetable-post',(x,y,z+.55),(.09,.10,1.10),timber)
 part(slat,'r15-timetable-board',(x,y,z+1.03),(.64,.10,.54),teal,5)
 part(slat,'r15-timetable-cap',(x,y,z+1.32),(.75,.16,.06),timber)
 part(slat,'r15-timetable-line-one',(x-.04,y-.057,z+1.16),(.40,.018,.035),cream,0)
 part(slat,'r15-timetable-line-two',(x-.08,y-.057,z+1.04),(.32,.018,.035),cream,0)
 part(slat,'r15-timetable-line-three',(x-.04,y-.057,z+.92),(.40,.018,.035),cream,0)
 # Two wrapped delivery parcels beside the house; varied size, deliberate stack.
 x,y=-3.7,.80;z=ground(x,y)
 assert z<.7,'Parcel landing must be ground/platform, never a roof'
 part(slat,'r15-parcel-large',(x,y,z+.20),(.54,.48,.40),(.59,.40,.22),0)
 part(slat,'r15-parcel-large-ribbon',(x,y-.245,z+.20),(.055,.018,.40),cream,0)
 part(slat,'r15-parcel-small',(x+.07,y,z+.52),(.39,.34,.24),(.35,.52,.46),0)
 part(slat,'r15-parcel-small-ribbon',(x+.07,y-.175,z+.52),(.04,.018,.24),cream,0)
# Keep named editable parts; gltfpack batches these into the existing response material.
bpy.context.window.scene=target
bpy.ops.wm.save_as_mainfile(filepath=str(folder/f'{a.island}-detailed.blend'),compress=True)
# Delivery joins the fixed furniture to its existing decorative batch. The saved
# native milestone above retains each individually editable part.
bpy.ops.object.select_all(action='DESELECT')
decoration=next(o for o in target.objects if o.type=='MESH' and o.name=='Mesh_1')
decoration.select_set(True)
for obj in added:obj.select_set(True)
bpy.context.view_layer.objects.active=decoration
bpy.ops.object.join()
bpy.ops.export_scene.gltf(filepath=str(folder/f'{a.island}-raw.glb'),export_format='GLB',use_active_scene=True,export_cameras=False,export_lights=False,export_animations=False,export_all_vertex_colors=True)
(folder/f'{a.island}-detail.json').write_text(json.dumps({'authoredPartCount':9 if a.island=='meadow' else 10,'method':'Explicit placement and reshaping of the saved native bench-slat mesh; no random scatter or new generated scenery.','source':'guest-train-authored.blend bench-seat-slat'},indent=2))
