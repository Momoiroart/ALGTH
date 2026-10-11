"""Original primitive-based interpretation of the approved Tumtum SVG master.

No generated geometry or third-party assets. Blender coordinates: Z-up, front -Y.
Parts stay separate and receive rigid hand-authored bone weights, avoiding fused tools.
"""
import bpy, math
from mathutils import Vector

PALETTE={'body':'9b7867','face':'b99782','muzzle':'e3c8ae','dark':'715348',
         'apron':'e2b36b','pocket':'c48a48','trim':'936635','hat':'ebcc8e','band':'629172',
         'blade':'a7bbc1','edge':'556b73','handle':'80532f','eyes':'283545','glint':'ffffff'}

def material(name):
    m=bpy.data.materials.get(name) or bpy.data.materials.new(name);m.use_nodes=True
    rgb=tuple(int(PALETTE[name][i:i+2],16)/255 for i in (0,2,4))
    # Convert palette sRGB to linear before storing physically based base colour.
    linear=tuple(c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4 for c in rgb)
    p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*linear,1)
    p.inputs['Roughness'].default_value=.82;p.inputs['Specular IOR Level'].default_value=.15
    m.diffuse_color=(*linear,1);return m

def finish(o,name,mat,bone):
    o.name=name;o.data.materials.append(material(mat));o['bone']=bone
    bpy.context.view_layer.objects.active=o
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    if o.type=='MESH':
        for p in o.data.polygons:p.use_smooth=True
    return o

def ellipsoid(name,location,scale,mat,bone,segments=16,rings=10):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments,ring_count=rings,location=location)
    o=bpy.context.object;o.scale=scale;return finish(o,name,mat,bone)

def disc(name,location,radius,depth,scale,mat,bone):
    bpy.ops.mesh.primitive_cylinder_add(vertices=40,radius=radius,depth=depth,location=location)
    o=bpy.context.object;o.scale=scale
    bevel=o.modifiers.new('Soft edge','BEVEL');bevel.width=.009;bevel.segments=2
    bpy.ops.object.modifier_apply(modifier=bevel.name)
    return finish(o,name,mat,bone)

def panel(name,corners,depth,mat,bone):
    verts=corners+[(x,y+depth,z) for x,y,z in corners]
    faces=[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
    o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);bpy.context.view_layer.objects.active=o
    bevel=o.modifiers.new('Rounded stitching','BEVEL');bevel.width=.005;bevel.segments=2
    bpy.ops.object.modifier_apply(modifier=bevel.name);return finish(o,name,mat,bone)

def rod(name,start,end,radius,mat,bone):
    a,b=Vector(start),Vector(end);bpy.ops.mesh.primitive_cylinder_add(vertices=12,radius=radius,depth=(b-a).length,location=(a+b)/2)
    o=bpy.context.object;o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler();return finish(o,name,mat,bone)

