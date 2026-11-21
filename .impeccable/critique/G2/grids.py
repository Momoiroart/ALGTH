# Look sheets for G2 lesson captures: every picture opened at readable scale.
import pathlib, re
from PIL import Image

HERE = pathlib.Path(__file__).parent
SHOTS, OUT = HERE / 'shots', HERE / 'grids'
OUT.mkdir(exist_ok=True)
HEIGHT = {'768': 1024, '390': 844, '375': 812}
PER = {'768': 2, '390': 3, '375': 3}
GAP = 16

def sliced(src: pathlib.Path, size: str, stem: str):
    img = Image.open(src).convert('RGB')
    h = HEIGHT[size]
    parts = [img.crop((0, y, img.width, min(img.height, y + h))) for y in range(0, img.height, h)]
    per = PER[size]
    for n in range(0, len(parts), per):
        group = parts[n:n + per]
        sheet = Image.new('RGB', (sum(p.width for p in group) + GAP * (len(group) - 1), h), (120, 120, 120))
        x = 0
        for p in group:
            sheet.paste(p, (x, 0)); x += p.width + GAP
        sheet.save(OUT / f'{stem}-s{n // per + 1}.png')

made = 0
for src in sorted(SHOTS.glob('*.png')):
    m = re.match(r'([\w-]+)-(en|th)-([\w]+?)\.png$', src.name)
    if not m: continue
    les, lang, size = m.groups()
    stem = f'{les}-{lang}-{size}'
    if size in HEIGHT:
        sliced(src, size, stem); made += 1
    else:
        Image.open(src).save(OUT / src.name); made += 1

print('sources used', made, 'sheets', len(list(OUT.glob('*.png'))))
