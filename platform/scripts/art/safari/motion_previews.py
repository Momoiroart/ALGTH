"""Assemble Blender inspection frames into compact offline motion evidence.

Optional: --folder <milestone> (default pong-b-refined); clips come from motion/timing.json.
"""
from pathlib import Path
import json,sys
from PIL import Image,ImageDraw
ROOT=Path(__file__).resolve().parents[3]/'art'/(sys.argv[sys.argv.index('--folder')+1] if '--folder' in sys.argv else 'pong-b-refined')
TIMING=json.loads((ROOT/'motion/timing.json').read_text())
for clip,timing in TIMING.items():
    paths=[ROOT/'motion'/f'{clip}-{frame:03}.png' for frame in timing['frames']]
    assert paths,clip
    frames=[]
    for path in paths:
        frame=Image.open(path).convert('RGB')
        ImageDraw.Draw(frame).text((10,10),clip+' / Low export / Blender',fill='white')
        frames.append(frame)
    # GIF timing is quantized to 10ms; alternate durations rather than speeding
    # every frame up to 80ms. Verify the full expected frame sequence exists.
    step=1000*timing['step']/timing['fps']
    durations=[10*(round((i+1)*step/10)-round(i*step/10)) for i in range(len(frames))]
    frames[0].save(ROOT/(clip+'-motion.gif'),save_all=True,append_images=frames[1:],duration=durations,loop=0)
    selected=[frames[round(i*(len(frames)-1)/7)] for i in range(8)]
    sheet=Image.new('RGB',(320*4,400*2))
    for i,frame in enumerate(selected):sheet.paste(frame,(i%4*320,i//4*400))
    sheet.save(ROOT/(clip+'-sequence.jpg'),quality=90)
