"""Original earned details, fitted to the shipped companion's bind pose.
Runtime package contains only one colored detail mesh; no base body/texture.
"""
import argparse,bpy,math,json,sys
from pathlib import Path
from mathutils import Vector,Matrix
p=argparse.ArgumentParser();p.add_argument('--name',choices=['tumtum','mok','tao'],required=True);p.add_argument('--base',required=True);p.add_argument('--out',required=True);o=p.parse_args(sys.argv[sys.argv.index('--')+1:]);out=Path(o.out).resolve();out.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=o.base);scene=bpy.context.scene;scene.name=o.name+' Earned A2 Authoring'
baseObjects=list(scene.objects);rig=next((x for x in baseObjects if x.type=='ARMATURE'),None)
if rig:
 rig.animation_data_clear()
 for b in rig.pose.bones:b.matrix_basis=Matrix.Identity(4)
bpy.context.view_layer.update();parts=[]
from mathutils.bvhtree import BVHTree
body=next(x for x in baseObjects if x.type=='MESH' and len(x.data.vertices)>100)
bvh=BVHTree.FromPolygons([body.matrix_world@v.co for v in body.data.vertices],[list(f.vertices) for f in body.data.polygons])
def surface(x,z,front=True,offset=.025):
 sign=-1 if front else 1;hit=bvh.ray_cast(Vector((x,sign*3,z)),Vector((0,-sign,0)))
 return (hit[0].y+sign*offset) if hit[0] is not None else sign*.4

palette={'cream':(1,.88,.59,1),'gold':(1,.62,.19,1),'sage':(.34,.74,.53,1),'mint':(.66,.94,.83,1),'lilac':(.74,.57,.96,1),'pink':(.99,.70,.81,1),'ochre':(.61,.34,.12,1),'pearl':(.83,.95,1,1)}
palette={name:tuple((v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4) for v in c[:3])+(c[3],) for name,c in palette.items()}
def finish(x,name,bone,color):
 x.name=name;bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
 if bone:
  g=x.vertex_groups.new(name=bone);g.add(list(range(len(x.data.vertices))),1,'REPLACE')
 c=x.data.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
 for q in c.data:q.color=palette[color]
 for f in x.data.polygons:f.use_smooth=True
 parts.append(x);return x

def oval(name,pos,scale,bone,color,angle=0,segments=8,rings=4):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=segments,ring_count=rings,location=pos);x=bpy.context.object;x.scale=scale;x.rotation_euler[1]=angle;return finish(x,name,bone,color)
def tube(name,points,r,bone,color,sides=4):
 verts=[];faces=[]
 for i,pt in enumerate(points):
  pt=Vector(pt);tangent=Vector(points[min(i+1,len(points)-1)])-Vector(points[max(0,i-1)])
  tangent.normalize();axis=tangent.cross(Vector((0,1,0)))
  if axis.length<.01:axis=tangent.cross(Vector((1,0,0)))
  axis.normalize();other=tangent.cross(axis)
  for k in range(sides):verts.append(pt+r*(math.cos(k*math.tau/sides)*axis+math.sin(k*math.tau/sides)*other))
 for i in range(len(points)-1):
  for k in range(sides):faces.append((i*sides+k,i*sides+(k+1)%sides,(i+1)*sides+(k+1)%sides,(i+1)*sides+k))
 faces.extend([tuple(range(sides-1,-1,-1)),tuple((len(points)-1)*sides+k for k in range(sides))]);return mesh(name,verts,faces,bone,color)
def mesh(name,verts,faces,bone,color):
 m=bpy.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update();x=bpy.data.objects.new(name,m);scene.collection.objects.link(x);bpy.ops.object.select_all(action='DESELECT');x.select_set(True);bpy.context.view_layer.objects.active=x;return finish(x,name,bone,color)
def star(name,pos,r,bone,color):
 x,y,z=pos;vs=[(x,y-.022,z)]
 for k in range(10):
  a=math.pi/2+k*math.pi/5;rr=r if k%2==0 else r*.48;vs.append((x+rr*math.cos(a),y,z+rr*math.sin(a)))
 vs.append((x,y+.012,z));fs=[]
 for k in range(10):fs.extend([(0,1+k,1+(k+1)%10),(11,1+(k+1)%10,1+k)])
 return mesh(name,vs,fs,bone,color)
def flower(name,pos,r,bone,color='cream'):
 x,y,z=pos
 for k in range(5):
  a=k*math.tau/5;oval(name+' petal'+str(k),(x+math.sin(a)*r*.57,y,z+math.cos(a)*r*.57),(r*.43,.014,r*.63),bone,color,a,segments=8,rings=4)
 oval(name+' center',(x,y-.021,z),(r*.24,.017,r*.24),bone,'gold',segments=8,rings=4)
