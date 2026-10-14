"""Authored detailing of the existing approved hull. Run in an isolated Blender process.
No scatter or generated level layout: every fitting and seam below has a deliberate location.
"""
import argparse, sys, math, json
from pathlib import Path
import bpy, bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree

args=argparse.ArgumentParser();args.add_argument('--source',required=True);args.add_argument('--out',required=True)
args.add_argument('--compact',action='store_true',help='Preserve the original silhouette without subpixel bevel geometry for the Low delivery.')
opt=args.parse_args(sys.argv[sys.argv.index('--')+1:]);out=Path(opt.out);out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=opt.source)
scene=bpy.context.scene;scene.name='Lantern voyager - authored boat A3'
original=next(o for o in scene.objects if o.type=='MESH');original.data.transform(original.matrix_world);original.matrix_world.identity()
# Preserve the untouched native milestone before editing.
bpy.ops.wm.save_as_mainfile(filepath=str(out/'boat-before.blend'))
bm=bmesh.new();bm.from_mesh(original.data);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00012);bm.verts.ensure_lookup_table()
groups=[];seen=set()
for vertex in bm.verts:
 if vertex.index in seen:continue
 todo=[vertex];group=[]
 while todo:
  v=todo.pop()
  if v.index in seen:continue
  seen.add(v.index);group.append(v);todo.extend(e.other_vert(v) for e in v.link_edges)
 groups.append(group)

def material(name,colour,rough=.65,metal=0,emission=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*colour,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*colour,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 if emission:p.inputs['Emission Color'].default_value=(*colour,1);p.inputs['Emission Strength'].default_value=emission
 return m

teal=material('Deep lagoon enamel',(.095,.31,.32),.45)
edge=material('Lagoon edge accent',(.17,.40,.40),.5)
gold=material('Warm brass',(.76,.48,.13),.38,.28)
wood=material('Honey oak',(.45,.25,.095),.72)
walnut=material('Oiled walnut',(.22,.13,.075),.65)
rope=material('Natural rope',(.65,.50,.29),.9)
dark=material('Recessed seams',(.04,.14,.15),.8)
glass=material('Lantern warm glass',(1,.78,.32),.45,0,.5)
parts=[];oar=[]

def finish(obj,mat,bevel=0):
 obj.data.materials.clear();obj.data.materials.append(mat)
 if bevel and not opt.compact:
  bpy.context.view_layer.objects.active=obj;obj.select_set(True)
  mod=obj.modifiers.new('Soft crafted edges','BEVEL');mod.width=bevel;mod.segments=1;mod.limit_method='ANGLE';mod.angle_limit=.55
  bpy.ops.object.modifier_apply(modifier=mod.name);obj.select_set(False)
 for poly in obj.data.polygons:poly.use_smooth=False
 parts.append(obj);return obj

# Preserve hull, seat and floor coordinates. Split the former baked mesh into editable craft parts.
for i,group in enumerate(groups):
 vertices=[v.co.copy() for v in group];mapping={v.index:j for j,v in enumerate(group)};faces={f for v in group for f in v.link_faces}
 mesh=bpy.data.meshes.new('Craft part');mesh.from_pydata(vertices,[],[[mapping[v.index] for v in f.verts] for f in faces]);mesh.update()
 obj=bpy.data.objects.new('Original fitting %02d'%i,mesh);scene.collection.objects.link(obj)
 lo=Vector([min(v[k] for v in vertices) for k in range(3)]);hi=Vector([max(v[k] for v in vertices) for k in range(3)]);size=hi-lo
 mat=wood;bevel=.009
 if lo.x<-.89 and hi.x<-.80:obj.name='Oar blade' if size.y<.7 else 'Oar shaft';oar.append(obj);mat=wood if size.y<.7 else walnut
 elif size.x>1.6 and size.y>3:obj.name='Original shaped hull';mat=teal;bevel=.007
 elif size.x>1 and size.y<.4:obj.name='Bench aft' if lo.y<0 else 'Bench forward';mat=walnut;bevel=.018
 elif size.x>.8 and size.y>1.5 and size.z<.15:obj.name='Footwell floor';mat=wood;bevel=.014
 elif lo.z>1.4 and size.z>.3 and size.x<.3:obj.name='Lantern glass' if size.x>.20 else 'Lantern mullion';mat=glass if size.x>.20 else dark
 elif lo.z>1.3:obj.name='Lantern crown' if lo.z>1.8 else 'Lantern base';mat=gold if size.z<.15 else dark
 elif lo.z>.59 and size.z<.4:obj.name='Gunwale cap %02d'%i;mat=gold;bevel=.012
 elif size.z>.7:obj.name='Lantern mast';mat=walnut
 elif size.y>2:obj.name='Keel';mat=dark
 if opt.compact and obj.name=='Keel':
  bpy.data.objects.remove(obj,do_unlink=True);continue
 if opt.compact and obj.name=='Original shaped hull':
  bpy.context.view_layer.objects.active=obj
  mod=obj.modifiers.new('Low hull planar reduction','DECIMATE');mod.ratio=.75
  bpy.ops.object.modifier_apply(modifier=mod.name)
 finish(obj,mat,bevel)
bm.free();bpy.data.objects.remove(original,do_unlink=True)

def box(name,location,scale,mat,bevel=.008):
 bpy.ops.mesh.primitive_cube_add(size=1,location=location);obj=bpy.context.object;obj.name=name;obj.scale=scale;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);return finish(obj,mat,bevel)
