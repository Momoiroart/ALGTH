"""Render the Meshopt-decoded desert-oasis deliveries from the stage cameras. Run inside Blender.

  blender --background --factory-startup --python render_desert.py -- [--build <dir>] [--tier full|low] [--views a b ...]

Imports <build>/*-inspect.glb (from pack_desert.py) plus decoded Nana and Pong Low
from safari-delivery, scaled to the runtime size (Pong 0.7 m, Nana 1.2 m; native heights printed).
The 1 m grid lines and the 0.4 m dry-sand markers exist in the render only.
JPEGs go to platform/art/desert-oasis/inspection.
"""
import bpy, math, os, sys
from pathlib import Path
from mathutils import Vector

HERE = Path(__file__).resolve().parent; OUT = HERE.parents[2]/'art'/'desert-oasis'/'inspection'; OUT.mkdir(parents=True, exist_ok=True)
argv = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
def option(name, default): return argv[argv.index(name)+1] if name in argv else default
BUILD = Path(option('--build', os.path.join(os.environ.get('TEMP', '.'), 'gptscale', 'desert-build'))); TIER = {'full': ''}.get(option('--tier', 'full'), '-low')
CAMP = Vector((-4, 0, 0)); NANA = Vector((-5.9, -1.5, 0)); GOAL = Vector((3.0, 1.0, 0))  # Scratch (150, 50)

scene = bpy.data.scenes.new('Desert stage inspection'); bpy.context.window.scene = scene
scene.render.engine = 'BLENDER_EEVEE'; scene.eevee.taa_render_samples = 24
scene.view_settings.view_transform = 'Standard'; scene.render.image_settings.file_format = 'JPEG'; scene.render.image_settings.quality = 90
world = bpy.data.worlds.new('Desert sky'); world.use_nodes = True; scene.world = world
world.node_tree.nodes['Background'].inputs[0].default_value = (.62, .74, .86, 1); world.node_tree.nodes['Background'].inputs[1].default_value = .9
sun = bpy.data.objects.new('Sun', bpy.data.lights.new('Sun', 'SUN')); scene.collection.objects.link(sun)
sun.data.energy = 3.2; sun.data.angle = math.radians(1.5); sun.rotation_euler = (math.radians(42), 0, math.radians(-35))

def load(path, offset=Vector(), yaw=0., scale=1.):
    before = set(scene.objects); bpy.ops.import_scene.gltf(filepath=str(path)); new = [o for o in scene.objects if o not in before]
    for o in new:
        if o.parent is None:
            o.location = offset+o.location*scale; o.rotation_euler.z += yaw; o.scale = o.scale*scale
    return new

load(BUILD/f'desert{TIER}-inspect.glb')
oasis = load(BUILD/f'oasis{TIER}-inspect.glb', GOAL)
for k, t in enumerate((.25, .45, .65)):
    p = CAMP.lerp(GOAL, t); load(BUILD/'trail-inspect.glb', p, math.atan2(GOAL.y-CAMP.y, GOAL.x-CAMP.x)+math.pi/2)
def height(objs):
    bpy.context.view_layer.update()
    zs = [(o.matrix_world@Vector(c)).z for o in objs if o.type == 'MESH' for c in o.bound_box]; return max(zs)-min(zs)
heights = {}
for actor, at, yaw, runtime in (('pong-low', CAMP, 90, .7), ('nana-low', NANA, 70, 1.2)):
    objs = load(BUILD/f'{actor}-inspect.glb'); native = height(objs)
    for o in objs:
        if o.parent is None: o.location = at; o.rotation_euler.z += math.radians(yaw); o.scale = o.scale*(runtime/native)
    heights[actor] = {'native_m': round(native, 3), 'runtime_m': runtime, 'scale': round(runtime/native, 4)}
print('BLENDJSON' + __import__('json').dumps({'actor_heights': heights}))

def marker_material(name, rgb):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Emission Color'].default_value = (*rgb, 1); b.inputs['Emission Strength'].default_value = 1; return m
INK = marker_material('Render-only ink', (.02, .02, .03)); MARK = marker_material('Render-only marker', (.05, .2, .9))
grid = []
def bar(name, centre, size, mat):
    bpy.ops.mesh.primitive_cube_add(size=1, location=centre); o = bpy.context.object; o.name = name; o.scale = size
    o.data.materials.append(mat); grid.append(o); return o
