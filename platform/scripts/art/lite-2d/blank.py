"""Card 1 Lite A0 (Owner 16:22 "the lite art is ok"): paint the 3D eyes and mouth out of each cut pose (harmonic fill from
the surrounding shading), so the 2D face layers (packages/lantern-art/src/liteFace.tsx) draw over one blank body per pose.
Writes packages/lantern-art/assets/lite-2d/{name}-{pose}.webp (q88) and manifest.json; --check <dir> also keeps PNG copies.
Reproduce: decode the runtime GLBs (scripts/art/characters-r2/decode_for_inspection.mjs), then
  blender -b -P scripts/art/lite-2d/states.py -- <decoded> <renders>
  python scripts/art/lite-2d/analyze.py <renders> <cut> wun young tumtum tao mok
  python scripts/art/lite-2d/blank.py --cut <cut>"""
import argparse, hashlib, json
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ap = argparse.ArgumentParser(); ap.add_argument('--cut', type=Path, required=True); ap.add_argument('--check', type=Path); a = ap.parse_args()
here = Path(__file__).resolve().parent
out = here.parents[2] / 'packages/lantern-art/assets/lite-2d'; out.mkdir(exist_ok=True)
anchors = json.loads((here / 'face-anchors.json').read_text()); anchors.pop('_note')
# The little slimes are drawn small in every game, so they ship at half size (the Meadow stays under 30 KB, Owner 16:22).
SHIP = {'young': 160}

def ellipse_mask(shape, cx, cy, rx, ry, tilt):
    yy, xx = np.mgrid[:shape[0], :shape[1]].astype(float); t = np.radians(tilt)
    dx, dy = xx - cx, yy - cy; u = dx * np.cos(t) + dy * np.sin(t); v = -dx * np.sin(t) + dy * np.cos(t)
    return (u / rx) ** 2 + (v / ry) ** 2 <= 1

def fill(rgb, hole, iters=900):
    """Solve Laplace inside the hole with the ring as the boundary: smooth shading, no smudge from far pixels."""
    img = rgb.copy(); ys, xs = np.where(hole)
    y0, y1, x0, x1 = ys.min() - 2, ys.max() + 3, xs.min() - 2, xs.max() + 3
    sub, h = img[y0:y1, x0:x1], hole[y0:y1, x0:x1]
    sub[h] = sub[~h].mean(axis=0)
    for _ in range(iters):
        avg = (np.roll(sub, 1, 0) + np.roll(sub, -1, 0) + np.roll(sub, 1, 1) + np.roll(sub, -1, 1)) / 4
        sub[h] = avg[h]
    img[y0:y1, x0:x1] = sub
    return img

rows = []
for name, poses in anchors.items():
    for pose, p in poses.items():
        cut = a.cut / f'{name}-{pose}.png'
        im = Image.open(cut).convert('RGBA'); arr = np.asarray(im).astype(float)
        rgb, alpha = arr[..., :3], arr[..., 3]
        hole = np.zeros(alpha.shape, bool)
        # blank_mouth / eye_pad widen the paint-out where the sculpt reaches past the dark line (Young's mouth, Mok's pucker).
        pad = p.get('eye_pad', 3)
        for cx, cy, w, h in p['eyes']: hole |= ellipse_mask(alpha.shape, cx, cy, w / 2 + pad, h / 2 + pad, p['tilt'])
        cx, cy, w, h = p.get('blank_mouth', p['mouth']); hole |= ellipse_mask(alpha.shape, cx, cy, w / 2 + 4, h / 2 + 3, p['tilt'])
        hole &= alpha > 200
        rgb = fill(rgb, hole)
        # A soft one-pixel blend at the hole's edge hides the seam.
        blended = Image.fromarray(np.uint8(np.clip(rgb, 0, 255))).filter(ImageFilter.GaussianBlur(.8))
        edge = Image.fromarray(np.uint8(hole * 255)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1))
        base = Image.composite(blended, Image.fromarray(np.uint8(np.clip(rgb, 0, 255))), edge)
        res = base.convert('RGBA'); res.putalpha(Image.fromarray(np.uint8(alpha)))
        if a.check: a.check.mkdir(parents=True, exist_ok=True); res.save(a.check / f'{name}-{pose}-blank.png')
        size = SHIP.get(name, res.width)
        if size != res.width: res = res.resize((size, size), Image.LANCZOS)
        picture = out / f'{name}-{pose}.webp'; res.save(picture, 'WEBP', quality=88, method=6)
        rows.append({'file': picture.name, 'sha256': hashlib.sha256(picture.read_bytes()).hexdigest(), 'bytes': picture.stat().st_size,
                     'cutSha256': hashlib.sha256(cut.read_bytes()).hexdigest(), 'width': size, 'height': size})
(out / 'manifest.json').write_text(json.dumps({
    'renderer': 'Blender Cycles 32 samples, ortho camera framed on both poses (standing = idle mid frame, action = celebrate or hop peak), transparent 384px; cut to a shared 320px square; eyes and mouth painted out (Laplace fill); WebP quality 88',
    'reproduce': (__doc__ or '').split('Reproduce: ')[1].strip(),
    'faceAnchors': 'scripts/art/lite-2d/face-anchors.json (320-space; the face layer uses the same numbers)',
    'assets': rows}, indent=2) + '\n', encoding='utf-8')
print('LITE_2D_PACKED', sum(r['bytes'] for r in rows), {r['file']: r['bytes'] for r in rows})
