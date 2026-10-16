"""Reconcile visually qualified compatible UV-seam normals, never vertices or paint.

Decode a shipped copy with journey/unpack.mjs first. The candidate retains the
original compressed payload and appends only float NORMAL attributes. No runtime
asset or source artwork is overwritten. Keep the baseline for reproducible comparisons.
"""
import argparse
from collections import defaultdict
import hashlib
import io
import json
import math
from pathlib import Path
import struct
from PIL import Image

parser = argparse.ArgumentParser()
parser.add_argument('--source', type=Path, required=True)
parser.add_argument('--decoded', type=Path, required=True)
parser.add_argument('--out', type=Path, required=True)
args = parser.parse_args()
assert args.out.resolve() not in [args.source.resolve(), args.decoded.resolve()]

def read(path):
    data = path.read_bytes(); size = struct.unpack_from('<I', data, 12)[0]
    return json.loads(data[20:20 + size]), data[28 + size:]

doc, original = read(args.source)
original_document_sha = hashlib.sha256(json.dumps(doc, separators=(',', ':')).encode()).hexdigest()
original_accessors, original_views = len(doc['accessors']), len(doc['bufferViews'])
decoded, data = read(args.decoded)
binary = bytearray(original)
widths = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
formats = {5120: 'b', 5121: 'B', 5122: 'h', 5123: 'H', 5125: 'I', 5126: 'f'}

def values(index):
    accessor = decoded['accessors'][index]; view = decoded['bufferViews'][accessor['bufferView']]
    count, kind = widths[accessor['type']], accessor['componentType']
    fmt = '<' + formats[kind] * count
    stride = view.get('byteStride', struct.calcsize(fmt)); start = view.get('byteOffset', 0) + accessor.get('byteOffset', 0)
    rows = [struct.unpack_from(fmt, data, start + i * stride) for i in range(accessor['count'])]
    if accessor.get('normalized'):
        maximum = {5120: 127, 5121: 255, 5122: 32767, 5123: 65535}[kind]
        rows = [tuple(max(-1, x / maximum) for x in row) for row in rows]
    return rows

def unit(vector):
    length = math.sqrt(sum(x * x for x in vector))
    return tuple(x / length for x in vector) if length else (0, 1, 0)

records = []
for mi, mesh in enumerate(doc['meshes']):
    for pi, primitive in enumerate(mesh['primitives']):
        attrs = primitive['attributes']; old_normal = attrs['NORMAL']
        positions, normals, uvs = (values(attrs[key]) for key in ['POSITION', 'NORMAL', 'TEXCOORD_0'])
        joints, weights = (values(attrs[key]) for key in ['JOINTS_0', 'WEIGHTS_0'])
        texture = doc['materials'][primitive['material']]['pbrMetallicRoughness']['baseColorTexture']
        info = doc['textures'][texture['index']]
        image_index = info.get('source', info.get('extensions', {}).get('EXT_texture_webp', {}).get('source'))
        view = doc['bufferViews'][doc['images'][image_index]['bufferView']]
        image = Image.open(io.BytesIO(original[view.get('byteOffset', 0):view.get('byteOffset', 0) + view['byteLength']])).convert('RGB')
        transform = texture.get('extensions', {}).get('KHR_texture_transform', {})
        scale, offset = transform.get('scale', [1, 1]), transform.get('offset', [0, 0])
        assert not transform.get('rotation', 0)
        colours = [image.getpixel((max(0, min(image.width - 1, round((uv[0] * scale[0] + offset[0]) * (image.width - 1)))),
                                  max(0, min(image.height - 1, round((uv[1] * scale[1] + offset[1]) * (image.height - 1)))))) for uv in uvs]
        groups = defaultdict(list)
        for i, position in enumerate(positions):
            # Exact position and skin weights prevent bridging separate articulated surfaces.
            groups[(position, joints[i], weights[i])].append(i)
        result = list(normals); changed = 0; protected = 0; eligible = 0
        for indices in groups.values():
            if len(indices) < 2: continue
            ns = [unit(normals[i]) for i in indices]
            # Reject the WHOLE seam group at a hard feature or colour/material boundary.
            angular = min(sum(a * b for a, b in zip(x, y)) for x in ns for y in ns)
            chromatic = max(max(colours[i][c] for i in indices) - min(colours[i][c] for i in indices) for c in range(3))
            if angular < math.cos(math.radians(30)) or chromatic > 12:
                protected += 1; continue
            eligible += 1
            mean = unit(tuple(sum(n[c] for n in ns) for c in range(3)))
            for i, normal in zip(indices, ns):
                if sum((a - b) ** 2 for a, b in zip(mean, normal)) > 1e-8:
                    result[i] = mean; changed += 1
        binary += b'\0' * (-len(binary) % 4)
        payload = b''.join(struct.pack('<fff', *normal) for normal in result)
        doc['bufferViews'].append({'buffer': 0, 'byteOffset': len(binary), 'byteLength': len(payload), 'target': 34962})
        binary += payload
        doc['accessors'].append({'bufferView': len(doc['bufferViews']) - 1, 'componentType': 5126, 'count': len(result), 'type': 'VEC3'})
        attrs['NORMAL'] = len(doc['accessors']) - 1
        records.append({'mesh': mi, 'primitive': pi, 'originalNormalAccessor': old_normal, 'vertices': len(result), 'changedNormals': changed,
                        'compatibleSeamGroups': eligible, 'protectedSeamGroups': protected})
assert binary[:len(original)] == original
doc['buffers'][0]['byteLength'] = len(binary)
raw = json.dumps(doc, separators=(',', ':')).encode(); raw += b' ' * (-len(raw) % 4)
binary += b'\0' * (-len(binary) % 4)
packed = struct.pack('<III', 0x46546c67, 2, 28 + len(raw) + len(binary)) + struct.pack('<II', len(raw), 0x4e4f534a) + raw + struct.pack('<II', len(binary), 0x004e4942) + binary
args.out.parent.mkdir(parents=True, exist_ok=True); args.out.write_bytes(packed)
report = {'source': str(args.source), 'sourceSha256': hashlib.sha256(args.source.read_bytes()).hexdigest(),
          'candidate': str(args.out), 'candidateSha256': hashlib.sha256(packed).hexdigest(), 'bytes': len(packed),
          'originalPayloadByteIdenticalPrefix': True, 'changes': records,
          'originalBinaryBytes': len(original), 'originalBinarySha256': hashlib.sha256(original).hexdigest(),
          'originalDocumentSha256': original_document_sha, 'originalAccessorCount': original_accessors, 'originalViewCount': original_views,
          'protected': 'Positions, UVs, indices, textures, skins and animation data unchanged. Original normals remain across >30degree or >12RGB channel seams. Shading-only repair; separate sampler qualification addresses atlas filter bleed.'}
args.out.with_suffix('.json').write_text(json.dumps(report, indent=2) + '\n')
print(json.dumps(report))
