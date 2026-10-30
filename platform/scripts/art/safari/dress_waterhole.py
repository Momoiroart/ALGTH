"""Authored Waterhole dressing pass. Fixed placements, shared grass mesh, no scatter.

Builds a separate milestone from the accepted-in-progress material test.
"""
import bpy, math, importlib.util, json
from pathlib import Path
from mathutils import Vector
HERE=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('safari_shapes',HERE/'author_first_look.py')
a=importlib.util.module_from_spec(spec);spec.loader.exec_module(a)
root=a.OUT.parent
with bpy.data.libraries.load(str(root/'waterhole-sourcing'/'waterhole-sourced-test.blend'),link=False) as (src,dst):dst.scenes=src.scenes
scene=dst.scenes[0];scene.name='Waterhole authored dressing';bpy.context.window.scene=scene
a.OUT=root/'waterhole-dressed';a.OUT.mkdir(exist_ok=True)
m=a.Model.__new__(a.Model);m.name='Waterhole details';m.scene=scene;m.parts=[];m.mat=a.material(m.name)
terrain=next(o for o in scene.objects if o.name.startswith('Terrain slopes into basin'))
mud=next(o for o in scene.objects if o.name.startswith('Muddy sloped shoreline'))

def height(x,y):
    hits=[]
    for obj in [terrain,mud]:
        hit,pos,normal,index=obj.ray_cast(Vector((x,y,10)),Vector((0,0,-1)))
        if hit:hits.append(pos.z)
    return max(hits) if hits else .30

# One hand-drawn six-blade tuft, instanced at specifically chosen path edges.
verts=[];faces=[]
for x,y,lean,h,w in [(-.10,0,-.12,.29,.045),(-.035,.02,-.04,.43,.038),(.02,0,.09,.34,.052),(.09,.03,.13,.25,.045),(0,-.06,-.1,.27,.04),(.04,.07,.03,.38,.035)]:
    i=len(verts);verts.extend([(x-w,y,0),(x+w,y,0),(x+w*.5+lean*.4,y+.02,h*.58),(x-w*.5+lean*.4,y+.02,h*.58),(x+lean,y+.04,h)])
    faces.extend([(i,i+1,i+2,i+3),(i+3,i+2,i+4)])
data=bpy.data.meshes.new('Six authored grass blades');data.from_pydata(verts,[],faces);data.update()
tuft=bpy.data.objects.new('Golden grass source',data);scene.collection.objects.link(tuft)
bpy.ops.object.select_all(action='DESELECT');tuft.select_set(True);bpy.context.view_layer.objects.active=tuft
m.finish(tuft,'Golden grass source','amber',smooth=False)
placements=[(-4,-1.2,1,.3),(-3.8,-1.45,.8,.9),(-3.7,-1.05,1.15,-.5),(-3.8,-2,1.2,.8),(-3.5,-2.4,.9,-.2),(-3.1,-2.8,1.3,.4),(-2.7,-2.95,.85,1),(-2.9,-2.6,.7,-.5),(-1.65,-2.8,.8,.5),(-1.8,-2.5,1.1,.2),(-1.8,-1.9,.9,-.4),(-2,-1.6,1.25,.9),(-2.2,-1.65,.85,1.6),(-2.5,-.6,.9,0),(-3.1,.2,1.3,.3),(-3.4,.1,.85,-.8),(-4.2,.8,1.1,.9),(-4,1.1,.8,-.4),(-.1,-2.9,.9,.2),(.3,-2.8,1.3,.7),(.6,-2.65,.85,1.2),(1.2,-2.7,1,-.5),(1.55,-2.7,.9,.6),(2.2,-2.6,1.1,.2),(2.6,-2.5,.8,1.4),(3.7,-2.1,1.2,.5),(4.1,-1.7,.9,-.7),(4.25,-1.1,1.05,.5),(4.25,.2,1.1,.8),(4.1,.65,.8,-.3),(3.3,1.1,1.2,.3),(3,1.3,.8,.8),(2.5,1.9,1.4,.2),(2.2,2.1,.9,-.5),(1.9,2.35,1.1,.4),(-.6,1.8,.9,1),(-.5,2,.8,-.3)]
for j,(x,y,scale,rot) in enumerate(placements):
    obj=tuft if j==0 else tuft.copy()
    if j:scene.collection.objects.link(obj)
    obj.name='Placed golden grass %02d'%j;obj.location=(x,y,height(x,y)-.015);obj.scale=(scale,scale,scale);obj.rotation_euler.z=rot

# Animal trail approaches the water, with a short paired hoof shape at each step.
for x,y,angle in [(.15,-1.8,.2),(.45,-1.55,.1),(.64,-1.24,.35),(.82,-.98,.3),(1.05,-.72,.2)]:
    for dx in [-.035,.035]:
        m.oval('Paired hoof impression',(x+dx,y,height(x+dx,y)+.002),(.026,.065,.006),'earth',rotation=(0,0,angle),segments=8,rings=4)
