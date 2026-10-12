"""Encode locally rendered sign-in plates; run from platform. Requires Pillow."""
import sys
import hashlib
import json
from pathlib import Path
from PIL import Image
out = Path('apps/web/src/features/auth/journey/assets/signin-islands')
out.mkdir(exist_ok=True)
records = []
for name in ('wun', 'tumtum', 'tao', 'mok'):
    source = Path(sys.argv[1]) / (name + '.png')
    picture = Image.open(source)
    target = out / (name + '.webp')
    picture.save(target, quality=92, method=6)
    records.append(dict(friend=name, width=picture.width, height=picture.height,
                        bytes=target.stat().st_size, sha256=hashlib.sha256(target.read_bytes()).hexdigest(),
                        renderSha256=hashlib.sha256(source.read_bytes()).hexdigest()))
models = Path('apps/web/src/features/auth/journey/assets/props-r3/manifest.json')
(out / 'manifest.json').write_text(json.dumps(dict(
    source='R7 props-r3 islands and current characters-r2; actual runtime paused at each stop',
    propsManifestSha256=hashlib.sha256(models.read_bytes()).hexdigest(),
    reproduce='node scripts/art/bake-login-portraits.mjs http://127.0.0.1:5231 <output>; python scripts/art/encode-login-portraits.py <output>',
    assets=records), indent=2) + '\n', encoding='utf8')
