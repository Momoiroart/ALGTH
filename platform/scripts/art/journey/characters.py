"""Master-derived, full-volume friends, local rigs and in-place 30fps clips.

Wun/Tao Meshy milestones were rejected for identity/depth defects. These original
editable models deliberately preserve their FriendArt identity instead. Young
keeps the inspected private Meshy volume/texture, with a local squash rig.
Front is -Y, Z up in Blender; exports use glTF Y up. No paid animation calls.
"""
import argparse, bpy, math, sys
from pathlib import Path
from mathutils import Vector
sys.path.insert(0,str(Path(__file__).parent))
from wun_hop import pose as wun_hop_pose

ap=argparse.ArgumentParser();ap.add_argument('--out',required=True);ap.add_argument('--raw',required=True)
opt=ap.parse_args(sys.argv[sys.argv.index('--')+1:]);out=Path(opt.out);out.mkdir(parents=True,exist_ok=True)
bpy.context.preferences.filepaths.save_version=0
materials={}; parts={}; bones={}
def mat(hex):
    if hex not in materials:
        rgb=[int(hex[i:i+2],16)/255 for i in (0,2,4)]
        rgb=[v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in rgb]
        m=bpy.data.materials.new(hex);m.diffuse_color=(*rgb,1);m.use_nodes=True
        p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*rgb,1)
        p.inputs['Roughness'].default_value=.72;materials[hex]=m
    return materials[hex]
def reset():
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False);parts.clear();bones.clear()
def finish(name,hex,scale,bone='body'):
    o=bpy.context.object;o.name=name;o.scale=scale
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(mat(hex));parts.setdefault(bone,[]).append(o)
    for p in o.data.polygons:p.use_smooth=True
    return o
def ball(name,pos,scale,hex,bone='body',segments=16,rings=10):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments,ring_count=rings,location=pos)
    return finish(name,hex,scale,bone)
def box(name,pos,scale,hex,bone='body'):
    bpy.ops.mesh.primitive_cube_add(size=1,location=pos);o=finish(name,hex,scale,bone)
    bevel=o.modifiers.new('rounded edges','BEVEL');bevel.width=.025;bevel.segments=2
    bpy.ops.object.modifier_apply(modifier=bevel.name);return o
def rod(name,a,b,r,hex,bone='body'):
    a,b=Vector(a),Vector(b)
    bpy.ops.mesh.primitive_cylinder_add(vertices=10,radius=r,depth=(b-a).length,location=(a+b)/2)
    o=finish(name,hex,(1,1,1),bone);o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler();return o
def arc(name,points,r,hex,bone='body'):
    for i,(a,b) in enumerate(zip(points,points[1:])):rod(name+str(i),a,b,r,hex,bone)
def face(z,y,width,bone='body'):
    # Separate eye bones permit a runtime blink without replacing any face map.
    for side,x in [('left',-width),('right',width)]:
        n=side+'-eye';bones[n]=((x,y,z),bone)
        ball(n,(x,y,z),(.055,.022,.075),'293442',n,12,8)
        ball(n+'-glint',(x+.012,y-.022,z+.023),(.015,.008,.015),'ffffff',n,8,6)
    points=[(.13*math.cos(a),y-.008,z-.15-.07*math.sin(a)) for a in [i*math.pi/10 for i in range(11)]]
    arc('smile',points,.015,'293442',bone)
def leaf(name,x,z,hex='5fa45a'):
    # Two-sided curved lens with a little real thickness; not a sprite plane.
    seg=10;verts=[];faces=[]
    for layer in [-1,1]:
        for i in range(seg+1):
            t=i/seg;w=.16*math.sin(math.pi*t)
            length=math.hypot(x,.32)
            for edge in [-1,1]:verts.append((x*t-edge*w*.32/length,-.02*math.sin(math.pi*t)+layer*.016,z+.32*t+edge*w*x/length))
    count=2*(seg+1)
    for k in range(seg):
        i=2*k;faces.extend([(i,i+2,i+3,i+1),(count+i+1,count+i+3,count+i+2,count+i)])
    for k in range(seg):
        i=2*k;faces.extend([(i,count+i,count+i+2,i+2),(i+1,i+3,count+i+3,count+i+1)])
    faces.extend([(0,1,count+1,count),(2*seg,count+2*seg,count+2*seg+1,2*seg+1)])
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces)
    o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active=o;finish(name,hex,(1,1,1),'sprout')
