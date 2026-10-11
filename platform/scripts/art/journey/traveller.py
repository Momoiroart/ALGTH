"""Small login derivative of the existing original explorer; no generation/API calls."""
import argparse, hashlib, json, subprocess
from pathlib import Path
from runtime import read_glb, write_glb

ap = argparse.ArgumentParser()
ap.add_argument('--source', type=Path, required=True, help='overnight derived/player-animated-atlas.glb')
ap.add_argument('--gltfpack', type=Path, required=True)
ap.add_argument('--out', type=Path, required=True)
ap.add_argument('--scratch', type=Path, required=True, help='ignored offline inspection directory')
o = ap.parse_args()
doc, binary = read_glb(o.source)
doc['animations'] = [a for a in doc['animations'] if a['name'] in ('idle', 'wave')]
assert {a['name'] for a in doc['animations']} == {'idle', 'wave'}
flags = ['-cc', '-tc', '-tl', '384', '-tq', '10', '-si', '0.94', '-af', '30', '-kn']
o.out.mkdir(parents=True, exist_ok=True)
target = o.out / 'traveller.glb'
o.scratch.mkdir(parents=True, exist_ok=True)
source = o.scratch / 'traveller-source.glb'
write_glb(source, doc, binary)
subprocess.run([str(o.gltfpack), '-i', str(source), '-o', str(target), *flags], check=True)
packed, _ = read_glb(target)
sha = lambda path: hashlib.sha256(path.read_bytes()).hexdigest()
report = {'source': o.source.name, 'sourceSha256': sha(o.source), 'tool': 'gltfpack 0.25',
          'toolSha256': sha(o.gltfpack), 'flags': flags, 'file': target.name, 'bytes': target.stat().st_size,
          'sha256': sha(target), 'clips': [a['name'] for a in packed['animations']],
          'triangles': sum(packed['accessors'][p['indices']]['count'] // 3 for m in packed['meshes'] for p in m['primitives'])}
(o.out / 'manifest.json').write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
print(json.dumps(report))