def leaf(name,pos,r,bone,color='sage',angle=0):
 x,y,z=pos;coords=[(0,0),(-.43,.25),(-.48,.6),(0,1),(.48,.6),(.43,.25)];v=[]
 for a,b in coords:v.append((x+(a*math.cos(angle)+b*math.sin(angle))*r,y,z+(-a*math.sin(angle)+b*math.cos(angle))*r))
 v.append((x+math.sin(angle)*r*.45,y-.022,z+math.cos(angle)*r*.45));fs=[(i,(i+1)%6,6) for i in range(6)];xob=mesh(name,v,fs,bone,color)
 sol=xob.modifiers.new('Leaf rim','SOLIDIFY');sol.thickness=.008;bpy.ops.object.modifier_apply(modifier=sol.name)
 # Color custom data on generated rim remains inherited.
 return xob
if o.name=='tumtum':
 flower('Hat moonflower A',(-.23,-.29,1.53),.087,'Head')
 flower('Hat moonflower B',(-.10,-.335,1.52),.062,'Head','pink')
 for i,(x,z,a) in enumerate([(-.30,1.50,-.9),(-.25,1.59,-.45),(-.08,1.52,.8),(-.12,1.61,.3)]):leaf('Hat sage leaf'+str(i),(x,-.30,z),.13,'Head','sage' if i%2==0 else 'mint',a)
 flower('Apron moonflower',(.04,surface(.04,.63),.63),.06,'Spine01')
 leaf('Apron leaf',(-.02,surface(-.02,.57),.57),.09,'Spine01','mint',-.7)
 # Soft satchel at hip, clear of the trowel hand on the opposite side.
 oval('Rounded seed satchel',(.37,-.20,.47),(.13,.105,.16),'Hips','ochre',segments=10,rings=5)
 tube('Satchel sewn rim',[(.25,-.29,.58),(.30,-.31,.62),(.39,-.31,.63),(.47,-.27,.58)],.012,'Hips','gold')
 for i,x in enumerate([.32,.41]):oval('Golden seed'+str(i),(x,-.20,.64),(.038,.037,.07),'Hips','cream',-.15+i*.3,segments=6,rings=4)
 flower('Satchel blossom',(.38,-.302,.47),.044,'Hips','pink')
 star('Apron glimmer',(-.1,surface(-.1,.73),.73),.035,'Spine01','pearl')
elif o.name=='tao':
 # A medallion fitted over the existing cap badge, with a modeled crescent/star.
 oval('Cap medallion',(0,surface(0,1.55),1.55),(.11,.026,.11),'Head','gold',segments=12,rings=4)
 oval('Cap lilac inset',(0,surface(0,1.55)-.027,1.55),(.085,.012,.085),'Head','lilac',segments=12,rings=4)
 pts=[(-.008+.05*math.cos(a),surface(0,1.55)-.046,1.55+.064*math.sin(a)) for a in [math.pi/2+i*math.pi/9 for i in range(10)]]
 tube('Crescent moon',pts,.017,'Head','cream',sides=4);star('Cap north star',(.042,surface(0,1.55)-.049,1.563),.029,'Head','pearl')
 for side in [-1,1]:tube('Collar gold piping'+str(side),[(side*.015,-.365,.96),(side*.10,-.352,.89),(side*.18,-.30,.99)],.012,'Spine02','gold')
 tube('Coat center piping',[(.012,-.365,.9),(.012,-.40,.73),(.012,-.35,.55)],.009,'Spine02','cream')
 for z in [.85,.72,.59]:oval('Pearl button',(0,-.416,z),(.025,.018,.025),'Spine02','pearl',segments=8,rings=4)
 for i,(x,z) in enumerate([(-.25,.85),(0,.98),(.25,.85),(-.20,.59),(.20,.59)]):oval('Pearl shell accent'+str(i),(x,surface(x,z,False,.02),z),(.10,.025,.11),'Spine','mint' if i%2==0 else 'pink',segments=12,rings=5)