for i in range(-4, 5): bar(f'grid x{i}', (i, 0, .004), (.018, 6.0, .004), INK)
for j in range(-3, 4): bar(f'grid y{j}', (0, j, .004), (8.0, .018, .004), INK)
for o in grid: o.hide_render = True
markers = [bar('marker +X 0.4', GOAL+Vector((.4, 0, .004)), (.05, .05, .008), MARK), bar('marker -Y 0.4', GOAL+Vector((0, -.4, .004)), (.05, .05, .008), MARK)]
for o in markers: o.hide_render = True

camera = bpy.data.objects.new('Stage camera', bpy.data.cameras.new('Stage camera')); scene.collection.objects.link(camera); scene.camera = camera
def shoot(name, size, target, az, el, dist, ortho=None, lens=35, show=(), crop=None):
    """crop=(world point, px): also write the same-scale pixels around that point (what a pupil sees there)."""
    camera.data.type = 'ORTHO' if ortho else 'PERSP'; camera.data.ortho_scale = ortho or 10; camera.data.lens = lens
    camera.data.clip_end = 200
    a, e = math.radians(az), math.radians(el); target = Vector(target)
    camera.location = target+Vector((math.cos(a)*math.cos(e), math.sin(a)*math.cos(e), math.sin(e)))*dist
    camera.rotation_euler = (target-camera.location).to_track_quat('-Z', 'Y').to_euler()
    for o in grid+markers: o.hide_render = o not in show
    scene.render.resolution_x, scene.render.resolution_y = size
    scene.render.use_border = scene.render.use_crop_to_border = False
    scene.render.filepath = str(OUT/f'{name}{TIER}.jpg'); bpy.ops.render.render(write_still=True)
    if crop:
        from bpy_extras.object_utils import world_to_camera_view
        bpy.context.view_layer.update(); c = world_to_camera_view(scene, camera, Vector(crop[0])); hx, hy = crop[1]/size[0], crop[1]/size[1]
        r = scene.render; r.use_border = r.use_crop_to_border = True
        r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = c.x-hx, c.x+hx, c.y-hy, c.y+hy
        r.filepath = str(OUT/f'{name}-goal-crop{TIER}.jpg'); bpy.ops.render.render(write_still=True)
        r.use_border = r.use_crop_to_border = False

VIEWS = {
    'stage-top-1920x1080': lambda: shoot('stage-top-1920x1080', (1920, 1080), (0, 0, 0), 270, 89.9, 30, ortho=13.6, crop=(GOAL, 160)),
    'stage-top-1366x768': lambda: shoot('stage-top-1366x768', (1366, 768), (0, 0, 0), 270, 89.9, 30, ortho=13.6, crop=(GOAL, 120)),
    'stage-34-1920x1080': lambda: shoot('stage-34-1920x1080', (1920, 1080), (0, .3, 0), 270, 50, 13.5, crop=(GOAL, 160)),
    'stage-34-1366x768': lambda: shoot('stage-34-1366x768', (1366, 768), (0, .3, 0), 270, 50, 13.5, crop=(GOAL, 120)),
    'top-grid': lambda: shoot('top-grid', (1600, 1200), (0, 0, 0), 270, 89.9, 30, ortho=10.4, show=grid),
    'hero': lambda: shoot('hero', (1600, 900), (-1.5, .8, .6), 250, 16, 12, lens=40),
    'oasis-close': lambda: shoot('oasis-close', (1200, 900), GOAL+Vector((0, .15, .2)), 255, 38, 2.6, lens=50, show=markers),
    'oasis-top': lambda: shoot('oasis-top', (900, 900), GOAL+Vector((0, .2, 0)), 270, 89.9, 10, ortho=1.6, show=markers),
    'camp': lambda: shoot('camp', (1200, 900), (-5.6, -.3, .4), 245, 30, 5.5, lens=45),
}
for name in (argv[argv.index('--views')+1:] if '--views' in argv else VIEWS):
    if name.startswith('--'): break
    VIEWS[name]()
print('desert renders ready', OUT)
