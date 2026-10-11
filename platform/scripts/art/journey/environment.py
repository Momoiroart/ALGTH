"""Original Lantern Isles scenery. Isolated headless Blender, never a shared scene.

blender --background --factory-startup --python environment.py -- --out ASSET_DIR
Z-up authoring, Y-up GLB, metres; runtime repeats named meshes with instancing.
No fonts, images, downloads, study art, lesson counts or paid API calls.
"""
import argparse, bpy, math, random, sys
from pathlib import Path
from mathutils import Vector

ap = argparse.ArgumentParser(); ap.add_argument('--out', required=True)
ap.add_argument('--only',choices=['dock','meadow','garden','train','fog','beacon'])
opt = ap.parse_args(sys.argv[sys.argv.index('--') + 1:])
out = Path(opt.out); out.mkdir(parents=True, exist_ok=True)
bpy.context.preferences.filepaths.file_preview_type = 'NONE'
bpy.context.preferences.filepaths.save_version = 0
PALETTE = {'ink':'394b69', 'rock':'7786a1', 'grass':'78b59a', 'leaf':'43847b',
           'wood':'c79869', 'bark':'725f67', 'gold':'e8af58', 'glow':'fff0b8',
           'soil':'b48168', 'furrow':'7f605b', 'teal':'558e97', 'car':'c59a75', 'cream':'f3e5c9',
           'water':'6a91b5', 'foam':'c8e0df', 'leaf-light':'9ac6a2', 'flower':'d9b6cf'}
materials = {}
for key, color in PALETTE.items():
    rgb = [int(color[i:i+2], 16)/255 for i in (0,2,4)]
    lin = [c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4 for c in rgb]
    m = bpy.data.materials.new(key); m.diffuse_color = (*lin,1); m.use_nodes = True
    p = m.node_tree.nodes.get('Principled BSDF'); p.inputs['Base Color'].default_value = (*lin,1)
    p.inputs['Roughness'].default_value = .85
    if key=='glow': p.inputs['Emission Color'].default_value=(*lin,1); p.inputs['Emission Strength'].default_value=1.2
    materials[key] = m

def reset():
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)

def finish(name, mat, scale):
    o=bpy.context.object; o.name=name; o.scale=scale; o.data.materials.append(materials[mat])
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return o

def box(name, pos, scale, mat):
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos); o=finish(name,mat,scale)
    b=o.modifiers.new('soft handmade corners','BEVEL'); b.width=.045; b.segments=1
    bpy.ops.object.modifier_apply(modifier=b.name); return o

def ball(name, pos, scale, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=4, location=pos)
    o=finish(name,mat,scale)
    for p in o.data.polygons:p.use_smooth=True
    return o

def cyl(name, pos, radius, depth, mat, vertices=16):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=pos)
    return finish(name,mat,(1,1,1))

def rod(name,a,b,r,mat):
    a,b=Vector(a),Vector(b); o=cyl(name,(a+b)/2,r,(b-a).length,mat,10)
    o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler(); return o

def ring(name, pos, radius, mat, vertical=False):
    bpy.ops.mesh.primitive_torus_add(major_segments=20, minor_segments=4, location=pos,
                                  major_radius=radius, minor_radius=.075)
    o=finish(name,mat,(1,1,1))
    if vertical:o.rotation_euler.x=math.pi/2
    return o

def tree(x,y,s=1):
    cyl('tree-trunk',(x,y,.8*s),.16*s,1.6*s,'bark',10)
    for i,(dx,dy,dz) in enumerate([(-.45,0,1.7),(.4,.12,1.85),(0,-.15,2.3)]):
        rod('tree-branch',(x,y,.9*s),(x+dx*s,y+dy*s,dz*s),.07*s,'bark')
        ball('tree-canopy',(x+dx*s,y+dy*s,dz*s),(.85*s,.7*s,.75*s),'leaf-light' if i==2 else 'leaf')

def lantern(x,y,z,s=1):
    for dz in [-.22,.22]:cyl('lantern-cap',(x,y,z+dz*s),.2*s,.055*s,'gold',8)
    for dx,dy in [(-1,-1),(-1,1),(1,-1),(1,1)]:
        rod('lantern-rib',(x+dx*.12*s,y+dy*.12*s,z-.2*s),(x+dx*.12*s,y+dy*.12*s,z+.2*s),.018*s,'ink')
    cyl('lantern-heart',(x,y,z),.11*s,.32*s,'glow',10)
    ring('lantern-handle',(x,y,z+.3*s),.11*s,'ink',True)

