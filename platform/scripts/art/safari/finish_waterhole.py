"""Finish the saved Waterhole study; fixed authored placements, no scatter.

Run in isolated Blender. Keeps every previous milestone intact.
"""
import bpy, bmesh, importlib.util, math, json, sys
from pathlib import Path
from mathutils import Vector

HERE=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('safari',HERE/'author_first_look.py')
a=importlib.util.module_from_spec(spec);spec.loader.exec_module(a)
root=a.OUT.parent;a.OUT=root/'waterhole-final';a.OUT.mkdir(exist_ok=True)
with bpy.data.libraries.load(str(root/'waterhole-dressed'/'waterhole-dressed.blend'),link=False) as (src,dst):dst.scenes=src.scenes
scene=dst.scenes[0];scene.name='Waterhole delivery source';bpy.context.window.scene=scene
m=a.Model.__new__(a.Model);m.name='Waterhole final';m.scene=scene;m.parts=[];m.mat=a.material(m.name)
land_spec=importlib.util.spec_from_file_location('land',HERE/'sculpt_waterhole_land.py')
land=importlib.util.module_from_spec(land_spec);land_spec.loader.exec_module(land)
terrain=land.replace_land(scene,m)

def height(x,y):
    hit,p,n,i=terrain.ray_cast(Vector((x,y,10)),Vector((0,0,-1)))
    if hit:return p.z
    bank=next(o for o in scene.objects if o.name.startswith('Organic wet clay bank'))
    hit,p,n,i=bank.ray_cast(Vector((x,y,10)),Vector((0,0,-1)))
    return p.z if hit else .25

# Replace only the six smooth placeholder crowns, retaining their branch layout.
for obj in list(scene.objects):
    if obj.name.startswith('Flat crown silhouette'):scene.collection.objects.unlink(obj)
# Broad, scalloped acacia leaf plates with intentional gaps between boughs.
outline=[(-1,-.15),(-.85,-.50),(-.35,-.62),(-.08,-.45),(.30,-.58),(.75,-.38),(1,-.05),(.82,.28),(.45,.47),(.08,.40),(-.30,.55),(-.72,.38)]
for tx,ty,tz,size in [(-4,.2,.61,1),(3.6,1.65,.7,.8)]:
    for cx,cy,cz,sx,sy in [(-.55,-.15,1.65,.78,.74),(.55,.05,1.8,.82,.72),(.05,.4,1.92,.68,.70)]:
        x,y,z=tx+cx,ty+cy,tz+cz*size
        # Faceted underside, broad subtly domed top; deliberate leaf silhouettes.
        verts=[(x+dx*sx*size,y+dy*sy*size,z) for dx,dy in outline]
        verts += [(x+dx*sx*.73*size,y+dy*sy*.73*size,z+.17*size) for dx,dy in outline]
        verts += [(x,y,z+.23*size),(x,y,z-.10*size)]
        n=len(outline);faces=[]
        for j in range(n):
            k=(j+1)%n;faces.extend([(j,k,n+k,n+j),(n+j,n+k,2*n),(k,j,2*n+1)])
        mesh=bpy.data.meshes.new('Scalloped acacia canopy');mesh.from_pydata(verts,[],faces);mesh.update()
        obj=bpy.data.objects.new('Acacia leaf plate',mesh);scene.collection.objects.link(obj)
        bpy.ops.object.select_all(action='DESELECT');obj.select_set(True);bpy.context.view_layer.objects.active=obj
        m.finish(obj,obj.name,'leaf',smooth=False)
        # Smaller upper leaf rafts make the crown readable from the sea-map camera.
        for dx,dy,sz in [(-.26,-.12,.22),(.12,.08,.28),(.38,-.08,.19)]:
            m.profile('Sunlit acacia leaf raft',[(z+.12*size,.08,.06,x+dx,y+dy),(z+.22*size,sz*size,.17*size,x+dx,y+dy),(z+.29*size,sz*.65*size,.11*size,x+dx-.03,y+dy)],'grass',segments=10)
        m.tube('Fine crown bough',[(tx,ty,tz+1.1*size),(x,y,z-.08),(x+.3*size,y+.10,z-.025)],.023*size,'umber')

