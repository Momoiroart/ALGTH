"""Make runtime derivatives, never overwrite the Owner-approved art milestones.

Python/Pillow + official gltfpack 0.25. No downloads or paid calls in this script.
Solid material colours become a padded swatch atlas; existing painted atlases
and every animation/skin remain intact. gltfpack merges static scenery, retains
articulated wheels, compresses geometry with meshopt and textures with KTX2.
"""
import argparse, copy, hashlib, io, json, math, struct, subprocess
from pathlib import Path
from PIL import Image

def read_glb(path):
    data = path.read_bytes()
    length = struct.unpack_from('<I', data, 12)[0]
    doc = json.loads(data[20:20 + length])
    start = 20 + length
    binary = bytearray(data[start + 8:])
    return doc, binary

def write_glb(path, doc, binary):
    doc['buffers'] = [{'byteLength': len(binary)}]
    raw = json.dumps(doc, separators=(',', ':')).encode()
    raw += b' ' * (-len(raw) % 4)
    binary += b'\0' * (-len(binary) % 4)
    path.write_bytes(struct.pack('<III', 0x46546c67, 2, 28 + len(raw) + len(binary)) +
                     struct.pack('<II', len(raw), 0x4e4f534a) + raw +
                     struct.pack('<II', len(binary), 0x004e4942) + binary)

def append_view(doc, binary, data, target=None):
    binary += b'\0' * (-len(binary) % 4)
    view = {'buffer': 0, 'byteOffset': len(binary), 'byteLength': len(data)}
    if target: view['target'] = target
    binary.extend(data)
    doc.setdefault('bufferViews', []).append(view)
    return len(doc['bufferViews']) - 1

def remove_static_gate(doc, binary):
    # R2 batches the gold ring with other brass details. Retire just its 160
    # triangles before the runtime adds the marked, turning ring at this pivot.
    node = next(n for n in doc['nodes'] if n.get('name') == 'garden-gold')
    removed = 0
    for primitive in doc['meshes'][node['mesh']]['primitives']:
        positions = doc['accessors'][primitive['attributes']['POSITION']]
        pv = doc['bufferViews'][positions['bufferView']]
        po = pv.get('byteOffset', 0) + positions.get('byteOffset', 0)
        stride = pv.get('byteStride', 12)
        accessor = doc['accessors'][primitive['indices']]
        view = doc['bufferViews'][accessor['bufferView']]
        start = view.get('byteOffset', 0) + accessor.get('byteOffset', 0)
        fmt = {5123: 'H', 5125: 'I'}[accessor['componentType']]
        indices = struct.unpack_from('<'+fmt*accessor['count'], binary, start)
        keep = []
        for offset in range(0, len(indices), 3):
            tri = indices[offset:offset+3]
            vertices = [struct.unpack_from('<fff', binary, po+i*stride) for i in tri]
            gate = all(abs(y) < .081 and abs(math.hypot(x, z)-1.25) < .081 for x, y, z in vertices)
            if gate: removed += 1
            else: keep.extend(tri)
        payload = struct.pack('<'+fmt*len(keep), *keep)
        accessor['bufferView'] = append_view(doc, binary, payload, 34963)
        accessor['byteOffset'] = 0; accessor['count'] = len(keep)
        accessor.pop('min', None); accessor.pop('max', None)
    if removed != 160: raise ValueError(f'Garden gate changed: expected 160 triangles, found {removed}')

