"""Compress original generated course art without cropping, resizing or repainting."""
import hashlib
import json
import subprocess
from pathlib import Path
from PIL import Image

folder = Path(__file__).resolve().parents[2] / 'apps/web/src/features/student/chart/assets/quest-r16'
embedder = Path('C:/Users/wee__/.impeccable/bin/0.1.14/impeccable.exe')
sha = lambda path: hashlib.sha256(path.read_bytes()).hexdigest()
rows = []
for item in json.loads((folder / 'provenance.json').read_text())['assets']:
    source = folder / (item['name'] + '.png')
    target = source.with_suffix('.webp')
    prompt = folder / (item['name'] + '.prompt.txt')
    prompt.write_text(item['prompt'], encoding='utf-8')
    with Image.open(source) as image:
        image.convert('RGB').save(target, 'WEBP', quality=92, method=6)
        dimensions = image.size
    subprocess.run([str(embedder), 'embed-prompt', str(target), '--prompt-file', str(prompt)], check=True)
    rows.append({'file':target.name,'dimensions':dimensions,'bytes':target.stat().st_size,'sha256':sha(target),'sourceSha256':sha(source)})
(folder / 'delivery.json').write_text(json.dumps({'operation':'Format compression only; full original dimensions/composition retained','assets':rows}, indent=2))
print(json.dumps(rows))
