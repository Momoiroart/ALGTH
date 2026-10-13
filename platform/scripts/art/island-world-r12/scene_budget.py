"""Historical guest garden-stop inventory; does not claim current browser counters."""
import hashlib
import io
import json
import struct
from pathlib import Path

from PIL import Image

platform = Path(__file__).resolve().parents[3]
root = platform / 'apps/web/src/features/auth/journey/assets'
art = platform / 'art/island-world-r12'
files = {
    'garden': art / 'garden-packed.glb',
    'tumtum': root / 'characters-r2/tumtum.glb',
    'traveller': platform / 'art/legacy-inputs/journey/traveller/traveller.glb',
    'boat': root / 'runtime/boat.glb',
    'meadow': platform / 'art/legacy-inputs/journey/props-r3/meadow.glb',
    'train': platform / 'art/legacy-inputs/journey/props-r3/train.glb',
}
rows, unique = {}, {}
for name, path in files.items():
    data = path.read_bytes()
    length = struct.unpack_from('<I', data, 12)[0]
    doc, binary = json.loads(data[20:20 + length]), data[28 + length:]
    textures = []
    for image in doc.get('images', []):
        view = doc['bufferViews'][image['bufferView']]
        start = view.get('byteOffset', 0)
        pixels = binary[start:start + view['byteLength']]
        if image['mimeType'] == 'image/ktx2':
            width, height = struct.unpack_from('<II', pixels, 20)
        else:
            with Image.open(io.BytesIO(pixels)) as decoded:
                width, height = decoded.size
        digest = hashlib.sha256(pixels).hexdigest()
        memory = width * height * 4 * 4 // 3
        unique[digest] = memory
        textures.append({'sha256': digest, 'width': width, 'height': height,
                         'rgbaMipBytes': memory})
    rows[name] = {
        'sha256': hashlib.sha256(data).hexdigest(),
        'triangles': sum(doc['accessors'][p['indices']]['count'] // 3
                         for mesh in doc['meshes'] for p in mesh['primitives']),
        'draws': sum(len(m['primitives']) for m in doc['meshes']),
        'bytes': len(data), 'textures': textures,
    }
low = sum(rows[x]['triangles'] for x in ['garden', 'tumtum', 'traveller', 'boat']) + 5000
medium = low + sum(rows[x]['triangles'] for x in ['tumtum', 'traveller', 'meadow', 'train'])
report = {
    'assets': rows, 'lowWith5000GeometryReserve': low,
    'mediumWithOutlinesAndNeighborIslands': medium,
    'uniqueTextureBytesConservative': sum(unique.values()), 'textureLimit': 24 * 1024 * 1024,
    'source': 'Offline actual delivered GLB inventory; 5000 geometry reserve follows existing scene asset test. Browser renderer cost, skeleton textures and future authored neighbors not yet measured.',
}
assert low < 60_000 and medium < 120_000
assert sum(unique.values()) < 24 * 1024 * 1024
(art / 'garden-scene-budget.json').write_text(json.dumps(report, indent=2) + '\n')
print(json.dumps({k: v for k, v in report.items() if k != 'assets'}, indent=2))
