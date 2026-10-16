import numpy as np
from PIL import Image
from pathlib import Path
import argparse
parser=argparse.ArgumentParser();parser.add_argument('folder',type=Path);r=parser.parse_args().folder
d=np.load(r/'mesh.npz');p=d['p'];uv=d['uv'];ids=d['ids'];tex=np.asarray(Image.open(r/'texture-0.webp').convert('RGB')).astype(float)/255;mask=np.asarray(Image.open(r/'clothing-mask.png')).astype(float)/255

def sample(image,uv):
 h,w=image.shape[:2];xy=uv*[w,h]-.5;lo=np.floor(xy).astype(int);f=xy-lo;lo=np.clip(lo,0,[w-1,h-1]);hi=np.clip(lo+1,0,[w-1,h-1]);return image[lo[:,1],lo[:,0]]*(1-f[:,0,None])*(1-f[:,1,None])+image[lo[:,1],hi[:,0]]*f[:,0,None]*(1-f[:,1,None])+image[hi[:,1],lo[:,0]]*(1-f[:,0,None])*f[:,1,None]+image[hi[:,1],hi[:,0]]*f[:,0,None]*f[:,1,None]
for name,(axis,depth,sign) in {'front':(0,2,1),'back':(0,2,-1),'side':(2,0,1)}.items():
 w=h=384;q=np.stack([p[:,axis]*sign,p[:,1]],1);q=(q-[q[:,0].min(),0])*200;q[:,1]=350-q[:,1];q[:,0]+=30;z=np.full((h,w),-np.inf);out=np.full((h,w,3),.92);original=out.copy();maskview=out.copy();bad=0
 for tri in ids:
  a,b,c=q[tri];den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
  if abs(den)<1e-8:continue
  lo=np.maximum(np.floor(np.minimum(np.minimum(a,b),c)).astype(int),0);hi=np.minimum(np.ceil(np.maximum(np.maximum(a,b),c)).astype(int),[w-1,h-1])
  if np.any(hi<lo):continue
  yy,xx=np.mgrid[lo[1]:hi[1]+1,lo[0]:hi[0]+1];x=xx.ravel()+.5;y=yy.ravel()+.5
  wa=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/den;wb=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/den;wc=1-wa-wb;inside=(wa>=0)&(wb>=0)&(wc>=0);xx=xx.ravel()[inside];yy=yy.ravel()[inside];weights=np.stack([wa[inside],wb[inside],wc[inside]],1);dep=weights@p[tri,depth]*sign;visible=dep>z[yy,xx];xx=xx[visible];yy=yy[visible];weights=weights[visible];dep=dep[visible]
  if not len(xx):continue
  coords=weights@uv[tri];rgb=sample(tex,coords);mi=np.clip((coords*1024).astype(int),0,1023);m=mask[mi[:,1],mi[:,0]];shade=rgb@np.array([.2126,.7152,.0722]);targetshirt=np.clip(np.array([.1,.8,.8])*shade[:,None]/.25,0,1);targetpants=np.clip(np.array([.9,.35,.05])*shade[:,None]/.13,0,1);colored=rgb*(1-m[:,0,None]-m[:,1,None])+targetshirt*m[:,0,None]+targetpants*m[:,1,None]
  out[yy,xx]=colored;original[yy,xx]=rgb;maskview[yy,xx]=m+(.25*(1-m[:,:2].sum(1)))[:,None];z[yy,xx]=dep
 for suffix,arr in [('tinted',out),('original',original),('mask',maskview)]:Image.fromarray(np.uint8(np.clip(arr,0,1)*255)).save(r/(name+'-pixel-'+suffix+'.png'))
print('CPU texture projections complete')
