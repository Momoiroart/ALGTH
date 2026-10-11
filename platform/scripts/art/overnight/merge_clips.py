"""Merge private clips onto the same pinned rig; never retarget unrelated rigs."""
import argparse,copy,json,sys,struct
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent.parent/'journey'))
from runtime import read_glb,write_glb,append_view
ap=argparse.ArgumentParser();ap.add_argument('--raw',type=Path,required=True);ap.add_argument('--out',type=Path,required=True);o=ap.parse_args()
doc,binary=read_glb(o.raw/'player-rig.glb');doc['animations']=[]
names={n['name']:i for i,n in enumerate(doc['nodes']) if 'name' in n}
for name in ['idle','walk','run','wave']:
 source,data=read_glb(o.raw/('player-'+name+'.glb'))
 assert len(source['skins'][0]['joints'])==len(doc['skins'][0]['joints'])==24
 mapped={}
 def accessor(index):
  if index in mapped:return mapped[index]
  a=copy.deepcopy(source['accessors'][index]);assert 'sparse' not in a
  v=source['bufferViews'][a['bufferView']];start=v.get('byteOffset',0)
  a['bufferView']=append_view(doc,binary,data[start:start+v['byteLength']])
  if 'byteStride' in v:doc['bufferViews'][a['bufferView']]['byteStride']=v['byteStride']
  doc['accessors'].append(a);mapped[index]=len(doc['accessors'])-1;return mapped[index]
 animation=copy.deepcopy(source['animations'][0]);animation['name']=name
 for sampler in animation['samplers']:
  sampler['input']=accessor(sampler['input']);sampler['output']=accessor(sampler['output'])
 for channel in animation['channels']:
  original=source['nodes'][channel['target']['node']];target=names[original['name']]
  # Matching names alone are insufficient: rest transforms must also match.
  for key in ['translation','rotation','scale','matrix']:
   assert original.get(key)==doc['nodes'][target].get(key),(name,original['name'],key)
  channel['target']['node']=target
  if original['name']=='Hips' and channel['target']['path']=='translation':
   # Scene code moves the explorer. Remove horizontal clip root motion so
   # walking never drifts away from its real lesson position or stop target.
   sampler=animation['samplers'][channel['sampler']];a=doc['accessors'][sampler['output']]
   assert a['componentType']==5126 and a['type']=='VEC3'
   view=doc['bufferViews'][a['bufferView']];start=view.get('byteOffset',0)+a.get('byteOffset',0)
   stride=view.get('byteStride',12);values=[list(struct.unpack_from('<fff',binary,start+i*stride)) for i in range(a['count'])]
   for value in values:value[0]=values[0][0];value[2]=values[0][2]
   a['bufferView']=append_view(doc,binary,b''.join(struct.pack('<fff',*v) for v in values));a['byteOffset']=0
   a.pop('min',None);a.pop('max',None)
 doc['animations'].append(animation)
o.out.parent.mkdir(exist_ok=True,parents=True);write_glb(o.out,doc,binary)
print('CLIPS_MERGED',[a['name'] for a in doc['animations']])
