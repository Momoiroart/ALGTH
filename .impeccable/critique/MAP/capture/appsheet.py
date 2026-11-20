# MAP app contact sheets: per size + tag, the sea and the HKICO desert, EN and TH, as opened (no scroll).
# Usage: python appsheet.py <tag>   -> shots/sheet-app-<size>-<tag>.png
import sys, glob, os, re
from PIL import Image, ImageDraw
tag = sys.argv[1] if len(sys.argv) > 1 else 'r3'
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shots')
sizes = sorted({m.group(1) for f in os.listdir(D) for m in [re.match(rf'^(?:courses|hkico)-(\d+x\d+(?:z\d+)?d?)-(?:en|th)-{tag}\.png$', f)] if m})
for size in sizes:
    cells = [f'{m}-{size}-{l}-{tag}.png' for m in ('courses', 'hkico') for l in ('en', 'th')]
    ims = [(c, Image.open(os.path.join(D, c))) for c in cells if os.path.exists(os.path.join(D, c))]
    W = 1100 if ims[0][1].width >= ims[0][1].height else 520
    th = [(c, im.resize((W, int(im.height * W / im.width)))) for c, im in ims]
    H = max(t.height for _, t in th) + 26
    s = Image.new('RGB', (W * len(th) + 10 * (len(th) - 1), H), 'white'); d = ImageDraw.Draw(s)
    for i, (c, t) in enumerate(th):
        x = i * (W + 10); d.text((x + 4, 4), c, fill='black'); s.paste(t, (x, 26))
    s.save(os.path.join(D, f'sheet-app-{size}-{tag}.png'))
print(len(sizes), 'sheets', sizes)
