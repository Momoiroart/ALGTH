"""Pack offline renders; WebP plates need no model, renderer or decoder."""
import argparse, json
from pathlib import Path
from PIL import Image, ImageDraw
ap=argparse.ArgumentParser();ap.add_argument('--renders',required=True);ap.add_argument('--assets',required=True)
ap.add_argument('--characters-only',action='store_true')
opt=ap.parse_args();renders=Path(opt.renders);assets=Path(opt.assets)
angles=['front','reference','side','back','top']
(assets/'turntables').mkdir(exist_ok=True);(assets/'lite').mkdir(exist_ok=True)
for p in renders.iterdir():
    if not p.is_dir() or not (p/'front.png').exists():continue
    sheet=Image.new('RGB',(1280,280),'#eef5f4');draw=ImageDraw.Draw(sheet)
    for i,a in enumerate(angles):
        im=Image.open(p/(a+'.png')).convert('RGBA');im.thumbnail((256,256))
        sheet.paste(im,(i*256,24),im);draw.text((i*256+10,8),p.name+' / '+a,fill='#293442')
    sheet.save(assets/'turntables'/(p.name+'.webp'),quality=88,method=6)
    if (p/'scene.png').exists():
        image=Image.open(p/'scene.png').convert('RGBA')
        plate=Image.new('RGB',image.size,'#c1d1e0');plate.paste(image,(0,0),image)
        plate.save(assets/'turntables'/(p.name+'-scene.webp'),quality=88,method=6)
    clips=json.loads((p/'inspection.json').read_text()).get('actions',[])
    for clip in clips:
        sheet=Image.new('RGB',(768,280),'#eef5f4');draw=ImageDraw.Draw(sheet)
        if not all((p/(clip+'-'+pose+'.png')).exists() for pose in ['start','key','end']):continue
        for i,pose in enumerate(['start','key','end']):
            im=Image.open(p/(clip+'-'+pose+'.png')).convert('RGBA');im.thumbnail((256,256))
            sheet.paste(im,(i*256,24),im);draw.text((i*256+8,8),p.name+' / '+clip+' / '+pose,fill='#293442')
        sheet.save(assets/'turntables'/(p.name+'-'+clip+'.webp'),quality=88,method=6)
    phases=['rest','take-off','rising','apex','falling','landing','settled']
    if all((p/('hop-phase-'+label+'.png')).exists() for label in phases):
        sheet=Image.new('RGB',(1792,280),'#eef5f4');draw=ImageDraw.Draw(sheet)
        for i,label in enumerate(phases):
            im=Image.open(p/('hop-phase-'+label+'.png')).convert('RGBA');im.thumbnail((256,256))
            sheet.paste(im,(i*256,24),im);draw.text((i*256+8,8),'hop / '+label,fill='#293442')
        sheet.save(assets/'turntables'/(p.name+'-hop-phases.webp'),quality=88,method=6)
if opt.characters_only:
    print('CHARACTER_PLATES_COMPLETE');raise SystemExit(0)
for name in ['dock','meadow','garden','train','fog','beacon']:
    path=renders/name/('scene.png' if (renders/name/'scene.png').exists() else 'reference.png')
    image=Image.open(path).convert('RGBA');image.thumbnail((384,384))
    plate=Image.new('RGB',image.size,'#c1d1e0');plate.paste(image,(0,0),image)
    plate.save(assets/'lite'/(name+'.webp'),quality=88,method=6)
print('ASSET_PLATES_COMPLETE')
