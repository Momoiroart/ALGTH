"""Store skin weights in glTF-core normalized UNSIGNED_BYTE (no decoder/extension).

Geometry/normals/animations remain unchanged. Each four-weight tuple sums exactly to 255.
"""
import json, struct
from pathlib import Path

def compact(path):
    path=Path(path);raw=path.read_bytes();length=struct.unpack_from('<I',raw,12)[0]
    doc=json.loads(raw[20:20+length]);binary=raw[28+length:]
    weight_ids={p['attributes']['WEIGHTS_0'] for m in doc['meshes'] for p in m['primitives']}
    replacements={}
    for i in weight_ids:
        a=doc['accessors'][i]
        if a['componentType']==5121:continue
        assert a['componentType']==5126 and a['type']=='VEC4'
        v=doc['bufferViews'][a['bufferView']];start=v.get('byteOffset',0)+a.get('byteOffset',0)
        packed=bytearray()
        for j in range(a['count']):
            values=struct.unpack_from('<4f',binary,start+j*v.get('byteStride',16))
            weights=[max(0,min(255,round(n*255))) for n in values]
            weights[max(range(4),key=values.__getitem__)]+=255-sum(weights)
            packed.extend(weights)
        replacements[a['bufferView']]=bytes(packed)
        a['componentType']=5121;a['normalized']=True;a['byteOffset']=0
        a.pop('min',None);a.pop('max',None)
    result=bytearray()
    for i,v in enumerate(doc['bufferViews']):
        while len(result)%4:result.append(0)
        data=replacements.get(i,binary[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])
        v['byteOffset']=len(result);v['byteLength']=len(data)
        if i in replacements:v.pop('byteStride',None)
        result.extend(data)
    while len(result)%4:result.append(0)
    doc['buffers'][0]['byteLength']=len(result)
    encoded=json.dumps(doc,separators=(',',':')).encode()
    while len(encoded)%4:encoded+=b' '
    payload=struct.pack('<4sII',b'glTF',2,28+len(encoded)+len(result))+struct.pack('<I4s',len(encoded),b'JSON')+encoded+struct.pack('<I4s',len(result),b'BIN\0')+result
    path.write_bytes(payload);return {'before':len(raw),'after':len(payload),'weights':'UNSIGNED_BYTE normalized; glTF core'}

if __name__=='__main__':
    import sys
    print(json.dumps(compact(sys.argv[1])))
