"""Render the Meshopt-decoded desert-oasis deliveries from the stage cameras. Run inside Blender.

  blender --background --factory-startup --python render_desert.py -- [--build <dir>] [--tier full|low] [--views a b ...]

Imports <build>/*-inspect.glb (from pack_desert.py) plus decoded Nana and Pong Low
from safari-delivery. Both actors take one uniform factor, 0.7 m / Pong's native mesh height,
measured from the mesh objects only (the importer's bone-shape Icosphere is left out).
The skinned oasis is shown at rest (oasis-reveal frame 30, every joint scale 1), outline shells on.
Materials are re-wired to the mock's cel look: a 3-step constant ramp on the sun, times the atlas swatch.
The 1 m grid lines and the 0.4 m dry-sand markers exist in the render only.
JPEGs go to platform/art/desert-oasis/inspection, every view at 1920x1080 and 1366x768.
"""
import bpy, json, math, os, sys
from pathlib import Path
from mathutils import Vector

HERE = Path(__file__).resolve().parent; OUT = HERE.parents[2]/'art'/'desert-oasis'/'inspection'; OUT.mkdir(parents=True, exist_ok=True)
argv = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
def option(name, default): return argv[argv.index(name)+1] if name in argv else default
BUILD = Path(option('--build', os.path.join(os.environ.get('TEMP', '.'), 'gptscale', 'desert-build'))); TIER = {'full': ''}.get(option('--tier', 'full'), '-low')
CAMP = Vector((-4, 0, 0)); NANA = Vector((-5.9, -1.5, 0)); GOAL = Vector((3.0, 1.0, 0))  # Scratch (150, 50)
PONG_M = .7

def linear(hex_rgb):
    c = [int(hex_rgb[i:i+2], 16)/255 for i in (1, 3, 5)]
    return tuple(x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4 for x in c)

scene = bpy.data.scenes.new('Desert stage inspection'); bpy.context.window.scene = scene
scene.render.engine = 'BLENDER_EEVEE'; scene.eevee.taa_render_samples = 24
scene.view_settings.view_transform = 'Standard'; scene.render.image_settings.file_format = 'JPEG'; scene.render.image_settings.quality = 90
world = bpy.data.worlds.new('Desert sky'); world.use_nodes = True; scene.world = world
world.node_tree.nodes['Background'].inputs[0].default_value = (*linear('#f7d9a0'), 1); world.node_tree.nodes['Background'].inputs[1].default_value = 1
sun = bpy.data.objects.new('Sun', bpy.data.lights.new('Sun', 'SUN')); scene.collection.objects.link(sun)
sun.data.energy = 3.0; sun.data.angle = math.radians(1.5)
sun.rotation_euler = (-Vector((-7, -6, 13))).to_track_quat('-Z', 'Y').to_euler()  # the mock's sun position, Blender axes

def load(path, offset=Vector(), yaw=0., scale=1.):
    before = set(scene.objects); bpy.ops.import_scene.gltf(filepath=str(path)); new = [o for o in scene.objects if o not in before]
    shapes = {pb.custom_shape for o in new if o.type == 'ARMATURE' for pb in o.pose.bones if pb.custom_shape}
    for o in new:
        if o in shapes: o.hide_render = True
        if o.type == 'ARMATURE':  # rest pose: the clips are evidence of motion, not of the resting look
            if o.animation_data: o.animation_data.action = None
            for pb in o.pose.bones: pb.location, pb.rotation_quaternion, pb.scale = (0, 0, 0), (1, 0, 0, 0), (1, 1, 1)
        if o.parent is None:
            o.location = offset+o.location*scale; o.rotation_euler.z += yaw; o.scale = o.scale*scale
    return [o for o in new if o not in shapes]

def mesh_height(objs):
    bpy.context.view_layer.update(); deps = bpy.context.evaluated_depsgraph_get(); zs = []
    for o in objs:
        if o.type != 'MESH': continue
        ev = o.evaluated_get(deps); me = ev.to_mesh(); zs += [(o.matrix_world@v.co).z for v in me.vertices]; ev.to_mesh_clear()
    return max(zs)-min(zs)

load(BUILD/f'desert{TIER}-inspect.glb')
load(BUILD/f'oasis{TIER}-inspect.glb', GOAL)
for k, t in enumerate((.25, .45, .65)):
    p = CAMP.lerp(GOAL, t); load(BUILD/'trail-inspect.glb', p, math.atan2(GOAL.y-CAMP.y, GOAL.x-CAMP.x)+math.pi/2)
