"""Small login derivative of the existing original explorer; no generation/API calls."""
import argparse, hashlib, json, subprocess, sys, shutil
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
# The small islands in this painted atlas bleed into one another at 384px.
# WebP 1024/q8 retains their boundaries; measured global payload/GPU caps remain.
# Geometry/rig/animation flags are unchanged; see traveller-surface-r12.mjs.
flags = ['-cc', '-tw', '-tl', '1024', '-tq', '8', '-si', '0.94', '-af', '30', '-kn']
o.out.mkdir(parents=True, exist_ok=True)
target = o.out / 'traveller.glb'
o.scratch.mkdir(parents=True, exist_ok=True)
source = o.scratch / 'traveller-source.glb'
write_glb(source, doc, binary)
subprocess.run([str(o.gltfpack), '-i', str(source), '-o', str(target), *flags], check=True)
packed, packed_binary = read_glb(target)
assert target.stat().st_size < 350 * 1024
image_view = packed['bufferViews'][packed['images'][0]['bufferView']]
image_end = (image_view.get('byteOffset', 0) + image_view['byteLength'] + 3) // 4 * 4
assert image_view.get('byteOffset', 0) == 0  # gltfpack puts the atlas first
sha = lambda path: hashlib.sha256(path.read_bytes()).hexdigest()
report = {'source': o.source.name, 'sourceSha256': sha(o.source), 'tool': 'gltfpack 0.25',
          'toolSha256': sha(o.gltfpack), 'flags': flags, 'file': target.name, 'bytes': target.stat().st_size,
          'sha256': sha(target), 'texture': {'mimeType': 'image/webp', 'width': 1024, 'height': 1024},
          'geometryAnimationSha256': hashlib.sha256(packed_binary[image_end:]).hexdigest(),
          'clips': [a['name'] for a in packed['animations']],
          'triangles': sum(packed['accessors'][p['indices']]['count'] // 3 for m in packed['meshes'] for p in m['primitives'])}
# Keep original compressed geometry/skin/clip payload; append only approved seam normals.
baseline = o.scratch / 'traveller-before-seams.glb'
decoded = o.scratch / 'traveller-before-seams-decoded.glb'
repaired = o.scratch / 'traveller-seams.glb'
filtered = o.scratch / 'traveller-filtered.glb'
shutil.copyfile(target, baseline)
here = Path(__file__).resolve().parent
subprocess.run(['node', str(here / 'unpack.mjs'), str(baseline), str(decoded)], check=True)
subprocess.run([sys.executable, str(here / 'traveller_normals_candidate.py'), '--source', str(baseline), '--decoded', str(decoded), '--out', str(repaired)], check=True)
report['normalRepair'] = json.loads(repaired.with_suffix('.json').read_text())
subprocess.run([sys.executable, str(here / 'traveller_sampler.py'), '--source', str(repaired), '--out', str(filtered)], check=True)
report['samplerRepair'] = json.loads(filtered.with_suffix('.json').read_text())
shutil.copyfile(filtered, target)
report.update(bytes=target.stat().st_size, sha256=sha(target))
assert report['bytes'] < 350 * 1024
(o.out / 'manifest.json').write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
print(json.dumps(report))
