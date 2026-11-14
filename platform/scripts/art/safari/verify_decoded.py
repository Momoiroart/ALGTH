"""Check the actual Meshopt-decoded deliveries, including Low, loops and weights.

Decode each packed file with the existing scripts/art/journey/unpack.mjs first.
"""
import json,struct,hashlib,argparse
from pathlib import Path

parser=argparse.ArgumentParser()
parser.add_argument('--folder',type=Path,default=Path(__file__).resolve().parents[3]/'art/safari-first-look')
parser.add_argument('--names',nargs='+',default=['nana','pong','waterhole','nana-low','pong-low'])
parser.add_argument('--min-palette-regions',type=int,default=10)
args=parser.parse_args()
FOLDER=args.folder
FORMATS={5126:('f',4),5123:('H',2),5121:('B',1),5122:('h',2),5120:('b',1),5125:('I',4)}
WIDTHS={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
results=[]
for name in args.names:
    path=FOLDER/(name+'-inspect.glb')
    raw=path.read_bytes();size=struct.unpack_from('<I',raw,12)[0]
    doc=json.loads(raw[20:20+size]);binary=raw[28+size:]
    def accessor(index):
        acc=doc['accessors'][index];view=doc['bufferViews'][acc['bufferView']]
        fmt,width=FORMATS[acc['componentType']];cols=WIDTHS[acc['type']]
        stride=view.get('byteStride',width*cols)
        offset=view.get('byteOffset',0)+acc.get('byteOffset',0)
        values=[struct.unpack_from('<'+fmt*cols,binary,offset+i*stride) for i in range(acc['count'])]
        if acc.get('normalized'):
            divisor={5121:255,5123:65535,5120:127,5122:32767}[acc['componentType']]
            values=[tuple(x/divisor for x in row) for row in values]
        return values
    for animation in doc.get('animations',[]):
        duration=0
        for channel in animation['channels']:
            sampler=animation['samplers'][channel['sampler']]
            values=accessor(sampler['output']);times=accessor(sampler['input'])
            assert max(abs(a-b) for a,b in zip(values[0],values[-1]))<.003,(name,animation['name'],channel)
            assert times[0][0]>=0 and all(a[0]<b[0] for a,b in zip(times,times[1:]))
            duration=max(duration,times[-1][0])
        # Locomotion cycles are short loops; the answer reactions are short one-shots; the other gestures run longer.
        assert duration>{'hop':.5,'walk':.5,'cheer':1.2,'look-again':1.5}.get(animation['name'],2),(name,animation['name'],duration)
    for mesh in doc['meshes']:
        for primitive in mesh['primitives']:
            attributes=primitive['attributes']
            if 'WEIGHTS_0' in attributes:
                assert all(abs(sum(w)-1)<.01 for w in accessor(attributes['WEIGHTS_0']))
            # Multiple palette regions must survive joining/packing (the caught UV bug).
            uv=accessor(attributes['TEXCOORD_0'])
            texture=doc['materials'][primitive.get('material',0)]['pbrMetallicRoughness']['baseColorTexture']
            transform=texture.get('extensions',{}).get('KHR_texture_transform',{})
            scale=transform.get('scale',[1,1]);offset=transform.get('offset',[0,0])
            regions={(int((u*scale[0]+offset[0])*4),int((v*scale[1]+offset[1])*4)) for u,v in uv}
            assert len(regions)>=args.min_palette_regions,(name,'missing palette regions',regions)
    results.append({'file':path.name,'clips':len(doc.get('animations',[])),
                    'loop_endpoints_weights_palette':'pass',
                    'sha256':hashlib.sha256(raw).hexdigest()})
(FOLDER/'decoded-checks.json').write_text(json.dumps(results,indent=2)+'\n')
print(json.dumps(results,indent=2))
