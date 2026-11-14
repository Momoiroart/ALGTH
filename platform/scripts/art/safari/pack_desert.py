"""Pack the desert-oasis raw GLBs, decode them again and check the decoded files. System Python.

  python -I pack_desert.py --gltfpack <exe> --unpack <scripts/art/journey/unpack.mjs> [--build <dir>]

-noq keeps float positions, so the map stays exactly at y=0 and the stake exactly at
the origin after packing. Writes delivery-manifest.json and provenance.json.
"""
import argparse, hashlib, importlib.util, json, math, os, struct, subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent; ART = HERE.parents[2]/'art'; OUT = ART/'desert-oasis'
_spec = importlib.util.spec_from_file_location('desert_geo', HERE/'desert_geo.py'); g = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(g)
FLAGS = ['-cc', '-kn', '-ke', '-tw', '-noq']
JOBS = [('desert', ''), ('desert', '-low'), ('oasis', ''), ('oasis', '-low'), ('trail', '')]
JOINTS = ['oasis-water', 'oasis-stake', 'oasis-grass', 'palm-1', 'palm-2', 'palm-3']
NODES = {'desert': {'desert-terrain', 'desert-outline', 'map-origin', 'camp', 'actor-nana'},
         'oasis': {'oasis', 'oasis-outline', 'oasis-rig', *JOINTS},
         'trail': {'trail-footprints', 'trail-dust'}}
# Shipped Low actors (safari-delivery pong-low/nana-low), counted twice as before: the mesh and a possible outline pass
# (cast3d.ts draws none on Low, so the real Low figure is one copy lower).
ACTORS = {'nana-low': 7853, 'pong-low': 5053}
FORMATS = {5126: ('f', 4), 5123: ('H', 2), 5121: ('B', 1), 5125: ('I', 4)}
WIDTHS = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}

def seated(x, z):
    """Where the authored props may sit a little into the opaque ground (all outside the map): boulders, tent, crates."""
    places = [(bx, -by, 1.5*h+.05) for _, (bx, by), h, _ in g.BOULDERS]+[(g.TENT_AT[0], -g.TENT_AT[1], 1.25)]
    places += [(px, -py, .4) for _, (px, py), _, _ in g.PROPS]
    return any(math.hypot(x-cx, z-cz) < r for cx, cz, r in places)

def sha(path): return hashlib.sha256(path.read_bytes()).hexdigest()

def read(path):
    raw = path.read_bytes(); size = struct.unpack_from('<I', raw, 12)[0]
    return json.loads(raw[20:20+size]), raw[28+size:]

