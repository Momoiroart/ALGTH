"""Encode the original R12 illustrations for delivery, without cropping or repainting.

Run from platform/. PNG originals and exact ImageGen prompts remain alongside them.
Requires the existing Pillow dependency. This is format compression, not new artwork.
"""
import hashlib
import json
import argparse
import subprocess
import tempfile
from pathlib import Path
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument('--impeccable', type=Path, default=Path('C:/Users/wee__/.impeccable/bin/0.1.14/impeccable.exe'))
args = ap.parse_args()
folder = Path(__file__).resolve().parents[2] / 'apps/web/src/features/student/chart/assets/story-r12'
sha = lambda path: hashlib.sha256(path.read_bytes()).hexdigest()
provenance = {}
provenance_hashes = {}
for path in sorted(folder.glob('*-provenance.json')):
    provenance_hashes[path.name] = sha(path)
    doc = json.loads(path.read_text(encoding='utf-8'))
    for item in doc if isinstance(doc, list) else doc['assets']:
        name = item.get('file') or item['name'] + '.png'
        assert name not in provenance, f'Duplicate provenance for {name}'
        assert item.get('prompt'), f'No exact prompt for {name}'
        provenance[name] = (path.name, item)
sources = sorted(folder.glob('*.png'))
assert len(sources) == len(provenance) == 25
assert {p.name for p in sources} == set(provenance)
source_hashes = {p.name: sha(p) for p in sources}
rows = []
for source in sources:
    target = source.with_suffix('.webp')
    provenance_file, item = provenance[source.name]
    if 'sha256' in item:
        assert source_hashes[source.name] == item['sha256'], f'Original changed: {source.name}'
    with Image.open(source) as original:
        image = original.convert('RGBA' if 'A' in original.getbands() else 'RGB')
        image.save(target, 'WEBP', quality=90, method=6, exact=True)
        with Image.open(target) as compressed:
            compressed_pixels = compressed.convert('RGBA').tobytes()
        scratch = Path('D:/prototype1/tmp')
        scratch.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(mode='w', encoding='utf-8', prefix='story-r12-prompt-', suffix='.txt', dir=scratch, delete=False) as temporary:
            temporary.write(item['prompt'])
            prompt_file = Path(temporary.name)
        try:
            subprocess.run([str(args.impeccable), 'embed-prompt', str(target), '--prompt-file', str(prompt_file)], check=True, capture_output=True, text=True, encoding='utf-8')
        finally:
            prompt_file.unlink()
        embedded = subprocess.run([str(args.impeccable), 'embed-prompt', str(target), '--read'], check=True, capture_output=True, text=True, encoding='utf-8')
        assert embedded.stdout.rstrip('\r\n') == item['prompt'], f'Prompt changed: {target.name}'
        with Image.open(target) as delivered:
            rgba = delivered.convert('RGBA')
            assert rgba.tobytes() == compressed_pixels, f'Metadata changed pixels: {target.name}'
            assert rgba.size == image.size
            alpha = rgba.getchannel('A')
            assert alpha.tobytes() == image.convert('RGBA').getchannel('A').tobytes()
            histogram = alpha.histogram()
            transparent_pixels = histogram[0]
            partial_pixels = sum(histogram[1:255])
            actual_alpha = transparent_pixels + partial_pixels > 0
            if source.name.startswith(('companion-', 'waypoint-')):
                # Some native tool cutouts top out at 254; preserve that source alpha exactly.
                assert transparent_pixels > 0 and alpha.getextrema()[1] >= 250, f'Cutout lacks real alpha: {source.name}'
        rows.append({
            'source': source.name, 'file': target.name, 'width': image.width, 'height': image.height,
            'alpha': actual_alpha, 'alphaExtrema': list(alpha.getextrema()),
            'transparentPixels': transparent_pixels, 'partialAlphaPixels': partial_pixels,
            'bytes': target.stat().st_size, 'sourceSha256': source_hashes[source.name],
            'sha256': sha(target), 'provenance': provenance_file,
            'promptSha256': hashlib.sha256(item['prompt'].encode('utf-8')).hexdigest(),
        })
assert source_hashes == {p.name: sha(p) for p in sources}, 'PNG originals must remain unchanged'
assert provenance_hashes == {name: sha(folder / name) for name in provenance_hashes}
# Scan only delivery rasters: original PNG bytes/provenance are intentionally immutable.
scan = subprocess.run([str(args.impeccable), 'embed-prompt', '--scan', *[str(folder / row['file']) for row in rows]], check=True, capture_output=True, text=True, encoding='utf-8')
assert '0 missing' in scan.stdout, scan.stdout
(folder / 'delivery.json').write_text(json.dumps({
    'reproduce': 'python scripts/art/encode-story-r12.py',
    'operation': 'WebP format compression only; full composition and pixel dimensions preserved; exact alpha retained. Exact generation prompt embedded as metadata with no decoded pixel change.',
    'quality': 90, 'promptEmbedder': str(args.impeccable),
    'promptEmbedderSha256': sha(args.impeccable),
    'provenanceSha256': provenance_hashes, 'originalsUnchanged': True,
    'promptScan': scan.stdout.strip(), 'assets': rows,
}, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(json.dumps({'count': len(rows), 'totalBytes': sum(row['bytes'] for row in rows)}))
