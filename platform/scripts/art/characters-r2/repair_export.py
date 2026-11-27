"""Non-destructive repair: spread zero-area UVs, flip mis-wound faces, drop only hidden coplanar duplicates."""
import bpy,bmesh,sys
from collections import defaultdict
from mathutils import Vector
from mathutils.bvhtree import BVHTree
sys.path.insert(0,r'C:/Users/wee__/.claude/skills/blender-asset-qa/scripts')
from qa_check import _point_in_tri
args=sys.argv[sys.argv.index('--')+1:]
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()
bpy.ops.import_scene.gltf(filepath=args[0])
ob=next(o for o in bpy.context.scene.objects if o.type=='MESH')
bm=bmesh.new(); bm.from_mesh(ob.data); uv=bm.loops.layers.uv.active
spread=flipped=dropped=0
for f in bm.faces:
 p=[l[uv].uv.copy() for l in f.loops]
 if abs(sum(a.x*b.y-b.x*a.y for a,b in zip(p,p[1:]+p[:1])))<1e-10:
  c=sum(p,Vector((0,0)))/len(p)
  import math
  for k,l in enumerate(f.loops): l[uv].uv=c+Vector((1.5e-3*math.cos(6.2832*k/len(p)),1.5e-3*math.sin(6.2832*k/len(p))))
  spread+=1
bm.verts.index_update(); directed=defaultdict(list)
for f in bm.faces:
 for l in f.loops: directed[(l.vert.index,l.link_loop_next.vert.index)].append(f)
flip=set()
for fs in directed.values():
 if len(fs)>1: flip.update(sorted(fs,key=lambda f:f.calc_area())[:-1])
if flip: bmesh.ops.reverse_faces(bm,faces=list(flip)); flipped=len(flip)
bm.to_mesh(ob.data); ob.data.update(); bm.free()
# Coplanar same-facing duplicates are measured on the evaluated (posed) mesh, as the QA does.
dg=bpy.context.evaluated_depsgraph_get(); ev=ob.evaluated_get(dg); me=ev.to_mesh()
verts=[ev.matrix_world@v.co for v in me.vertices]; me.calc_loop_triangles()
tris=[tuple(t.vertices) for t in me.loop_triangles]; polys=[t.polygon_index for t in me.loop_triangles]; ev.to_mesh_clear()
bvh=BVHTree.FromPolygons(verts,tris,all_triangles=True); normals=[(verts[b]-verts[a]).cross(verts[c]-verts[a]).normalized() for a,b,c in tris]
area=lambda t:(verts[t[1]]-verts[t[0]]).cross(verts[t[2]]-verts[t[0]]).length
drop=set()
for i,t in enumerate(tris):
 a,b,c=(verts[k] for k in t); cen=(a+b+c)/3
 for pt in (cen,cen.lerp(a,.6),cen.lerp(b,.6),cen.lerp(c,.6)):
  for _,_,j,_ in bvh.find_nearest_range(pt,.001):
   if j is None or j==i or set(t)&set(tris[j]) or normals[i].dot(normals[j])<.999: continue
   x,y,z=(verts[k] for k in tris[j]); n=normals[j]
   if _point_in_tri(pt-n*n.dot(pt-x),x,y,z,n): drop.add(polys[min((i,j),key=lambda k:area(tris[k]))])
if drop:
 bm=bmesh.new(); bm.from_mesh(ob.data); bm.faces.ensure_lookup_table()
 bmesh.ops.delete(bm,geom=[bm.faces[k] for k in drop],context='FACES'); bm.to_mesh(ob.data); bm.free(); dropped=len(drop)
print('spread_uv',spread,'flipped',flipped,'dropped_duplicates',dropped)
bpy.ops.export_scene.gltf(filepath=args[1],export_format='GLB')