def inspect(path):
    doc, _ = read(path); prims = [p for m in doc['meshes'] for p in m['primitives']]
    tris = sum(doc['accessors'][p['indices']]['count']//3 for p in prims)
    return {'file': path.name, 'bytes': path.stat().st_size, 'sha256': sha(path), 'triangles': tris, 'draws': len(prims),
            'materials': len(doc.get('materials', [])), 'images': [i.get('mimeType') for i in doc.get('images', [])],
            'nodes': sorted(n['name'] for n in doc['nodes']), 'extensions': doc.get('extensionsUsed', [])}

def accessor(doc, binary, index):
    acc = doc['accessors'][index]; view = doc['bufferViews'][acc['bufferView']]; fmt, width = FORMATS[acc['componentType']]
    cols = WIDTHS[acc['type']]; stride = view.get('byteStride', width*cols); offset = view.get('byteOffset', 0)+acc.get('byteOffset', 0)
    return [struct.unpack_from('<'+fmt*cols, binary, offset+i*stride) for i in range(acc['count'])]

def verify(asset, path):
    """Checks on the Meshopt-decoded file: names, one material, map flatness, stake/oasis contract."""
    doc, binary = read(path); names = {n['name']: n for n in doc['nodes']}
    assert NODES[asset] <= set(names), (asset, NODES[asset]-set(names))
    assert len(doc['materials']) == 1 and len(doc['images']) == 1, asset
    def positions(node):
        mesh = doc['meshes'][names[node]['mesh']]; t = names[node].get('translation', [0, 0, 0])
        return [tuple(a+b for a, b in zip(p, t)) for prim in mesh['primitives'] for p in accessor(doc, binary, prim['attributes']['POSITION'])]
    assert not doc['materials'][0].get('doubleSided'), 'single-sided material (the outline shells need back-face culling)'
    out = {}
    if asset == 'desert':
        pts = positions('desert-terrain'); inside = [p for p in pts if abs(p[0]) <= 4.8 and abs(p[2]) <= 3.6]
        assert inside and all(p[1] == 0 for p in inside), 'map not exactly flat at y=0'
        shell = positions('desert-outline')
        assert not [p for p in pts+shell if abs(p[0]) < 5.0 and abs(p[2]) < 3.8 and p[1] > 0], 'something stands inside the map'
        below = [p for p in pts if p[1] < -1e-6]; stray = [p for p in below if not seated(p[0], p[2])]
        assert not stray, ('below the ground outside the boulder/tent/crate seats', stray[:5])
        for socket, want in (('map-origin', [0, 0, 0]), ('camp', [-4, 0, 0])):
            got = names[socket].get('translation', [0, 0, 0]); assert max(abs(a-b) for a, b in zip(got, want)) < 1e-6, (socket, got)
        out = {'map_vertices_at_y0': len(inside), 'below_ground_vertices': len(below), 'below_ground_outside_seats': 0,
               'lowest_y_seated': round(min(p[1] for p in pts), 4), 'outline_vertices': len(shell),
               'camp': names['camp'].get('translation'), 'actor-nana': names['actor-nana'].get('translation')}
    if asset == 'oasis':
        out = verify_oasis(doc, binary, names)
    return out

def verify_oasis(doc, binary, names):
    """The skinned oasis: joints at rest (no rotation, scale 1), every vertex on one joint, Relief's envelope by joint."""
    index = {n['name']: i for i, n in enumerate(doc['nodes'])}
    skin = doc['skins'][names['oasis']['skin']]; assert names['oasis-outline']['skin'] == names['oasis']['skin'], 'shell shares the skin'
    joints = [doc['nodes'][j]['name'] for j in skin['joints']]; assert sorted(joints) == sorted(JOINTS), joints
    parent = {c: i for i, n in enumerate(doc['nodes']) for c in n.get('children', [])}
    def world(i):
        t = [0., 0., 0.]
        while i is not None:
            n = doc['nodes'][i]
            assert n.get('rotation', [0, 0, 0, 1]) == [0, 0, 0, 1] or max(abs(a-b) for a, b in zip(n['rotation'], [0, 0, 0, 1])) < 1e-6, n['name']
            assert max(abs(s-1) for s in n.get('scale', [1, 1, 1])) < 1e-6, ('joint rest scale must be 1', n['name'])
            t = [a+b for a, b in zip(t, n.get('translation', [0, 0, 0]))]; i = parent.get(i)
        return t
    pivots = {name: [round(x, 4) for x in world(index[name])] for name in JOINTS}
    for name in ('oasis-water', 'oasis-stake', 'oasis-grass'): assert max(map(abs, pivots[name])) < 1e-6, (name, pivots[name])
    assert all(pivots[p][2] < 0 for p in ('palm-1', 'palm-2', 'palm-3')), 'palms must be on the far side (-Z glTF)'
    radius = {'water': 0., 'grass': 0., 'trunk_base': 0., 'ground_any': 0.}; stake, counts = [], {}
    for node in ('oasis', 'oasis-outline'):
        mesh = doc['meshes'][names[node]['mesh']]
        for prim in mesh['primitives']:
            pos = accessor(doc, binary, prim['attributes']['POSITION']); jnt = accessor(doc, binary, prim['attributes']['JOINTS_0'])
            wts = accessor(doc, binary, prim['attributes']['WEIGHTS_0'])
            for p, j, w in zip(pos, jnt, wts):
                k = max(range(4), key=lambda i: w[i]); assert sum(1 for x in w if x > 1e-3) == 1, ('one joint per vertex', w)
                bone = joints[j[k]]; counts[bone] = counts.get(bone, 0)+1; r = math.hypot(p[0], p[2])
                if bone == 'oasis-water': radius['water'] = max(radius['water'], r)
                if bone == 'oasis-grass': radius['grass'] = max(radius['grass'], r)
                if bone.startswith('palm') and p[1] < .03: radius['trunk_base'] = max(radius['trunk_base'], r)
                if p[1] < .05: radius['ground_any'] = max(radius['ground_any'], r)
                if bone == 'oasis-stake' and node == 'oasis': stake.append(p)
    limit = {**g.ENVELOPE, 'ground_any': .18}
    assert all(radius[k] <= limit[k]+1e-5 for k in radius), (radius, limit)
    foot = [p for p in stake if p[1] < .1]; cx = sum(p[0] for p in foot)/len(foot); cz = sum(p[2] for p in foot)/len(foot)
    assert abs(cx) < 1e-6 and abs(cz) < 1e-6, (cx, cz)
    tip = max(p[0] for p in stake if p[1] > .26); assert tip > .15, 'pennant must point along +X'
    clips = {a['name']: sorted({doc['nodes'][c['target']['node']]['name'] for c in a['channels'] if c['target']['path'] == 'scale'}) for a in doc.get('animations', [])}
    assert 'oasis-reveal' in clips, clips
    return {'joints': pivots, 'vertices_per_joint': counts, 'envelope_m': {k: round(v, 4) for k, v in radius.items()}, 'envelope_limit_m': limit,
            'stake_foot_centre': [round(cx, 7), round(cz, 7)], 'stake_height': round(max(p[1] for p in stake), 4), 'pennant_tip_x': round(tip, 4),
            'clips': clips, 'wrong_stops': wrong_stops(doc, binary, names, joints, pivots)}

def clearance(points):
    """glTF points: palm vertices above y 0.04 vs the wrong stops (+/-0.40, 0, 0), distance in the x-z plane."""
    up = [p for p in points if p[1] > g.CLEAR['above_z']]
    if not up: return {'palm_vertices_checked': 0, 'pass': True}
    dist = [min(math.hypot(p[0]-sx, p[2]+sy) for sx, sy in g.WRONG_STOPS) for p in up]
    out = {'palm_vertices_checked': len(up), 'min_distance_m': round(min(dist), 4), 'max_abs_x_m': round(max(abs(p[0]) for p in up), 4),
           'within_0.25_m': sum(1 for d in dist if d < g.CLEAR['min_distance']), 'within_0.15_m': sum(1 for d in dist if d < .15)}
    out['pass'] = out['within_0.25_m'] == 0 and out['max_abs_x_m'] <= g.CLEAR['max_abs_x']
    return out

def wrong_stops(doc, binary, names, joints, pivots):
    """Decoded palm vertices (mesh and shell) at rest and at every sampled time of oasis-reveal, scaled about each joint."""
    palm = []
    for node in ('oasis', 'oasis-outline'):
        for prim in doc['meshes'][names[node]['mesh']]['primitives']:
            pos = accessor(doc, binary, prim['attributes']['POSITION']); jnt = accessor(doc, binary, prim['attributes']['JOINTS_0'])
            wts = accessor(doc, binary, prim['attributes']['WEIGHTS_0'])
            for p, j, w in zip(pos, jnt, wts):
                bone = joints[j[max(range(4), key=lambda i: w[i])]]
                if bone.startswith('palm'): palm.append((bone, p))
    clip = next(a for a in doc['animations'] if a['name'] == 'oasis-reveal'); tracks = {}
    for c in clip['channels']:
        s = clip['samplers'][c['sampler']]; times = [t[0] for t in accessor(doc, binary, s['input'])]; vals = accessor(doc, binary, s['output'])
        if s.get('interpolation') == 'CUBICSPLINE': vals = vals[1::3]
        tracks[(doc['nodes'][c['target']['node']]['name'], c['target']['path'])] = list(zip(times, vals))
    for (bone, path), keys in tracks.items():
        if path == 'rotation': assert all(max(abs(a-b) for a, b in zip(v, [0, 0, 0, 1])) < 1e-5 for _, v in keys), bone
    def sample(bone, path, t, rest):
        keys = tracks.get((bone, path))
        if not keys: return rest
        if t <= keys[0][0]: return keys[0][1]
        for (t0, v0), (t1, v1) in zip(keys, keys[1:]):
            if t <= t1: u = (t-t0)/(t1-t0) if t1 > t0 else 0; return [a+(b-a)*u for a, b in zip(v0, v1)]
        return keys[-1][1]
    def posed(t):
        out = []
        for bone, p in palm:
            c = pivots[bone]; s = sample(bone, 'scale', t, [1, 1, 1]); at = sample(bone, 'translation', t, c)
            out.append(tuple(at[k]+s[k]*(p[k]-c[k]) for k in range(3)))
        return out
    times = sorted({t for keys in tracks.values() for t, _ in keys}); frames = {round(t*24, 2): clearance(posed(t)) for t in times}
    live = [f for f in frames if frames[f]['palm_vertices_checked']]
    nearest = min(live, key=lambda f: frames[f]['min_distance_m']); widest = max(live, key=lambda f: frames[f]['max_abs_x_m'])
    out = {'rest': clearance([p for _, p in palm]), 'reveal_last_sample': {'frame_at_24fps': max(frames), **frames[max(frames)]},
           'reveal_all_samples': {'samples': len(times), 'nearest_frame': nearest, 'min_distance_m': frames[nearest]['min_distance_m'],
                                  'widest_frame': widest, 'max_abs_x_m': frames[widest]['max_abs_x_m'], 'pass': all(frames[f]['pass'] for f in live)}}
    out['pass'] = out['rest']['pass'] and frames[max(frames)]['pass'] and out['reveal_all_samples']['pass']
    assert out['pass'], out
    return out

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--gltfpack', type=Path, required=True); parser.add_argument('--unpack', type=Path, required=True)
    parser.add_argument('--build', type=Path, default=Path(os.environ.get('TEMP', '.'))/'gptscale'/'desert-build')
    args = parser.parse_args(); reports = []
    for asset, tier in JOBS:
        raw = args.build/f'{asset}{tier}-raw.glb'; packed = OUT/f'{asset}{tier}.glb'
        subprocess.run([str(args.gltfpack), '-i', str(raw), '-o', str(packed), *FLAGS], check=True)
        report = inspect(packed); report['raw_sha256'] = sha(raw)
        decoded = args.build/f'{asset}{tier}-inspect.glb'
        subprocess.run(['node', str(args.unpack), str(packed), str(decoded)], check=True, cwd=str(args.unpack.parents[3]))
        report['decoded'] = verify(asset, decoded); report['decoded_sha256'] = sha(decoded); reports.append(report)
        if asset == 'oasis':  # the same wrong-stop check, now on the decoded GLB, next to the authoring one
            qa_path = OUT/f'{asset}{tier}-qa.json'; qa = json.loads(qa_path.read_text())
            qa['wrong_stops_decoded'] = {'file': packed.name, 'sha256': report['sha256'], **report['decoded']['wrong_stops']}
            qa_path.write_text(json.dumps(qa, indent=2)+'\n')
    low = {r['file']: r for r in reports}
    env = [low['desert-low.glb'], low['oasis-low.glb'], low['trail.glb']]
    budget = {'environment_triangles': sum(r['triangles'] for r in env), 'actors_triangles': 2*sum(ACTORS.values()),
              'actors': {k+' x2': v for k, v in ACTORS.items()}}
    budget['total_triangles'] = budget['environment_triangles']+budget['actors_triangles']
    budget['environment_draws'] = sum(r['draws'] for r in env); budget['actor_draws_low'] = 2
    budget['stage_draws_low'] = budget['environment_draws']+budget['actor_draws_low']; budget['draw_target'] = '<= ~12'
    budget['counted'] = 'one trail copy (52 triangles, 2 draws each); outline shells included; decoded files'
    budget['limit'] = '<= ~41000 of 60000 triangles'
    assert budget['stage_draws_low'] <= 12, budget
    assert budget['total_triangles'] <= 41000, budget
    (OUT/'delivery-manifest.json').write_text(json.dumps({'files': reports, 'budget_low': budget}, indent=2)+'\n')
    provenance(reports)
    print(json.dumps({'files': [{k: r[k] for k in ('file', 'triangles', 'draws', 'bytes', 'images')} for r in reports], 'budget': budget}, indent=2))

def provenance(reports):
    source = json.loads((ART/'safari-delivery'/'provenance.json').read_text())
    boulders = {s['name']: s for a in source['assets'] if a['file'] == 'waterhole.glb' for s in a['sources'] if s['name'].startswith('namaqualand')}
    author = json.loads((OUT/'desert-author.json').read_text())
    authored = {'origin': 'Original, this repository', 'license': 'Project-owned original work',
                'author': 'GPT (Algorithmics Thailand art lane), Blender scripts in platform/scripts/art/safari'}
    assets = []
    for r in reports:
        asset = r['file'].split('-')[0].split('.')[0]
        if asset == 'desert':
            sources = [{'name': 'Desert map, authored dunes, far ring, ranger tent and the baked outline shells', **authored,
                        'made_with': ['author_desert.py', 'desert_geo.py']},
                       {'name': 'Camp supply crates and field radio', **authored,
                        'made_with': ['reused from waterhole-cc0/waterhole-authored.blend (project original)'],
                        'modified': 'scaled 0.55, re-placed; Low keeps cores and face planks'}]
            for name in sorted({b['asset'] for b in author['boulders']}):
                entry = dict(boulders[name]); entry['used_as'] = [f'{len([b for b in author["boulders"] if b["asset"] == name])} placements in desert-terrain']
                entry['modified'] = 'geometry from the waterhole-cc0 reduction (welded, decimated, palette painted), rescaled and re-placed'
                sources.append(entry)
        else:
            sources = [{'name': {'oasis': 'Oasis goal: pond, target stake, palms, grass, outline shell, oasis-rig joints and oasis-reveal clip',
                                 'trail': 'Trail footprint pair and dust puff'}[asset],
                        **authored, 'made_with': ['author_desert.py', 'desert_geo.py']}]
        assets.append({'file': r['file'], 'sha256': r['sha256'], 'packed_from': f'{r["file"][:-4]}-raw.glb (gltfpack {" ".join(FLAGS)})',
                       'sources': sources})
    doc = {'policy': 'CC0 or project-original only. No CC BY, Sketchfab, paid or generated (Meshy) sources in this milestone.', 'assets': assets}
    (OUT/'provenance.json').write_text(json.dumps(doc, indent=2)+'\n')

if __name__ == '__main__': main()