# Unequal habitat clusters: dry grass near the arrival, reeds by the wet bank,
# and a sheltered patch behind the ranger station. Fixed authored positions.
source_tuft=next(o for o in scene.objects if o.name.startswith('Placed golden grass'))
for x,y,size,angle in [(-3.8,-1.2,1.6,.2),(-3.65,-.94,1.1,-.6),(-3.95,-.8,1.8,.7),(-3.5,-1.4,.8,1.2),
    (-3.7,.65,1.4,.4),(-3.9,.82,1.0,-.3),(-3.55,.95,1.6,1.0),
    (3.7,.8,1.5,.1),(3.4,.93,1.8,.4),(3.2,1.12,1.2,-.7),(3.55,1.4,1.3,1.0),
    (2.8,-2.3,1.5,.3),(3.0,-2.16,1.0,-.5),(2.55,-2.4,1.8,.7),
    (.15,2.4,1.6,.6),(-.1,2.65,1.2,-.8),(.45,2.62,1.8,.4),(.7,2.7,.9,-.2)]:
    obj=source_tuft.copy();obj.data=source_tuft.data.copy();scene.collection.objects.link(obj)
    obj.name='Habitat grass cluster';obj.location=(x,y,height(x,y)-.02);obj.scale=(size,size,size);obj.rotation_euler.z=angle
# A split, leaning fallen branch and rock shelter beside the larger habitat.
m.tube('Fallen acacia log',[(-3.8,-.75,height(-3.8,-.75)+.10),(-3.35,-.45,height(-3.35,-.45)+.10),(-3.0,-.15,height(-3,-.15)+.10)],.12,'umber')
m.tube('Fallen branch fork',[(-3.35,-.45,height(-3.35,-.45)+.10),(-3.25,-.18,height(-3.25,-.18)+.18),(-3.40,.05,height(-3.4,.05)+.2)],.045,'earth')
# Water station next to the shelter: visible from the approach rather than
# hidden behind the roof, with two vessels and a low plank bench.
m.box('Water station bench',(-2.8,.8,height(-2.8,.8)+.25),(.85,.4,.09),'earth',bevel=.03)
for x in [-3.1,-2.5]:m.box('Water bench foot',(x,.8,height(x,.8)+.12),(.12,.32,.25),'umber',bevel=.025)
for x,size in [(-3.02,.14),(-2.65,.11)]:
    z=height(-2.8,.8)+.295
    m.profile('Ranger clay drinking jar',[(z,size*.65,size*.65,x,.8),(z+.12,size,size,x,.8),(z+.30,size*.8,size*.8,x,.8),(z+.36,size*.5,size*.5,x,.8)],'earth',segments=12)

# A tally board at the ranger's actual desk, with readable wordless marks.
m.box('Census board frame',(-3.15,2.5,1.72),(.70,.075,.48),'umber',bevel=.025)
m.box('Census board face',(-3.15,2.455,1.72),(.61,.025,.39),'page',bevel=.015)
for x in [-3.35,-3.24,-3.13,-3.02]:m.tube('Census tally',[(x,2.435,1.6),(x,2.435,1.83)],.008,'deep')
m.tube('Census fifth stroke',[(-3.40,2.425,1.64),(-2.97,2.425,1.79)],.008,'deep')
# Pebbles and water glints follow the cove, leaving the action corridor open.
for x,y,s in [(1.25,-1.25,.11),(1.40,-1.5,.08),(1.6,-1.67,.12),(3.55,-1.35,.10),(3.72,-.95,.09)]:
    m.oval('Wet shoreline pebble',(x,y,.31),(s,s*.75,s*.5),'deep',segments=10,rings=6)