def jelly():
    # Bell silhouette with a softly flattened base, sampled from the master contour.
    profile=[(.02,.40),(.06,.54),(.15,.61),(.35,.66),(.6,.64),(.85,.57),(1.06,.43),(1.19,.22),(1.23,.02)]
    verts=[];faces=[];n=32
    for z,r in profile:
        for j in range(n):
            a=2*math.pi*j/n;verts.append((r*math.cos(a),r*.86*math.sin(a),z))
    for i in range(len(profile)-1):
        for j in range(n):k=i*n+j;l=i*n+(j+1)%n;faces.append((k,l,l+n,k+n))
    faces.extend([tuple(reversed(range(n))),tuple((len(profile)-1)*n+j for j in range(n))])
    mesh=bpy.data.meshes.new('master-jelly-volume');mesh.from_pydata(verts,[],faces)
    o=bpy.data.objects.new('wun-jelly',mesh);bpy.context.collection.objects.link(o);bpy.context.view_layer.objects.active=o
    finish('wun-jelly','80cdb1',(1,1,1))
    sub=o.modifiers.new('soft jelly contour','SUBSURF');sub.levels=1;bpy.ops.object.modifier_apply(modifier=sub.name)
def basket():
    # Open tapered woven basket, handle and three longans; front-right like master.
    bx,by=.43,-.52;bones['basket']=((bx,by,.12),'body')
    bpy.ops.mesh.primitive_cone_add(vertices=16,radius1=.21,radius2=.29,depth=.32,location=(bx,by,.22))
    o=finish('woven-basket','d1a167',(1,.65,1),'basket')
    for z,r in [(.075,.215),(.2,.25),(.37,.29)]:
        pts=[(bx+r*math.cos(a),by+.65*r*math.sin(a),z) for a in [i*2*math.pi/24 for i in range(25)]]
        arc('basket-weave',pts,.012,'9d6d40','basket')
    for i in range(12):
        a=i*math.pi/6;rod('basket-rib',(bx+.21*math.cos(a),by+.14*math.sin(a),.06),(bx+.29*math.cos(a),by+.19*math.sin(a),.38),.01,'9d6d40','basket')
    pts=[(bx+.25*math.cos(a),by,.36+.29*math.sin(a)) for a in [i*math.pi/16 for i in range(17)]]
    arc('basket-handle',pts,.024,'80532f','basket')
    for x,y,z,c in [(-.12,-.07,.42,'c6a05c'),(.06,.03,.45,'ddbb7d'),(.2,-.07,.39,'c6a05c')]:
        ball('longan',(bx+x,by+y,z),(.095,.095,.095),c,'basket',12,8)
def lantern(pos,bone):
    x,y,z=pos
    bpy.ops.mesh.primitive_cone_add(vertices=10,radius1=.09,radius2=.065,depth=.14,location=pos)
    finish('signal-lamp','f5bc55',(1,1,1),bone)
    ball('lamp-heart',(x,y-.07,z),(.045,.022,.06),'fff3cc',bone,10,6)
    arc('lamp-handle',[(x+.045*math.cos(i*math.pi/8),y,z+.07+.05*math.sin(i*math.pi/8)) for i in range(9)],.009,'293442',bone)