else:
 # Two asymmetric curls, nestled into the upper puff. Root is MokReaction at runtime.
 centers=[(-.04,0,1.53),(-.08,0,1.65),(-.08,0,1.77),(-.03,0,1.88),(.05,0,1.96),(.15,0,1.98),(.23,0,1.94),(.26,0,1.88)]
 radii=[.17,.20,.18,.14,.11,.085,.05,.008]
 # Subdivide the deliberately authored curl control polygon for a soft silhouette.
 from mathutils import geometry
 coarse=centers;coarseR=radii;centers=[];radii=[]
 for i in range(7):
  p0=Vector(coarse[max(0,i-1)]);p1=Vector(coarse[i]);p2=Vector(coarse[i+1]);p3=Vector(coarse[min(7,i+2)])
  for t in [0,.5]:
   centers.append(tuple(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t*t*t)))
   radii.append(coarseR[i]*(1-t)+coarseR[i+1]*t)
 centers.append(coarse[-1]);radii.append(coarseR[-1]);last=len(centers)-1;vs=[];fs=[]
 for i,pt in enumerate(centers):
  tangent=(Vector(centers[min(i+1,last)])-Vector(centers[max(0,i-1)])).normalized();side=Vector((0,1,0));up=tangent.cross(side).normalized()
  for k in range(10):vs.append(Vector(pt)+radii[i]*(math.cos(k*math.tau/10)*side*.72+math.sin(k*math.tau/10)*up))
 for i in range(last):
  for k in range(10):fs.append((i*10+k,i*10+(k+1)%10,(i+1)*10+(k+1)%10,(i+1)*10+k))
 fs.extend([tuple(range(9,-1,-1)),tuple(last*10+k for k in range(10))]);curl=mesh('Curled pastel mist',vs,fs,None,'lilac')
 for i,col in enumerate(curl.data.color_attributes['Color'].data):
  t=(i//10)/last;a=palette['mint'];b=palette['pink'] if t>.55 else palette['lilac'];col.color=tuple(a[k]*(1-t)+b[k]*t for k in range(4))
 star('Golden earned star',(.78,-.43,.70),.15,None,'gold')
 star('Star pearl center',(.78,-.455,.71),.065,None,'cream')
 star('Mist glimmer',(-.09,-.145,1.73),.042,None,'pink')
# One vertex-color material and one mesh to keep each earned form a single draw.
bpy.ops.object.select_all(action='DESELECT')
for x in parts:x.select_set(True)
bpy.context.view_layer.objects.active=parts[0];bpy.ops.object.join();detail=bpy.context.object;detail.name=o.name+'EarnedDetails'
mat=bpy.data.materials.new('Earned pastel enamel');mat.use_nodes=True;nodes=mat.node_tree.nodes;attr=nodes.new('ShaderNodeVertexColor');attr.layer_name='Color';bsdf=nodes.get('Principled BSDF');mat.node_tree.links.new(attr.outputs['Color'],bsdf.inputs['Base Color']);bsdf.inputs['Roughness'].default_value=.42;bsdf.inputs['Metallic'].default_value=.10;bsdf.inputs['Coat Weight'].default_value=.25
detail.data.materials.clear();detail.data.materials.append(mat)
if rig:
 detail.parent=rig;detail.matrix_world=Matrix.Identity(4);mod=detail.modifiers.new('Original named sockets','ARMATURE');mod.object=rig
bpy.context.view_layer.update();detail.data.calc_loop_triangles();tri=len(detail.data.loop_triangles)
limit={'tumtum':1600,'tao':1000,'mok':700}[o.name];assert tri<=limit,(o.name,tri,limit)
# Fit renders use the source model only; delivery scene omits it and every texture.
scene.render.engine='CYCLES';scene.cycles.samples=16;scene.cycles.use_denoising=True;scene.render.resolution_x=512;scene.render.resolution_y=512;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.film_transparent=True;scene.view_settings.view_transform='Standard'
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.8,.85,.95,1);scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.6
center=Vector((0,0,.9));size=2.0
for name,xyz,power in [('key',(-3,-4,6),300),('fill',(3,-4,2),130),('rim',(0,3,5),180)]:
 bpy.ops.object.light_add(type='AREA',location=center+Vector(xyz));light=bpy.context.object;light.data.energy=power;light.data.size=4;light.rotation_euler=(center-light.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add();cam=bpy.context.object;scene.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=2.9 if o.name=='mok' else 2.4
for name,az in [('front',-90),('side',0),('back',90),('three-quarter',-55)]:
 a=math.radians(az);cam.location=center+Vector((math.cos(a)*4,math.sin(a)*4,.4));cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler();scene.render.filepath=str(out/(name+'.png'));bpy.ops.render.render(write_still=True)
# A separate native source scene carries only the editable accessory and its reference skeleton.
delivery=bpy.data.scenes.new(o.name+' Earned Delivery');bpy.context.window.scene=delivery
deliveryDetail=detail.copy();deliveryDetail.data=detail.data.copy();delivery.collection.objects.link(deliveryDetail)
if rig:
 deliveryRig=rig.copy();deliveryRig.data=rig.data.copy();deliveryRig.animation_data_clear();delivery.collection.objects.link(deliveryRig)
 deliveryDetail.parent=deliveryRig
 for modifier in deliveryDetail.modifiers:
  if modifier.type=='ARMATURE':modifier.object=deliveryRig

bpy.data.libraries.write(str(out/(o.name+'-authored.blend')),{delivery},fake_user=True,compress=True)
bpy.ops.export_scene.gltf(filepath=str(out/(o.name+'-raw.glb')),export_format='GLB',use_active_scene=True,export_yup=True,export_animations=False,export_cameras=False,export_lights=False)
(out/'authored.json').write_text(json.dumps({'name':o.name,'triangles':tri,'sockets':list(detail.vertex_groups.keys()) if rig else ['MokReaction'],'materials':1,'textures':0,'mokBinding':'MokReaction.attach(accessory) preserving world rest space' if not rig else None},indent=2))
print('EARNED_AUTHORED',o.name,tri)