actors = {name: load(BUILD/f'{name}-inspect.glb') for name in ('pong-low', 'nana-low')}
native = {name: mesh_height(objs) for name, objs in actors.items()}; factor = PONG_M/native['pong-low']; heights = {}
for name, at, yaw in (('pong-low', CAMP, 90), ('nana-low', NANA, 70)):
    for o in actors[name]:
        if o.parent is None: o.location = at; o.rotation_euler.z += math.radians(yaw); o.scale = o.scale*factor
    heights[name] = {'native_mesh_m': round(native[name], 3), 'scale': round(factor, 4), 'runtime_m': round(native[name]*factor, 3)}
print('BLENDJSON' + json.dumps({'actor_heights': heights}))

def cel(mat):
    """Principled + atlas -> (Diffuse -> Shader to RGB -> 3-step constant ramp) x atlas -> Emission. Keeps back-face culling."""
    nodes, links = mat.node_tree.nodes, mat.node_tree.links; bsdf = next((n for n in nodes if n.type == 'BSDF_PRINCIPLED'), None)
    out = next((n for n in nodes if n.type == 'OUTPUT_MATERIAL'), None)
    if not bsdf or not out: return
    base = bsdf.inputs['Base Color']; colour = base.links[0].from_socket if base.links else None
    diffuse = nodes.new('ShaderNodeBsdfDiffuse'); to_rgb = nodes.new('ShaderNodeShaderToRGB'); ramp = nodes.new('ShaderNodeValToRGB')
    mix = nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1
    emit = nodes.new('ShaderNodeEmission')
    ramp.color_ramp.interpolation = 'CONSTANT'; stops = ramp.color_ramp.elements
    stops[0].position, stops[0].color = 0, (.62, .6, .66, 1); stops[1].position, stops[1].color = .2, (.84, .83, .86, 1)
    top = stops.new(.5); top.color = (1, 1, 1, 1)
    links.new(diffuse.outputs[0], to_rgb.inputs[0]); links.new(to_rgb.outputs['Color'], ramp.inputs['Fac'])
    links.new(ramp.outputs['Color'], mix.inputs['A'])
    if colour: links.new(colour, mix.inputs['B'])
    else: mix.inputs['B'].default_value = base.default_value
    links.new(mix.outputs['Result'], emit.inputs['Color']); links.new(emit.outputs[0], out.inputs['Surface'])
for m in list(bpy.data.materials):
    if m.use_nodes: cel(m)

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
    scene.render.resolution_x, scene.render.resolution_y = size; tag = f'{name}-{size[0]}x{size[1]}'
    scene.render.use_border = scene.render.use_crop_to_border = False
    scene.render.filepath = str(OUT/f'{tag}{TIER}.jpg'); bpy.ops.render.render(write_still=True)
    if crop:
        from bpy_extras.object_utils import world_to_camera_view
        bpy.context.view_layer.update(); c = world_to_camera_view(scene, camera, Vector(crop)); px = 160 if size[0] >= 1920 else 120
        hx, hy = px/size[0], px/size[1]; r = scene.render; r.use_border = r.use_crop_to_border = True
        r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = c.x-hx, c.x+hx, c.y-hy, c.y+hy
        r.filepath = str(OUT/f'{tag}-goal-crop{TIER}.jpg'); bpy.ops.render.render(write_still=True)
        r.use_border = r.use_crop_to_border = False

VIEWS = {
    'stage-top': lambda s: shoot('stage-top', s, (0, 0, 0), 270, 89.9, 30, ortho=13.6, crop=GOAL),
    'stage-34': lambda s: shoot('stage-34', s, (0, .3, 0), 270, 50, 13.5, crop=GOAL),
    'top-grid': lambda s: shoot('top-grid', s, (0, 0, 0), 270, 89.9, 30, ortho=13.6, show=grid),
    'hero': lambda s: shoot('hero', s, (-1.5, .8, .6), 250, 16, 12, lens=40),
    'oasis-close': lambda s: shoot('oasis-close', s, GOAL+Vector((0, .08, .2)), 255, 34, 2.2, lens=50, show=markers),
    'oasis-top': lambda s: shoot('oasis-top', s, GOAL+Vector((.05, .08, 0)), 270, 89.9, 10, ortho=1.5, show=markers),
    'camp': lambda s: shoot('camp', s, (-5.6, -.3, .4), 245, 30, 5.5, lens=45),
}
names = []
for name in (argv[argv.index('--views')+1:] if '--views' in argv else VIEWS):
    if name.startswith('--'): break
    names.append(name)
for name in names:
    for size in ((1920, 1080), (1366, 768)): VIEWS[name](size)
print('desert renders ready', OUT)
