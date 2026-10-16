"""Offline art contact sheets; Relief's application review deck stays separate."""
import argparse,json,hashlib
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
ap=argparse.ArgumentParser();ap.add_argument('--root',type=Path,required=True);o=ap.parse_args()
base=o.root/'review/2026-10-12_overnight-art';font=ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf',22)
names=['station-building','canopy','engine','cart','detector','plants','signal','player','mok']
folders={'station-building':'station-plaque','mok':'mok-final'}
sheet=Image.new('RGB',(5*320,60+len(names)*280),'#f4f0e7');draw=ImageDraw.Draw(sheet)
draw.text((20,12),'Original art candidates — offline renders; morning application review pending',font=font,fill='#26374b')
overview=Image.new('RGB',(3*420,70+3*440),'#f4f0e7');od=ImageDraw.Draw(overview);od.text((20,15),'Overnight art candidates • 12 October 2026',font=font,fill='#26374b')
images=[]
for index,name in enumerate(names):
 folder=base/'inspect'/folders.get(name,name)
 for col,angle in enumerate(['front','reference','side','back','top']):
  p=folder/(angle+'.png');im=Image.open(p).convert('RGBA');im.thumbnail((310,242))
  x=col*320+(320-im.width)//2;y=60+index*280
  sheet.paste(im,(x,y),im);draw.text((col*320+10,y+245),name+' / '+angle,font=font,fill='#26374b')
  images.append({'file':p.relative_to(base).as_posix(),'sha256':hashlib.sha256(p.read_bytes()).hexdigest()})
 p=folder/'reference.png';im=Image.open(p).convert('RGBA');im.thumbnail((400,390));x=(index%3)*420+(420-im.width)//2;y=70+(index//3)*440
 overview.paste(im,(x,y),im);od.text(((index%3)*420+18,y+392),name,font=font,fill='#26374b')
sheet.save(base/'five-angle-sheet.jpg',quality=94);overview.save(base/'art-overview.jpg',quality=95)
low=Image.new('RGB',(5*320,60+5*280),'#f4f0e7');ld=ImageDraw.Draw(low)
ld.text((20,12),'Low shared-atlas candidates — offline renders',font=font,fill='#26374b')
for row,name in enumerate(['station-building','canopy','detector','plants','signal']):
 for col,angle in enumerate(['front','reference','side','back','top']):
  p=base/'inspect'/('low-'+name)/(angle+'.png');im=Image.open(p).convert('RGBA');im.thumbnail((310,242))
  x=col*320+(320-im.width)//2;y=60+row*280;low.paste(im,(x,y),im);ld.text((col*320+10,y+245),name+' / '+angle,font=font,fill='#26374b')
  images.append({'file':p.relative_to(base).as_posix(),'sha256':hashlib.sha256(p.read_bytes()).hexdigest()})
low.save(base/'low-atlas-sheet.jpg',quality=94)
clips=Image.new('RGB',(3*400,60+4*420),'#f4f0e7');cd=ImageDraw.Draw(clips)
cd.text((20,12),'Explorer clips — offline poses; scene behavior gate pending',font=font,fill='#26374b')
for row,name in enumerate(['idle','walk','run','wave']):
 for col,phase in enumerate(['start','key','end']):
  p=base/'inspect/player-animated'/(name+'-'+phase+'.png');im=Image.open(p).convert('RGBA');im.thumbnail((390,380))
  x=col*400+(400-im.width)//2;y=60+row*420;clips.paste(im,(x,y),im);cd.text((col*400+10,y+382),name+' / '+phase,font=font,fill='#26374b')
  images.append({'file':p.relative_to(base).as_posix(),'sha256':hashlib.sha256(p.read_bytes()).hexdigest()})
clips.save(base/'explorer-clips.jpg',quality=94)
(base/'offline-images.json').write_text(json.dumps({'evidence':'Offline Blender renders, not application screenshots or review approval','images':images},indent=2)+'\n')
print('ART_SHEETS_READY',len(images))