def swatch_atlas(doc, binary):
    # Painted young/Tumtum already have one atlas. Repacking them would risk UVs.
    if doc.get('textures'): return
    originals = copy.deepcopy(doc.get('materials', []))
    if not originals: return
    columns = 8
    rows = max(1, math.ceil(len(originals) / columns))
    height = 2 ** math.ceil(math.log2(rows * 8))
    image = Image.new('RGBA', (64, height), (255, 255, 255, 255))
    def srgb(v):
        return round(255 * (12.92*v if v <= .0031308 else 1.055*v**(1/2.4)-.055))
    for index, material in enumerate(originals):
        factor = material.get('pbrMetallicRoughness', {}).get('baseColorFactor', [1, 1, 1, 1])
        colour = (*[srgb(v) for v in factor[:3]], round(factor[3] * 255))
        x, y = (index % columns)*8, (index // columns)*8
        image.paste(colour, (x, y, x+8, y+8))
    stream = io.BytesIO(); image.save(stream, format='PNG')
    view = append_view(doc, binary, stream.getvalue())
    doc['images'] = [{'bufferView': view, 'mimeType': 'image/png', 'name': 'approved-colour-atlas'}]
    doc['samplers'] = [{'magFilter': 9728, 'minFilter': 9728, 'wrapS': 33071, 'wrapT': 33071}]
    doc['textures'] = [{'sampler': 0, 'source': 0}]
    base = {'name': 'approved-atlas', 'pbrMetallicRoughness': {
        'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': .85}}
    glow = copy.deepcopy(base); glow['name'] = 'approved-lantern-atlas'
    glow['emissiveTexture'] = {'index': 0}; glow['emissiveFactor'] = [1, 1, 1]
    doc['materials'] = [base, glow]
    for mesh in doc['meshes']:
        for primitive in mesh['primitives']:
            index = primitive.get('material', 0)
            count = doc['accessors'][primitive['attributes']['POSITION']]['count']
            uv = struct.pack('<ff', ((index % columns)*8+4)/64, ((index // columns)*8+4)/height)
            view = append_view(doc, binary, uv * count, 34962)
            doc['accessors'].append({'bufferView': view, 'componentType': 5126, 'count': count, 'type': 'VEC2'})
            primitive['attributes']['TEXCOORD_0'] = len(doc['accessors']) - 1
            primitive['material'] = int(any(originals[index].get('emissiveFactor', [])))

def build(assets, scratch, tool):
    runtime = assets/'runtime'; runtime.mkdir(exist_ok=True)
    scratch.mkdir(parents=True, exist_ok=True)
    manifest = {'tool': 'gltfpack 0.25', 'toolSha256': hashlib.sha256(tool.read_bytes()).hexdigest(),
                'flags': ['-cc', '-tc', '-tq', '10', '-af', '30'], 'assets': []}
    files = sorted((assets/'environment').glob('*.glb')) + sorted((assets/'characters').glob('*.glb'))
    for source in files:
        doc, binary = read_glb(source)
        if 'EXT_meshopt_compression' in doc.get('extensionsRequired', []):
            unpacked = scratch/(source.stem+'-unpacked.glb')
            subprocess.run(['node', str(Path(__file__).with_name('unpack.mjs')), str(source), str(unpacked)], check=True)
            doc, binary = read_glb(unpacked)
        if source.stem == 'garden': remove_static_gate(doc, binary)
        # gltfpack passes WebP bytes through even with -tc. Decode the existing
        # painted atlas losslessly to PNG so the KTX2 encoder actually sees it.
        for image in doc.get('images', []):
            if image.get('mimeType') == 'image/webp':
                view = doc['bufferViews'][image['bufferView']]
                start = view.get('byteOffset', 0)
                pixels = Image.open(io.BytesIO(binary[start:start+view['byteLength']]))
                stream = io.BytesIO(); pixels.save(stream, format='PNG')
                image['bufferView'] = append_view(doc, binary, stream.getvalue())
                image['mimeType'] = 'image/png'
        swatch_atlas(doc, binary)
        # Static names would prevent batching. Keep wheel pivots, skeletons and
        # animated nodes; character identities are attached by the scene loader.
        if source.parent.name == 'environment':
            for node in doc['nodes']:
                if not node.get('name', '').startswith('wheel'): node.pop('name', None)
            for mesh in doc['meshes']:
                if not mesh.get('name', '').startswith('wheel'): mesh.pop('name', None)
        intermediate = scratch/source.name; write_glb(intermediate, doc, binary)
        target = runtime/source.name
        articulated = source.parent.name == 'characters' or source.stem in ('engine', 'carriage')
        command = [str(tool), '-i', str(intermediate), '-o', str(target), *manifest['flags'], *(['-kn'] if articulated else [])]
        subprocess.run(command, check=True)
        packed, _ = read_glb(target)
        manifest['assets'].append({'source': str(source.relative_to(assets)).replace('\\', '/'),
            'sourceSha256': hashlib.sha256(source.read_bytes()).hexdigest(), 'file': target.name,
            'sha256': hashlib.sha256(target.read_bytes()).hexdigest(), 'bytes': target.stat().st_size,
            'triangles': sum(packed['accessors'][p['indices']]['count']//3 for m in packed['meshes'] for p in m['primitives']),
            'primitives': sum(len(m['primitives']) for m in packed['meshes']),
            'keepNamedNodes': articulated,
            'clips': [a.get('name') for a in packed.get('animations', [])],
            'extensions': packed.get('extensionsRequired', [])})
    master = Path(__file__).resolve().parents[3]/'packages/lantern-art/src/index.tsx'
    manifest['mok'] = {'source': 'packages/lantern-art/src/index.tsx',
        'sourceSha256': hashlib.sha256(master.read_bytes().replace(b'\r\n', b'\n')).hexdigest(),
        'svgSha256': hashlib.sha256((runtime/'mok.svg').read_bytes().replace(b'\r\n', b'\n')).hexdigest(),
        'pngSha256': hashlib.sha256((runtime/'mok.png').read_bytes()).hexdigest(), 'pixels': [512, 512]}
    (runtime/'manifest.json').write_text(json.dumps(manifest, indent=2)+'\n', encoding='utf-8', newline='\n')
    print(json.dumps({'models': len(files), 'bytes': sum(a['bytes'] for a in manifest['assets'])}))

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--assets', type=Path, required=True)
    parser.add_argument('--scratch', type=Path, required=True)
    parser.add_argument('--gltfpack', type=Path, required=True)
    args = parser.parse_args(); build(args.assets, args.scratch, args.gltfpack)
