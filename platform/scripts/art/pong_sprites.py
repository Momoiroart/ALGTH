"""Packs Pong's 2D game clips into one strip per clip (P2 games, 14 Nov 2026).

Frames come from Blender (pong-cheer/pong-delivery.blend; the render setup is pong_sprite_frames.py here): camera PicCam, EEVEE,
transparent film, 45% of 640x900 cropped to the border x .10-.87, y .09-.86, every second frame of each clip at 24 fps (so 12 fps):
  idle-01 (rest pose), walk-01..12 (walk loop, Pong turned 1.2 rad to face right), cheer-01..19, look-again-01..25.
Writes <out>/pong-<clip>.webp (frames side by side) and <out>/pong-sprites.json (frame size, count, fps).

Usage (from platform/): python scripts/art/pong_sprites.py art/pong-cheer/sprite-src courses/posn/src/pysteps/games
"""
import json
import sys
from pathlib import Path

from PIL import Image

CLIPS = {'idle': 1, 'walk': 12, 'cheer': 19, 'look-again': 25}
FPS = 12


def main(src: Path, out: Path) -> None:
    out.mkdir(parents=True, exist_ok=True)
    sheet = {'fps': FPS, 'clips': {}}
    size = None
    for clip, count in CLIPS.items():
        frames = [Image.open(src / f'{clip}-{i + 1:02d}.png').convert('RGBA') for i in range(count)]
        w, h = frames[0].size
        if size is None:
            size = (w, h)
        assert (w, h) == size, f'{clip}: frame size {w}x{h} differs from {size}'
        for i, frame in enumerate(frames):
            box = frame.getchannel('A').point(lambda a: 255 if a > 24 else 0).getbbox()
            assert box and box[0] > 0 and box[1] > 0 and box[2] < w, f'{clip} frame {i + 1} touches an edge: {box}'
        strip = Image.new('RGBA', (w * count, h))
        for i, frame in enumerate(frames):
            strip.paste(frame, (i * w, 0))
        strip.save(out / f'pong-{clip}.webp', 'WEBP', quality=82, method=6)
        sheet['clips'][clip] = {'frames': count}
    sheet['width'], sheet['height'] = size
    (out / 'pong-sprites.json').write_text(json.dumps(sheet, indent=2) + '\n', encoding='utf-8')
    print(json.dumps(sheet))


if __name__ == '__main__':
    main(Path(sys.argv[1]), Path(sys.argv[2]))