def path(name,points,radius,mat,closed=False):
 curve=bpy.data.curves.new(name,'CURVE');curve.dimensions='3D';curve.resolution_u=1 if opt.compact else 3;curve.bevel_depth=radius;curve.bevel_resolution=0
 spline=curve.splines.new('BEZIER');spline.bezier_points.add(len(points)-1)
 for bp,p in zip(spline.bezier_points,points):bp.co=p;bp.handle_left_type='AUTO';bp.handle_right_type='AUTO'
 spline.use_cyclic_u=closed;obj=bpy.data.objects.new(name,curve);scene.collection.objects.link(obj);bpy.context.view_layer.objects.active=obj;obj.select_set(True);bpy.ops.object.convert(target='MESH');obj=bpy.context.object;obj.select_set(False);return finish(obj,mat)

# Six intentional hull seams follow the existing boat profile, not a changed silhouette.
hull=next(o for o in parts if o.name=='Original shaped hull')
bpy.context.view_layer.update();surface=BVHTree.FromObject(hull,bpy.context.evaluated_depsgraph_get())
def project(points,side):
 result=[]
 for x,y,z in points:
  hit,normal,_,_=surface.ray_cast(Vector((side*2,y,z)),Vector((-side,0,0)))
  if hit is not None:result.append(hit+normal*.005)
 return result
for side in [-1,1]:
 for height in ([.40] if opt.compact else [.24,.40,.55]):
  path('Inlaid hull strake',project([(side*.18,-1.46,height+.19),(side*.54,-1.0,height+.04),(side*.77,-.35,height),(side*.77,.35,height),(side*.54,1.0,height+.04),(side*.18,1.46,height+.19)],side),.006,dark)
 path('Upper hull brass pinstripe',project([(side*.30,-1.43,.66),(side*.62,-.90,.57),(side*.79,0,.54),(side*.62,.90,.57),(side*.30,1.43,.66)],side),.008,edge)

# Narrow plank joins and beveled bench end caps are readable from the voyage camera.
for x in [-.27,-.09,.09,.27]:box('Footwell plank join',(x,0,.268),(.009,1.73,.006),walnut,.002)
for y in [-.70,.35]:
 box('Bench centre inlay',(0,y,.603),(1.07,.011,.005),wood,.002)
 for x in [-.54,.54]:box('Bench brass end cap',(x,y,.608),(.055,.27,.025),gold,.006)
 for x in ([] if opt.compact else [-.44,.44]):
  for dy in [-.095,.095]:
   bpy.ops.mesh.primitive_cylinder_add(vertices=6,radius=.014,depth=.006,location=(x,y+dy,.607));finish(bpy.context.object,gold)

