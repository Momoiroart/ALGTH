# Old vs new picture pair: changed-pixel share and the changed area box; writes a side-by-side with the changed area marked.
import sys, json
from PIL import Image, ImageChops, ImageDraw
def diff(old, new, out=None):
    a, b = Image.open(old).convert('RGB'), Image.open(new).convert('RGB')
    w, h = max(a.width, b.width), max(a.height, b.height)
    A, B = Image.new('RGB', (w, h), 'white'), Image.new('RGB', (w, h), 'white'); A.paste(a); B.paste(b)
    d = ImageChops.difference(A, B).convert('L').point(lambda v: 255 if v > 24 else 0)
    box = d.getbbox(); n = sum(1 for v in d.get_flattened_data() if v)
    if out:
        s = Image.new('RGB', (w * 2 + 20, h), 'white'); s.paste(A, (0, 0)); s.paste(B, (w + 20, 0))
        if box:
            dr = ImageDraw.Draw(s)
            for x0 in (0, w + 20): dr.rectangle([box[0] + x0, box[1], box[2] + x0, box[3]], outline=(220, 0, 0), width=3)
        s.save(out)
    return {'changedPx': n, 'share': round(n / (w * h), 5), 'box': box, 'size': [a.size, b.size]}
if __name__ == '__main__':
    print(json.dumps(diff(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None)))
