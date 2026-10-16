"""Pack and verify the separate authored lesson environment; never creates scenery."""
import argparse
import hashlib
import io
import json
import subprocess
import sys
from pathlib import Path

from PIL import Image

platform = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'journey'))
from runtime import append_view, read_glb, write_glb

parser = argparse.ArgumentParser()
parser.add_argument('--gltfpack', type=Path, required=True)
args = parser.parse_args()
folder = platform / 'art/island-world-r12'
source = folder / 'posn-garden-raw.glb'
target = folder / 'posn-garden-packed.glb'
inspect = folder / 'posn-garden-packed-inspect.glb'
flags = ['-cc', '-tw', '-tl', '1024', '-tq', '8', '-si', '0.44',
         '-se', '0.006', '-sp', '-vn', '10', '-kn']
subprocess.run([str(args.gltfpack), '-i', str(source), '-o', str(target),
                *flags, '-r', str(folder / 'posn-garden-pack-report.json')], check=True)
subprocess.run(['node', str(platform / 'scripts/art/journey/unpack.mjs'),
                str(target), str(inspect)], check=True)
doc, binary = read_glb(inspect)
names = [node.get('name') for node in doc['nodes']]
required = ['garden-environment', 'garden-ground', 'garden-rich'] + [f'garden-lantern-{i:02}' for i in range(8)]
assert all(names.count(name) == 1 for name in required), 'Missing/duplicate adapter node'

def triangles(index):
    node = doc['nodes'][index]
    count = sum(doc['accessors'][p['indices']]['count'] // 3
                for p in doc['meshes'][node['mesh']]['primitives']) if 'mesh' in node else 0
    return count + sum(triangles(child) for child in node.get('children', []))

total = triangles(names.index('garden-environment'))
rich = triangles(names.index('garden-rich'))
assert total < 35_000 and total - rich < 18_000
textures = []
for item in doc.get('images', []):
    view = doc['bufferViews'][item['bufferView']]
    start = view.get('byteOffset', 0)
    with Image.open(io.BytesIO(binary[start:start + view['byteLength']])) as image:
        textures.append({'width': image.width, 'height': image.height})
        if item.get('mimeType') == 'image/webp':
            stream = io.BytesIO(); image.save(stream, format='PNG')
            item['bufferView'] = append_view(doc, binary, stream.getvalue())
            item['mimeType'] = 'image/png'
write_glb(inspect, doc, binary)
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
manifest = {
    'status': 'authored environment candidate; no runtime integration or lesson completion claimed',
    'file': target.name, 'sha256': sha(target), 'bytes': target.stat().st_size,
    'source': source.name, 'sourceSha256': sha(source), 'flags': flags,
    'gltfpackSha256': sha(args.gltfpack), 'requiredNodes': required,
    'mediumEnvironmentTriangles': total, 'lowEnvironmentTriangles': total - rich,
    'optionalDecorationTriangles': rich, 'textures': textures,
    'textureRgbaMipBytes': sum(x['width'] * x['height'] * 4 * 4 // 3 for x in textures),
    'coordinateContract': 'Y-up meters; no normalization/rescaling; activity field untouched; ground and all eight glow nodes stay in Low',
    'inspectionSha256': sha(inspect),
    'limits': 'No learner plots, seed/sprout answers, actors or camera logic baked in. Offline cost excludes dynamic lesson geometry; runtime full-state budgets still required.',
}
(folder / 'posn-garden-manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')
print(json.dumps(manifest, indent=2))
