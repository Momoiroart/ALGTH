# Camp game props (P2 batch 1): pack the Blender MCP renders (art/camp-props/renders/*.png, 256 px, transparent, from
# art/camp-props/camp-props.blend, scene CampProps, camera PropCam, EEVEE) into 128 px webp files beside the camp games,
# and print each file's sha256 for provenance.json. Usage: python scripts/art/camp_props.py
import hashlib, os
from PIL import Image
root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
src = os.path.join(root, 'art', 'camp-props', 'renders')
dst = os.path.join(root, 'platform', 'courses', 'posn', 'src', 'pysteps', 'games')
for name in ('crate', 'jug', 'lantern', 'lamp', 'paint', 'flag'):
    im = Image.open(os.path.join(src, name + '.png')).convert('RGBA')
    im = im.crop(im.getbbox())
    side = max(im.size); sq = Image.new('RGBA', (side, side), (0, 0, 0, 0)); sq.alpha_composite(im, ((side - im.width) // 2, (side - im.height) // 2))
    out = os.path.join(dst, f'camp-{name}.webp')
    sq.resize((128, 128), Image.LANCZOS).save(out, 'WEBP', quality=90, method=6)
    print(f'camp-{name}.webp', hashlib.sha256(open(out, 'rb').read()).hexdigest(), os.path.getsize(out))
