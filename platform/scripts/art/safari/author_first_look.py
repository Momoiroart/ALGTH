"""Original, explicitly placed Safari first-look meshes; run inside Blender.

No scatter, landscape generator, external art or paid service. The named control
profiles below are the editable design; export/atlas/rig steps automate delivery.
Blender Z-up, characters face -Y. glTF export converts to Y-up.
"""
import bpy, math, json
from pathlib import Path
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / 'art/safari-first-look'
OUT.mkdir(parents=True, exist_ok=True)
PALETTE = [
    ('sand', '#e8ba71'), ('cream', '#fff0ca'), ('umber', '#88502f'),
    ('ink', '#302f38'), ('leaf', '#547565'), ('amber', '#e8a33d'),
    ('rose', '#eaa79c'), ('white', '#fffaf0'), ('teal', '#4d9292'),
    ('water', '#77bbc1'), ('rock', '#aa8f77'), ('earth', '#b8754b'),
    ('grass', '#9dba73'), ('deep', '#355b62'), ('page', '#f1d9a1'),
    ('gold', '#f7cf73'),
]
COLORS = dict(PALETTE)

def rgba(value):
    return tuple(int(value[i:i+2], 16)/255 for i in (1,3,5)) + (1,)

def new_scene(name):
    scene = bpy.data.scenes.new(name)
    bpy.context.window.scene = scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 32
    scene.render.resolution_x = 1000
    scene.render.resolution_y = 1000
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = 'Standard'
    scene.world = bpy.data.worlds.new(name + ' World')
    scene.world.use_nodes = True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.72,.81,.83,1)
    scene.world.node_tree.nodes['Background'].inputs[1].default_value = .35
    return scene

