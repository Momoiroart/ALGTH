# Contact sheets for the P4 finish self-score: each tile = one live picture (window view, then the full page when the
# page is longer than the window), labelled. Sheets group a state x language x size group, so every picture is opened.
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
SHOTS = os.path.join(HERE, 'shots')
OUT = os.path.join(HERE, 'sheets')
os.makedirs(OUT, exist_ok=True)
GROUPS = {
    'pc': ['3840tv', '2560', '1920', '1440', '1366'],
    'laptop': ['1366x657', '1280x609', '1536x753', '1366x657z110'],
    'small': ['768', '390', '375'],
}
STATES = ['problem', 'step1', 'weekly', 'oneday', 'intensive', 'flexible', 'dayoff-saved', 'late', 'pasttime', 'teacher', 'confirm', 'done']
TILE_H = 620
try:
    FONT = ImageFont.truetype('arial.ttf', 22)
except OSError:
    FONT = ImageFont.load_default()

def tile(path):
    im = Image.open(path).convert('RGB')
    h = min(im.height, int(im.width * 3.2))  # very long full pages are cut to a readable column; the window picture is never cut
    im = im.crop((0, 0, im.width, h))
    scale = TILE_H / im.height
    return im.resize((max(1, int(im.width * scale)), TILE_H))

made = []
for state in STATES:
    for lang in ('en', 'th'):
        for gname, sizes in GROUPS.items():
            tiles = []
            for size in sizes:
                base = os.path.join(SHOTS, f'{state}-{lang}-{size}.png')
                if not os.path.exists(base):
                    continue
                tiles.append((f'{size} window', tile(base)))
                full = base.replace('.png', '-full.png')
                if os.path.exists(full):
                    tiles.append((f'{size} full page', tile(full)))
            if not tiles:
                continue
            width = sum(t.width for _, t in tiles) + 16 * (len(tiles) + 1)
            sheet = Image.new('RGB', (width, TILE_H + 60), 'white')
            draw = ImageDraw.Draw(sheet)
            x = 16
            for label, t in tiles:
                draw.text((x, 12), label, fill='black', font=FONT)
                sheet.paste(t, (x, 44))
                draw.rectangle((x - 1, 43, x + t.width, 44 + TILE_H), outline='#888888')
                x += t.width + 16
            name = f'{state}-{lang}-{gname}.png'
            # Keep sheets readable but light: at most 2600 px wide.
            if sheet.width > 2600:
                sheet = sheet.resize((2600, int(sheet.height * 2600 / sheet.width)))
            sheet.save(os.path.join(OUT, name))
            made.append(name)
print(len(made), 'sheets')
print('\n'.join(made))