def post(x,y,height=1.7):
    cyl('post-foot',(x,y,.34),.21,.24,'rock',8)
    rod('post',(x,y,.4),(x,y,height),.055,'bark')
    rod('post-hook',(x,y,height),(x+.32,y,height),.04,'gold')
    lantern(x+.3,y,height-.28,.85)

def mesh(name,verts,faces,mat):
    data=bpy.data.meshes.new(name);data.from_pydata(verts,[],faces);data.materials.append(materials[mat])
    obj=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(obj)
    return obj

def roof(name,x,y,z,w,d,h,mat='teal'):
    return mesh(name,[(x-w,y-d,z),(x+w,y-d,z),(x+w,y+d,z),(x-w,y+d,z),(x,y-d,z+h),(x,y+d,z+h)],
                [(0,1,4),(3,5,2),(0,4,5,3),(4,1,2,5),(0,3,2,1)],mat)

def canopy(name,x,y,z,length,width,mat):
    points=[(y+math.sin(i*math.pi/10-math.pi/2)*width,z+math.cos(i*math.pi/10-math.pi/2)*.22) for i in range(11)]
    verts=[(x+dx,yy,zz) for dx in [-length/2,length/2] for yy,zz in points]
    return mesh(name,verts,[(i,i+1,i+12,i+11) for i in range(10)],mat)

def ribbon(name,points,width,z,mat):
    verts=[]
    for i,(x,y) in enumerate(points):
        a=Vector(points[max(0,i-1)]);b=Vector(points[min(len(points)-1,i+1)])
        v=(b-a).normalized();side=Vector((-v.y,v.x))*width
        verts.extend([(x+side.x,y+side.y,z),(x-side.x,y-side.y,z)])
    return mesh(name,verts,[(i*2,i*2+1,i*2+3,i*2+2) for i in range(len(points)-1)],mat)

def shore(kind):
    # A contiguous irregular shore, with a shallow shelf and a pale waterline.
    n=40;shape=[1+.045*math.sin(i*.9)+.035*math.cos(i*1.7) for i in range(n)]
    for name,layers,mat in [('water',[(1.55,-.43),(0,-.43)],'water'),
          ('foam',[(1.12,-.405),(1.055,-.405)],'foam'),
          ('stone',[(1.06,-.5),(1.04,-.12),(.96,.18)],'rock'),
          ('sand',[(.97,.185),(.86,.22)],'wood'),
          ('turf',[(.87,.225),(0,.225)],'grass')]:
        verts=[]
        for r,z in layers:
            for i in range(n):
                a=2*math.pi*i/n;v=shape[i] if name!='water' else 1
                verts.append((math.cos(a)*4.4*r*v,math.sin(a)*3.6*r*v,z))
        faces=[(k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i) for k in range(len(layers)-1) for i in range(n)]
        mesh(kind+'-'+name,verts,faces,mat)
    # Foreground detail is kept to the edges; the central actor/work area stays clear.
    rng=random.Random(73)
    for i in range(90):
        a=rng.random()*math.tau;r=.72+rng.random()*.13
        x,y=math.cos(a)*4.4*r,math.sin(a)*3.6*r
        if y<-1.6 and abs(x)<1.7:continue
        s=rng.uniform(.13,.27)
        mesh('grass-tuft',[(x-.07,y,.23),(x+.07,y,.23),(x,y,.23+s),(x,y-.07,.23),(x,y+.07,.23),(x+.04,y,.23+s*.85)],[(0,1,2),(3,4,5)],'leaf')
        if i%7==0:ball('flower',(x,y,.3),(.065,.065,.07),'flower')
    for x,y,s in [(-2.9,1.6,.7),(2.9,1.7,.55)]:
        ball('bush',(x,y,.4),(.65*s,.6*s,.4*s),'leaf')
    for x,y in [(-3.7,-.8),(3.6,-.7)]:
        for j in range(3):rod('shore-reed',(x+j*.1,y,-.15),(x+j*.1-.1,y,.35+j*.12),.025,'leaf-light')

def export(name, animated=()):
    # Merge static geometry by material; keep articulated attachments separate.
    for key in PALETTE:
        parts=[o for o in bpy.context.scene.objects if o.type=='MESH' and o.name not in animated
               and o.data.materials and o.data.materials[0]==materials[key]]
        if not parts:continue
        bpy.ops.object.select_all(action='DESELECT')
        for o in parts:o.select_set(True)
        bpy.context.view_layer.objects.active=parts[0]
        if len(parts)>1:bpy.ops.object.join()
        bpy.context.object.name=f'{name}-{key}'
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),export_format='GLB',use_selection=True,
                             export_yup=True,export_animations=False,export_cameras=False,export_lights=False,
                             export_texcoords=False)
    bpy.ops.wm.save_as_mainfile(filepath=str(out/(name+'.blend')),compress=True)

