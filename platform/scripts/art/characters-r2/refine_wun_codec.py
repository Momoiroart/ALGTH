"""Reproduce the approved R12 codec-only Wun derivative; no sculpt, paint or animation edits.

Use --derived <preserved R9 source folder> --work <ignored candidate folder>
--gltfpack <gltfpack0.25 executable>. Portrait/sign-in renders are separate steps.
"""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
import struct
import subprocess
import sys

parser = argparse.ArgumentParser()
parser.add_argument('--derived', type=Path, required=True)
parser.add_argument('--work', type=Path, required=True)
parser.add_argument('--gltfpack', type=Path, required=True)
args = parser.parse_args()
platform = Path(__file__).resolve().parents[3]
assets = platform / 'apps/web/src/features/auth/journey/assets/characters-r2'
mirror = platform / 'courses/posn/src/components/scenes/island-assets'
sha = lambda data: hashlib.sha256(data).hexdigest()
source_sha = 'e7d0152f93500a639f5b2c1e40c948393d780b7f539a18027c5dec293187fb92'
model_sha = '4b2554ee3f9ddaaa94e4669b39a490d9877f9354120bbe3edc6b8b22b5079f20'
geometry_sha = '64d55ec54dfaff2a36bbe2a1f5c395e211011e261c9f131af05989a11e4b5e34'
assert sha((args.derived / 'wun-source.glb').read_bytes()) == source_sha
subprocess.run([sys.executable, str(Path(__file__).with_name('pack.py')), '--derived', str(args.derived),
                '--out', str(args.work), '--gltfpack', str(args.gltfpack), '--only', 'wun',
                '--texture-codec', 'webp', '--texture-quality', '8'], check=True)
data = (args.work / 'wun.glb').read_bytes()
assert sha(data) == model_sha
length = struct.unpack_from('<I', data, 12)[0]
doc, binary = json.loads(data[20:20 + length]), data[28 + length:]
view = doc['bufferViews'][doc['images'][0]['bufferView']]
assert view.get('byteOffset', 0) == 0
assert sha(binary[(view['byteLength'] + 3) // 4 * 4:]) == geometry_sha
read = lambda path: json.loads(path.read_text(encoding='utf8'))
write = lambda path, value: path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
row = read(args.work / 'manifest.json')['assets'][0]
row['geometryAnimationSha256'] = geometry_sha
manifest = read(assets / 'manifest.json')
manifest['assets'] = [row if item['file'] == 'wun.glb' else item for item in manifest['assets']]
for destination in [assets, mirror]:
    shutil.copyfile(args.work / 'wun.glb', destination / 'wun.glb')
write(assets / 'manifest.json', manifest)
provenance = read(mirror / 'provenance.json')
provenance['files']['wun.glb'].update(bytes=len(data), sha256=model_sha,
    source='apps/web/src/features/auth/journey/assets/characters-r2/wun.glb, byte-identical. R12 WebP1024/q8 replaces ETC1S; R9 sculpt, paint/UVs, normals, basket, skin and four clips unchanged. Compressed nontexture bytes pinned in character manifest. No new spend.')
write(mirror / 'provenance.json', provenance)
provenance = read(assets / 'provenance.json')
provenance['localChanges']['all'] = provenance['localChanges']['all'].replace('Wun retains corrected R9 contour and KTX2.', 'Wun retains corrected R9 contour; R12 WebP1024/q8 replaces its ETC1S encoding with byte-identical geometry, normals, skin and clips.')
provenance['wunCodecR12'] = {'sourceSha256': source_sha, 'sha256': model_sha,
    'geometryAnimationSha256': geometry_sha, 'nonTextureBytes': 101572,
    'reproduce': 'scripts/art/characters-r2/refine_wun_codec.py',
    'review': 'review/2026-10-13_wun-texture-r12/ab/finish-review.json',
    'limits': 'Codec artifact reduction accepted in desktop/phone A/B. Original painted patches and source faceting remain; no shape/normal/paint changes.'}
write(assets / 'provenance.json', provenance)
print('WUN_CODEC_INTEGRATED', len(data), model_sha)
