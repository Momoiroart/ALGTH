"""Asset acceptance checks: no browser, database, or paid service calls."""
from pathlib import Path
from PIL import Image,ImageChops,ImageStat
import argparse,json,struct,hashlib,math

ap=argparse.ArgumentParser();ap.add_argument('--assets',required=True);ap.add_argument('--frames',required=True);ap.add_argument('--report',required=True)
args=ap.parse_args();assets=Path(args.assets);frames=Path(args.frames)
raw=(assets/'tumtum.glb').read_bytes();magic,version,size=struct.unpack_from('<4sII',raw)
assert magic==b'glTF' and version==2 and size==len(raw)
n=struct.unpack_from('<I',raw,12)[0];doc=json.loads(raw[20:20+n]);binary=raw[28+n:]
assert len(doc['skins'])==1 and not doc.get('images')
assert not doc.get('extensionsRequired'),doc.get('extensionsRequired')
assert any(n.get('name')=='ToolAttachment' for n in doc['nodes'])
types={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16};formats={5121:'B',5123:'H',5125:'I',5126:'f'}
def values(index):
    a=doc['accessors'][index];v=doc['bufferViews'][a['bufferView']];fmt='<'+formats[a['componentType']]*types[a['type']]
    start=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',struct.calcsize(fmt))
    assert start+a['count']*stride<=len(binary)
    return [struct.unpack_from(fmt,binary,start+i*stride) for i in range(a['count'])]
expected={'idle':4,'dig':.26,'plant':.22,'drip':.36,'fits':.24,'look':.24}
timings={}
for a in doc['animations']:
    end=max(max(v[0] for v in values(s['input'])) for s in a['samplers']);start=min(min(v[0] for v in values(s['input'])) for s in a['samplers'])
    assert abs(start)<1e-6 and abs(end-expected[a['name']])<1e-6,(a['name'],start,end)
    timings[a['name']]=round(end,6)
    for channel in a['channels']:
        name=doc['nodes'][channel['target']['node']].get('name')
        if name=='Root':
            vals=values(a['samplers'][channel['sampler']]['output']);assert all(v==vals[0] for v in vals)
            if channel['target']['path']=='translation':assert all(abs(n)<1e-6 for row in vals for n in row),'Root travel must remain external'
assert set(timings)==set(expected)
tris=0;weight_count=0
for mesh in doc['meshes']:
    for p in mesh['primitives']:
        tris+=doc['accessors'][p['indices']]['count']//3
        a=doc['accessors'][p['attributes']['WEIGHTS_0']];assert a['componentType']==5121 and a['normalized']
        for row in values(p['attributes']['WEIGHTS_0']):assert sum(row)==255;weight_count+=1
        for row in values(p['attributes']['POSITION']):assert all(math.isfinite(x) for x in row)
manifest=json.loads((assets/'manifest.json').read_text());assert manifest['glbBytes']<=300000 and manifest['runtimeBytes']<=2000000
for name,info in manifest['files'].items():
    data=(assets/name).read_bytes();assert len(data)==info['bytes'] and hashlib.sha256(data).hexdigest()==info['sha256']
joins={}
def difference(a,b):
    # Transparent RGB may differ harmlessly. Compare the actual premultiplied visible pixels.
    left=Image.open(frames/a).convert('RGBA');right=Image.open(frames/b).convert('RGBA')
    bg=Image.new('RGBA',left.size,'#e9e6f0');left=Image.alpha_composite(bg,left).convert('RGB');right=Image.alpha_composite(bg,right).convert('RGB')
    return sum(ImageStat.Stat(ImageChops.difference(left,right)).mean)/3
for a,b in [('dig-07.png','plant-00.png'),('plant-06.png','idle-00.png'),('drip-09.png','idle-00.png'),('fits-07.png','idle-00.png'),('look-07.png','idle-00.png')]:
    d=difference(a,b);assert d<1,(a,b,d);joins[a+' -> '+b]=round(d,6)
assert difference('idle-00.png','idle-15.png')>.05,'Blink must visibly differ from idle'
assert any(m.get('name') == 'straw' for m in doc['materials']), 'Master crown detail must ship in the same GLB'
# Catch the washed-out scene-linear outline regression before delivery.
poster=Image.open(frames/'idle-00.png').convert('RGBA')
outline_pixels=sum(1 for r,g,b,a in poster.get_flattened_data() if a>200 and abs(r-113)<18 and abs(g-83)<18 and abs(b-72)<18)
assert outline_pixels>100,('Missing dark master-colour outline',outline_pixels)
report={'result':'PASS','checks':['glTF v2 buffer ranges','one skin, ToolAttachment, no texture/decoder','exact clip durations and stationary root','finite positions, normalized skin weights sum to255','asset hashes and byte limits','unclipped sprite frames (pack assertion)','dig/plant continuity and resting end poses','visible full-mode blink'],
        'triangles':tris,'weightedVertices':weight_count,'glbBytes':len(raw),'runtimeBytes':manifest['runtimeBytes'],'clipSeconds':timings,'joinMeanPixelDifference':joins,
        'masterOutlinePixels':outline_pixels,
        'notVerified':['Owner identity acceptance','Relief browser/viewport/native performance','Director runtime integration','real school PC and phone','authentication and role flows']}
Path(args.report).write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
