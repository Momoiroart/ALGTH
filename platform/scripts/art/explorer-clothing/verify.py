"""Offline artifact checks. Run after build.py; no renderer/database involved."""
import argparse, hashlib
from pathlib import Path
import numpy as np
from PIL import Image
parser=argparse.ArgumentParser();parser.add_argument('folder',type=Path);parser.add_argument('source',type=Path);args=parser.parse_args()
assert hashlib.sha256(args.source.read_bytes()).hexdigest()=='0f5934951efe3d7dca5c5c06c78a9335f06402f982235ba57fe6352ba2f43f1b', 'Source GLB changed'
a=np.asarray(Image.open(args.folder/'clothing-mask.png'));c=np.asarray(Image.open(args.folder/'texture-0.webp').convert('RGB')).astype(float)
assert a.shape==(1024,1024,3)
assert not a[:,:,2].any() and not ((a[:,:,0]>0)&(a[:,:,1]>0)).any()
assert set(np.unique(a))=={0,255}
protected=((c[:,:,0]>120)&(c[:,:,0]>c[:,:,1]*1.2)&(c[:,:,1]>c[:,:,2]*1.2))|((c[:,:,0]<60)&(c[:,:,1]<25)&(c[:,:,2]<65))|((c.min(2)>180)&(c.max(2)-c.min(2)<45))
assert not a[protected].any(), 'Protected paint selected'
d=np.load(args.folder/'mesh.npz');bary=np.array([[i/12,j/12,1-(i+j)/12] for i in range(13) for j in range(13-i)]);uv=np.einsum('sv,tvd->tsd',bary,d['uv'][d['ids']]).reshape(-1,2);xy=np.clip((uv*1024).astype(int),0,1023);assert not a[xy[:,1],xy[:,0]][protected[xy[:,1],xy[:,0]]].any();print(f'{len(uv)} nearest surface samples: zero protected paint overlap')
assert (a[:,:,0]>0).sum()==121240 and (a[:,:,1]>0).sum()==158621
assert hashlib.sha256((args.folder/'clothing-mask.png').read_bytes()).hexdigest()==hashlib.sha256((Path(__file__).parents[3]/'packages/lantern-art/assets/models/explorer-clothing-mask.png').read_bytes()).hexdigest()
print('6 offline artifact checks passed: unchanged source, dimensions, exclusive channels, binary data, protected paint, reproducibility/coverage')