m.tube('Water soft ripple',[(2,-1.2,.256),(2.5,-1.35,.256),(3,-1.2,.256)],.009,'teal')
m.tube('Water short reflection',[(2.7,.25,.256),(3.05,.12,.256),(3.2,-.1,.256)],.008,'cream')

# Ground the surviving source props against the actual sloped terrain.
for obj in scene.objects:
    if obj.type!='MESH' or obj.hide_render:continue
    if obj.name.startswith(('Worn crossing stone','Licensed sandstone')):
        world=[obj.matrix_world@v.co for v in obj.data.vertices]
        x=sum(v.x for v in world)/len(world);y=sum(v.y for v in world)/len(world)
        obj.location.z+=height(x,y)-min(v.z for v in world)-.025
    elif obj.name.startswith('Field notebook'):obj.location.z-=.015
    elif obj.name.startswith(('Placed golden grass','Habitat grass')):
        obj.location.z=height(obj.location.x,obj.location.y)-.025
    elif obj.name.startswith('Crate face brace'):obj.location.y-=.012
    elif obj.name.startswith('Crate iron nail'):obj.location.y-=.012
    elif obj.name.startswith(('Paired hoof impression','Rover tyre imprint')):
        center=sum((v.co for v in obj.data.vertices),Vector())/len(obj.data.vertices)
        for v in obj.data.vertices:v.co.z=height(v.co.x,v.co.y)+(v.co.z-center.z)+.002
    elif obj.name.startswith('Ranger clay drinking jar'):
        obj.location.z+=height(-2.8,.8)+.290-min(v.co.z for v in obj.data.vertices)
    elif obj.name.startswith('Lantern glowing glass'):
        for v in obj.data.vertices:v.co.z=1.92+(v.co.z-1.92)*1.30
    elif obj.name.startswith('Post rope binding'):
        # Close the tiny bevel gap without changing the visible rope silhouette.
        center=sum((v.co for v in obj.data.vertices),Vector())/len(obj.data.vertices)
        for v in obj.data.vertices:
            v.co.x=center.x+(v.co.x-center.x)*.93
            v.co.y=center.y+(v.co.y-center.y)*.93
    # Clean each part separately: welding the entire stage would create T-junctions
    # where the three independently authored bank surfaces meet.
    obj.data=obj.data.copy()
    if obj.name.startswith(('Placed golden grass','Habitat grass')):
        bpy.context.view_layer.update()
        matrix=obj.matrix_world.copy();inverse=matrix.inverted()
        base=min(v.co.z for v in obj.data.vertices)
        for v in obj.data.vertices:
            if abs(v.co.z-base)<.001:
                point=matrix@v.co;point.z=height(point.x,point.y)-.008;v.co=inverse@point
    bm=bmesh.new();bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00001)
    bmesh.ops.dissolve_degenerate(bm,edges=list(bm.edges),dist=.00001)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(obj.data);bm.free()

# Blender coordinates; GLB exporter converts these to Y-up with the scene.
for name,x,y in [('spawn-rover',-2.5,-2.0),('actor-nana',-1.0,.3),('actor-pong',.1,-1.5),('decision-origin',0,-.5),('route-dry',-.2,1.5),('route-water',1.25,-.3)]:
    obj=bpy.data.objects.new(name,None);scene.collection.objects.link(obj);obj.location=(x,y,height(x,y)+.015)
scene.blendermcp_use_polyhaven=True;scene.blendermcp_use_sketchfab=True
bpy.data.libraries.write(str(a.OUT/'waterhole-authored.blend'),{scene},fake_user=True,compress=True)
scene.render.resolution_x=1000;scene.render.resolution_y=800;scene.cycles.samples=16
for label,az,el in ([] if '--skip-renders' in sys.argv else [('hero',305,38),('side',0,12),('opposite',225,35),('top',270,85)]):
    a.inspection_angle(scene,az,el,(0,0,.5),15)
    scene.render.filepath=str(a.OUT/(label+'.png'));bpy.ops.render.render(write_still=True)
print('Waterhole source and four angles saved')
