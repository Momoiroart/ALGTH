"""Pack local Blender frame renders; never uploads images or generates paid jobs."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import argparse,hashlib,json,math,shutil

ap=argparse.ArgumentParser();ap.add_argument('--frames',required=True);ap.add_argument('--out',required=True)
opt=ap.parse_args();src=Path(opt.frames);out=Path(opt.out);out.mkdir(parents=True,exist_ok=True)
geometry=json.loads((out/'geometry.json').read_text());frame_size=192
manifest={'schemaVersion':1,'frameSize':[192,192],'displaySizes':[64,96,200],'poster':'poster.webp',
          'coordinateConvention':'fixed orthographic camera, feet grounded; root travel belongs to Director',
          'clips':{},'director':{'highlightMs':120,'step':['dig','plant'],'outer':['dig','plant'],'work':['drip'],
          'react':{'fits':'fits','look':'look','saved':'poster','pattern':'poster'},'idle':'idle',
          'stepActMs':480,'workActMs':360,'reactMs':240},
          'fallback':'Lite/reduced motion use the unchanged approved flat FriendArt; no animated assets requested',
          'files':{}}
for name,info in geometry['clips'].items():
    count=info['frameCount'];cols=min(8,count);rows=math.ceil(count/cols)
    atlas=Image.new('RGBA',(cols*frame_size,rows*frame_size))
    rects=[]
    for i in range(count):
        image=Image.open(src/f'{name}-{i:02}.png').convert('RGBA')
        assert image.size==(frame_size,frame_size)
        box=image.getchannel('A').getbbox();assert box and box[0]>0 and box[1]>0 and box[2]<frame_size and box[3]<frame_size,(name,i,'clipped')
        x=i%cols*frame_size;y=i//cols*frame_size;atlas.paste(image,(x,y))
        # Timing reflects the exact samples from the Blender clip, not a frame-rate guess.
        t=i/count if info['loop'] else i/(count-1)
        rects.append({'x':x,'y':y,'w':frame_size,'h':frame_size,'timeMs':round(t*info['durationMs'],3)})
    atlas.save(out/(name+'.webp'),'WEBP',quality=88,method=6,exact=True)
    manifest['clips'][name]={**info,'image':name+'.webp','atlasSize':list(atlas.size),'frames':rects}
Image.open(src/'idle-00.png').save(out/'poster.webp','WEBP',quality=92,method=6,exact=True)
for name in ['front','side','back','three-quarter','reference-high','front-left','top']:
    Image.open(src/(name+'.png')).save(out/(name+'.webp'),'WEBP',quality=90,method=6,exact=True)
# Static technical art sheet, separate from Relief's required Owner review deck.
sheet=Image.new('RGB',(1280,1060),'#f6f2e9');draw=ImageDraw.Draw(sheet)
font=ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf',22)
small=ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf',18)
draw.text((32,20),'TUMTUM / original Blender model from the approved master',font=font,fill='#283545')
for index,name in enumerate(['front','three-quarter','side','back']):
    image=Image.open(src/(name+'.png')).convert('RGBA').resize((300,300),Image.Resampling.LANCZOS)
    x=20+index*315;sheet.paste(image,(x,70),image);draw.text((x+70,380),name,font=small,fill='#283545')
palette=['#9b7867','#b99782','#e3c8ae','#715348','#e2b36b','#c48a48','#936635','#ebcc8e','#629172','#a7bbc1','#556b73','#80532f']
for i,color in enumerate(palette):
    x=30+i*103;draw.rounded_rectangle((x,440,x+88,500),8,fill=color);draw.text((x,508),color,font=small,fill='#283545')
poster=Image.open(src/'idle-00.png').convert('RGBA')
for x,size in [(50,64),(180,96),(360,200)]:
    image=poster.resize((size,size),Image.Resampling.LANCZOS);sheet.paste(image,(x,600),image);draw.text((x,820),f'{size}px',font=small,fill='#283545')
for i,name in enumerate(['dig','plant','drip','fits','look']):
    image=Image.open(src/f'{name}-{geometry["clips"][name]["frameCount"]//2:02}.png').convert('RGBA').resize((125,125))
    x=610+i*128;sheet.paste(image,(x,660),image);draw.text((x,820),name,font=small,fill='#283545')
draw.text((32,900),'Same model, rig and camera for GLB and sprites. Neutral dig / plant / drip; fits only after checked fits.',font=small,fill='#283545')
draw.text((32,940),'Technical asset sheet. Identity acceptance, native performance and full Garden review remain pending.',font=small,fill='#283545')
sheet.save(out/'artsheet.webp','WEBP',quality=92,method=6)
for path in sorted(out.iterdir()):
    if path.suffix in ['.glb','.webp','.blend']:
        raw=path.read_bytes();manifest['files'][path.name]={'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest()}
runtime=sum(v['bytes'] for k,v in manifest['files'].items() if k=='tumtum.glb' or k=='poster.webp' or k in [n+'.webp' for n in geometry['clips']])
manifest['runtimeBytes']=runtime;manifest['glbBytes']=manifest['files']['tumtum.glb']['bytes']
assert manifest['glbBytes']<=300000,manifest['glbBytes']
assert runtime<=2000000,runtime
(out/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
print(json.dumps({'glbBytes':manifest['glbBytes'],'runtimeBytes':runtime,'spriteBytes':runtime-manifest['glbBytes'],'frames':sum(i['frameCount'] for i in geometry['clips'].values())}))