# Short parallel rover treads, clear of the walking route.
for y in [-2.9,-2.72,-2.54,-2.36,-2.18,-2,-1.82,-1.64]:
    for x in [-2.8,-2.25]:
        m.box('Rover tyre imprint',(x,y,height(x,y)+.003),(.17,.055,.012),'earth',bevel=.008,rotation=(0,0,.22))

# Supplies at the ranger ledge. Separate planks, bracing and dark corner nails.
for x,y,size in [(-3.65,2.65,.38),(-3.2,2.8,.30)]:
    z=1.05
    m.box('Supply crate core',(x,y,z+size*.5),(size,size,size),'umber',bevel=.025)
    for i in range(4):
        m.box('Crate face plank',(x-size*.37+i*size*.25,y-size*.51,z+size*.5),(size*.22,.025,size*.86),'earth',bevel=.008)
    for dz in [.12,.85]:m.box('Crate face brace',(x,y-size*.54,z+size*dz),(size*.98,.035,.045),'sand',bevel=.008)
    for dx in [-.38,.38]:
        for dz in [.12,.85]:m.oval('Crate iron nail',(x+size*dx,y-size*.565,z+size*dz),(.011,.008,.011),'ink',segments=8,rings=4)
# Lantern: framed glass chamber and curved hanging hook.
x,y,z=-2.3,1.35,1.95
m.tube('Lantern bracket',[(x,y,z+.2),(x+.2,y,z+.24),(x+.24,y,z+.08)],.025,'umber')
m.box('Lantern glowing glass',(x+.24,y,z-.03),(.13,.13,.18),'gold',bevel=.015)
for dx in [-.075,.075]:
    for dy in [-.075,.075]:m.box('Lantern corner frame',(x+.24+dx,y+dy,z-.03),(.018,.018,.23),'deep',bevel=.004)
for dz in [-.15,.09]:m.box('Lantern cap',(x+.24,y,z+dz),(.19,.19,.035),'deep',bevel=.014)

# Wayfinding silhouette, authored arrow board rather than floating UI.
x,y=-.7,.6;z=height(x,y)
m.box('Wayfinding post',(x,y,z+.55),(.10,.10,1.1),'umber',bevel=.025)
vs=[(x-.38,y-.075,z+.85),(x+.25,y-.075,z+.85),(x+.43,y-.075,z+.98),(x+.25,y-.075,z+1.11),(x-.38,y-.075,z+1.11)]
mesh=bpy.data.meshes.new('Arrow silhouette');mesh.from_pydata(vs,[],[(0,1,2,3,4)]);mesh.update()
obj=bpy.data.objects.new('Carved waterhole arrow',mesh);scene.collection.objects.link(obj)
bpy.ops.object.select_all(action='DESELECT');obj.select_set(True);bpy.context.view_layer.objects.active=obj
m.finish(obj,'Carved waterhole arrow','earth',smooth=False)
solid=obj.modifiers.new('Board thickness','SOLIDIFY');solid.thickness=.06;bpy.ops.object.modifier_apply(modifier=solid.name)
m.tube('Inset arrow line',[(x-.23,y-.084,z+.98),(x+.20,y-.084,z+.98),(x+.11,y-.084,z+1.04)],.012,'cream')

# Asymmetric termite towers beside the far bank.
for x,y,h in [(2.4,1.1,.75),(2.65,1.18,.44)]:
    z=height(x,y)
    m.profile('Eroded termite tower',[(z,.20,.17,x,y),(z+h*.2,.18,.15,x-.03,y),(z+h*.55,.12,.10,x+.02,y),(z+h*.83,.065,.07,x-.02,y),(z+h,.025,.025,x-.03,y)],'earth',segments=10)
    m.oval('Termite entry',(x,y-.15,z+.1),(.055,.015,.07),'umber',segments=10,rings=6)

scene.cycles.samples=24;scene.cycles.use_denoising=True
scene.render.resolution_x=1200;scene.render.resolution_y=900
a.inspection_angle(scene,305,38,(0,0,.4),15)
bpy.data.libraries.write(str(a.OUT/'waterhole-dressed.blend'),{scene},fake_user=True,compress=True)
scene.render.filepath=str(a.OUT/'waterhole-dressed.png');bpy.ops.render.render(write_still=True)
report={'grass_instances':len(placements),'grass_mesh_triangles':18,'status':'dressing checkpoint; not runtime-ready','source':'waterhole-sourcing/waterhole-sourced-test.blend'}
(a.OUT/'checkpoint.json').write_text(json.dumps(report,indent=2))
