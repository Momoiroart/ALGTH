"""Pack original Safari deliveries; validate actual GLB contracts without a browser."""
import argparse, hashlib, json, struct, subprocess
from pathlib import Path

ROOT=Path(__file__).resolve().parents[3]
FOLDER=ROOT/'art/safari-first-look'

def read_glb(path):
    data=path.read_bytes()
    assert data[:4]==b'glTF' and struct.unpack_from('<I',data,8)[0]==len(data)
    size=struct.unpack_from('<I',data,12)[0]
    return json.loads(data[20:20+size])

def canonical_socket_names(path):
    data=path.read_bytes();doc=read_glb(path)
    sockets={'spawn-rover','actor-nana','actor-pong','decision-origin','route-dry','route-water'}
    for node in doc['nodes']:
        base=node.get('name','').split('.')[0]
        if base in sockets:node['name']=base
    size=struct.unpack_from('<I',data,12)[0]
    payload=json.dumps(doc,separators=(',',':')).encode();payload+=b' '*((-len(payload))%4)
    tail=data[20+size:]
    path.write_bytes(struct.pack('<4sII',b'glTF',2,20+len(payload)+len(tail))+struct.pack('<I4s',len(payload),b'JSON')+payload+tail)

def inspect(path, expected):
    doc=read_glb(path)
    primitives=[p for m in doc['meshes'] for p in m['primitives']]
    tris=sum(doc['accessors'][p['indices']]['count']//3 for p in primitives)
    assert len(primitives)==1 and len(doc['materials'])==1,path
    assert len(doc.get('images',[]))==1,path
    assert doc['images'][0]['mimeType'] in ('image/png','image/webp')
    assert all(not i.get('uri','').startswith('data:') for i in doc.get('images',[]))
    clips={a['name'] for a in doc.get('animations',[])}
    assert clips==set(expected),(path,clips,expected)
    if expected:
        assert len(doc['skins'])==1 and len(doc['skins'][0]['joints'])<=12
        assert tris<16000 and path.stat().st_size<500*1024
    else:
        names={n.get('name') for n in doc.get('nodes',[])}
        assert {'spawn-rover','actor-nana','actor-pong','decision-origin','route-dry','route-water'}<=names
    return {'file':path.name,'bytes':path.stat().st_size,'triangles':tris,
            'primitives':len(primitives),'materials':len(doc['materials']),
            'image':doc['images'][0]['mimeType'],'clips':sorted(clips),
            'sha256':hashlib.sha256(path.read_bytes()).hexdigest()}

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--gltfpack',type=Path,required=True)
    args=parser.parse_args();reports=[]
    for name,clips in [('nana',['idle','wave','write-log']),('pong',['idle','wave','pop-point']),('waterhole',[])]:
        if not clips:canonical_socket_names(FOLDER/(name+'.glb'))
        for low in ([False,True] if clips else [False]):
            output=FOLDER/(name+('-low' if low else '-packed')+'.glb')
            source=FOLDER/(name+('-low-raw' if low else '')+'.glb')
            cmd=[str(args.gltfpack),'-i',str(source),'-o',str(output),'-cc','-kn','-ke','-tw']
            subprocess.run(cmd,check=True)
            reports.append(inspect(output,clips))
    by_name={r['file']:r for r in reports}
    # Conservative first-look scene: both low actors plus their outline passes.
    low_tris=by_name['waterhole-packed.glb']['triangles']+2*(by_name['nana-low.glb']['triangles']+by_name['pong-low.glb']['triangles'])
    assert low_tris<60000,low_tris
    report={'assets':reports,'low_first_look_with_character_outlines_triangles':low_tris,
            'estimated_mesh_draws_with_character_outlines':5,
            'limits':'CPU GLB structure only. Shader, GPU, stage actors, rover, FX and real frame/draw budgets require Relief.'}
    (FOLDER/'delivery-manifest.json').write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps(report,indent=2))

if __name__=='__main__':main()