def make_wun():
    reset();bones['body']=((0,0,.04),None);bones['sprout']=((0,0,1.2),'body')
    jelly();rod('sprout-stem',(0,0,1.18),(0,0,1.4),.025,'398269','sprout')
    leaf('left-leaf',-.28,1.36);leaf('right-leaf',.31,1.36)
    face(.72,-.535,.16)
    for x in [-.34,.34]:ball('cheek',(x,-.48,.53),(.09,.014,.04),'caad9c',segments=12,rings=6)
    basket();return 'wun',['idle','count','hop','wave']
def make_tao():
    reset();bones.update({'body':((0,0,.1),None),'head':((0,-.08,.83),'body'),
                         'left-arm':((-.32,-.05,.66),'body'),'right-arm':((.32,-.05,.66),'body'),
                         'ticket':((-.6,-.1,.55),'left-arm')})
    ball('domed-shell',(0,.23,.58),(.52,.29,.53),'486958')
    for ang in range(6):
        a=ang*math.pi/3;b=(ang+1)*math.pi/3
        rod('shell-hex',(.27*math.cos(a),.48,.65+.27*math.sin(a)),(.27*math.cos(b),.48,.65+.27*math.sin(b)),.013,'88ad8c')
    ball('coat',(0,-.04,.53),(.38,.3,.43),'5d7c92')
    rod('coat-piping',(-.08,-.335,.24),(-.08,-.335,.83),.014,'f5d28a')
    for z in [.42,.64]:ball('coat-button',(.035,-.34,z),(.027,.016,.027),'f5d28a',segments=10,rings=6)
    ball('head',(0,-.12,1),(.4,.32,.33),'9bc9a0','head',24,14)
    face(1.035,-.425,.145,'head')
    ball('cap',(0,-.08,1.34),(.41,.32,.19),'5d7c92','head',20,10)
    ball('cap-brim',(0,-.23,1.245),(.44,.37,.045),'354c61','head',20,8)
    ball('cap-badge',(0,-.391,1.375),(.068,.016,.068),'f5d28a','head',12,8)
    for a,b in [((-.03,-.41,1.375),(.03,-.41,1.375)),((0,-.41,1.345),(0,-.41,1.405))]:rod('cap-cross',a,b,.009,'8f5924','head')
    for side,sgn in [('left',-1),('right',1)]:
        ball(side+'-flipper',(sgn*.47,-.12,.56),(.24,.1,.105),'82b38e',side+'-arm')
        ball(side+'-foot',(sgn*.24,-.09,.1),(.21,.22,.09),'78a384')
    lantern((.62,-.17,.7),'right-arm')
    box('timetable',(-.63,-.1,.57),(.18,.03,.23),'fff3cc','ticket')
    for z in [.53,.59,.65]:rod('ticket-rule',(-.69,-.12,z),(-.57,-.12,z),.005,'8f5924','ticket')
    return 'tao',['idle','load','timetable','wave']
def make_young():
    reset();bpy.ops.import_scene.gltf(filepath=str(Path(opt.raw)/'young.glb'))
    meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
    for o in meshes:
        # Meshy coordinates are centred around zero; place base at zero.
        o.location.z+=.5;parts.setdefault('body',[]).append(o)
        for m in o.data.materials:
            if m and m.use_nodes:
                p=m.node_tree.nodes.get('Principled BSDF')
                if p:p.inputs['Roughness'].default_value=.72
                for n in m.node_tree.nodes:
                    if n.type=='TEX_IMAGE' and n.image:
                        n.image.scale(512,512);n.image.pack()
    bones['body']=((0,0,.03),None)
    return 'young',['idle','hop','wave']
