"""Encode locally rendered sign-in plates; run from platform. Requires Pillow."""
import sys
import hashlib
import json
from pathlib import Path
from PIL import Image
out = Path('apps/web/src/features/auth/journey/assets/signin-islands')
out.mkdir(exist_ok=True)
only = sys.argv[2] if len(sys.argv) > 2 else None
names = ('wun', 'tumtum', 'tao', 'mok')
assert only is None or only in names, 'Unknown friend'
manifest_path = out / 'manifest.json'
prior = json.loads(manifest_path.read_text(encoding='utf8')) if only else None
records = []
for name in names:
    if only and name != only:
        records.append(next(row for row in prior['assets'] if row['friend'] == name))
        continue
    source = Path(sys.argv[1]) / (name + '.png')
    picture = Image.open(source)
    target = out / (name + '.webp')
    picture.save(target, quality=92, method=6)
    records.append(dict(friend=name, width=picture.width, height=picture.height,
                        bytes=target.stat().st_size, sha256=hashlib.sha256(target.read_bytes()).hexdigest(),
                        renderSha256=hashlib.sha256(source.read_bytes()).hexdigest(),
                        characterSource='characters-r2/' + name + '.glb',
                        characterSha256=hashlib.sha256((out.parent / 'characters-r2' / (name + '.glb')).read_bytes()).hexdigest()))
models = Path('apps/web/src/features/auth/journey/assets/props-r3/manifest.json')
(out / 'manifest.json').write_text(json.dumps(dict(
    source='Current props-r3 islands and characters-r2; actual runtime paused at each stop',
    propsManifestSha256=hashlib.sha256(models.read_bytes()).hexdigest(),
    reproduce='node scripts/art/bake-login-portraits.mjs http://127.0.0.1:5231 <output> [friend]; python scripts/art/encode-login-portraits.py <output> [friend]',
    assets=records), indent=2) + '\n', encoding='utf8')
