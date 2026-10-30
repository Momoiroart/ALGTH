"""Pack the desert-oasis raw GLBs, decode them again and check the decoded files. System Python.

  python -I pack_desert.py --gltfpack <exe> --unpack <scripts/art/journey/unpack.mjs> [--build <dir>]

-noq keeps float positions, so the map stays exactly at y=0 and the stake exactly at
the origin after packing. Writes delivery-manifest.json and provenance.json.
"""
import argparse, hashlib, json, os, struct, subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent; ART = HERE.parents[2]/'art'; OUT = ART/'desert-oasis'
FLAGS = ['-cc', '-kn', '-ke', '-tw', '-noq']
JOBS = [('desert', ''), ('desert', '-low'), ('oasis', ''), ('oasis', '-low'), ('trail', '')]
NODES = {'desert': {'desert-terrain', 'map-origin', 'camp', 'actor-nana'},
         'oasis': {'oasis-water', 'oasis-grass', 'palm-1', 'palm-2', 'palm-3', 'oasis-stake'},
         'trail': {'trail-footprints', 'trail-dust'}}
ACTORS = {'nana-low': 7853, 'pong-low': 5053}
FORMATS = {5126: ('f', 4), 5123: ('H', 2), 5121: ('B', 1), 5125: ('I', 4)}
WIDTHS = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}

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
    out = {}
    if asset == 'desert':
        pts = positions('desert-terrain'); inside = [p for p in pts if abs(p[0]) <= 4.8 and abs(p[2]) <= 3.6]
        assert inside and all(p[1] == 0 for p in inside), 'map not exactly flat at y=0'
        assert not [p for p in pts if abs(p[0]) < 5.0 and abs(p[2]) < 3.8 and p[1] > 0], 'something stands inside the map'
        for socket, want in (('map-origin', [0, 0, 0]), ('camp', [-4, 0, 0])):
            got = names[socket].get('translation', [0, 0, 0]); assert max(abs(a-b) for a, b in zip(got, want)) < 1e-6, (socket, got)
        out = {'map_vertices_at_y0': len(inside), 'camp': names['camp'].get('translation'), 'actor-nana': names['actor-nana'].get('translation')}
    if asset == 'oasis':
        water = positions('oasis-water'); r = max((p[0]**2+p[2]**2)**.5 for p in water); top = max(p[1] for p in water)
        assert r < .2 and top < .02, (r, top)
        stake = positions('oasis-stake'); assert 'translation' not in names['oasis-stake'] or names['oasis-stake']['translation'] == [0, 0, 0]
        foot = [p for p in stake if p[1] < .1]; cx = sum(p[0] for p in foot)/len(foot); cz = sum(p[2] for p in foot)/len(foot)
        assert abs(cx) < 1e-6 and abs(cz) < 1e-6, (cx, cz)
        palms = {k: names[k].get('translation') for k in ('palm-1', 'palm-2', 'palm-3')}
        assert all(t[2] < 0 for t in palms.values()), 'palms must be on the far side (-Z glTF)'
        out = {'pond_radius': round(r, 4), 'pond_height': round(top, 4), 'stake_height': round(max(p[1] for p in stake), 4), 'palms': palms}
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
    low = {r['file']: r for r in reports}
    env = [low['desert-low.glb'], low['oasis-low.glb'], low['trail.glb']]
    budget = {'environment_triangles': sum(r['triangles'] for r in env), 'actors_triangles': 2*sum(ACTORS.values()),
              'actors': {k+' x2': v for k, v in ACTORS.items()}}
    budget['total_triangles'] = budget['environment_triangles']+budget['actors_triangles']
    budget['environment_draws'] = sum(r['draws'] for r in env); budget['limit'] = '<= ~41000 of 60000 triangles'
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
            sources = [{'name': 'Desert map, authored dunes, far ring and ranger tent', **authored,
                        'made_with': ['author_desert.py', 'desert_geo.py']},
                       {'name': 'Camp supply crates and field radio', **authored,
                        'made_with': ['reused from waterhole-cc0/waterhole-authored.blend (project original)'],
                        'modified': 'scaled 0.55, re-placed; Low keeps cores and face planks'}]
            for name in sorted({b['asset'] for b in author['boulders']}):
                entry = dict(boulders[name]); entry['used_as'] = [f'{len([b for b in author["boulders"] if b["asset"] == name])} placements in desert-terrain']
                entry['modified'] = 'geometry from the waterhole-cc0 reduction (welded, decimated, palette painted), rescaled and re-placed'
                sources.append(entry)
        else:
            sources = [{'name': {'oasis': 'Oasis goal: pond, target stake, palms and grass', 'trail': 'Trail footprint pair and dust puff'}[asset],
                        **authored, 'made_with': ['author_desert.py', 'desert_geo.py']}]
        assets.append({'file': r['file'], 'sha256': r['sha256'], 'packed_from': f'{r["file"][:-4]}-raw.glb (gltfpack {" ".join(FLAGS)})',
                       'sources': sources})
    doc = {'policy': 'CC0 or project-original only. No CC BY, Sketchfab, paid or generated (Meshy) sources in this milestone.', 'assets': assets}
    (OUT/'provenance.json').write_text(json.dumps(doc, indent=2)+'\n')

if __name__ == '__main__': main()
