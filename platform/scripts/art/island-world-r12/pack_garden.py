"""Pack the authored Blender export; no scene or mesh generation occurs here.

The editable source is platform/art/island-world-r12/garden-authored-refined.blend.
The delivery scene is intentionally exported alone, excluding preserved source objects.
"""
import argparse
import hashlib
import io
import json
import subprocess
import sys
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'journey'))
from runtime import append_view, read_glb, write_glb

parser = argparse.ArgumentParser()
parser.add_argument('--gltfpack', type=Path, required=True)
args = parser.parse_args()
platform = Path(__file__).resolve().parents[3]
folder = platform / 'art/island-world-r12'
source = folder / 'garden-authored-raw.glb'
target = folder / 'garden-packed.glb'
flags = ['-cc', '-tw', '-tl', '1024', '-tq', '8', '-si', '0.52',
         '-se', '0.006', '-sp', '-vn', '10', '-kn']
subprocess.run([str(args.gltfpack), '-i', str(source), '-o', str(target),
                *flags, '-r', str(folder / 'garden-pack-report.json')], check=True)
subprocess.run(['node', str(platform / 'scripts/art/journey/unpack.mjs'),
                str(target), str(folder / 'garden-packed-inspect.glb')], check=True)

# Blender's glTF loader cannot read EXT_texture_webp. Decode this inspection
# copy losslessly to PNG; the shipped WebP pixels and packed geometry stay exact.
inspect = folder / 'garden-packed-inspect.glb'
doc, binary = read_glb(inspect)
soil = next(m for m in doc['materials'] if m.get('name') == 'Authored warm soil')
texture = soil['pbrMetallicRoughness']['baseColorTexture']
uv_scale = texture.get('extensions', {}).get('KHR_texture_transform', {}).get('scale', [1, 1])
assert all(abs(value) > 0 for value in uv_scale), 'Soil texture collapsed to a constant UV; bind SoilUV explicitly before joining'
textures = []
for item in doc.get('images', []):
    view = doc['bufferViews'][item['bufferView']]
    start = view.get('byteOffset', 0)
    with Image.open(io.BytesIO(binary[start:start + view['byteLength']])) as image:
        textures.append({'width': image.width, 'height': image.height})
        if item.get('mimeType') == 'image/webp':
            stream = io.BytesIO()
            image.save(stream, format='PNG')
            item['bufferView'] = append_view(doc, binary, stream.getvalue())
            item['mimeType'] = 'image/png'
write_glb(inspect, doc, binary)

digest = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
report = json.loads((folder / 'garden-pack-report.json').read_text())
assert report['scene']['meshCount'] == 1, 'Preserved artist objects leaked into delivery'
assert report['render']['drawCount'] <= 21
assert report['render']['triangleCount'] < 27_000
assert target.stat().st_size < 600_000
manifest = {
    'status': 'pilot; not integrated or accepted as the full world rework',
    'file': target.name, 'sha256': digest(target), 'bytes': target.stat().st_size,
    'source': source.name, 'sourceSha256': digest(source), 'flags': flags,
    'gltfpackSha256': digest(args.gltfpack),
    'triangles': report['render']['triangleCount'],
    'primitives': report['render']['drawCount'], 'textures': textures,
    'rgbaMipBytesConservative': sum(x['width'] * x['height'] * 4 * 4 // 3 for x in textures),
    'inspectionFile': inspect.name, 'inspectionSha256': digest(inspect),
    'note': 'Inspection contains decoded exact delivery geometry and WebP pixels; no artist rerender substitution.'
}
(folder / 'garden-manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')
print(json.dumps(manifest, indent=2))
