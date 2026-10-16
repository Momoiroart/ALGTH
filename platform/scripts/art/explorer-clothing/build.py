import json,struct,numpy as np
from PIL import Image,ImageDraw,ImageFilter
from pathlib import Path
import argparse, hashlib, io
parser=argparse.ArgumentParser();parser.add_argument('--decoded',type=Path,required=True);parser.add_argument('--out',type=Path,required=True);args=parser.parse_args();r=args.out;r.mkdir(parents=True,exist_ok=True)
b=args.decoded.read_bytes();n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);binary=b[28+n:]
image=j['images'][0];view=j['bufferViews'][image['bufferView']];Image.open(io.BytesIO(binary[view.get('byteOffset',0):view.get('byteOffset',0)+view['byteLength']])).save(r/'texture-0.webp',lossless=True)

def acc(i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];dt={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']];num={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];size=np.dtype(dt).itemsize;start=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',num*size);x=np.ndarray((a['count'],num),dtype=dt,buffer=binary,offset=start,strides=(stride,size)).copy().astype(float)
 if a.get('normalized'):x/=255 if a['componentType']==5121 else 65535
 return x
p=acc(0)*.000103766106+[-.799613237,0,-.379828691];uv=acc(2)*[16.0032635,16.0035343]+[.00000799999998,.00000101327896];ids=acc(5).astype(int).reshape(-1,3);tex=np.asarray(Image.open(r/'texture-0.webp').convert('RGB'));xy=np.clip((uv*1024).astype(int),0,1023);rgb=tex[xy[:,1],xy[:,0]];labels=np.where((rgb[:,2]>rgb[:,0]*1.35)&(rgb[:,0]>rgb[:,1]*1.35)&(rgb[:,2]>90),1,np.where((rgb[:,2]>rgb[:,0]*1.5)&(rgb[:,1]>rgb[:,0]*1.15)&(rgb[:,2]<120),2,0));
print('counts',np.bincount(labels));print('bounds',[(k,p[labels==k].min(0).tolist(),p[labels==k].max(0).tolist()) for k in [1,2]])
np.savez(r/'mesh.npz',p=p,uv=uv,ids=ids,labels=labels,rgb=rgb)

from collections import defaultdict,Counter
# Seven interior samples; exclude atlas-edge noise from the component topology.
bary=np.array([[1/3,1/3,1/3],[.6,.2,.2],[.2,.6,.2],[.2,.2,.6],[.45,.45,.1],[.45,.1,.45],[.1,.45,.45]])
uvw=np.einsum('sv,tvd->tsd',bary,uv[ids]);loc=np.clip((uvw*1024).astype(int),0,1023);c=tex[loc[:,:,1],loc[:,:,0]].astype(float)
a=(c[:,:,2]>c[:,:,0]*1.35)&(c[:,:,0]>c[:,:,1]*1.35)&(c[:,:,2]>90);b=(c[:,:,2]>c[:,:,0]*1.5)&(c[:,:,1]>c[:,:,0]*1.15)&(c[:,:,2]<120)
lab=np.where(a.sum(1)>=4,1,np.where(b.sum(1)>=4,2,0))
keys={};weld=[]
for point in p:
 key=tuple(point.round(6));weld.append(keys.setdefault(key,len(keys)))
weld=np.array(weld);edges=defaultdict(list)
for ti,tri in enumerate(weld[ids]):
 for x,y in zip(tri,np.roll(tri,-1)):edges[tuple(sorted((x,y)))].append(ti)
adj=defaultdict(set)
for faces in edges.values():
 for f in faces:adj[f].update(faces)
chosen={}
for label in [1,2]:
 seen=set();comps=[]
 for ti in np.where(lab==label)[0]:
  if ti in seen:continue
  todo=[int(ti)];group=[]
  while todo:
   f=todo.pop()
   if f in seen or lab[f]!=label:continue
   seen.add(f);group.append(f);todo.extend(adj[f]-seen)
  comps.append(group)
 comps.sort(key=len,reverse=True);print(label,[(len(g),p[ids[g]].mean((0,1)).round(3).tolist()) for g in comps[:12]])
 chosen[label]=comps[0]
np.savez(r/'selection.npz',lab=lab,shirt=np.array(chosen[1]),pants=np.array(chosen[2]))

sel=np.load(r/'selection.npz');im=np.asarray(Image.open(r/'texture-0.webp').convert('RGB')).astype(float)
regions=[]
for key,k in [('shirt',1),('pants',2)]:
 canvas=Image.new('L',(1024,1024));draw=ImageDraw.Draw(canvas)
 for tri in ids[sel[key]]:draw.polygon([tuple(v*1024) for v in uv[tri]],fill=255)
 c=im
 color=((c[:,:,2]>c[:,:,0]*1.35)&(c[:,:,0]>c[:,:,1]*1.35)&(c[:,:,2]>90)) if k==1 else ((c[:,:,2]>c[:,:,0]*1.5)&(c[:,:,1]>c[:,:,0]*1.15)&(c[:,:,2]<120))
 a=np.asarray(canvas.filter(ImageFilter.MaxFilter(5))).copy();a[~color]=0
 protected=((c[:,:,0]>120)&(c[:,:,0]>c[:,:,1]*1.2)&(c[:,:,1]>c[:,:,2]*1.2))|((c[:,:,0]<60)&(c[:,:,1]<25)&(c[:,:,2]<65))|((c.min(2)>180)&(c.max(2)-c.min(2)<45))
 a[protected]=0
 # Native atlas precision preserves painted garment edges and white star.
 a=np.asarray(Image.fromarray(a))
 # native1024 precision
 regions.append(a)
mask=np.stack([regions[0],regions[1],np.zeros_like(regions[0])],axis=2);Image.fromarray(mask).save(r/'clothing-mask.png',optimize=True)
print('mask', (r/'clothing-mask.png').stat().st_size,[(key,int(np.sum(a>0))) for key,a in zip(['shirt','pants'],regions)])