def isle(kind):
    reset()
    shore(kind)
    if kind=='dock':
        # Keep the deck above the turf: coplanar tops flicker through the planks.
        box('dock-underdeck',(0,-3,.23),(2.7,2.8,.1),'bark')
        for j in range(9):box('dock-plank',(j*.3-1.2,-3,.34),(.28,2.8,.15),'wood')
        for x in [-1.45,1.45]:
            for y in [-4.2,-1.9]:
                cyl('mooring-post',(x,y,.3),.12,1.4,'bark',10)
                ring('rope-coil',(x,y,.68),.13,'cream')
            ribbon('mooring-rope',[(x,-4.2),(x,-3.6),(x,-3),(x,-2.4),(x,-1.9)],.025,.73,'cream')
        for i in range(3):box('landing-step',(0,-1.6+i*.3,.32-i*.05),(2.7,.4,.14),'wood')
        ribbon('shore-path',[(0,-1),(0,-.3),(-.5,.6),(-.2,1.5),(0,2.4)],.5,.25,'cream')
        for x in [-1.6,1.6]:post(x,-1.35,2.1)
        tree(-2.6,1.3,1.25);tree(2.4,1.8,.95)
        box('arrival-crate',(2.3,-.3,.6),(.65,.65,.65),'wood')
        for x in [2.1,2.5]:box('crate-band',(x,-.3,.6),(.06,.68,.7),'bark')
    elif kind=='meadow':
        for x,y,s in [(-2.8,1.4,1.05),(2.8,1.7,.9),(-3,-1,.7)]:tree(x,y,s)
        box('stall-back',(1.4,1.7,.95),(1.7,.15,1.4),'wood')
        roof('stall-pitched-roof',1.4,1.2,1.9,1.15,.9,.7)
        for x in [.4,2.4]:rod('stall-post',(x,.35,.3),(x,.35,1.95),.07,'bark')
        box('stall-counter',(1.4,.45,.9),(2.1,.65,.15),'wood')
        for j in range(6):box('stall-counter-board',(.55+j*.33,.15,.58),(.28,.08,.55),'car')
        for x in [.85,1.8]:
            cyl('fruit-basket',(x,.45,1.05),.27,.22,'bark',10)
            for dx,dy in [(-.1,0),(.1,0),(0,.1)]:ball('longan',(x+dx,.45+dy,1.2),(.1,.1,.1),'gold')
        lantern(.4,.35,1.6,.8)
        for i in range(7):
            x=-.5+.3*math.sin(i*.8);y=-2.2+i*.48
            ball('stepping-stone',(x,y,.26),(.36,.23,.07),'cream')
        post(-1.6,-1.5)
    elif kind=='garden':
        for i,row in enumerate([-.95,.25,1.45]):
            z=.3+i*.09
            box('terrace-frame',(0,row,z),(4.1,.9,.18),'wood')
            box('tilled-bed',(0,row,z+.09),(3.9,.75,.06),'soil')
            for j in range(7):
                x=j*.5-1.5
                box('furrow',(x,row,z+.13),(.06,.65,.025),'furrow')
                for dy in [-.18,.18]:ball('crop-leaf',(x,row+dy,z+.25),(.13,.1,.15),'leaf-light')
        for x,y in [(-2.8,1.8),(2.7,1.8)]:tree(x,y,.85)
        ring('moon-gate',(0,2.3,1.8),1.25,'gold',True)
        for x in [-1.25,1.25]:
            cyl('gate-post',(x,2.3,1.2),.12,1.8,'bark',10)
        for x in [-2.5,2.5]:post(x,-1.5,1.6)
        ribbon('garden-entry',[(0,-3),(0,-2.5),(.1,-2)],.55,.25,'cream')
    elif kind=='train':
        for j in range(16):box('track-sleeper',(j*.48-3.6,1,.4),(.18,1.3,.15),'wood')
        for y in [.6,1.4]:box('rail',(0,y,.5),(8,.07,.1),'ink')
        box('platform',(0,-.7,.5),(6,1.8,.45),'rock')
        box('platform-edge',(0,.23,.72),(6,.12,.1),'cream')
        roof('station-canopy',0,-.7,2.2,3.2,1.15,.5)
        for x in [-2.6,2.6]:
            for y in [-1.6,.1]:rod('station-post',(x,y,.7),(x,y,2.2),.07,'wood')
            lantern(x,-.7,1.85,.85)
        box('platform-bench',(0,-.9,1),(1.6,.5,.1),'wood')
        for x in [-.6,.6]:box('bench-leg',(x,-.9,.85),(.1,.35,.3),'bark')
        clock=cyl('clock-face',(0,-1.88,2.4),.25,.06,'cream',16);clock.rotation_euler.x=math.pi/2
        rod('clock-hand',(0,-1.925,2.4),(0,-1.925,2.57),.018,'ink')
        rod('clock-hand',(0,-1.925,2.4),(.13,-1.925,2.36),.018,'ink')
        box('luggage',(-1.7,-.9,.95),(.55,.35,.4),'car')
        tree(-3,1.9,.65);tree(3,1.9,.8)
    elif kind=='fog':
        for x,y,s in [(-2.8,1.4,1.15),(2.7,1.8,.9)]:tree(x,y,s)
        ribbon('mist-channel',[(0,-3),(-.5,-1.5),(.4,0),(-.4,1.5),(0,3)],.7,.24,'water')
        for i in range(7):
            y=-2.4+i*.75;x=.35*math.sin(i*1.4)
            ball('crossing-stone',(x,y,.32),(.4,.3,.12),'rock')
        for x,y,z in [(-2,1,.7),(1.8,1.5,1.1),(-2.5,.2,.5)]:
            ball('stone-shoulder',(x,y,z),(.7,.7,z),'rock')
        post(-1.4,-1.4,1.4);post(1.3,.9,1.8)
    elif kind=='beacon':
        cyl('tower-base',(.6,1,.45),1,.45,'rock')
        for i in range(5):
            bpy.ops.mesh.primitive_cone_add(vertices=16,radius1=.72-i*.045,radius2=.675-i*.045,depth=.52,location=(.6,1,.9+i*.52))
            finish('tower-stripe','cream' if i%2==0 else 'teal',(1,1,1))
        for z in [3.2,3.85]:cyl('balcony',(.6,1,z),.9,.1,'gold')
        cyl('beacon-light',(.6,1,3.53),.42,.48,'glow',12)
        for i in range(8):
            a=i*math.tau/8
            rod('glazing-frame',(.6+math.cos(a)*.7,1+math.sin(a)*.7,3.25),(.6+math.cos(a)*.7,1+math.sin(a)*.7,3.85),.035,'ink')
        bpy.ops.mesh.primitive_cone_add(vertices=12,radius1=1,radius2=.12,depth=.65,location=(.6,1,4.2))
        finish('beacon-roof','leaf',(1,1,1))
        ring('balcony-rail',(.6,1,3.5),.9,'gold')
        box('keeper-cottage',(-1.7,1.2,.8),(1.5,1.5,1.1),'cream')
        roof('cottage-roof',-1.7,1.2,1.4,1,.95,.65)
        box('cottage-door',(-1.7,.42,.65),(.45,.05,.8),'teal')
        for i in range(5):
            a=-math.pi/2-i*.27
            box('curved-step',(.6+math.cos(a)*1.3,1+math.sin(a)*1.3,.26+i*.05),(.55,.35,.12),'rock')
        ribbon('beacon-path',[(0,-2.8),(-.5,-2),(-.2,-1),(.6,-.5)],.45,.25,'cream')
        tree(-2.7,-.6,.75);tree(2.5,1.4,.85)
        post(-1.2,-1.5,1.6);post(1.6,-1,1.4)
    export(kind)

