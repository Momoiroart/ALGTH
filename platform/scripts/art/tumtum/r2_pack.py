"""Pack revised r2 Tumtum frames into the unchanged flat-Garden timing contract."""
import argparse,hashlib,json
from pathlib import Path
from PIL import Image,ImageDraw
p=argparse.ArgumentParser();p.add_argument('--frames',required=True);p.add_argument('--assets',required=True);p.add_argument('--source',required=True);o=p.parse_args()
frames=Path(o.frames);assets=Path(o.assets);manifest=json.loads((assets/'manifest.json').read_text());source=Path(o.source)
report={'sourceSha256':hashlib.sha256(source.read_bytes()).hexdigest(),'sourceBytes':source.stat().st_size,'frameCount':0,'unclipped':True,'joins':{}}
for name,clip in manifest['clips'].items():
 atlas=Image.new('RGBA',tuple(clip['atlasSize']))
 for i,rect in enumerate(clip['frames']):
  image=Image.open(frames/f'{name}-{i:02}.png').convert('RGBA');assert image.size==(rect['w'],rect['h'])
  box=image.getchannel('A').getbbox();assert box and box[0]>0 and box[1]>0 and box[2]<192 and box[3]<192,(name,i,box)
  atlas.paste(image,(rect['x'],rect['y']));report['frameCount']+=1
 atlas.save(assets/clip['image'],'WEBP',quality=90,method=6,exact=True)
Image.open(frames/'idle-00.png').save(assets/'poster.webp','WEBP',quality=92,method=6,exact=True)
for a,b in [('dig-07','plant-00'),('plant-06','idle-00'),('drip-09','idle-00'),('fits-07','idle-00'),('look-07','idle-00')]:
 same=Image.open(frames/(a+'.png')).tobytes()==Image.open(frames/(b+'.png')).tobytes();assert same,(a,b);report['joins'][a+' -> '+b]=True
for name in ['poster.webp',*[c['image'] for c in manifest['clips'].values()]]:
 data=(assets/name).read_bytes();manifest['files'][name]={'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()}
manifest['spriteSource']={'path':'apps/web/src/features/auth/journey/assets/characters-r2/tumtum.glb','sha256':report['sourceSha256'],'version':'revised r2','renderer':'scripts/art/tumtum/r2_render.py','mapping':{'idle':'idle','dig':'plant first half','plant':'plant second half','drip':'plant neutral tending gesture','fits':'fits','look':'look'}}
manifest['fallback']='Lite/reduced motion use the revised still; animated sprite sheets are full motion only.'
manifest['runtimeBytes']=sum(manifest['files'][n]['bytes'] for n in ['tumtum.glb','poster.webp',*[c['image'] for c in manifest['clips'].values()]])
report['spriteBytes']=sum(manifest['files'][n]['bytes'] for n in ['poster.webp',*[c['image'] for c in manifest['clips'].values()]])
assert report['spriteBytes']<=600000,report['spriteBytes']
(assets/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n',newline='\n');(assets/'r2-verification.json').write_text(json.dumps(report,indent=2)+'\n',newline='\n')
sheet=Image.new('RGB',(1152,215),'#f6f2e9');d=ImageDraw.Draw(sheet)
for i,name in enumerate(manifest['clips']):
 count=len(manifest['clips'][name]['frames']);im=Image.open(frames/f'{name}-{count//2:02}.png').convert('RGBA');sheet.paste(im,(192*i,20),im);d.text((192*i+8,3),name,fill='#283545')
sheet.save(frames.parent/'contact-sheet.png');print(json.dumps(report))
