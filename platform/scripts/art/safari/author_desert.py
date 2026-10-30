"""Author and deliver the C0 desert map, the movable oasis goal and the trail marks. Run inside Blender.

  blender --background --factory-startup --python author_desert.py -- --asset desert|oasis|trail --lod full|low [--build <dir>]

One asset and LOD per run, so node and socket names stay exact. Geometry is the
explicit authored data in desert_geo.py; boulders and camp supplies are reused from
waterhole-cc0/waterhole-authored.blend. Delivery: one palette-baked atlas material
(terrain gradients baked, flat parts on swatches), game-profile QA, raw GLB for
pack_desert.py. Authored/raw intermediates go to --build, outside the repository.
"""
import bpy, bmesh, importlib.util, json, math, os, sys
from pathlib import Path
from mathutils import Matrix, Vector
import numpy as np

HERE = Path(__file__).resolve().parent
def load(name, file):
    spec = importlib.util.spec_from_file_location(name, HERE/file); mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod); return mod
a = load('safari', 'author_first_look.py'); g = load('desert_geo', 'desert_geo.py')
argv = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
def option(name, default): return argv[argv.index(name)+1] if name in argv else default
ASSET = option('--asset', 'desert'); LOW = option('--lod', 'full') == 'low'; TIER = '-low' if LOW else ''
ART = HERE.parents[2]/'art'; OUT = ART/'desert-oasis'; OUT.mkdir(exist_ok=True); a.OUT = OUT
BUILD = Path(option('--build', os.path.join(os.environ.get('TEMP', '.'), 'gptscale', 'desert-build'))); BUILD.mkdir(parents=True, exist_ok=True)
SWATCHES = [p[0] for p in a.PALETTE]+list(g.EXTRA); SWHEX = {**dict(a.PALETTE), **g.EXTRA}
# Outline shell widths (m). Pong's runtime line is about 0.0084 m; the props sit nearer the camera's scale of it.
OUTLINE = {'camp': .012, 'crates': .010, 'boulders': .012, 'palm': .007, 'stake': .005}
scene = a.new_scene(f'{ASSET}{TIER} authoring')

AUTHOR_MAT = bpy.data.materials.new('Desert authoring colour'); AUTHOR_MAT.use_nodes = True
_bsdf = AUTHOR_MAT.node_tree.nodes['Principled BSDF']; _attr = AUTHOR_MAT.node_tree.nodes.new('ShaderNodeAttribute')
_attr.attribute_name = 'Col'; AUTHOR_MAT.node_tree.links.new(_attr.outputs['Color'], _bsdf.inputs['Base Color'])

def build(part):
    mesh = bpy.data.meshes.new(part.name); mesh.from_pydata(part.v, [], part.f); mesh.update()
    col = mesh.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    if part.kind == 'flat':
        sw = mesh.attributes.new('swatch', 'INT', 'FACE')
        for poly, name in zip(mesh.polygons, part.sw): sw.data[poly.index].value = SWATCHES.index(name)
    for poly in mesh.polygons:
        for j, loop in enumerate(poly.loop_indices):
            rgb = part.cc[poly.index][j] if part.kind == 'grad' else g.hexlin(SWHEX[part.sw[poly.index]])
            col.data[loop].color = (*rgb, 1)
    mesh.materials.append(AUTHOR_MAT)
    obj = bpy.data.objects.new(part.name, mesh); scene.collection.objects.link(obj)
    obj['node'] = part.node; obj['kind'] = part.kind
    tidy(obj)
    return [obj, hull(obj, part.outline)] if part.outline else [obj]

def hull(obj, width):
    """Inverted-hull outline (the actors' cel line, baked): the part pushed out along its vertex normals by
    `width` metres, winding reversed, on the outline swatch. Shown through a single-sided material, only its
    far side draws, so it reads as a dark line round the silhouette. Its own node, so the look can drop it."""
    bm = bmesh.new(); bm.from_mesh(obj.data); bm.normal_update()
    for v in bm.verts: v.co += v.normal*width
    bmesh.ops.reverse_faces(bm, faces=list(bm.faces))
    mesh = bpy.data.meshes.new(obj.name+' outline'); bm.to_mesh(mesh); bm.free()
    sw = mesh.attributes['swatch'].data; col = mesh.color_attributes['Col'].data; rgb = g.hexlin(g.EXTRA['outline'])
    for d in sw: d.value = SWATCHES.index('outline')
    for d in col: d.color = (*rgb, 1)
    shell = bpy.data.objects.new(mesh.name, mesh); scene.collection.objects.link(shell)
    shell['node'] = f'{ASSET}-outline'; shell['kind'] = 'flat'; shell['bone'] = obj['node']; shell['outline'] = width
    return shell