for kind in ([opt.only] if opt.only else ['dock','meadow','garden','train','fog','beacon']):isle(kind)
if not opt.only:
    reset()
    # Master-derived teal engine with gold wheels and cream window, no labels.
    box('engine-chassis',(0,0,.38),(2.4,1,.18),'ink')
    body=cyl('boiler',(-.45,0,.8),.4,1.4,'teal');body.rotation_euler.y=math.pi/2
    box('cab',(.65,0,.95),(.85,.9,1.15),'teal');canopy('cab-curved-roof',.65,0,1.6,1.15,.65,'ink')
    for y in [-.46,.46]:
        box('window',(.65,y,1.14),(.52,.035,.4),'cream')
        for x in [.35,.95]:box('window-frame',(x,y,1.14),(.05,.05,.48),'gold')
        box('cab-step',(.8,y*1.4,.48),(.5,.3,.1),'wood')
    for x in [-.9,-.15]:
        o=ring('boiler-band',(x,0,.8),.405,'gold');o.rotation_euler.y=math.pi/2
    smoke=cyl('smokebox',(-1.14,0,.8),.36,.1,'ink');smoke.rotation_euler.y=math.pi/2
    cyl('chimney',(-.8,0,1.35),.13,.65,'ink',12);cyl('chimney-rim',(-.8,0,1.68),.2,.1,'ink',12)
    wheel_names=[]
    for x in [-.75,.75]:
        for y in [-.55,.55]:
            o=cyl(f'wheel-{x}-{y}',(x,y,.35),.32,.12,'gold',16);o.rotation_euler.x=math.pi/2
            wheel_names.append(o.name)
    for y in [-.6,.6]:
        rod('wheel-connecting-rod',(-.75,y,.35),(.75,y,.35),.035,'gold')
    rod('engine-coupling',(1.2,0,.35),(1.5,0,.35),.07,'ink')
    box('front-bumper',(-1.35,0,.45),(.2,1.25,.14),'wood')
    lantern(-1.32,0,1.08,.8);export('engine',wheel_names)
    reset()
    box('carriage-floor',(0,0,.7),(1.9,1.05,.12),'car')
    for y in [-.5,.5]:box('carriage-side',(0,y,.95),(1.9,.08,.5),'car')
    for x in [-.9,.9]:box('carriage-end',(x,0,.95),(.08,1.05,.5),'car')
    for x in [-.55,.55]:box('passenger-bench',(x,0,.88),(.3,.85,.1),'cream')
    canopy('passenger-canopy',0,0,1.65,2.2,.68,'teal')
    for x in [-.9,.9]:
        for y in [-.48,.48]:rod('canopy-post',(x,y,.75),(x,y,1.7),.035,'gold')
    box('carriage-chassis',(0,0,.38),(2.1,1,.16),'ink')
    for y in [-.55,.55]:
        box('carriage-panel',(0,y,.98),(1.45,.035,.28),'cream')
        box('passenger-step',(0,y*1.3,.5),(.65,.3,.1),'wood')
    for x in [-1.2,1.2]:rod('carriage-coupling',(x*.8,0,.4),(x,0,.4),.07,'ink')
    wheel_names=[]
    for x in [-.65,.65]:
        for y in [-.57,.57]:
            o=cyl(f'wheel-{x}-{y}',(x,y,.3),.26,.1,'ink',16);o.rotation_euler.x=math.pi/2
            wheel_names.append(o.name)
    export('carriage',wheel_names)
    reset()
    # Original lantern skiff, derived from the P1 boat proportions and LanternMark palette.
    # A closed curved hull, open seating well and cross benches; not the graybox cube.
    verts=[];faces=[];segments=16
    for level,z,width in [(0,.05,.25),(1,.35,.62),(2,.65,.8)]:
        for i in range(segments):
            a=2*math.pi*i/segments
            verts.append((math.sin(a)*width, math.cos(a)*1.65,z+(abs(math.cos(a))**8)*.23*(level/2)))
    for level in range(2):
        for i in range(segments):
            j=(i+1)%segments;faces.append((level*segments+i,level*segments+j,(level+1)*segments+j,(level+1)*segments+i))
    faces.append(tuple(reversed(range(segments))))
    data=bpy.data.meshes.new('curved-hull');data.from_pydata(verts,[],faces);data.materials.append(materials['teal'])
    hull=bpy.data.objects.new('curved-hull',data);bpy.context.collection.objects.link(hull)
    bpy.context.view_layer.objects.active=hull;hull.select_set(True)
    shell=hull.modifiers.new('hull thickness','SOLIDIFY');shell.thickness=.045
    bpy.ops.object.modifier_apply(modifier=shell.name)
    for i in range(segments):
        a,b=verts[segments*2+i],verts[segments*2+(i+1)%segments]
        rod('gunwale',a,b,.055,'gold')
    for y in [-.7,.35]:box('bench',(0,y,.55),(1.2,.3,.1),'bark')
    box('floor',(0,0,.22),(.85,1.8,.09),'cream')
    for y in [-.9,-.4,.1,.6,.95]:
        rod('inner-rib',(-.6,y,.53),(-.3,y,.24),.025,'wood')
        rod('inner-rib',(.3,y,.24),(.6,y,.53),.025,'wood')
    rod('keel',(0,-1.5,.08),(0,1.5,.08),.055,'bark')
    rod('lantern-mast',(0,-1.25,.6),(0,-1.25,1.45),.045,'bark')
    lantern(0,-1.25,1.65,1.2)
    rod('paddle',(-.95,-.4,.45),(-.95,1.2,.45),.04,'bark')
    box('paddle-blade',(-.95,1.25,.45),(.22,.45,.08),'wood')
    export('boat')
    print('JOURNEY_ENVIRONMENT_COMPLETE',out)
