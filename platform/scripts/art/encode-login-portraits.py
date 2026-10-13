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
bake = json.loads((Path(sys.argv[1]) / 'bake.json').read_text(encoding='utf8'))
assert not bake['errors'], 'Bake has browser errors'
for name in names:
    if only and name != only:
        records.append(next(row for row in prior['assets'] if row['friend'] == name))
        continue
    source = Path(sys.argv[1]) / (name + '.png')
    captured = next(row for row in bake['records'] if row['friend'] == name)
    assert hashlib.sha256(source.read_bytes()).hexdigest() == captured['renderSha256'], 'Capture changed after bake'
    for asset in captured['assets']:
        current = Path('packages/lantern-art/assets/models') / asset['file'][7:] if asset['file'].startswith('shared/') else out.parent / asset['file']
        assert hashlib.sha256(current.read_bytes()).hexdigest() == asset['sha256'], 'Runtime source changed after bake: ' + asset['file']
    picture = Image.open(source)
    target = out / (name + '.webp')
    picture.save(target, quality=92, method=6)
    environment = {'wun': 'island-world-r12/meadow.glb', 'tumtum': 'island-world-r12/garden.glb', 'tao': 'island-world-r12/train.glb', 'mok': 'island-world-r12/fog.glb'}[name]
    records.append(dict(friend=name, width=picture.width, height=picture.height,
                        bytes=target.stat().st_size, sha256=hashlib.sha256(target.read_bytes()).hexdigest(),
                        renderSha256=hashlib.sha256(source.read_bytes()).hexdigest(),
                        servedIndexSha256=bake['servedIndexSha256'], capturedAssets=captured['assets'],
                        environmentSource=environment, environmentSha256=hashlib.sha256((out.parent / environment).read_bytes()).hexdigest(),
                        characterSource='characters-r2/' + name + '.glb',
                        characterSha256=hashlib.sha256((out.parent / 'characters-r2' / (name + '.glb')).read_bytes()).hexdigest()))
models = Path('apps/web/src/features/auth/journey/assets/props-r3/manifest.json')
(out / 'manifest.json').write_text(json.dumps(dict(
    source='Original project environments and characters; actual runtime paused at each stop. Per-row environment provenance takes precedence; unchanged legacy rows use props-r3.',
    propsManifestSha256=hashlib.sha256(models.read_bytes()).hexdigest(),
    reproduce='node scripts/art/bake-login-portraits.mjs http://127.0.0.1:5231 <output> [friend]; python scripts/art/encode-login-portraits.py <output> [friend]',
    assets=records), indent=2) + '\n', encoding='utf8')
