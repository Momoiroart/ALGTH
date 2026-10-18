"""Assemble Blender inspection frames into compact offline motion evidence."""
from pathlib import Path
from PIL import Image,ImageDraw
ROOT=Path(__file__).resolve().parents[3]/'art/pong-b-refined'
for clip in ['idle','wave','pop-point']:
    paths=sorted((ROOT/'motion').glob(clip+'-*.png'))
    assert paths,clip
    frames=[]
    for path in paths:
        frame=Image.open(path).convert('RGB')
        ImageDraw.Draw(frame).text((10,10),clip+' / Low export / Blender',fill='white')
        frames.append(frame)
    frames[0].save(ROOT/(clip+'-motion.gif'),save_all=True,append_images=frames[1:],duration=83,loop=0)
    selected=[frames[round(i*(len(frames)-1)/7)] for i in range(8)]
    sheet=Image.new('RGB',(320*4,400*2))
    for i,frame in enumerate(selected):sheet.paste(frame,(i%4*320,i//4*400))
    sheet.save(ROOT/(clip+'-sequence.jpg'),quality=90)
