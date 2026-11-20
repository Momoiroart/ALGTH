# P1/S contact sheets: per size, lesson EN/TH + sign-in landing EN/TH + sign-in form EN/TH, as opened (no scroll).
# Usage: python psheet.py <tag>  -> shots/psheet-<size>-<tag>.png
import sys, os
from PIL import Image, ImageDraw
tag = sys.argv[1] if len(sys.argv) > 1 else 's1'
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shots')
sizes = [('360x800', ''), ('375x812', ''), ('390x844', ''), ('768x1024', ''), ('1366x768', ''), ('1440x900', ''), ('1920x1080', ''), ('2560x1440', ''), ('3840x2160', 'z200')]
for size, z in sizes:
    names = []
    for l in ('en', 'th'):
        names += [f'lesson-{size}{z}-{l}-{tag}.png' if False else None]
    cells = []
    w = size.split('x')[0]
    for kind, t in (('lesson', tag), ('signin', tag), ('signin', tag + 'form')):
        for l in ('en', 'th'):
            cand = [f'{kind}-{size}{z}-{l}-{t}.png', f'{kind}-{w}-{l}-{t}.png']
            f = next((c for c in cand if os.path.exists(os.path.join(D, c))), None)
            if f: cells.append((f, Image.open(os.path.join(D, f))))
    if not cells: continue
    phone = cells[0][1].width < cells[0][1].height
    W = 420 if phone else 900
    th = [(f, im.convert('RGB').resize((W, int(im.height * W / im.width)))) for f, im in cells]
    cols = 6 if phone else 2
    rows = [th[i:i + cols] for i in range(0, len(th), cols)]
    H = sum(max(i.height for _, i in r) + 22 for r in rows)
    out = Image.new('RGB', (cols * (W + 8), H), 'white'); d = ImageDraw.Draw(out); y = 0
    for r in rows:
        x = 0
        for f, i in r: d.text((x + 4, y + 4), f, fill='black'); out.paste(i, (x, y + 20)); x += W + 8
        y += max(i.height for _, i in r) + 22
    out.save(os.path.join(D, f'psheet-{size}{z}-{tag}.png')); print(size, len(cells))