def create(scaffold=False):
    ellipsoid('Round body',(0,.015,.30),(.275,.215,.28),'body','Body')
    for sign in [-1,1]:
        ellipsoid('Foot '+str(sign),(sign*.135,-.055,.055),(.135,.145,.055),'dark','Root')
        ellipsoid('Arm '+str(sign),(sign*.245,-.025,.30),(.08,.12,.19),'body','Body')
        ellipsoid('Ear '+str(sign),(sign*.267,.0,.685),(.092,.065,.098),'body','Head',16,10)
    ellipsoid('Round head',(0,-.015,.605),(.285,.225,.235),'face','Head',24,14)
    disc('Straw brim',(0,-.01,.805),.43,.032,(1,.78,1),'hat','Head')
    # A true smooth dome: one hemisphere, no generated seam or painted surface noise.
    verts=[];faces=[];steps=10;segs=32
    for j in range(steps+1):
        phi=(j/steps)*math.pi/2
        for i in range(segs):
            theta=i/segs*math.pi*2
            verts.append((.23*math.cos(phi)*math.cos(theta),-.01+.19*math.cos(phi)*math.sin(theta),.806+.245*math.sin(phi)))
    for j in range(steps):
        for i in range(segs):faces.append((j*segs+i,j*segs+(i+1)%segs,(j+1)*segs+(i+1)%segs,(j+1)*segs+i))
    faces.append(tuple(reversed(range(segs))))
    mesh=bpy.data.meshes.new('Straw dome');mesh.from_pydata(verts,[],faces);mesh.update()
    o=bpy.data.objects.new('Straw dome',mesh);bpy.context.collection.objects.link(o);finish(o,'Straw dome','hat','Head')
    disc('Green band',(0,-.01,.835),.23,.05,(1,.83,1),'band','Head')
    if scaffold:return
    # Face details are readable volumes at 64px; no numerical markings or text.
    ellipsoid('Cream muzzle',(0,-.219,.525),(.125,.064,.073),'muzzle','Head',24,12)
    ellipsoid('Nose',(0,-.278,.553),(.047,.026,.030),'dark','Head',16,10)
    for sign,eye in [(-1,'EyeL'),(1,'EyeR')]:
        ellipsoid('Eye '+eye,(sign*.101,-.218,.655),(.039,.024,.052),'eyes',eye,16,10)
        ellipsoid('Glint '+eye,(sign*.101+.009,-.239,.670),(.009,.005,.010),'glint',eye,12,8)
    # Simple friendly curved smile below the nose, not a verdict-dependent expression.
    curve=bpy.data.curves.new('Muzzle smile','CURVE');curve.dimensions='3D';curve.bevel_depth=.006;curve.bevel_resolution=2;curve.resolution_u=8
    spline=curve.splines.new('BEZIER');spline.bezier_points.add(2)
    for p,co in zip(spline.bezier_points,[(-.033,-.278,.526),(0,-.287,.508),(.033,-.278,.526)]):
        p.co=co;p.handle_left_type='AUTO';p.handle_right_type='AUTO'
    o=bpy.data.objects.new('Muzzle smile',curve);bpy.context.collection.objects.link(o);o.data.materials.append(material('eyes'));o['bone']='Head'
    bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.convert(target='MESH');o.select_set(False)
    # Apron sits in front of the body and has actual thickness on all views.
    panel('Apron trim',[(-.265,-.238,.105),(.265,-.238,.105),(.185,-.188,.46),(-.185,-.188,.46)],.018,'trim','Body')
    panel('Mustard apron',[(-.247,-.246,.12),(.247,-.246,.12),(.173,-.199,.45),(-.173,-.199,.45)],.014,'apron','Body')
    panel('Pocket',[(-.077,-.255,.17),(.077,-.255,.17),(.077,-.247,.30),(-.077,-.247,.30)],.012,'pocket','Body')
    # Tool is independent from the face/body. The hand and blade follow the wrist.
    rod('Wooden trowel handle',(.245,-.22,.25),(.43,-.22,.505),.024,'handle','Tool')
    ellipsoid('Hand holding trowel',(.255,-.24,.265),(.080,.058,.055),'face','Tool',20,12)
    # A small leaf-shaped blade, modelled as a closed low-poly solid.
    axis=Vector((.185,0,.255)).normalized();side=Vector((axis.z,0,-axis.x));base=Vector((.423,-.22,.495))
    outline=[(-.032,0),(-.065,.075),(-.042,.135),(0,.19),(.042,.135),(.065,.075),(.032,0)]
    vs=[]
    for depth in [-.012,.012]:
        for x,z in outline:vs.append(tuple(base+side*x+axis*z+Vector((0,depth,0))))
    n=len(outline);fs=[tuple(reversed(range(n))),tuple(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    mesh=bpy.data.meshes.new('Trowel blade');mesh.from_pydata(vs,[],fs);mesh.update()
    o=bpy.data.objects.new('Trowel blade',mesh);bpy.context.collection.objects.link(o);finish(o,'Trowel blade','blade','Tool')

if __name__=='__main__':
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    create(scaffold='--scaffold' in __import__('sys').argv)
    bpy.ops.wm.save_as_mainfile(filepath='D:/prototype1/tmp/tumtum-g1/02-local-scaffold.blend',compress=True)
