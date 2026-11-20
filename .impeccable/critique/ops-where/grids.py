# Readable grids for the P4 finish self-score (the long single-row sheets were too small to read).
# Window pictures: 4 per grid (2 x 2), each tile 1000 px wide for PC/laptop/tablet, phones at their own size.
# Full pages: 4 per grid side by side, each 480 px wide (layout and below-the-fold parts; text is measured in report.json).
import os
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
SHOTS = os.path.join(HERE, 'wizard-shots')
OUT = os.path.join(HERE, 'wizard-grids')
os.makedirs(OUT, exist_ok=True)
SIZES = ['3840tv', '2560', '1920', '1440', '1366', '1366x657', '1280x609', '1536x753', '1366x657z110', '768', '390', '375']
STATES = ['problem', 'step1', 'weekly', 'oneday', 'intensive', 'flexible', 'dayoff-saved', 'late', 'pasttime', 'teacher', 'confirm', 'done']
try:
    FONT = ImageFont.truetype('arial.ttf', 24)
except OSError:
    FONT = ImageFont.load_default()

def fit(im, width):
    if im.width <= width:
        return im
    return im.resize((width, int(im.height * width / im.width)))

def grid(items, cols, name):
    rows = [items[i:i + cols] for i in range(0, len(items), cols)]
    W = max(sum(t.width for _, t in r) + 20 * (len(r) + 1) for r in rows)
    H = sum(max(t.height for _, t in r) + 50 for r in rows) + 20
    sheet = Image.new('RGB', (W, H), 'white')
    d = ImageDraw.Draw(sheet)
    y = 10
    for r in rows:
        x = 20
        for label, t in r:
            d.text((x, y), label, fill='black', font=FONT)
            sheet.paste(t, (x, y + 34))
            d.rectangle((x - 1, y + 33, x + t.width, y + 34 + t.height), outline='#888888')
            x += t.width + 20
        y += max(t.height for _, t in r) + 50
    sheet.save(os.path.join(OUT, name))
    return name

made = []
for lang in ('en', 'th'):
    for state in STATES:
        wins, fulls = [], []
        for size in SIZES:
            p = os.path.join(SHOTS, f'{state}-{lang}-{size}.png')
            if not os.path.exists(p):
                continue
            im = Image.open(p).convert('RGB')
            phone = size in ('390', '375')
            wins.append((f'{state} {lang} {size}', im if phone else fit(im, 1000)))
            f = p.replace('.png', '-full.png')
            if os.path.exists(f):
                fi = Image.open(f).convert('RGB')
                fulls.append((f'{size} full', fit(fi, 480 if not phone else 390)))
        big = [w for w in wins if w[1].width > 500]
        small = [w for w in wins if w[1].width <= 500]
        for i in range(0, len(big), 4):
            made.append(grid(big[i:i + 4], 2, f'{state}-{lang}-win{i // 4 + 1}.png'))
        if small:
            made.append(grid(small, 4, f'{state}-{lang}-phone.png'))
        for i in range(0, len(fulls), 5):
            made.append(grid(fulls[i:i + 5], 5, f'{state}-{lang}-full{i // 5 + 1}.png'))
print(len(made))
