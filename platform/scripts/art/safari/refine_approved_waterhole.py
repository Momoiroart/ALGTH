"""Refine the saved approved scene without overwriting the first-look milestone."""
import bpy, importlib.util, json
from pathlib import Path
from mathutils import Vector

HERE = Path(__file__).resolve().parent
ART = HERE.parents[2] / 'art'
OUT = ART / 'waterhole-review-refinement'
OUT.mkdir(exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(ART / 'waterhole-final/waterhole-authored.blend'))
scene = bpy.context.scene
spec = importlib.util.spec_from_file_location('safari', HERE / 'author_first_look.py')
a = importlib.util.module_from_spec(spec)
spec.loader.exec_module(a)
a.OUT = OUT

# Keep the pond and arrival shelf low; lift the northern lookout as a single
# composed terrace. No random terrain or scatter. Props retain their shapes.
def lift(y):
    t = min(1, max(0, (y - .4) / 2.8))
    return .85 * t * t * (3 - 2 * t)

land_names = ('Terrain slopes into basin', 'Sculpted sloping sandstone')
for obj in scene.objects:
    if obj.type != 'MESH' or obj.hide_render:
        continue
    matrix = obj.matrix_world.copy()
    inverse = matrix.inverted()
    if obj.name.startswith(land_names):
        obj.data = obj.data.copy()
        for vertex in obj.data.vertices:
            p = matrix @ vertex.co
            p.z += lift(p.y)
            if obj.name.startswith('Sculpted'):
                # Expose a deeper tapered cliff, keeping its top seam fixed.
                if p.z < 0:
                    p.z *= 1.7
            vertex.co = inverse @ p
        obj.data.update()
    else:
        centre = sum((matrix @ v.co for v in obj.data.vertices), Vector()) / len(obj.data.vertices)
        anchor_y = centre.y
        if obj.name.startswith(('Raised ranger ledge', 'Shelter timber', 'Post rope',
                'Roof ', 'Ranger desk', 'Desk leg', 'Field ', 'Radio aerial',
                'Census ', 'Lantern ')):
            anchor_y = 1.95
        elif obj.name.startswith(('Acacia ', 'Sunlit acacia', 'Fine crown')):
            anchor_y = .2 if centre.x < 0 else 1.65
        obj.location.z += lift(anchor_y)

terrain = next(o for o in scene.objects if o.name.startswith('Terrain slopes into basin'))
def height(x, y):
    hit, point, _, _ = terrain.ray_cast(Vector((x, y, 20)), Vector((0, 0, -1)))
    if not hit:
        bank = next(o for o in scene.objects if o.name.startswith('Organic wet clay bank'))
        hit, point, _, _ = bank.ray_cast(Vector((x, y, 20)), Vector((0, 0, -1)))
    if not hit:
        raise ValueError(f'Placement outside terrain: {x}, {y}')
    return point.z

# Move the largest licensed boulder to the western shelter edge, clear of Nana.
rocks = [o for o in scene.objects if o.name.startswith('Licensed sandstone')]
if rocks:
    rock = max(rocks, key=lambda o: o.dimensions.length)
    points = [rock.matrix_world @ v.co for v in rock.data.vertices]
    centre = sum(points, Vector()) / len(points)
    rock.location += Vector((-3.5-centre.x, -.1-centre.y, 0))
    bpy.context.view_layer.update()
    rock.location.z += height(-3.5, -.1) - min((rock.matrix_world @ v.co).z for v in rock.data.vertices) - .03

# A small habitat between path and pond makes the centre intentional without
# filling the actors' action space: three grass tufts, a forked log, two stones.
m = a.Model.__new__(a.Model)
m.name = 'Review habitat'
m.scene = scene
m.parts = []
m.mat = a.material(m.name)
tuft = next(o for o in scene.objects if o.name.startswith('Placed golden grass'))
for x, y, scale, angle in [(.28,.72,1.15,.3),(.50,.87,.8,-.4),(.73,.73,1.0,.8)]:
    obj = tuft.copy()
    obj.data = tuft.data.copy()
    scene.collection.objects.link(obj)
    obj.name = 'Central habitat grass'
    obj.location = (x,y,height(x,y)-.02)
    obj.scale = (scale,scale,scale)
    obj.rotation_euler.z = angle
m.tube('Central fallen branch',[(.1,1.1,height(.1,1.1)+.08),(.45,1.2,height(.45,1.2)+.08),(.83,1.12,height(.83,1.12)+.08)],.07,'umber')
for x,y in [(.06,.84),(.91,1.0)]:
    m.oval('Central shelter stone',(x,y,height(x,y)+.06),(.17,.12,.09),'rock',segments=10,rings=6)

for obj in scene.objects:
    if obj.type == 'EMPTY' and obj.name.startswith(('actor-', 'spawn-', 'route-', 'decision-')):
        if obj.name == 'route-water':
            continue  # The unchanged water surface retains its accepted socket.
        if obj.name == 'actor-pong':
            obj.location.x = .65
            obj.location.y = -2.05
        obj.location.z = height(obj.location.x, obj.location.y) + .015

bpy.data.libraries.write(str(OUT / 'waterhole-authored.blend'), {scene}, fake_user=True, compress=True)
scene.render.resolution_x = 800
scene.render.resolution_y = 640
scene.cycles.samples = 8
scene.cycles.use_denoising = True
for label, azimuth, elevation in [('hero',305,38),('side',0,12),('opposite',225,35),('top',270,85)]:
    a.inspection_angle(scene,azimuth,elevation,(0,0,.6),15)
    scene.render.filepath = str(OUT / (label + '.png'))
    bpy.ops.render.render(write_still=True)
print('Saved separate refinement source and four inspection views:', OUT)