# Two tucked rope fenders on starboard leave the port oar and central standing space clear.
for y in [-.55,.55]:
 path('Fender hanging rope',[(.735,y,.64),(.79,y,.60),(.785,y,.48)],.014,rope)
 bpy.ops.mesh.primitive_uv_sphere_add(segments=6 if opt.compact else 12,ring_count=4 if opt.compact else 8,radius=1,location=(.78,y,.41));obj=bpy.context.object;obj.name='Woven fender';obj.scale=(.065,.08,.16);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);finish(obj,rope)
 for z in [.35,.45]:path('Fender rope band',[(.78+.066*math.cos(a),y+.081*math.sin(a),z) for a in [0,math.pi/2,math.pi,math.pi*1.5]],.007,wood,True)

# A small rope coil and mooring cleat occupy the empty bow pocket, outside the passenger footprint.
for radius in [.08,.115,.15]:path('Bow rope coil',[(radius*math.cos(a),1.22+radius*.7*math.sin(a),.34) for a in [0,math.pi/2,math.pi,math.pi*1.5]],.014,rope,True)
box('Bow cleat upright',(0,1.39,.38),(.055,.08,.15),gold,.012)
box('Bow cleat crosspiece',(0,1.39,.46),(.26,.065,.055),gold,.014)

# Decorative mast collar and lantern cap, kept below the original lantern height.
for z in ([1.31] if opt.compact else [.75,1.10,1.31]):box('Lantern mast brass collar',(0,-1.25,z),(.115,.12,.045),gold,.01)
path('Lantern hood ridge',[(-.17,-1.25,1.96),(0,-1.25,2.02),(.17,-1.25,1.96)],.018,gold)

# Collapse the fixed craft to one vertex-colour material, retaining one warm glass draw call.
bpy.ops.wm.save_as_mainfile(filepath=str(out/'boat-editable.blend'))
palette=bpy.data.materials.new('Authored boat palette');palette.use_nodes=True;p=palette.node_tree.nodes.get('Principled BSDF');p.inputs['Roughness'].default_value=.62
colour=palette.node_tree.nodes.new('ShaderNodeVertexColor');colour.layer_name='CraftColour';palette.node_tree.links.new(colour.outputs['Color'],p.inputs['Base Color'])
fixed=[]
for obj in parts:
 if obj in oar:continue
 mat=obj.data.materials[0]
 if mat!=glass:
  colours=obj.data.color_attributes.new(name='CraftColour',type='FLOAT_COLOR',domain='CORNER')
  for item in colours.data:item.color=mat.diffuse_color
  obj.data.materials.clear();obj.data.materials.append(palette)
 fixed.append(obj)
bpy.ops.object.select_all(action='DESELECT')
for obj in fixed:obj.select_set(True)
bpy.context.view_layer.objects.active=fixed[0];bpy.ops.object.join();bpy.context.object.name='BoatCraft'

# Explicit hinge avoids finding decorative ropes/fenders as oars at runtime.
hinge=bpy.data.objects.new('BoatOarPivot',None);scene.collection.objects.link(hinge);hinge.location=(-.80,.35,.58)
for obj in oar:
 mat=obj.data.materials[0];colours=obj.data.color_attributes.new(name='CraftColour',type='FLOAT_COLOR',domain='CORNER')
 for item in colours.data:item.color=mat.diffuse_color
 obj.data.materials.clear();obj.data.materials.append(palette)
bpy.ops.object.select_all(action='DESELECT')
for obj in oar:obj.select_set(True)
bpy.context.view_layer.objects.active=oar[0];bpy.ops.object.join();paddle=bpy.context.object;paddle.name='BoatOar';world=paddle.matrix_world.copy();paddle.parent=hinge;paddle.matrix_world=world

bpy.ops.wm.save_as_mainfile(filepath=str(out/'boat-authored.blend'))
bpy.ops.export_scene.gltf(filepath=str(out/'boat-authored.glb'),export_format='GLB',use_active_scene=True,export_animations=False,export_yup=True)
print('BOAT_AUTHORED',json.dumps({'meshes':[(o.name,len(o.data.polygons)) for o in scene.objects if o.type=='MESH'],'floor':.265,'benchTop':.600,'passengerLocal':[0,.265,-.12]}))
