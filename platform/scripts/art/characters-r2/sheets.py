"""Offline art contact sheets. Not the application review deck owned by Relief."""
import argparse,hashlib,json
from pathlib import Path
from PIL import Image,ImageDraw
ap=argparse.ArgumentParser();ap.add_argument('--review',type=Path,required=True);o=ap.parse_args();root=o.review
names=['wun','tumtum','mok','tao'];angles=['front','reference','side','back','top']
im=Image.new('RGB',(1500,1320),'#f1ede4');d=ImageDraw.Draw(im)
for y,n in enumerate(names):
 for x,a in enumerate(angles):
  p=root/'inspect'/('runtime-'+n)/(a+'.png');pic=Image.open(p).convert('RGBA');pic.thumbnail((300,300));im.paste(pic,(x*300,y*330+25),pic)
  d.text((x*300+12,y*330+8),n+' / '+a,fill='#283545')
im.save(root/'runtime-five-angles.jpg',quality=93)
overview=Image.new('RGB',(1280,370),'#f1ede4');d=ImageDraw.Draw(overview)
for i,n in enumerate(names):
 pic=Image.open(root/'inspect'/('runtime-'+n)/'front.png').convert('RGBA');pic.thumbnail((320,320));overview.paste(pic,(i*320,30),pic);d.text((i*320+125,15),n.title(),fill='#283545')
overview.save(root/'runtime-overview.jpg',quality=95)
for n in names:
 files=sorted((root/'inspect'/('runtime-'+n)).glob('*-*.png'))
 if not files:continue
 im=Image.new('RGB',(900,330*((len(files)+2)//3)),'#f1ede4');d=ImageDraw.Draw(im)
 for i,p in enumerate(files):
  pic=Image.open(p).convert('RGBA');pic.thumbnail((300,300));x=i%3*300;y=i//3*330;im.paste(pic,(x,y+25),pic);d.text((x+12,y+8),p.stem,fill='#283545')
 im.save(root/(n+'-runtime-clips.jpg'),quality=93)
rows=[{'file':str(p.relative_to(root)).replace('\\','/'),'sha256':hashlib.sha256(p.read_bytes()).hexdigest()} for p in sorted((root/'inspect').glob('runtime-*/*.png'))]
(root/'offline-images.json').write_text(json.dumps({'kind':'offline decoded-runtime Blender art inspection; not application QA','images':rows},indent=2)+'\n')
