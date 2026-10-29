"""A0: crop each friend's two body poses to one shared square, then find the eyes, mouth and skin colour for the 2D face layers."""
import json, sys
from pathlib import Path
from PIL import Image

src, out = Path(sys.argv[1]), Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
SIZE = 320
lum = lambda p: .299 * p[0] + .587 * p[1] + .114 * p[2]

def components(img, keep):
    w, h = img.size; px = img.load(); seen = set(); found = []
    for y in range(h):
        for x in range(w):
            if (x, y) in seen or not keep(px[x, y], x, y): continue
            stack, cells = [(x, y)], []; seen.add((x, y))
            while stack:
                cx, cy = stack.pop(); cells.append((cx, cy))
                for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                    if 0 <= nx < w and 0 <= ny < h and (nx, ny) not in seen and keep(px[nx, ny], nx, ny):
                        seen.add((nx, ny)); stack.append((nx, ny))
            found.append(cells)
    return found

def box(cells):
    xs, ys = [c[0] for c in cells], [c[1] for c in cells]
    return {'x': (min(xs) + max(xs)) / 2, 'y': (min(ys) + max(ys)) / 2, 'w': max(xs) - min(xs) + 1, 'h': max(ys) - min(ys) + 1, 'n': len(cells)}

report = {}
for name in sys.argv[3:]:
    poses = {p: Image.open(src / f'{name}-{p}.png').convert('RGBA') for p in ('standing', 'action')}
    bounds = [im.getchannel('A').point(lambda a: 255 if a > 16 else 0).getbbox() for im in poses.values()]
    l, t, r, b = min(x[0] for x in bounds), min(x[1] for x in bounds), max(x[2] for x in bounds), max(x[3] for x in bounds)
    side = int(max(r - l, b - t) * 1.06); cx, cy = (l + r) / 2, (t + b) / 2
    square = (int(cx - side / 2), int(cy - side / 2), int(cx - side / 2) + side, int(cy - side / 2) + side)
    report[name] = {}
    for pose, im in poses.items():
        im = im.crop(square).resize((SIZE, SIZE), Image.LANCZOS); im.save(out / f'{name}-{pose}.png')
        top, bottom = im.getchannel('A').getbbox()[1], im.getchannel('A').getbbox()[3]
        head = top + (bottom - top) * .62
        dark = components(im, lambda p, x, y: p[3] > 200 and lum(p) < 60 and y < head)
        blobs = sorted((box(c) for c in dark if 12 <= len(c) <= 2500), key=lambda c: -c['n'])
        blobs = [c for c in blobs if max(c['w'], c['h']) / max(1, min(c['w'], c['h'])) < 2.6]
        pair = next(((a, c) for i, a in enumerate(blobs[:8]) for c in blobs[i + 1:8]
                     if abs(a['y'] - c['y']) < max(a['h'], c['h']) and abs(a['x'] - c['x']) > 1.2 * max(a['w'], c['w'])
                     and .4 < a['n'] / c['n'] < 2.5), None)
        if not pair: report[name][pose] = {'eyes': None, 'blobs': blobs[:6]}; continue
        eyes = sorted(pair, key=lambda e: e['x']); gap = eyes[1]['x'] - eyes[0]['x']; ey = (eyes[0]['y'] + eyes[1]['y']) / 2
        mx = (eyes[0]['x'] + eyes[1]['x']) / 2; px = im.load()
        ring = [px[int(e['x'] + dx), int(e['y'] + dy)] for e in eyes for dx in range(-int(e['w']), int(e['w']) + 1, 2)
                for dy in (-int(e['h'] * 1.1), int(e['h'] * 1.1)) if 0 <= int(e['x'] + dx) < SIZE and 0 <= int(e['y'] + dy) < SIZE]
        ring = sorted((p for p in ring if p[3] > 200 and lum(p) > 90), key=lum)
        skin = ring[len(ring) // 2][:3] if ring else (230, 230, 230)
        mouth = components(im, lambda p, x, y: p[3] > 200 and abs(x - mx) < gap * .7 and ey + max(e['h'] for e in eyes) * .7 < y < ey + gap * 1.3 and lum(p) < lum(skin) - 45)
        mouth = max((box(c) for c in mouth), key=lambda c: c['n'], default=None)
        report[name][pose] = {'eyes': eyes, 'skin': '#%02x%02x%02x' % tuple(skin), 'mouth': mouth}
(out / 'anchors.json').write_text(json.dumps(report, indent=1))
for name, poses in report.items():
    for pose, a in poses.items():
        print(name, pose, 'eyes', [(round(e['x']), round(e['y']), e['w'], e['h']) for e in a['eyes']] if a['eyes'] else ('NONE', [(round(c['x']), round(c['y']), c['w'], c['h']) for c in a['blobs']]),
              'skin', a.get('skin'), 'mouth', a.get('mouth') and (round(a['mouth']['x']), round(a['mouth']['y']), a['mouth']['w'], a['mouth']['h']))
