"""Original FriendArt Mok in full volume, after the paid extrusion failed art inspection.

Offline Blender sculpture; no API/upload/paid retry. A unified cloud surface,
tapered wisps and raised face details replace the flat printed side walls.
Front -Y in Blender, +Z in glTF. Raw Meshy experiment remains archived.
"""
import argparse,bpy,math,sys
from pathlib import Path
from mathutils import Vector
ap=argparse.ArgumentParser();ap.add_argument('--out',required=True);o=ap.parse_args(sys.argv[sys.argv.index('--')+1:]);out=Path(o.out);out.mkdir(parents=True,exist_ok=True)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
materials={}
def mat(hex):
 if hex not in materials:
  rgb=[int(hex[i:i+2],16)/255 for i in (0,2,4)];rgb=[v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in rgb]
  m=bpy.data.materials.new(hex);m.diffuse_color=(*rgb,1);m.use_nodes=True
  bsdf=m.node_tree.nodes.get('Principled BSDF');bsdf.inputs['Base Color'].default_value=(*rgb,1);bsdf.inputs['Roughness'].default_value=.8;bsdf.inputs['Specular IOR Level'].default_value=.2;materials[hex]=m
 return materials[hex]
def lobe(name,xyz,scale,colour):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=12,location=xyz)
 p=bpy.context.object;p.name=name;p.scale=scale;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);p.data.materials.append(mat(colour))
 for f in p.data.polygons:f.use_smooth=True
 return p
cloud=[]
for xyz,size in [((0,0,.95),(.52,.48,.7)),((-.43,0,.82),(.49,.46,.54)),((.44,0,.78),(.48,.46,.56)),((-.56,0,.45),(.42,.4,.4)),((.45,0,.4),(.43,.42,.38)),((0,0,.4),(.55,.45,.4)),((-.87,.015,.52),(.36,.28,.2)),((.87,.015,.5),(.36,.28,.2)),((-.94,.025,.71),(.27,.22,.16)),((.94,.025,.69),(.27,.22,.16))]:
 cloud.append(lobe('cloud-lobe',xyz,size,'dce4ed'))
bpy.ops.object.select_all(action='DESELECT')
for p in cloud:p.select_set(True)
bpy.context.view_layer.objects.active=cloud[0];bpy.ops.object.join();body=bpy.context.object;body.name='mok-cloud'
remesh=body.modifiers.new('continuous sculpted cloud','REMESH');remesh.mode='VOXEL';remesh.voxel_size=.045;remesh.use_smooth_shade=True;bpy.ops.object.modifier_apply(modifier=remesh.name)
smooth=body.modifiers.new('soft cloud joins','SMOOTH');smooth.factor=1.4;smooth.iterations=5;bpy.ops.object.modifier_apply(modifier=smooth.name)
dec=body.modifiers.new('bounded silhouette topology','DECIMATE');dec.ratio=.36;bpy.ops.object.modifier_apply(modifier=dec.name)
for f in body.data.polygons:f.use_smooth=True
bpy.context.view_layer.update()
def surface(x,z):
 hit,point,_,_=body.ray_cast(body.matrix_world.inverted()@Vector((x,-3,z)),Vector((0,1,0)))
 if not hit:raise ValueError(('face outside cloud',x,z))
 return (body.matrix_world@point).y-.012
for x in [-.22,.22]:
 y=surface(x,.91);lobe('raised-eye',(x,y,.91),(.072,.037,.105),'293442');lobe('eye-glint',(x+.014,y-.037,.945),(.021,.012,.023),'ffffff')
def stroke(name,points,r=.02):
 curve=bpy.data.curves.new(name,'CURVE');curve.dimensions='3D';curve.resolution_u=8;curve.bevel_depth=r;curve.bevel_resolution=2
 spline=curve.splines.new('BEZIER');spline.bezier_points.add(len(points)-1)
 for p,(x,z) in zip(spline.bezier_points,points):p.co=(x,surface(x,z)-.018,z);p.handle_left_type='AUTO';p.handle_right_type='AUTO'
 ob=bpy.data.objects.new(name,curve);bpy.context.collection.objects.link(ob);ob.data.materials.append(mat('607185'));bpy.context.view_layer.objects.active=ob;ob.select_set(True);bpy.ops.object.convert(target='MESH');ob.select_set(False)
stroke('left-worried-brow',[(-.35,1.13),(-.24,1.1),(-.13,1.07)])
stroke('right-worried-brow',[(.13,1.07),(.24,1.1),(.35,1.13)])
stroke('small-worried-mouth',[(-.105,.68),(0,.72),(.105,.68)],.018)
# Normalize the complete character to a 2.6m width with its feet at zero.
parts=[p for p in bpy.context.scene.objects if p.type=='MESH'];points=[p.matrix_world@v.co for p in parts for v in p.data.vertices]
lo=Vector([min(v[i] for v in points) for i in range(3)]);hi=Vector([max(v[i] for v in points) for i in range(3)]);s=2.6/(hi.x-lo.x)
root=bpy.data.objects.new('mok',None);bpy.context.collection.objects.link(root)
for p in parts:p.parent=root
root.scale=(s,s,s);root.location=(-(lo.x+hi.x)*s/2,-(lo.y+hi.y)*s/2,-lo.z*s)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'mok-sculpt.blend'))
bpy.ops.export_scene.gltf(filepath=str(out/'mok-sculpt.glb'),export_format='GLB',export_yup=True,export_animations=False)
print('MOK_SCULPT_READY',sum(len(f.vertices)-2 for p in parts for f in p.data.polygons))
