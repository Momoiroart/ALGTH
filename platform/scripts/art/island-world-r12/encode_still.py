"""Encode a verified original authored-world render; no visual editing or compositing."""
import argparse
import hashlib
import json
from pathlib import Path
from PIL import Image
parser = argparse.ArgumentParser()
parser.add_argument('render', type=Path)
parser.add_argument('--island', choices=['garden', 'meadow', 'fog', 'beacon', 'dock', 'train'], default='garden')
args = parser.parse_args()
platform = Path(__file__).resolve().parents[3]
folder = platform / 'apps/web/src/features/auth/journey/assets/island-world-r12'
model = folder / (args.island + '.glb')
target = folder / (args.island + '.webp')
with Image.open(args.render) as picture:
    assert picture.mode == 'RGBA', 'Expected transparent original environment render'
    assert picture.size == (1024, 1024)
    picture.save(target, format='WebP', quality=92, method=6)
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
(folder / (args.island + '-still.json')).write_text(json.dumps({
    'source': str(args.render), 'sourceSha256': sha(args.render),
    'model': model.name, 'modelSha256': sha(model),
    'file': target.name, 'sha256': sha(target), 'bytes': target.stat().st_size,
    'size': [1024, 1024], 'alpha': True,
    'scope': 'Offline render of the actual packed authored environment, without character or UI. Runtime still adds the corresponding character portrait.'
}, indent=2) + '\n', encoding='utf8')
print(target.stat().st_size)