def drop_hidden(obj):
    """Deletes faces pressed against another solid (a plank's back on a crate, a flap on the canvas): a face whose
    samples (the QA's own four plus three near its corners) all lie within 1 mm on an opposite-facing face of another
    island that sits in front of it (a rod's flat underside on the ground counts). Smallest first, never both faces of
    a pair. Returns the count removed."""
    from mathutils.bvhtree import BVHTree
    from mathutils.geometry import intersect_point_tri
    bm = bmesh.new(); bm.from_mesh(obj.data); bm.faces.ensure_lookup_table(); bm.normal_update()
    island, left, k = {}, set(bm.faces), 0
    while left:
        stack = [left.pop()]; island[stack[0]] = k
        while stack:
            for e in stack.pop().edges:
                for f in e.link_faces:
                    if f in left: left.discard(f); island[f] = k; stack.append(f)
        k += 1
    centre = {}
    for f, i in island.items():
        c, w = centre.get(i, (Vector(), 0.)); centre[i] = (c+f.calc_center_median()*f.calc_area(), w+f.calc_area())
    centre = {i: c/max(w, 1e-12) for i, (c, w) in centre.items()}
    bvh = BVHTree.FromBMesh(bm); gone = set()
    for f in sorted(bm.faces, key=lambda f: f.calc_area()):
        n = f.normal; cen = f.calc_center_median(); own = {v.index for v in f.verts}
        samples = [cen]+[cen.lerp(v.co, t) for t in (.6, .92) for v in f.verts]
        def covered(p):
            for _, _, j, _ in bvh.find_nearest_range(p, .001):
                h = bm.faces[j]
                if j is None or h is f or h.index in gone or island[h] == island[f] or own & {v.index for v in h.verts}: continue
                if n.dot(h.normal) > -.999 or n.dot(centre[island[h]]-cen) < 0: continue
                a, b, c = (v.co for v in h.verts[:3]); q = p-h.normal*h.normal.dot(p-a)
                if intersect_point_tri(q, a, b, c): return True
            return False
        if all(covered(p) for p in samples): gone.add(f.index)
    bmesh.ops.delete(bm, geom=[bm.faces[i] for i in gone], context='FACES_ONLY')
    bmesh.ops.delete(bm, geom=[e for e in bm.edges if not e.link_faces], context='EDGES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bm.to_mesh(obj.data); bm.free(); obj.data.update()
    return len(gone)

def tidy(obj):
    """Weld, make winding consistent, face outward (solids) or up (terrain); flat or crest-sharp shading."""
    bm = bmesh.new(); bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    left = set(bm.faces)
    while left:
        stack = [left.pop()]; island = {stack[0]}
        while stack:
            for edge in stack.pop().edges:
                for face in edge.link_faces:
                    if face in left: left.discard(face); island.add(face); stack.append(face)
        if obj['kind'] == 'grad':
            score = sum(f.normal.z*f.calc_area() for f in island)
        else:
            centre = sum((f.calc_center_median() for f in island), Vector())/len(island)
            score = sum(f.normal.dot(f.calc_center_median()-centre)*f.calc_area() for f in island)
        if score < 0: bmesh.ops.reverse_faces(bm, faces=list(island))
    for f in bm.faces: f.smooth = obj['kind'] == 'grad'
    if obj['kind'] == 'grad':
        for e in bm.edges:
            if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(32): e.smooth = False
    bm.to_mesh(obj.data); bm.free(); obj.data.update()

def tris(obj):
    obj.data.calc_loop_triangles(); return len(obj.data.loop_triangles)

# ---------- reuse props and CC0 boulders from the delivered Waterhole source ----------
def source_meshes(names):
    with bpy.data.libraries.load(str(ART/'waterhole-cc0'/'waterhole-authored.blend'), link=False) as (src, dst):
        dst.objects = [n for n in src.objects if n in names or any(n.startswith(p) for p in names if p.startswith('CC0'))]
    found = {}
    for o in dst.objects: scene.collection.objects.link(o)
    bpy.context.view_layer.update(); deps = bpy.context.evaluated_depsgraph_get()
    for o in dst.objects:
        if o.type != 'MESH': continue
        me = bpy.data.meshes.new_from_object(o.evaluated_get(deps)); me.transform(o.matrix_world)
        uv = me.uv_layers.active.data; verts = [tuple(v.co) for v in me.vertices]; faces, sw = [], []
        for p in me.polygons:
            u = sum(uv[i].uv[0] for i in p.loop_indices)/p.loop_total; w = sum(uv[i].uv[1] for i in p.loop_indices)/p.loop_total
            faces.append(tuple(p.vertices)); sw.append(a.PALETTE[min(3, int(u*4))+4*min(3, int(w*4))][0])
        key = next((p for p in names if o.name.startswith(p) and p.startswith('CC0')), o.name)
        found.setdefault(key, (verts, faces, sw))
        bpy.data.meshes.remove(me)
    for o in list(dst.objects): bpy.data.objects.remove(o, do_unlink=True)
    return found

def bottom_centre(meshes):
    pts = [v for m in meshes for v in m[0]]
    return ((min(p[0] for p in pts)+max(p[0] for p in pts))/2, (min(p[1] for p in pts)+max(p[1] for p in pts))/2, min(p[2] for p in pts))

def moved(m, pivot, yaw, at, scale):
    verts = [(x-pivot[0], y-pivot[1], z-pivot[2]) for x, y, z in m[0]]
    return g.place((verts, m[1]), math.radians(yaw), at, scale), m[2]

def camp_parts():
    # Low keeps the core and its face planks; the braces sit on the planks, so they go together.
    crate = {'crate-a': ['Supply crate core', 'Crate face plank']+[f'Crate face plank.00{i}' for i in range(1, 4)]+([] if LOW else ['Crate face brace', 'Crate face brace.001']),
             'crate-b': ['Supply crate core.001']+[f'Crate face plank.00{i}' for i in range(4, 8)]+([] if LOW else ['Crate face brace.002', 'Crate face brace.003'])}
    rocks = sorted({b[0] for b in g.BOULDERS})
    src = source_meshes(set(crate['crate-a']+crate['crate-b']+['Field radio', 'Radio aerial']+[f'CC0 boulder {r}' for r in rocks]))
    part = g.Part('Camp supplies', 'desert-terrain', outline=OUTLINE['crates']); tops = {}
    for group, (x, y), yaw, s in g.PROPS:
        meshes = [src[n] for n in crate[group]]; pivot = bottom_centre([src[crate[group][0]]])
        for m in meshes:
            mesh, sw = moved(m, pivot, yaw, (x, y, -.003), s); part.add(mesh, lambda i, f, sw=sw: sw[i])
        core = src[crate[group][0]][0]; tops[group] = ((max(v[2] for v in core)-pivot[2])*s, yaw)
    top, yaw = tops['crate-a']; radio = [src['Field radio'], src['Radio aerial']]; pivot = bottom_centre(radio[:1])
    c, s_ = math.cos(math.radians(yaw)), math.sin(math.radians(yaw)); ox, oy = .015, .02
    at = (g.PROPS[0][1][0]+ox*c-oy*s_, g.PROPS[0][1][1]+ox*s_+oy*c, -.003+top-.003)
    for m in radio:
        mesh, sw = moved(m, pivot, yaw+8, at, .55); part.add(mesh, lambda i, f, sw=sw: sw[i])
    stones = g.Part('CC0 boulders', 'desert-terrain', outline=OUTLINE['boulders']); used = []
    for asset, (x, y), height, yaw in g.BOULDERS:
        m = src[f'CC0 boulder {asset}']; pivot = bottom_centre([m]); h0 = max(v[2] for v in m[0])-pivot[2]
        mesh, sw = moved(m, pivot, yaw, (x, y, -.06*height), height/h0); stones.add(mesh, 'rock')
        used.append({'asset': asset, 'at': [x, y], 'height': height, 'yaw': yaw, 'triangles_source': sum(len(f)-2 for f in m[1])})
    return [part, stones], used

# ---------- authoring ----------
def author_desert():
    count, nw, nl = (18, 4, 4) if LOW else (28, 6, 5)
    rings = [.4, 1.2, 3, 6, 11] if LOW else [.3, .9, 1.6, 3, 5.5, 9, 14]
    parts = [g.Part('Ground sand', 'desert-terrain', 'grad').add(g.ground(rings), cc=lambda cs, i: [g.ground_colour(x, y) for x, y, _ in cs])]
    for name, crest in g.NEAR_DUNES.items():
        v, f, colour = g.dune(crest, count, nw, nl, keep_out=(g.MAP_X+.4, g.MAP_Y+.4))
        assert not [p for p in v if abs(p[0]) < g.MAP_X+.2 and abs(p[1]) < g.MAP_Y+.2], name
        parts.append(g.Part(f'Dune {name}', 'desert-terrain', 'grad').add((v, f), cc=colour))
        assert min(p[2] for p in v) >= 0, name
    v, f, colour = g.dune(g.far_ring_crest(), 52 if LOW else 96, *((4, 3) if LOW else (6, 5)), closed=True, centre=g.RING_CENTRE,
                          wind=(1.2, .5), lee=(.8, .3), stops=g.FAR_RAMP, shade=.25)
    assert min(p[2] for p in v) >= 0, 'far ring'
    parts.append(g.Part('Far dune ring', 'desert-terrain', 'grad').add((v, f), cc=colour))
    tent = g.Part('Ranger tent', 'desert-terrain', outline=OUTLINE['camp'])
    for mesh, sw in g.tent(6 if LOW else 8): tent.add(g.place(mesh, g.TENT_YAW, (*g.TENT_AT, 0)), sw)
    props, used = camp_parts()
    sockets = {name: {'location': loc, 'yaw_degrees': yaw} for name, (loc, yaw) in g.SOCKETS.items()}
    return parts+[tent]+props, {'boulders': used, 'sockets': sockets}

def author_oasis():
    n = 16 if LOW else 24; parts = []
    water = g.Part('Pond', 'oasis-water'); grass = g.Part('Grass ring', 'oasis-grass')
    for mesh, sw in g.pond(n): (grass if sw == 'grass' else water).add(mesh, sw)
    stake = g.Part('Target stake', 'oasis-stake', outline=OUTLINE['stake'])
    for mesh, sw in g.stake(6 if LOW else 8): stake.add(mesh, sw)
    target = g.Part('Target ring', 'oasis-stake')
    for mesh, sw in g.stake_target(6 if LOW else 8): target.add(mesh, sw)
    for r, theta in g.TUFTS:
        for mesh, sw in g.tuft(r, theta): grass.add(mesh, sw)
    parts += [water, stake, target, grass]; pivots = {'oasis-water': (0, 0, 0), 'oasis-stake': (0, 0, 0), 'oasis-grass': (0, 0, 0)}
    for name, base, height, lean, fan in g.PALMS:
        palm = g.Part(name.replace('palm', 'Palm'), name, outline=OUTLINE['palm'])
        for mesh, sw in g.palm(base, height, lean, 4 if LOW else 6, 6 if LOW else 8, 5 if LOW else 6, 4 if LOW else 5, fan): palm.add(mesh, sw)
        parts.append(palm); pivots[name] = (base[0], base[1], 0)
    return parts, {'pivots': pivots, 'far_side': '+Y Blender = -Z glTF', 'skin': 'oasis-rig', 'clip': 'oasis-reveal'}

def oasis_envelope(meshes):
    """Relief's mock sizes from the node (joint) groups: water+rim, grass ring, palm trunk bases, anything on the ground."""
    r = {'water': 0., 'grass': 0., 'trunk_base': 0., 'ground_any': 0.}; pennant_x = 0.
    for obj in meshes:
        names = {vg.index: vg.name for vg in obj.vertex_groups}
        for v in obj.data.vertices:
            bone = names[v.groups[0].group]; rad = math.hypot(v.co.x, v.co.y)
            if bone == 'oasis-water': r['water'] = max(r['water'], rad)
            if bone == 'oasis-grass': r['grass'] = max(r['grass'], rad)
            if bone.startswith('palm') and v.co.z < .03: r['trunk_base'] = max(r['trunk_base'], rad)
            if v.co.z < .05: r['ground_any'] = max(r['ground_any'], rad)
            if bone == 'oasis-stake' and v.co.z > .26: pennant_x = max(pennant_x, v.co.x)
    limit = {**g.ENVELOPE, 'ground_any': .18}
    out = {'metres': {k: round(x, 4) for k, x in r.items()}, 'limit': limit, 'scratch_units': {k: round(x*50, 2) for k, x in r.items()},
           'pennant_tip_x': round(pennant_x, 4), 'pass': all(r[k] <= limit[k]+1e-6 for k in r) and pennant_x > .15,
           'includes': 'mesh and outline shell, rest pose'}
    assert out['pass'], out
    return out

def clearance(points):
    """Palm points above the ground vs Pong's wrong stops on his line (Blender x = +/-0.40, y = 0), horizontal distance."""
    up = [p for p in points if p[2] > g.CLEAR['above_z']]
    if not up: return {'palm_vertices_checked': 0, 'pass': True}   # palms still at scale 0 early in the clip
    dist =[min(math.hypot(p[0]-sx, p[1]-sy) for sx, sy in g.WRONG_STOPS) for p in up]
    out = {'palm_vertices_checked': len(up), 'min_distance_m': round(min(dist), 4), 'max_abs_x_m': round(max(abs(p[0]) for p in up), 4),
           'within_0.25_m': sum(1 for d in dist if d < g.CLEAR['min_distance']), 'within_0.15_m': sum(1 for d in dist if d < .15)}
    out['pass'] = out['within_0.25_m'] == 0 and out['max_abs_x_m'] <= g.CLEAR['max_abs_x']
    return out

def wrong_stop_clearance(meshes, rig):
    """Rest pose, the last frame of oasis-reveal and the worst frame of the clip (the 1.08 overshoot), mesh and outline shell."""
    groups = {o.name: [i for i, v in enumerate(o.data.vertices) if o.vertex_groups[v.groups[0].group].name.startswith('palm')] for o in meshes}
    def posed(frame):
        scene.frame_set(frame); deps = bpy.context.evaluated_depsgraph_get(); pts = []
        for o in meshes:
            ev = o.evaluated_get(deps); me = ev.to_mesh(); pts += [tuple(o.matrix_world@me.vertices[i].co) for i in groups[o.name]]; ev.to_mesh_clear()
        return pts
    rest = clearance([tuple(o.matrix_world@o.data.vertices[i].co) for o in meshes for i in groups[o.name]])
    frames = {f: clearance(posed(f)) for f in range(31)}
    worst = min((f for f in frames if frames[f]['palm_vertices_checked']), key=lambda f: (frames[f]['min_distance_m'], -frames[f]['max_abs_x_m']))
    widest = max((f for f in frames if frames[f]['palm_vertices_checked']), key=lambda f: frames[f]['max_abs_x_m'])
    out = {'spots_blender_xy': g.WRONG_STOPS, 'spots_gltf': [[x, 0, 0.-y] for x, y in g.WRONG_STOPS], 'rule': g.CLEAR,
           'rest': rest, 'reveal_last_frame_30': frames[30],
           'reveal_all_frames': {'nearest_frame': worst, **{k: frames[worst][k] for k in ('min_distance_m', 'within_0.25_m')},
                                 'widest_frame': widest, 'max_abs_x_m': frames[widest]['max_abs_x_m'],
                                 'pass': all(c['pass'] for c in frames.values() if c['palm_vertices_checked'])}}
    out['pass'] = rest['pass'] and frames[30]['pass'] and out['reveal_all_frames']['pass']
    assert out['pass'], out
    return out

def author_trail():
    feet = g.Part('Footprint pair', 'trail-footprints'); dust = g.Part('Dust puff', 'trail-dust')
    for mesh, sw in g.footprints(): feet.add(mesh, sw)
    for mesh, sw in g.dust(): dust.add(mesh, sw)
    return [feet, dust], {'pivots': {'trail-footprints': (0, 0, 0), 'trail-dust': (0, 0, 0)}, 'travel': 'local -Y Blender = +Z glTF'}

parts, info = {'desert': author_desert, 'oasis': author_oasis, 'trail': author_trail}[ASSET]()
objs = [o for p in parts for o in build(p)]
part_tris = {o.name: sum(len(f.vertices)-2 for f in o.data.polygons) for o in objs}
for name, s in info.get('sockets', {}).items():
    empty = bpy.data.objects.new(name, None); empty.empty_display_type = 'ARROWS'; empty.empty_display_size = .3
    empty.location = s['location']; empty.rotation_euler.z = math.radians(s['yaw_degrees']); scene.collection.objects.link(empty)
bpy.data.libraries.write(str(BUILD/f'{ASSET}{TIER}-authored.blend'), {scene}, fake_user=True, compress=True)

# ---------- delivery: one atlas material ----------
SIZE = {'desert': 1024 if LOW else 2048, 'oasis': 256 if LOW else 512, 'trail': 128}[ASSET]
BAND = (0., .875, 1., 1., 16, 2) if ASSET == 'desert' else (0., 0., 1., 1., 8, 4)   # u0, v0, u1, v1, cols, rows

def swatch_uv(index, j, n):
    u0, v0, u1, v1, cols, rows = BAND; cw, ch = (u1-u0)/cols, (v1-v0)/rows
    cu, cv = u0+(index % cols+.5)*cw, v0+(index//cols+.5)*ch; ang = j*math.tau/n
    return cu+.2*cw*math.cos(ang), cv+.2*ch*math.sin(ang)

def select(objects, active):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects: o.select_set(True)
    bpy.context.view_layer.objects.active = active

image = bpy.data.images.new(f'{ASSET}{TIER}-basecolor', SIZE, SIZE, alpha=False)
grad = [o for o in objs if o['kind'] == 'grad']; flat = [o for o in objs if o['kind'] == 'flat']
if grad:
    weight = lambda o: .45 if o.name == 'Ground sand' else .7 if o.name == 'Far dune ring' else 1.25
    original = {}
    for o in grad:
        o.data.uv_layers.new(name='UVMap'); co = np.empty(len(o.data.vertices)*3); o.data.vertices.foreach_get('co', co)
        original[o.name] = co.copy(); c = co.reshape(-1, 3); c[:] = c.mean(0)+(c-c.mean(0))*weight(o); o.data.vertices.foreach_set('co', co)
    select(grad, grad[0]); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.004); bpy.ops.object.mode_set(mode='OBJECT')
    for o in grad:
        o.data.vertices.foreach_set('co', original[o.name]); o.data.update()
        for d in o.data.uv_layers['UVMap'].data: d.uv = (d.uv[0], d.uv[1]*BAND[1])
    bpy.ops.object.join(); baked = bpy.context.object
    node = AUTHOR_MAT.node_tree.nodes.new('ShaderNodeTexImage'); node.image = image; AUTHOR_MAT.node_tree.nodes.active = node
    scene.render.engine = 'CYCLES'; scene.cycles.samples = 4; scene.cycles.device = 'CPU'
    bake = scene.render.bake; bake.use_pass_direct = False; bake.use_pass_indirect = False; bake.use_pass_color = True; bake.margin = 8
    bpy.ops.object.bake(type='DIFFUSE')
    flat.append(baked)
px = np.empty(SIZE*SIZE*4, dtype=np.float32); image.pixels.foreach_get(px); px = px.reshape(SIZE, SIZE, 4)
u0, v0, u1, v1, cols, rows = BAND
for i, name in enumerate(SWATCHES):
    c0, r0 = int((u0+(i % cols)*(u1-u0)/cols)*SIZE), int((v0+(i//cols)*(v1-v0)/rows)*SIZE)
    c1, r1 = int((u0+(i % cols+1)*(u1-u0)/cols)*SIZE), int((v0+(i//cols+1)*(v1-v0)/rows)*SIZE)
    px[r0:r1, c0:c1] = a.rgba(SWHEX[name])
image.pixels.foreach_set(px.ravel()); image.update()
image.filepath_raw = str(BUILD/f'{ASSET}{TIER}-basecolor.png'); image.file_format = 'PNG'; image.save(); image.pack()

mat = bpy.data.materials.new('M_'+ASSET.capitalize()); mat.use_nodes = True
mat.use_backface_culling = True   # single-sided (glTF doubleSided false): the outline shells need it; every solid is closed or seen from above
bsdf = mat.node_tree.nodes['Principled BSDF']; bsdf.inputs['Roughness'].default_value = .9; bsdf.inputs['Specular IOR Level'].default_value = .2
tex = mat.node_tree.nodes.new('ShaderNodeTexImage'); tex.image = image; mat.node_tree.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
for o in flat:
    me = o.data
    if 'swatch' in me.attributes:
        uv = me.uv_layers.get('UVMap') or me.uv_layers.new(name='UVMap'); sw = me.attributes['swatch'].data
        for p in me.polygons:
            for j, loop in enumerate(p.loop_indices): uv.data[loop].uv = swatch_uv(sw[p.index].value, j, p.loop_total)
        me.attributes.remove(me.attributes['swatch'])
    if 'Col' in me.color_attributes: me.color_attributes.remove(me.color_attributes['Col'])
    me.materials.clear(); me.materials.append(mat)

# Nodes. The oasis is one skinned mesh (one draw) whose joints carry the former part nodes and their pivots,
# plus its outline shell bound to the same joints; elsewhere each node is one mesh at its pivot.
SKIN = ASSET == 'oasis'
nodes = {}
for o in flat:
    if SKIN:
        vg = o.vertex_groups.new(name=o.get('bone', o['node'])); vg.add(range(len(o.data.vertices)), 1., 'REPLACE')
        o['node'] = 'oasis-outline' if o.get('bone') else 'oasis'
    nodes.setdefault(o['node'], []).append(o)
delivered, hidden_removed = [], {}
for name, members in nodes.items():
    select(members, members[0])
    if len(members) > 1: bpy.ops.object.join()
    obj = bpy.context.object; obj.name = name; obj.data.name = name
    bm = bmesh.new(); bm.from_mesh(obj.data); bmesh.ops.triangulate(bm, faces=list(bm.faces)); bm.to_mesh(obj.data); bm.free()
    if not name.endswith('-outline'): hidden_removed[name] = drop_hidden(obj)
    pivot = Vector((0, 0, 0) if SKIN else info.get('pivots', {}).get(name, (0, 0, 0)))
    obj.data.transform(Matrix.Translation(-pivot)); obj.location = pivot
    delivered.append(obj)
shells = [o for o in delivered if o.name.endswith('-outline')]; solids = [o for o in delivered if o not in shells]
if SKIN: info['envelope'] = oasis_envelope(delivered)

# QA on the solids only: a shell is inside-out on purpose (the checker would flag it as an inverted island).
sys.path.insert(0, str(Path.home()/'.claude/skills/blender-asset-qa/scripts')); import qa_check
qa_objects = [o.name for o in solids]; plane = None
if ASSET != 'desert':
    pm = bpy.data.meshes.new('QA ground'); pm.from_pydata([(-2, -2, 0), (2, -2, 0), (2, 2, 0), (-2, 2, 0)], [], [(0, 1, 2, 3)])
    quad = pm.uv_layers.new(name='UVMap')
    for d, uv in zip(quad.data, ((0, 0), (1, 0), (1, 1), (0, 1))): d.uv = uv
    plane = bpy.data.objects.new('QA ground', pm); scene.collection.objects.link(plane); qa_objects.append(plane.name)
bpy.context.view_layer.update()
qa = qa_check.run(objects=qa_objects, profile='game')
if plane: bpy.data.objects.remove(plane, do_unlink=True)
# The shells, checked on their own: every closed shell island must face inward (that is what makes it a line).
shell_check = {}
for o in shells:
    bm = bmesh.new(); bm.from_mesh(o.data); bm.normal_update(); left = set(bm.faces); inward = outward = 0
    while left:
        stack = [left.pop()]; island = {stack[0]}
        while stack:
            for e in stack.pop().edges:
                for f in e.link_faces:
                    if f in left: left.discard(f); island.add(f); stack.append(f)
        c = sum((f.calc_center_median() for f in island), Vector())/len(island)
        if sum(f.normal.dot(f.calc_center_median()-c)*f.calc_area() for f in island) < 0: inward += 1
        else: outward += 1
    shell_check[o.name] = {'triangles': len(bm.faces), 'islands_inward': inward, 'islands_outward': outward,
                           'widths_m': {p.name: p.outline for p in parts if p.outline}}
    bm.free()
qa['outline_shells'] = shell_check; qa['hidden_faces_removed'] = hidden_removed
if SKIN: qa['envelope'] = info['envelope']
(OUT/f'{ASSET}{TIER}-qa.json').write_text(json.dumps(qa, indent=2, default=str)+'\n')

if SKIN:
    # Joints at the former node pivots (bones point up, so each joint's rest rotation is identity in glTF).
    arm = bpy.data.armatures.new('oasis-rig'); rig = bpy.data.objects.new('oasis-rig', arm); scene.collection.objects.link(rig)
    select([rig], rig); bpy.ops.object.mode_set(mode='EDIT')
    for name, p in info['pivots'].items():
        b = arm.edit_bones.new(name); b.head = p; b.tail = (p[0], p[1], p[2]+.1); b.roll = 0
    bpy.ops.object.mode_set(mode='OBJECT')
    for o in delivered:
        o.parent = rig; mod = o.modifiers.new('oasis-rig', 'ARMATURE'); mod.object = rig
    # oasis-reveal (24 fps, 1.25 s): water spreads, grass rises, palms pop in one by one with a small overshoot.
    KEYS = {'oasis-water': [(0, 0), (8, 1.04), (11, 1)], 'oasis-grass': [(0, 0), (5, 0), (13, 1.06), (16, 1)],
            'palm-1': [(0, 0), (9, 0), (17, 1.08), (21, 1)], 'palm-2': [(0, 0), (13, 0), (21, 1.08), (25, 1)],
            'palm-3': [(0, 0), (17, 0), (25, 1.08), (30, 1)]}
    for bone, keys in KEYS.items():
        pb = rig.pose.bones[bone]
        for frame, s in keys: pb.scale = (s, s, s); pb.keyframe_insert('scale', frame=frame)
        pb.scale = (1, 1, 1)
    rig.animation_data.action.name = 'oasis-reveal'
    scene.render.fps = 24; scene.frame_start, scene.frame_end = 0, 30; scene.frame_set(30)
    info['clip_keys'] = {b: v for b, v in KEYS.items()}
    info['wrong_stops'] = qa['wrong_stops'] = wrong_stop_clearance(delivered, rig)
    (OUT/f'{ASSET}{TIER}-qa.json').write_text(json.dumps(qa, indent=2, default=str)+'\n')
    scene.frame_set(30)
bpy.data.libraries.write(str(BUILD/f'{ASSET}{TIER}-delivery.blend'), {scene}, fake_user=True, compress=True)
bpy.ops.object.select_all(action='SELECT')
raw = BUILD/f'{ASSET}{TIER}-raw.glb'
bpy.ops.export_scene.gltf(filepath=str(raw), export_format='GLB', use_selection=True, use_active_scene=True, export_yup=True,
                          export_animations=SKIN, export_cameras=False, export_lights=False, export_extras=True, export_image_format='AUTO')
report = {'asset': ASSET, 'lod': 'low' if LOW else 'full', 'atlas': SIZE, 'nodes': {o.name: tris(o) for o in delivered},
          'triangles': sum(tris(o) for o in delivered), 'part_triangles': part_tris, 'hidden_faces_removed': hidden_removed,
          'qa_errors': qa['errors'], 'qa_warnings': qa['warnings'], **info}
(OUT/f'{ASSET}{TIER}-author.json').write_text(json.dumps(report, indent=2, default=list)+'\n')
print('BLENDJSON'+json.dumps(report, default=list))
