"""Original Lantern Isles scenery. Isolated headless Blender, never a shared scene.

blender --background --factory-startup --python environment.py -- --out ASSET_DIR
Z-up authoring, Y-up GLB, metres; runtime repeats named meshes with instancing.
No fonts, images, downloads, study art, lesson counts or paid API calls.
"""
import argparse, bpy, math, sys
from pathlib import Path
from mathutils import Vector

ap = argparse.ArgumentParser(); ap.add_argument('--out', required=True)
opt = ap.parse_args(sys.argv[sys.argv.index('--') + 1:])
out = Path(opt.out); out.mkdir(parents=True, exist_ok=True)
bpy.context.preferences.filepaths.file_preview_type = 'NONE'
bpy.context.preferences.filepaths.save_version = 0
PALETTE = {'ink':'354b59', 'rock':'8a6a4f', 'grass':'9ad3a3', 'leaf':'629172',
           'wood':'bd9b6d', 'bark':'7f6e51', 'gold':'f5bc55', 'glow':'fff3cc',
           'soil':'c79a6b', 'furrow':'ae7e52', 'teal':'658c88', 'car':'d6a76d', 'cream':'fff3d6'}
materials = {}
for key, color in PALETTE.items():
    rgb = [int(color[i:i+2], 16)/255 for i in (0,2,4)]
    lin = [c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4 for c in rgb]
    m = bpy.data.materials.new(key); m.diffuse_color = (*lin,1); m.use_nodes = True
    p = m.node_tree.nodes.get('Principled BSDF'); p.inputs['Base Color'].default_value = (*lin,1)
    p.inputs['Roughness'].default_value = .85
    if key=='glow': p.inputs['Emission Color'].default_value=(*lin,1); p.inputs['Emission Strength'].default_value=.35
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
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, location=pos)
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
    bpy.ops.mesh.primitive_torus_add(major_segments=32, minor_segments=5, location=pos,
                                  major_radius=radius, minor_radius=.075)
    o=finish(name,mat,(1,1,1))
    if vertical:o.rotation_euler.x=math.pi/2
    return o

def tree(x,y,s=1):
    cyl('tree-trunk',(x,y,.8*s),.16*s,1.6*s,'bark',10)
    for dx,dy,dz in [(-.45,0,1.7),(.4,.12,1.85),(0,-.15,2.3)]:
        ball('tree-canopy',(x+dx*s,y+dy*s,dz*s),(.85*s,.7*s,.75*s),'leaf')

def lantern(x,y,z,s=1):
    cyl('lantern-frame',(x,y,z),.16*s,.4*s,'gold',12)
    cyl('lantern-heart',(x,y-.025*s,z),.135*s,.3*s,'glow',12)
    ring('lantern-handle',(x,y,z+.3*s),.11*s,'ink',True)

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
                             export_yup=True,export_animations=False,export_cameras=False,export_lights=False)
    bpy.ops.wm.save_as_mainfile(filepath=str(out/(name+'.blend')),compress=True)

