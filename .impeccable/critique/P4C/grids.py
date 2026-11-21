# Readable "look" sheets for the P4·C self-score: every picture opened at a size where its words can be read.
# PC / laptop / TV: the full picture as is (the window picture is its top). Tablet 768 and phones: the full picture cut
# into window-high slices placed side by side at 1:1 (2 per sheet at 768, 3 per sheet on phones). "next" views were
# taken where the admin lands, so their window picture gets its own sheet too.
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
    m = re.match(r'(\w+)-(en|th)-([\w]+?)(-full)?\.png$', src.name)
    if not m: continue
    state, lang, size, full = m.groups()
    stem = f'{state}-{lang}-{size}'
    has_full = (SHOTS / f'{stem}-full.png').exists()
    if size in HEIGHT:
        if full or not has_full: sliced(src, size, stem + ('' if full else '-win')); made += 1
        if state == 'next' and not full: sliced(src, size, stem + '-win'); made += 1
    else:
        if full or not has_full or state == 'next':
            Image.open(src).save(OUT / src.name); made += 1
print('sources used', made, 'sheets', len(list(OUT.glob('*.png'))))