def material(name):
    image = bpy.data.images.new(name + ' Palette', 64, 64, alpha=False)
    pixels = []
    for y in range(64):
        for x in range(64): pixels.extend(rgba(PALETTE[(y//16)*4+x//16][1]))
    image.pixels = pixels
    image.filepath_raw = str(OUT / (name.lower() + '-palette.png'))
    image.file_format = 'PNG'; image.save(); image.pack()
    mat = bpy.data.materials.new(name + ' Painted Palette'); mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Roughness'].default_value = .72
    bsdf.inputs['Specular IOR Level'].default_value = .2
    tex = mat.node_tree.nodes.new('ShaderNodeTexImage'); tex.image = image
    tex.interpolation = 'Closest'
    mat.node_tree.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    return mat

class Model:
    def __init__(self, name):
        self.name = name; self.scene = new_scene(name + ' Authoring')
        self.parts = []; self.mat = material(name)

    def finish(self, obj, name, color, bone='body', smooth=True):
        obj.name = name
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        for poly in obj.data.polygons: poly.use_smooth = smooth
        uv = obj.data.uv_layers.active or obj.data.uv_layers.new(name='Palette')
        uv.name='Palette'
        cell = [p[0] for p in PALETTE].index(color)
        for poly in obj.data.polygons:
            for j, index in enumerate(poly.loop_indices):
                angle=j*math.tau/len(poly.loop_indices)
                uv.data[index].uv=((cell%4+.5)/4+.025*math.cos(angle),(cell//4+.5)/4+.025*math.sin(angle))
        obj.data.materials.clear(); obj.data.materials.append(self.mat)
        group = obj.vertex_groups.new(name=bone)
        group.add(list(range(len(obj.data.vertices))), 1, 'REPLACE')
        self.parts.append(obj)
        return obj

    def oval(self, name, pos, scale, color, bone='body', rotation=(0,0,0), segments=16, rings=10):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, location=pos)
        obj = bpy.context.object; obj.scale = scale; obj.rotation_euler = rotation
        return self.finish(obj, name, color, bone)

    def box(self, name, pos, scale, color, bone='body', bevel=.04, rotation=(0,0,0)):
        bpy.ops.mesh.primitive_cube_add(size=1, location=pos)
        obj = bpy.context.object; obj.scale = scale; obj.rotation_euler = rotation
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        mod = obj.modifiers.new('Hand softened corners', 'BEVEL'); mod.width=bevel; mod.segments=3
        bpy.ops.object.modifier_apply(modifier=mod.name)
        return self.finish(obj, name, color, bone)

    def tube(self, name, coords, radius, color, bone='body', sides=8):
        curve = bpy.data.curves.new(name, 'CURVE'); curve.dimensions = '3D'
        curve.resolution_u=8; curve.bevel_depth=radius; curve.bevel_resolution=2;curve.use_fill_caps=True
        spline=curve.splines.new('BEZIER'); spline.bezier_points.add(len(coords)-1)
        for point, co in zip(spline.bezier_points, coords):
            point.co=co; point.handle_left_type='AUTO'; point.handle_right_type='AUTO'
        obj=bpy.data.objects.new(name,curve); self.scene.collection.objects.link(obj)
        bpy.ops.object.select_all(action='DESELECT'); obj.select_set(True); bpy.context.view_layer.objects.active=obj
        bpy.ops.object.convert(target='MESH')
        return self.finish(bpy.context.object,name,color,bone)

    def profile(self, name, rings, color, bone='body', segments=20):
        # Authored z/width/depth/centre profiles, rounded by one subdivision pass.
        vertices=[]
        for z, rx, ry, cx, cy in rings:
            vertices.extend((cx+rx*math.cos(i*math.tau/segments),cy+ry*math.sin(i*math.tau/segments),z) for i in range(segments))
        faces=[tuple(reversed(range(segments)))]
        faces += [(j*segments+i,j*segments+(i+1)%segments,(j+1)*segments+(i+1)%segments,(j+1)*segments+i) for j in range(len(rings)-1) for i in range(segments)]
        faces.append(tuple((len(rings)-1)*segments+i for i in range(segments)))
        mesh=bpy.data.meshes.new(name); mesh.from_pydata(vertices,[],faces);mesh.update()
        obj=bpy.data.objects.new(name,mesh);self.scene.collection.objects.link(obj)
        bpy.ops.object.select_all(action='DESELECT');obj.select_set(True);bpy.context.view_layer.objects.active=obj
        sub=obj.modifiers.new('Sculpted profile smoothing','SUBSURF');sub.levels=1
        bpy.ops.object.modifier_apply(modifier=sub.name)
        return self.finish(obj,name,color,bone)

    def save(self, milestone):
        bpy.ops.wm.save_as_mainfile(filepath=str(OUT / (self.name.lower()+'-'+milestone+'.blend')), compress=True)

def face(m, width, z, y, bone='head', mask=False):
    for side in [-1,1]:
        x=side*width
        if mask: m.oval('Soft eye mask '+str(side),(x,y+.018,z),(.155,.065,.19),'umber',bone,rotation=(0,side*.15,side*.13))
        m.oval('Warm eye '+str(side),(x,y-.025,z),(.083,.052,.113),'ink',bone)
        m.oval('Eye glint '+str(side),(x-.025,y-.073,z+.042),(.027,.012,.032),'white',bone,segments=10,rings=6)
        m.oval('Eye second glint '+str(side),(x+.019,y-.075,z-.025),(.011,.008,.014),'gold',bone,segments=8,rings=4)
        m.oval('Cheek '+str(side),(x*1.35,y+.015,z-.16),(.083,.022,.044),'rose',bone,segments=12,rings=6)

def nana():
    m=Model('Nana')
    m.profile('Ranger pear body',[(.28,.20,.18,0,0),(.40,.34,.26,0,0),(.72,.41,.29,0,0),(1.03,.34,.245,0,0),(1.23,.27,.21,0,0),(1.32,.18,.16,0,0)],'sand')
    m.profile('Long gentle neck',[(1.1,.23,.18,0,0),(1.3,.18,.17,0,0),(1.6,.145,.15,0,.015),(1.9,.17,.17,0,.005),(2.1,.22,.20,0,-.025),(2.2,.26,.22,0,-.04)],'sand','neck')
    m.profile('Rounded giraffe head',[(2.00,.12,.15,0,-.10),(2.1,.31,.27,0,-.08),(2.29,.40,.31,0,-.05),(2.52,.37,.285,0,-.02),(2.68,.24,.21,0,0),(2.71,.07,.08,0,0)],'sand','head')
    m.oval('Cream soft muzzle',(0,-.31,2.12),(.32,.20,.19),'cream','head')
    face(m,.205,2.37,-.326)
    for s in [-1,1]:
        m.oval('Nostril '+str(s),(s*.13,-.491,2.17),(.033,.012,.023),'umber','head',segments=10,rings=6)
        m.oval('Leaf-shaped ear '+str(s),(s*.435,.015,2.56),(.245,.105,.105),'sand','head',rotation=(0,s*-.42,0))
        m.oval('Ear inner '+str(s),(s*.455,-.092,2.57),(.145,.018,.06),'rose','head',rotation=(0,s*-.42,0))
        m.tube('Ossicone '+str(s),[(s*.17,.025,2.64),(s*.18,.035,2.81),(s*.19,.035,2.87)],.043,'sand','head')
        m.oval('Ossicone velvet '+str(s),(s*.19,.035,2.87),(.066,.061,.057),'umber','head',segments=12,rings=7)
        m.oval('Grounded hoof '+str(s),(s*.225,-.055,.16),(.16,.215,.16),'umber','leg.L' if s<0 else 'leg.R')
        m.oval('Short sturdy leg '+str(s),(s*.225,.005,.31),(.13,.14,.22),'sand','leg.L' if s<0 else 'leg.R')
        bone='arm.L' if s<0 else 'arm.R'
        m.tube('Ranger sleeve '+str(s),[(s*.25,0,1.15),(s*.39,-.06,1.02),(s*.44,-.26,.91)],.13,'leaf',bone)
        m.oval('Cream cuff '+str(s),(s*.44,-.28,.92),(.127,.10,.095),'cream',bone)
        m.oval('Gentle hand '+str(s),(s*.43,-.36,.95),(.12,.12,.11),'sand',bone)
    m.tube('Small smile',[(-.11,-.487,2.06),(0,-.507,2.025),(.11,-.487,2.06)],.012,'umber','head')
    # Individually placed, silhouette-following giraffe patches; no noise texture.
    for x,y,z,rx,rz in [(-.10,-.155,1.55,.055,.075),(.10,-.15,1.76,.05,.08),(-.11,-.18,1.95,.065,.06),(.29,-.22,.78,.07,.09),(-.27,-.23,.52,.08,.06),(.31,.17,.66,.08,.09),(-.31,.17,.86,.08,.11)]:
        m.oval('Giraffe caramel patch',(x,y,z),(rx,.018,rz),'umber','neck' if z>1.35 else 'body',segments=10,rings=6)
    m.profile('Ranger vest',[(.49,.38,.30,0,0),(.59,.45,.34,0,0),(.96,.40,.30,0,0),(1.14,.33,.26,0,0),(1.20,.27,.22,0,0)],'leaf')
    m.tube('Vest opening',[(-.015,-.273,.53),(-.015,-.305,.76),(-.015,-.246,1.12)],.017,'cream')
    m.box('Left stitched pocket',(-.21,-.291,.76),(.17,.025,.17),'sand',bevel=.025)
    m.box('Pocket flap',(-.21,-.31,.82),(.19,.022,.045),'cream',bevel=.013)
    m.oval('Ranger sun badge',(.18,-.275,.99),(.066,.018,.066),'amber',segments=12,rings=7)
    m.oval('Hat brim',(0,.025,2.69),(.49,.38,.055),'leaf','head',segments=24,rings=8)
    m.profile('Hat soft crown',[(2.68,.29,.245,0,.025),(2.75,.30,.25,0,.025),(2.84,.25,.215,0,.025),(2.88,.17,.17,0,.025)],'leaf','head')
    m.profile('Amber hatband',[(2.71,.301,.251,0,.025),(2.75,.301,.251,0,.025)],'amber','head')
    m.box('Field journal cover',(-.33,-.46,.89),(.30,.13,.37),'umber','arm.L',rotation=(.10,-.12,-.12),bevel=.025)
    m.box('Journal cream pages',(-.33,-.535,.90),(.255,.025,.315),'page','arm.L',rotation=(.10,-.12,-.12),bevel=.015)
    m.box('Journal spine',(-.475,-.475,.90),(.035,.16,.38),'amber','arm.L',bevel=.015)
    for z in [.81,.87,.93]:m.tube('Journal tally', [(-.42,-.555,z),(-.28,-.555,z)],.006,'umber','arm.L')
    m.tube('Ranger pencil',[(.39,-.43,.94),(.33,-.48,1.15)],.017,'amber','arm.R')
    m.oval('Pencil tip',(.33,-.48,1.16),(.017,.018,.028),'ink','arm.R',segments=8,rings=5)
    m.tube('Curved giraffe tail',[(0,.24,.66),(.14,.40,.52),(.22,.44,.37)],.04,'sand','tail')
    m.oval('Tail tassel',(.22,.44,.35),(.07,.06,.11),'umber','tail')
    m.save('sculpt-v1')
    return m

def pong():
    m=Model('Pong')
    m.profile('Scout curved torso',[(.15,.16,.15,0,.035),(.27,.28,.23,0,0),(.53,.31,.25,0,0),(.78,.255,.21,0,0),(.98,.23,.19,0,0),(1.05,.16,.15,0,0)],'sand')
    m.profile('Meerkat cheek silhouette',[(.93,.13,.12,0,-.02),(1.02,.28,.23,0,-.02),(1.18,.38,.29,0,0),(1.39,.37,.27,0,.01),(1.55,.26,.20,0,.02),(1.60,.08,.08,0,.03)],'sand','head')
    m.oval('Cream chest',(0,-.205,.60),(.21,.075,.34),'cream')
    m.oval('Twin muzzle left',(-.08,-.291,1.12),(.16,.12,.115),'cream','head')
    m.oval('Twin muzzle right',(.08,-.291,1.12),(.16,.12,.115),'cream','head')
    m.oval('Velvet scout nose',(0,-.40,1.18),(.073,.043,.048),'ink','head',segments=12,rings=7)
    face(m,.175,1.34,-.26,mask=True)
    m.tube('Little smile',[(-.085,-.398,1.075),(0,-.412,1.05),(.085,-.398,1.075)],.009,'umber','head')
    for s in [-1,1]:
        m.oval('Round meerkat ear '+str(s),(s*.34,.035,1.49),(.12,.075,.125),'umber','head',segments=14,rings=8)
        m.oval('Warm inner ear '+str(s),(s*.35,-.027,1.50),(.074,.027,.078),'rose','head',segments=12,rings=7)
        m.oval('Scout boot '+str(s),(s*.18,-.065,.095),(.13,.19,.095),'umber','leg.L' if s<0 else 'leg.R')
        m.oval('Short leg '+str(s),(s*.18,.005,.20),(.11,.115,.18),'sand','leg.L' if s<0 else 'leg.R')
        bone='arm.L' if s<0 else 'arm.R'
        m.tube('Scout forearm '+str(s),[(s*.23,0,.91),(s*.34,-.08,.74),(s*.30,-.24,.69)],.095,'sand',bone)
        m.oval('Tiny paws '+str(s),(s*.30,-.26,.71),(.105,.09,.08),'umber',bone)
    m.tube('Curled balance tail',[(0,.19,.32),(.10,.37,.17),(.33,.48,.11),(.45,.50,.16)],.07,'sand','tail')
    m.oval('Tail tip',(.45,.50,.16),(.08,.09,.08),'umber','tail',segments=12,rings=6)
    m.profile('Scout kerchief collar',[(.95,.24,.205,0,0),(1.00,.255,.215,0,0),(1.035,.23,.20,0,0)],'amber')
    m.profile('Folded scarf point',[(.77,.015,.015,.06,-.24),(.85,.08,.025,.06,-.26),(.97,.14,.035,.04,-.24)],'amber')
    m.oval('Scarf knot',(-.08,-.25,.97),(.07,.05,.065),'gold')
    m.tube('Satchel strap',[(-.20,-.17,.91),(0,-.27,.70),(.23,-.21,.45)],.027,'leaf')
    m.box('Field satchel',(.245,-.21,.42),(.24,.13,.23),'leaf',bevel=.05)
    m.box('Satchel flap',(.245,-.29,.46),(.25,.025,.12),'cream',bevel=.025)
    m.oval('Compass rim',(-.12,-.26,.58),(.085,.025,.085),'gold',segments=16,rings=8)
    m.oval('Compass dial',(-.12,-.284,.58),(.061,.012,.061),'cream',segments=16,rings=6)
    m.tube('Compass pointer',[(-.14,-.30,.55),(-.10,-.30,.61)],.009,'deep')
    m.save('sculpt-v1')
    return m

def rig_character(m):
    """Small purpose-built quadruped-to-biped toy rig, not a humanoid retarget."""
    bpy.context.window.scene=m.scene
    m.save('before-rig')
    height=2.9 if m.name=='Nana' else 1.65
    factor=1 if m.name=='Nana' else .75
    arm=bpy.data.armatures.new(m.name+'Skeleton')
    rig=bpy.data.objects.new(m.name+'Rig',arm);m.scene.collection.objects.link(rig)
    bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);bpy.context.view_layer.objects.active=rig
    bpy.ops.object.mode_set(mode='EDIT')
    layout=[('root',(0,0,0),(0,0,.15),None),
      ('body',(0,0,.38*factor),(0,0,1.15*factor),'root'),
      ('neck',(0,0,1.15 if m.name=='Nana' else .94),(0,0,2.08 if m.name=='Nana' else 1.08),'body'),
      ('head',(0,0,2.08 if m.name=='Nana' else 1.08),(0,0,height-.2),'neck'),
      ('arm.L',(-.27*factor,0,1.17*factor),(-.44*factor,-.28*factor,.92*factor),'body'),
      ('arm.R',(.27*factor,0,1.17*factor),(.44*factor,-.28*factor,.92*factor),'body'),
      ('leg.L',(-.21*factor,0,.4*factor),(-.21*factor,0,.07),'root'),
      ('leg.R',(.21*factor,0,.4*factor),(.21*factor,0,.07),'root'),
      ('tail',(0,.20,.4*factor),(.2,.43,.25*factor),'root')]
    for name,head,tail,parent in layout:
        bone=arm.edit_bones.new(name);bone.head=head;bone.tail=tail
        if parent:bone.parent=arm.edit_bones[parent]
        bone.use_deform=name!='root'
    bpy.ops.object.mode_set(mode='OBJECT')
    for o in m.parts:
        o.parent=rig
        modifier=o.modifiers.new('Safari deform','ARMATURE');modifier.object=rig
    for bone in rig.pose.bones:bone.rotation_mode='QUATERNION'
    from mathutils import Quaternion
    def key(frame, changes):
        for bone in rig.pose.bones:
            bone.location=(0,0,0);bone.rotation_quaternion=(1,0,0,0)
        for name,axis,angle in changes:
            bone=rig.pose.bones[name]
            q=bone.bone.matrix_local.to_quaternion()
            bone.rotation_quaternion=q.inverted() @ Quaternion(axis,angle) @ q
        for bone in rig.pose.bones:
            bone.keyframe_insert('rotation_quaternion',frame=frame)
            bone.keyframe_insert('location',frame=frame)
    m.scene.render.fps=30;rig.animation_data_create()
    clips={
      'idle':[(1,[]),(22,[('neck',(0,1,0),-.025),('tail',(0,0,1),.08)]),(46,[('neck',(0,1,0),.025),('head',(1,0,0),.025),('tail',(0,0,1),-.08)]),(73,[])],
      'wave':[(1,[]),(12,[('head',(0,1,0),-.06)]),(25,[('arm.R',(0,1,0),-1.6)]),(35,[('arm.R',(0,1,0),-1.9)]),(45,[('arm.R',(0,1,0),-1.6)]),(55,[('arm.R',(0,1,0),-1.9)]),(70,[('arm.R',(0,1,0),-.6)]),(85,[])],
    }
    if m.name=='Nana':
        clips['write-log']=[(1,[]),(18,[('head',(1,0,0),.14),('arm.L',(1,0,0),.25),('arm.R',(0,0,1),-.5)]),(34,[('head',(1,0,0),.17),('arm.L',(1,0,0),.25),('arm.R',(0,0,1),-.63)]),(44,[('head',(1,0,0),.17),('arm.L',(1,0,0),.25),('arm.R',(0,0,1),-.58)]),(54,[('head',(1,0,0),.17),('arm.L',(1,0,0),.25),('arm.R',(0,0,1),-.63)]),(70,[('head',(1,0,0),.08)]),(91,[])]
    else:
        clips['pop-point']=[(1,[]),(10,[('body',(1,0,0),.13),('head',(1,0,0),-.05)]),(20,[('body',(1,0,0),-.06),('arm.R',(0,1,0),-1.5)]),(38,[('head',(0,0,1),-.20),('arm.R',(0,1,0),-1.7)]),(61,[('head',(0,0,1),-.14),('arm.R',(0,1,0),-1.7)]),(76,[('arm.R',(0,1,0),-.4)]),(91,[])]
    for name,poses in clips.items():
        action=bpy.data.actions.new(name);action.use_fake_user=True;rig.animation_data.action=action
        for frame,changes in poses:key(frame,changes)
        # Automatic handles give moving holds with anticipation and recovery.
        for layer in action.layers:
            for strip in layer.strips:
                for bag in strip.channelbags:
                    for curve in bag.fcurves:
                        for point in curve.keyframe_points:point.interpolation='BEZIER';point.handle_left_type='AUTO_CLAMPED';point.handle_right_type='AUTO_CLAMPED'
        track=rig.animation_data.nla_tracks.new();track.name=name
        strip=track.strips.new(name,1,action);strip.action_slot=rig.animation_data.action_slot
        track.mute=True
    rig.animation_data.action=bpy.data.actions.get('idle');m.scene.frame_set(1)
    m.rig=rig;m.save('rigged-v1')
    return rig

def waterhole():
    m=Model('Waterhole')
    # Explicit shoreline control vertices: a broad dry arrival, the eastern
    # watering cove, and a raised western ranger nook. No generated terrain.
    outline=[(-5.3,-2.8),(-3.9,-4.0),(-1.7,-4.3),(.7,-3.7),(2.8,-3.9),(4.8,-2.8),(5.5,-.8),(5.0,1.5),(3.4,3.2),(1.1,3.6),(-1.1,3.3),(-3.2,3.5),(-4.8,2.0),(-5.6,-.3)]
    def slab(name,points,top,bottom,color):
        n=len(points);verts=[(x,y,bottom) for x,y in points]+[(x,y,top) for x,y in points]
        faces=[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
        mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
        obj=bpy.data.objects.new(name,mesh);m.scene.collection.objects.link(obj)
        bpy.ops.object.select_all(action='DESELECT');obj.select_set(True);bpy.context.view_layer.objects.active=obj
        bevel=obj.modifiers.new('Rounded authored shore','BEVEL');bevel.width=.16;bevel.segments=3
        bpy.ops.object.modifier_apply(modifier=bevel.name)
        return m.finish(obj,name,color,smooth=False)
    slab('Layered sandstone shore',outline,.0,-.65,'earth')
    slab('Warm sand lip',[(x*.985,y*.985) for x,y in outline],.12,-.02,'sand')
    slab('Quiet meadow surface',[(x*.93,y*.91) for x,y in outline],.16,.08,'grass')
    slab('Waterhole clay rim',[(1.1,-.7),(2.1,-1.1),(3.4,-.7),(3.9,.1),(3.5,1.2),(2.5,1.6),(1.4,1.25),(.85,.3)],.22,.13,'sand')
    slab('Still blue watering pool',[(1.2,-.55),(2.1,-.9),(3.3,-.55),(3.67,.1),(3.33,1.08),(2.5,1.4),(1.5,1.1),(1.05,.3)],.235,.18,'water')
    # Three broad story routes, not decorative paths scattered over terrain.
    for name,coords in [
      ('Arrival trail',[(0,-3.9,.22),(-.4,-2.9,.22),(-.25,-1.7,.22),(0,-.65,.22)]),
      ('Dry northern route',[(0,-.65,.22),(-.8,.4,.22),(-.45,1.7,.22),(.2,3.2,.22)]),
      ('Water route',[(0,-.65,.22),(.7,-.15,.22),(1.2,.7,.22),(2.2,1.8,.22),(3.7,2.65,.22)])]:
        m.tube(name,coords,.29,'cream')
    m.tube('Acacia trunk',[(-3.15,1.45,.16),(-3.0,1.5,1.1),(-3.12,1.43,2.0),(-2.7,1.4,2.8)],.19,'umber')
    for name,coords in [('Left bough',[(-3.04,1.45,1.6),(-3.75,1.45,2.1),(-4.15,1.43,2.5)]),('Right bough',[(-3.0,1.45,1.85),(-2.25,1.6,2.35),(-1.6,1.55,2.6)])]:m.tube(name,coords,.10,'umber')
    for name,pos,scale in [('Left umbrella',(-4.05,1.45,2.68),(1.05,.8,.32)),('Centre umbrella',(-2.85,1.5,2.98),(1.25,.88,.36)),('Right umbrella',(-1.65,1.55,2.78),(1.0,.72,.32))]:m.oval(name,pos,scale,'leaf',segments=18,rings=8)
    m.box('Ranger table',(-2.7,.65,.92),(1.45,.70,.13),'umber',bevel=.065)
    for x in [-3.23,-2.17]:
        for y in [.4,.9]:m.box('Table leg',(x,y,.52),(.10,.10,.72),'umber',bevel=.025)
    m.box('Census board',(-2.65,1.26,1.24),(1.25,.11,.85),'umber',bevel=.08)
    m.box('Cream census inset',(-2.65,1.19,1.24),(1.07,.035,.68),'page',bevel=.045)
    for x in [-3.02,-2.83,-2.64,-2.45]:m.tube('Tally engraving',[(x,1.165,1.11),(x,1.165,1.40)],.012,'deep')
    m.tube('Fifth tally', [(-3.07,1.155,1.18),(-2.39,1.155,1.34)],.012,'deep')
    m.box('Decision sign post',(.1,.05,.93),(.13,.13,1.55),'umber',bevel=.035)
    m.box('Upper amber direction',(.38,-.04,1.52),(1.13,.15,.24),'amber',bevel=.065)
    m.box('Lower cream direction',(-.20,-.04,1.18),(1.10,.15,.24),'cream',bevel=.065)
    # Wordless directions; actual translated route labels belong to Claude's UI.
    m.tube('Upper right arrow',[(.64,-.13,1.58),(.74,-.13,1.52),(.64,-.13,1.46)],.018,'deep')
    m.tube('Lower left arrow',[(-.50,-.13,1.24),(-.60,-.13,1.18),(-.50,-.13,1.12)],.018,'deep')
    for name,pos,scale in [('Back ridge', (3.8,2.5,.65),(.8,.65,.65)),('Lower shelf',(4.45,1.8,.38),(.65,.5,.35)),('Arrival stone',(-2.8,-2.7,.31),(.6,.4,.25)),('Small shore stone',(3.7,-1.55,.30),(.42,.32,.22))]:m.oval(name,pos,scale,'rock',segments=12,rings=7)
    # Each clump is drawn at a known border position, never randomized/scattered.
    for name,coords in [('Near left grass',[(-3.7,-2.2,.2),(-3.8,-2.2,.6),(-3.95,-2.2,.78)]),('Near left bent grass',[(-3.5,-2.2,.2),(-3.45,-2.22,.53),(-3.28,-2.22,.67)]),('Water reeds',[(4.1,.65,.2),(4.15,.65,.65),(4.1,.65,.9)]),('Water bent reed',[(4.3,.5,.2),(4.4,.5,.58),(4.6,.5,.7)]),('Far grass',[(-.8,2.7,.2),(-.85,2.7,.65),(-1.0,2.7,.85)])]:m.tube(name,coords,.035,'leaf')
    for name,pos in [('Route peg left',(-.9,-2.65,.35)),('Route peg right',(.48,-2.6,.35))]:m.box(name,pos,(.1,.1,.45),'umber',bevel=.02)
    m.tube('Arrival rope',[(-.9,-2.65,.56),(-.2,-2.65,.46),(.48,-2.6,.56)],.025,'cream')
    # Named empty sockets are the integration contract, not visible geometry.
    for name,pos in [('spawn-rover',(0,-3.0,.25)),('actor-nana',(-1.9,-.4,.18)),('actor-pong',(.7,-1.55,.18)),('decision-origin',(0,-.6,.22)),('route-dry',(.2,3.0,.22)),('route-water',(3.6,2.6,.22))]:
        obj=bpy.data.objects.new(name,None);m.scene.collection.objects.link(obj);obj.location=pos
    m.save('authored-v1')
    return m

def refine_waterhole(m):
    """Second authored pass: paths, shoreline, joinery and composed habitat nooks."""
    bpy.context.window.scene=m.scene;m.save('before-detail')
    for obj in m.parts:
        if obj.name in ('Arrival trail','Dry northern route','Water route'):
            for vertex in obj.data.vertices:vertex.co.z=.19+(vertex.co.z-.22)*.08
    # New deliberately drawn waterside contour: softened shallow inlet at the west.
    pool=next(o for o in m.parts if o.name=='Still blue watering pool')
    # Keep the authored shoreline object; subdividing the silhouette rounds corners.
    bpy.ops.object.select_all(action='DESELECT');pool.select_set(True);bpy.context.view_layer.objects.active=pool
    bevel=pool.modifiers.new('Gentle waterline corners','BEVEL');bevel.width=.10;bevel.segments=4
    bpy.ops.object.modifier_apply(modifier=bevel.name)
    m.tube('Pool inner calm arc',[(1.46,.95,.246),(1.25,.38,.246),(1.48,-.23,.246),(2.2,-.56,.246),(2.9,-.3,.246)],.018,'teal')
    m.tube('Pool reflected arc',[(2.4,1.0,.25),(2.95,.72,.25),(3.20,.2,.25)],.012,'cream')
    # Broad foliage silhouettes with individually drawn foliage lobes; no scatter.
    for name,pos,scale in [
      ('Canopy shade left',(-4.25,1.4,2.63),(.65,.6,.26)),('Canopy sun left',(-4.0,1.26,2.91),(.72,.51,.22)),
      ('Canopy crown upper',(-2.95,1.4,3.21),(.85,.62,.25)),('Canopy crown front',(-2.95,.94,2.93),(.75,.48,.25)),
      ('Canopy right sun',(-1.55,1.5,2.96),(.62,.49,.22)),('Canopy right rim',(-1.25,1.72,2.78),(.5,.42,.21))]:m.oval(name,pos,scale,'grass',segments=16,rings=8)
    # Canvas ranger shade: solid tailored roof, timber joins, amber stitched hem.
    for x in [-3.55,-1.9]:m.box('Shade upright',(x,.73,1.17),(.10,.10,2.02),'umber',bevel=.025)
    m.tube('Shade ridge',[(-3.68,.83,2.13),(-2.75,.83,2.21),(-1.75,.83,2.13)],.065,'umber')
    m.box('Canvas shelter',(-2.72,.55,2.08),(1.98,1.05,.09),'cream',bevel=.075,rotation=(.10,0,0))
    m.box('Canvas amber hem',(-2.72,.02,2.025),(2.0,.035,.14),'amber',bevel=.025)
    m.box('Survey book on table',(-2.60,.5,1.025),(.38,.32,.07),'leaf',bevel=.02,rotation=(0,0,.16))
    m.box('Survey page',(-2.60,.5,1.066),(.33,.27,.012),'page',bevel=.005,rotation=(0,0,.16))
    m.box('Ranger radio',(-3.13,.66,1.12),(.26,.19,.28),'deep',bevel=.035)
    m.tube('Radio antenna',[(-3.19,.67,1.24),(-3.25,.67,1.57)],.012,'umber')
    m.oval('Radio dial',(-3.09,.552,1.17),(.035,.012,.035),'amber',segments=12,rings=6)
    for z in [1.06,1.09,1.12]:m.tube('Radio grille',[(-3.20,.55,z),(-3.12,.55,z)],.008,'cream')
    m.box('Water crate',(-3.9,-.25,.39),(.58,.5,.46),'umber',bevel=.045)
    for z in [.27,.48]:m.box('Crate strap',(-3.9,-.51,z),(.61,.035,.065),'sand',bevel=.015)
    m.oval('Clay drinking vessel',(-3.90,-.25,.76),(.18,.18,.25),'earth',segments=16,rings=10)
    m.oval('Vessel narrow lip',(-3.90,-.25,1.0),(.11,.11,.035),'sand',segments=16,rings=6)
    # Foreground sandstone shelves and a short reed bank frame, not obstruct, the action.
    m.box('Rock stratum near',(-2.8,-2.7,.24),(.76,.56,.07),'sand',bevel=.04,rotation=(0,.08,.18))
    m.box('Rock stratum rear',(3.85,2.5,.55),(.98,.72,.12),'sand',bevel=.06,rotation=(0,.12,-.15))
    for name,coords in [
      ('Reed one',[(3.9,1.1,.22),(3.87,1.09,.55),(3.8,1.1,.72)]),
      ('Reed two',[(3.78,1.23,.22),(3.83,1.23,.49),(3.94,1.23,.6)]),
      ('Reed three',[(3.67,1.35,.22),(3.69,1.35,.64),(3.61,1.35,.8)]),
      ('Front grass blade', [(-3.92,-2.1,.18),(-4.03,-2.1,.51),(-4.21,-2.1,.66)]),
      ('Front grass centre',[(-3.8,-2.12,.18),(-3.81,-2.12,.68),(-3.88,-2.12,.82)])]:m.tube(name,coords,.035,'leaf')
    m.oval('Reed seed head',(3.61,1.35,.82),(.045,.045,.11),'umber',segments=10,rings=6)
    # Flat stepping stones at the decision hub leave the rover route unobstructed.
    for name,pos,scale in [('Hub stone',(-.4,-.2,.22),(.34,.22,.04)),('Ranger step',(-1.3,.1,.22),(.30,.24,.045)),('Ranger second step',(-1.85,.2,.22),(.28,.20,.035))]:m.oval(name,pos,scale,'sand',segments=12,rings=6)
    m.save('authored-v2')

def clean_mesh(obj):
    import bmesh
    bm=bmesh.new();bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-6)
    bmesh.ops.dissolve_degenerate(bm,edges=list(bm.edges),dist=1e-7)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bmesh.ops.triangulate(bm,faces=list(bm.faces))
    bm.to_mesh(obj.data);bm.free();obj.data.update()

def export_model(m, low=False):
    bpy.context.window.scene=m.scene;m.scene.frame_set(1)
    delivery=bpy.data.scenes.new(m.name+' Delivery');bpy.context.window.scene=delivery
    rig=None
    if hasattr(m,'rig'):
        rig=m.rig.copy();rig.data=m.rig.data.copy();delivery.collection.objects.link(rig)
    parts=[]
    for src in m.parts:
        obj=src.copy();obj.data=src.data.copy();delivery.collection.objects.link(obj)
        obj.parent=rig
        for mod in obj.modifiers:
            if mod.type=='ARMATURE':mod.object=rig
        parts.append(obj)
    bpy.ops.object.select_all(action='DESELECT')
    for obj in parts:obj.select_set(True)
    bpy.context.view_layer.objects.active=parts[0];bpy.ops.object.join();mesh=bpy.context.object;mesh.name=m.name+'Mesh'
    if low:
        modifier=mesh.modifiers.new('Low silhouette reduction','DECIMATE');modifier.ratio=.55
        modifier.use_collapse_triangulate=True
        bpy.ops.object.modifier_apply(modifier=modifier.name)
    if not rig:
        for src in m.scene.objects:
            if src.type=='EMPTY':delivery.collection.objects.link(src.copy())
    bpy.context.view_layer.update()
    mesh.data.calc_loop_triangles()
    tris=len(mesh.data.loop_triangles)
    if rig:assert tris<16000,(m.name,tris)
    suffix='-low' if low else ''
    bpy.data.libraries.write(str(OUT/(m.name.lower()+suffix+'-delivery.blend')),{delivery},fake_user=True,compress=True)
    path=OUT/(m.name.lower()+('-low-raw' if low else '')+'.glb')
    bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',use_active_scene=True,export_yup=True,export_animations=bool(rig),export_animation_mode='NLA_TRACKS',export_nla_strips=True,export_force_sampling=True,export_cameras=False,export_lights=False,export_image_format='AUTO',export_extras=True)
    report={'name':m.name,'triangles':tris,'materials':len(mesh.data.materials),'bytes':path.stat().st_size,'dimensions':list(mesh.dimensions),'bones':len(rig.data.bones) if rig else 0,'clips': ['idle','wave','write-log' if m.name=='Nana' else 'pop-point'] if rig else []}
    (OUT/(m.name.lower()+suffix+'-manifest.json')).write_text(json.dumps(report,indent=2))
    print(report)
    return report

def setup_inspection(scene, target, distance, scale):
    camera_data=bpy.data.cameras.new('Inspection Camera'); camera=bpy.data.objects.new('Inspection Camera',camera_data)
    scene.collection.objects.link(camera);scene.camera=camera;camera_data.type='ORTHO';camera_data.ortho_scale=scale
    for name,pos,energy,size in [('Warm key',(-4,-6,7),650,5),('Cool fill',(5,-1,4),350,5),('Soft rim',(0,4,6),500,4)]:
        data=bpy.data.lights.new(name,'AREA');data.energy=energy;data.shape='DISK';data.size=size
        obj=bpy.data.objects.new(name,data);scene.collection.objects.link(obj);obj.location=pos
        obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
    inspection_angle(scene,315,18,target,distance)

def inspection_angle(scene, azimuth, elevation, target, distance):
    a,e=math.radians(azimuth),math.radians(elevation)
    camera=scene.camera; camera.location=Vector(target)+Vector((math.cos(a)*math.cos(e),math.sin(a)*math.cos(e),math.sin(e)))*distance
    camera.rotation_euler=(Vector(target)-camera.location).to_track_quat('-Z','Y').to_euler()
    # From an add-on timer (Blender MCP) after a file opens, the context has no screen: use the first window's.
    windows=bpy.context.window_manager.windows
    screen=bpy.context.screen or (windows[0].screen if len(windows) else None)
    for area in (screen.areas if screen else []):
        if area.type=='VIEW_3D':
            space=area.spaces.active;space.region_3d.view_location=Vector(target);space.region_3d.view_distance=distance
            space.region_3d.view_rotation=((-camera.location+Vector(target)).to_track_quat('-Z','Y'))
            space.region_3d.view_perspective='CAMERA';space.shading.type='MATERIAL'

def render_inspection(scene, name, target, distance, scale):
    if not scene.camera:setup_inspection(scene,target,distance,scale)
    folder=OUT / 'inspection';folder.mkdir(exist_ok=True)
    for label,az,el in [('reference',315,25),('side',0,12),('opposite',225,35),('top',270,85)]:
        inspection_angle(scene,az,el,target,distance)
        scene.render.filepath=str(folder/(name+'-'+label+'.png'))
        bpy.ops.render.render(write_still=True)
