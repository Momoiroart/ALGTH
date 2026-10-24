"""Offline art contact sheet; supplementary to the required actual-app deck."""
from pathlib import Path
from PIL import Image,ImageDraw
import argparse,hashlib,json
ap=argparse.ArgumentParser();ap.add_argument('review',type=Path)
ap.add_argument('--names',nargs='+',default=['dock','meadow','garden','train','fog','beacon','station-library']);args=ap.parse_args()
for view in ['reference','side','opposite','top']:
 sheet=Image.new('RGB',(1440,1020),'#e4e8e4');draw=ImageDraw.Draw(sheet)
 for i,name in enumerate([name for name in args.names if name!='station-library']):
  im=Image.open(args.review/name/(view+'.png')).convert('RGBA');im.thumbnail((480,480))
  x=(i%3)*480;y=(i//3)*510;sheet.paste(im,(x,y),im);draw.text((x+18,y+480),name+' / '+view,fill='#344c57')
 sheet.save(args.review/(view+'-sheet.jpg'),quality=93)
images=[]
for name in args.names:
 for view in ['reference','side','opposite','top','map']:
  path=args.review/name/(view+'.png');im=Image.open(path)
  expected=im.width
  assert expected in (768,1024) and im.height==expected,(path,im.size)
  assert im.mode=='RGBA' and im.getextrema()[3][0]==0,(path,'transparent background')
  images.append({'file':path.relative_to(args.review).as_posix(),'width':expected,'height':expected,'sha256':hashlib.sha256(path.read_bytes()).hexdigest()})
(args.review/'image-verification.json').write_text(json.dumps({'scope':'Offline actual packed-GLB art inspection only. Not an application review deck.','images':images},indent=2)+'\n')
print('Verified',len(images),'transparent four-angle/map images.')