def isle(kind):
    reset()
    # Irregular low-poly shoreline, never a flat disc with a character row.
    for x,y,sx,sy in [(0,0,4.5,3.8),(-2,.1,2.8,2.8),(2,-.3,2.9,2.9)]:
        ball('shore-rock',(x,y,-.7),(sx,sy,1),'rock')
        ball('grass-cap',(x,y,.12),(sx*1.01,sy*1.01,.21),'grass')
    if kind=='dock':
        for j in range(8):box('dock-plank',(j*.52-1.8,-2.6,.32),(.49,2.6,.15),'wood')
        for x in [-2.1,2.1]:
            for y in [-3.7,-1.5]:cyl('mooring-post',(x,y,.45),.12,1.2,'bark',10)
        lantern(-2.1,-1.5,1.2)
        tree(-2.6,1.3,1.3);tree(2.4,1.8,.9)
    elif kind=='meadow':
        for x,y,s in [(-2.8,1.4,1.1),(2.7,1.7,.9),(-3,-1,.65)]:tree(x,y,s)
        box('longan-store',(1.9,1.4,.8),(1.8,1.5,1.5),'wood')
        roof=box('store-roof',(1.9,1.4,1.6),(2.1,1.8,.18),'leaf');roof.rotation_euler.y=.12
        box('store-door',(1.9,.63,.6),(.65,.05,1.1),'bark');lantern(2.7,.5,1.2)
    elif kind=='garden':
        for row in [-1.7,-.5,.7]:
            box('tilled-bed',(0,row,.3),(4.3,.95,.16),'soil')
            for j in range(8):box('furrow',(j*.48-1.7,row,.395),(.06,.82,.035),'furrow')
        for x,y in [(-2.8,1.8),(2.7,1.8),(2.8,-1.8)]:tree(x,y,.7)
        ring('moon-gate',(-2,0,2),1.8,'gold',True)
        for x in [-3.8,-.2]:cyl('gate-post',(x,0,1),.16,2,'bark',10)
        lantern(-3.8,0,2.3);lantern(-.2,0,2.3)
    elif kind=='train':
        for j in range(16):box('track-sleeper',(j*.48-3.6,1,.4),(.18,1.3,.15),'wood')
        for y in [.6,1.4]:box('rail',(0,y,.5),(8,.07,.1),'ink')
        box('platform',(0,-.7,.6),(6,1.8,.6),'wood')
        for x in [-2.5,2.5]:
            cyl('platform-post',(x,-1,1.5),.12,2,'bark',10);lantern(x,-1,2.6)
        tree(-3,-1.5,.7)
    elif kind=='fog':
        for x,y,s in [(-2.8,1.4,1.1),(2.7,1.8,.9)]:tree(x,y,s)
        for x,y in [(-2,-1),(1,1),(2,-1)]:ball('fog-stone',(x,y,.35),(.6,.45,.3),'rock')
        lantern(-2,-1,1.1)
    elif kind=='beacon':
        cyl('tower-base',(0,.6,.45),.9,.7,'rock')
        cyl('beacon-tower',(0,.6,1.9),.6,2.8,'cream',12)
        cyl('beacon-house',(0,.6,3.45),.75,.65,'gold',12)
        cyl('beacon-light',(0,.6,3.48),.64,.4,'glow',12)
        bpy.ops.mesh.primitive_cone_add(vertices=12,radius1=.95,radius2=0,depth=.65,location=(0,.6,4.1))
        finish('beacon-roof','leaf',(1,1,1))
        tree(-2.6,1.5,.75);tree(2.4,1.3,.9)
        for x,y in [(-2,-1.3),(2,-1.3)]:lantern(x,y,.7)
    export(kind)

for kind in ['dock','meadow','garden','train','fog','beacon']:isle(kind)
reset()
# Master-derived teal engine with gold wheels and cream window, no labels.
box('engine-chassis',(0,0,.38),(2.4,1,.18),'ink')
body=cyl('boiler',(-.45,0,.8),.4,1.4,'teal');body.rotation_euler.y=math.pi/2
box('cab',(.65,0,.95),(.85,.9,1.15),'teal');box('roof',(.65,0,1.58),(1.1,1.1,.15),'ink')
for y in [-.46,.46]:box('window',(.65,y,1.14),(.52,.035,.4),'cream')
cyl('chimney',(-.8,0,1.35),.13,.65,'ink',12);cyl('chimney-rim',(-.8,0,1.68),.2,.1,'ink',12)
wheel_names=[]
for x in [-.75,.75]:
    for y in [-.55,.55]:
        o=cyl(f'wheel-{x}-{y}',(x,y,.35),.32,.12,'gold',16);o.rotation_euler.x=math.pi/2
        wheel_names.append(o.name)
lantern(-1.22,0,.9,.8);export('engine',wheel_names)
reset()
box('carriage-body',(0,0,.85),(1.9,1.05,.85),'car')
box('carriage-tray',(0,0,1.3),(1.65,.86,.08),'cream')
box('carriage-chassis',(0,0,.38),(2.1,1,.16),'ink')
for y in [-.54,.54]:box('carriage-window',(0,y,.9),(1.45,.035,.42),'cream')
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
        verts.append((math.sin(a)*width, math.cos(a)*1.65,z))
for level in range(2):
    for i in range(segments):
        j=(i+1)%segments;faces.append((level*segments+i,level*segments+j,(level+1)*segments+j,(level+1)*segments+i))
faces.append(tuple(reversed(range(segments))))
data=bpy.data.meshes.new('curved-hull');data.from_pydata(verts,[],faces);data.materials.append(materials['wood'])
hull=bpy.data.objects.new('curved-hull',data);bpy.context.collection.objects.link(hull)
for i in range(segments):
    a,b=verts[segments*2+i],verts[segments*2+(i+1)%segments]
    rod('gunwale',a,b,.055,'bark')
for y in [-.7,.35]:box('bench',(0,y,.55),(1.2,.3,.1),'bark')
box('floor',(0,0,.22),(.85,1.8,.09),'cream')
rod('lantern-mast',(0,-1.25,.6),(0,-1.25,1.45),.045,'bark')
lantern(0,-1.25,1.65,1.2)
rod('paddle',(-.95,-.4,.45),(-.95,1.2,.45),.04,'bark')
box('paddle-blade',(-.95,1.25,.45),(.22,.45,.08),'wood')
export('boat')
print('JOURNEY_ENVIRONMENT_COMPLETE',out)
