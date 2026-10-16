"""Compose literal 160px colour/silhouette evidence; does not modify model pixels."""
import argparse,hashlib,json
from pathlib import Path
from PIL import Image,ImageDraw
p=argparse.ArgumentParser();p.add_argument('--review',type=Path,required=True);p.add_argument('--assets',type=Path,required=True);o=p.parse_args()
for name in ['wun','young','mok']:
 folder=o.review/name;report=json.loads((folder/'inspection.json').read_text());clips=report['clipBindings'];required=['idle','focus','act','fits','look','celebrate'];labels=required+[c for c in clips if c not in required]
 sheet=Image.new('RGB',(160*len(labels),380),'#f4f0e7');draw=ImageDraw.Draw(sheet)
 for i,clip in enumerate(labels):
  x=i*160;draw.text((x+6,4),clip,fill='#102f39')
  path=folder/(clip+'-key.png')
  if not path.exists():draw.text((x+6,90),'MISSING CLIP',fill='#8e2626');draw.text((x+6,260),'MISSING CLIP',fill='#8e2626');continue
  im=Image.open(path).convert('RGBA');assert im.size==(160,160);sheet.paste(im,(x,30),im)
  alpha=im.getchannel('A');sil=Image.new('RGBA',(160,160),'#173541');sil.putalpha(alpha);sheet.paste(sil,(x,210),sil)
  draw.text((x+6,190),'silhouette',fill='#102f39')
 sheet.save(o.review/(name+'-160-colour-silhouette.png'))
 pack='slime-r2' if name=='young' else 'characters-r2';src=o.assets/pack/(name+'.glb');data=src.read_bytes()
 report.update({'source':str(src),'sha256':hashlib.sha256(data).hexdigest(),'bytes':len(data),'missingRequired':[c for c in required if c not in clips],'otherActualClips':[c for c in clips if c not in required],'note':'Exact clip names shown. Hop/wave displayed as their own clips, not invented focus/look reactions. Offline render only; no browser approval.'})
 (o.review/(name+'-evidence.json')).write_text(json.dumps(report,indent=2))
 print(name,report['sha256'],report['missingRequired'])
