# Coding Knight board art: pack the Blender MCP renders (art/knight/renders/*.png, 256 px, transparent, from
# art/knight/knight-props.blend, scene CampProps, camera PropCam, EEVEE) into 128 px webp tiles for the grid player,
# and write provenance.json with each file's sha256. Usage: python scripts/art/knight_art.py
import hashlib, json, os
from PIL import Image
root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
src = os.path.join(root, 'art', 'knight', 'renders')
dst = os.path.join(root, 'platform', 'apps', 'web', 'src', 'features', 'student', 'players', 'knight', 'art')
rows = []
for name, what in (('lantern', 'lantern tile (unlit / lit by CSS)'), ('flag', 'camp flag tile'), ('rock', 'rock tile (blocked)')):
    im = Image.open(os.path.join(src, name + '.png')).convert('RGBA'); im = im.crop(im.getbbox())
    side = max(im.size); sq = Image.new('RGBA', (side, side), (0, 0, 0, 0)); sq.alpha_composite(im, ((side - im.width) // 2, (side - im.height) // 2))
    out = os.path.join(dst, f'{name}.webp'); sq.resize((128, 128), Image.LANCZOS).save(out, 'WEBP', quality=90, method=6)
    rows.append({'file': f'{name}.webp', 'what': what, 'from': f'art/knight/knight-props.blend (collection {name}); Blender MCP model, blender-asset-qa render profile pass; packed by scripts/art/knight_art.py',
                 'sha256': hashlib.sha256(open(out, 'rb').read()).hexdigest(), 'author': 'Algorithmics Thailand art pipeline', 'license': 'project-owned'})
json.dump({'policy': 'Coding Knight Level 1 board tiles (20 Nov 2026). Modelled in Blender MCP; no outside asset. Pong is the shared sprite from courses/posn (its own provenance).', 'assets': rows},
          open(os.path.join(dst, 'provenance.json'), 'w', encoding='utf-8', newline='\n'), indent=1, ensure_ascii=False)
print([r['file'] for r in rows])