def rig_export(name,kinds):
    scene=bpy.context.scene;scene.render.fps=30;scene.frame_start=0;scene.frame_end=120
    bpy.ops.object.select_all(action='DESELECT');bpy.ops.object.armature_add(location=(0,0,0))
    rig=bpy.context.object;rig.name=name+'-rig';bpy.ops.object.mode_set(mode='EDIT')
    rig.data.edit_bones.remove(rig.data.edit_bones[0])
    for key,(xyz,parent) in bones.items():
        b=rig.data.edit_bones.new(key);b.head=xyz;b.tail=Vector(xyz)+Vector((0,.15,0))
        if parent:b.parent=rig.data.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    for bone,objects in parts.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in objects:o.select_set(True)
        bpy.context.view_layer.objects.active=objects[0]
        bpy.ops.object.join();o=bpy.context.object;o.name=name+'-'+bone
        # Vertices are in object local coordinates; rig inverse bind handles origins.
        g=o.vertex_groups.new(name=bone);g.add(list(range(len(o.data.vertices))),1,'REPLACE')
        mod=o.modifiers.new('master rig','ARMATURE');mod.object=rig;o.parent=rig
    rig.animation_data_create()
    def neutral():
        for b in rig.pose.bones:b.rotation_mode='XYZ';b.rotation_euler=(0,0,0);b.location=(0,0,0);b.scale=(1,1,1)
    for kind in kinds:
        neutral();action=bpy.data.actions.new(kind);rig.animation_data.action=action
        duration={'idle':3,'count':2,'hop':.8,'wave':1.2,'load':.8,'timetable':.9}[kind];frames=round(duration*30)
        for f in range(frames+1):
            neutral();t=f/frames;phase=math.sin(math.pi*t);loop=math.sin(2*math.pi*t);body=rig.pose.bones['body']
            if kind=='idle':body.scale=(1+.015*loop,1+.015*loop,1-.02*loop)
            elif kind=='hop':
                if name=='wun':
                    body.location.z,body.scale=wun_hop_pose(t)
                else:
                    body.location.z=.23*math.sin(math.pi*t)**2
                    body.scale=(1+.06*loop,1+.06*loop,1-.1*loop)
            elif name=='wun':
                sprout=rig.pose.bones['sprout'];basket=rig.pose.bones['basket']
                if kind=='count':basket.rotation_euler.y=.1*loop;sprout.rotation_euler.y=.16*math.sin(4*math.pi*t)
                if kind=='wave':sprout.rotation_euler.y=.35*math.sin(4*math.pi*t)*phase;body.rotation_euler.y=.04*loop
            elif name=='tao':
                head=rig.pose.bones['head'];left=rig.pose.bones['left-arm'];right=rig.pose.bones['right-arm']
                if kind=='load':left.rotation_euler.y=.8*phase;head.rotation_euler.z=-.13*phase
                if kind=='timetable':left.rotation_euler.y=.55*phase;head.rotation_euler.x=.16*phase;head.rotation_euler.z=-.23*phase
                if kind=='wave':right.rotation_euler.y=-.8*phase;right.rotation_euler.x=.2*math.sin(6*math.pi*t)*phase
            elif kind=='wave':body.rotation_euler.y=.1*math.sin(4*math.pi*t)*phase
            for b in rig.pose.bones:
                for prop in ['rotation_euler','location','scale']:b.keyframe_insert(data_path=prop,frame=f,group=b.name)
        track=rig.animation_data.nla_tracks.new();track.name=kind;track.strips.new(kind,0,action);track.mute=True
    rig.animation_data.action=None;neutral();scene.frame_set(0)
    bpy.ops.object.select_all(action='SELECT')
    for track in rig.animation_data.nla_tracks:track.mute=False
    bpy.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),export_format='GLB',use_selection=True,
        export_yup=True,export_animations=True,export_animation_mode='NLA_TRACKS',export_frame_range=False,
        export_force_sampling=True,export_image_format='JPEG',export_jpeg_quality=88,
        export_cameras=False,export_lights=False)
    for track in rig.animation_data.nla_tracks:track.mute=True
    bpy.ops.wm.save_as_mainfile(filepath=str(out/(name+'.blend')),compress=True)
    print('JOURNEY_CHARACTER_COMPLETE',name,len(rig.pose.bones),kinds)
for fn in [make_wun,make_tao,make_young]:rig_export(*fn())
