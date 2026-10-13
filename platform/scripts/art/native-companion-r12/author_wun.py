"""Deliberately placed original Wun earned details; run in its imported native scene."""
import bpy, math
from pathlib import Path
from mathutils import Vector
S = bpy.data.scenes['Wun Earned R12 Authoring']
bpy.context.window.scene = S
R = next(o for o in S.objects if o.type == 'ARMATURE')
parts = []
palette = {'cream': (.99,.88,.65,1), 'rose': (.96,.57,.73,1), 'lilac': (.65,.55,.96,1), 'gold': (.98,.65,.15,1), 'leaf': (.20,.52,.38,1), 'vein': (.63,.85,.63,1)}
def finish(o, name, bone, color):
    o.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    g=o.vertex_groups.new(name=bone); g.add(list(range(len(o.data.vertices))),1,'REPLACE')
    a=o.data.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
    for c in a.data:c.color=palette[color]
    for p in o.data.polygons:p.use_smooth=True
    parts.append(o)
def oval(name, center, scale, bone, color, rotation=0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=10 if bone=='basket' else 8,ring_count=5 if bone=='basket' else 4,location=center)
    o=bpy.context.object;o.scale=scale;o.rotation_euler[1]=rotation
    finish(o,name,bone,color)
# Three distinct longan blossoms sit in front of the sprout, below its leaf tips.
for j,(x,y,z,size) in enumerate([(-.115,-.105,1.29,.045),(.065,-.12,1.38,.055),(.16,-.085,1.255,.038)]):
    for k in range(5):
        a=math.tau*k/5
        oval('Blossom %s petal %s'%(j,k),(x+math.sin(a)*size*.75,y,z+math.cos(a)*size*.75),(size*.48,.018,size*.72),'sprout',['rose','cream','lilac'][j],a)
    oval('Blossom %s pollen'%j,(x,y-.023,z),(.018,.014,.018),'sprout','gold')
# Golden longans nest within the existing basket rim, rather than duplicating it.
for j,(x,y,z,r) in enumerate([(.30,-.51,.54,.065),(.43,-.57,.57,.075),(.56,-.48,.55,.064)]):
    oval('Golden longan %s'%j,(x,y,z),(r,r,r),'basket','gold')
# A short cape wraps only the body joint. Its back leaves never bridge onto the basket.
# Each hand-shaped leaf has a raised central seam and curved, rounded perimeter.
from mathutils.bvhtree import BVHTree
base_mesh=next(o for o in S.objects if o.type=='MESH' and o.name!='Wun Earned Details' and len(o.vertex_groups)>0)
bvh=BVHTree.FromPolygons([base_mesh.matrix_world@v.co for v in base_mesh.data.vertices],[list(p.vertices) for p in base_mesh.data.polygons])
leaf_shapes={}
def leaf(name, angle):
    outline=[(0,0),(-.55,.15),(-.92,.43),(-.75,.7),(-.35,.9),(0,1),(.35,.9),(.75,.7),(.92,.43),(.55,.15)]
    verts=[]
    for x,t in outline:
        az=angle+x*.43;z=.97-t*.40;direction=Vector((math.sin(az),math.cos(az),0))
        hit=bvh.ray_cast(Vector((0,0,z)),direction)
        radius=(hit[3] if hit[0] is not None else .65)+.018+.025*math.sin(t*math.pi)
        verts.append((direction.x*radius,direction.y*radius,z))
    direction=Vector((math.sin(angle),math.cos(angle),0));z=.97-.48*.4
    hit=bvh.ray_cast(Vector((0,0,z)),direction);radius=hit[3]+.06
    verts.append((direction.x*radius,direction.y*radius,z))
    leaf_shapes[angle]=verts.copy()
    faces=[(i,(i+1)%10,10) for i in range(10)]
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
    o=bpy.data.objects.new(name,mesh);S.collection.objects.link(o)
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
    sol=o.modifiers.new('Soft leaf thickness','SOLIDIFY');sol.thickness=.012
    bpy.ops.object.modifier_apply(modifier=sol.name)
    finish(o,name,'body','leaf')
for values in [('Cape center',0),('Cape left',-.65),('Cape right',.65),('Cape left shoulder',-1.3),('Cape right shoulder',1.3)]:leaf(*values)
def ribbon(name,verts,faces):
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
    o=bpy.data.objects.new(name,mesh);S.collection.objects.link(o)
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
    finish(o,name,'body','vein')
for j,angle in enumerate([-1.3,-.65,0,.65,1.3]):
    verts=[]
    for t in [.12,.48,.85]:
        points=leaf_shapes[angle];direction=Vector((math.sin(angle),math.cos(angle),0))
        point=Vector(points[0]).lerp(Vector(points[10]),t/.48) if t<=.48 else Vector(points[10]).lerp(Vector(points[5]),(t-.48)/.52)
        point+=direction*.006
        for side in [-.006,.006]:verts.append((point.x+math.cos(angle)*side,point.y-math.sin(angle)*side,point.z))
    ribbon('Leaf raised midrib %s'%j,verts,[(0,1,2),(1,3,2),(2,3,4),(3,5,4)])
verts=[]
for j in range(9):
    angle=-1.3+j*2.6/8;direction=Vector((math.sin(angle),math.cos(angle),0))
    for z in [.955,.972]:
        hit=bvh.ray_cast(Vector((0,0,z)),direction);radius=hit[3]+.025
        verts.append((direction.x*radius,direction.y*radius,z))
ribbon('Cape curved leaf stem',verts,[(2*j,2*j+1,2*j+2) for j in range(8)]+[(2*j+1,2*j+3,2*j+2) for j in range(8)])
bpy.ops.object.select_all(action='DESELECT')
for o in parts:o.select_set(True)
bpy.context.view_layer.objects.active=parts[0];bpy.ops.object.join()
o=bpy.context.object;o.name='Wun Earned Details';o.parent=R
mod=o.modifiers.new('Original Wun sockets','ARMATURE');mod.object=R
mat=bpy.data.materials.new('Wun earned smooth palette');mat.use_nodes=True
nodes=mat.node_tree.nodes;attr=nodes.new('ShaderNodeVertexColor');attr.layer_name='Color'
mat.node_tree.links.new(attr.outputs['Color'],nodes.get('Principled BSDF').inputs['Base Color'])
nodes.get('Principled BSDF').inputs['Roughness'].default_value=.38
o.data.materials.clear();o.data.materials.append(mat)
o.data.calc_loop_triangles();print('Authored triangles',len(o.data.loop_triangles))
bpy.data.libraries.write(str(Path(__file__).resolve().parents[3]/'art/native-companion-r12/wun/wun-authored.blend'),{S},fake_user=True,compress=True)
