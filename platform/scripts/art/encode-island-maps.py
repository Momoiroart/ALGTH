"""Encode original Blender island renders for the atlas and Lite scene views."""
import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image

parser = argparse.ArgumentParser()
parser.add_argument('renders', type=Path)
parser.add_argument('output', type=Path)
parser.add_argument('--models', type=Path, default=Path(__file__).resolve().parents[2] / 'art/legacy-inputs/journey/props-r3')
parser.add_argument('--names', nargs='+', default=['dock', 'meadow', 'garden', 'train', 'fog', 'beacon'])
args = parser.parse_args()
args.output.mkdir(parents=True, exist_ok=True)
manifest_path = args.output / 'manifest.json'
manifest = json.loads(manifest_path.read_text()) if manifest_path.exists() else {
    'source': 'Original props-r3 GLBs rendered by scripts/art/props-r3/inspect_props.py',
    'encode': 'python scripts/art/encode-island-maps.py <final-render-directory> apps/web/src/features/auth/journey/assets/props-r3/maps',
    'settings': {'format': 'WebP', 'quality': 90, 'method': 6, 'alpha': True},
    'assets': {},
}
for name in args.names:
    if name not in ['dock', 'meadow', 'garden', 'train', 'fog', 'beacon']:
        raise ValueError(f'Unknown island: {name}')
    source = args.renders / name / 'reference.png'
    output = args.output / f'{name}.webp'
    with Image.open(source) as image:
        image = image.convert('RGBA')
        image.save(output, format='WebP', quality=90, method=6)
        manifest['assets'][name] = {
            'file': output.name, 'source': f'{name}/reference.png', 'width': image.width, 'height': image.height,
            'sourceSha256': hashlib.sha256(source.read_bytes()).hexdigest(),
            'modelSha256': hashlib.sha256((args.models / f'{name}.glb').read_bytes()).hexdigest(),
            'sha256': hashlib.sha256(output.read_bytes()).hexdigest(), 'bytes': output.stat().st_size,
        }
manifest_path.write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')
