"""Encode locally rendered sign-in plates; run from platform. Requires Pillow."""
import sys
from pathlib import Path
from PIL import Image
out = Path('apps/web/src/features/auth/journey/assets/signin-islands')
out.mkdir(exist_ok=True)
for name in ('wun', 'tumtum', 'tao', 'mok'):
    Image.open(Path(sys.argv[1]) / (name + '.png')).save(out / (name + '.webp'), quality=92, method=6)
