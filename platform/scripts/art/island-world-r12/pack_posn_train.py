"""Compress the existing saved authored station; no scenery generation."""
import argparse,subprocess,sys,copy
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--gltfpack',type=Path,required=True);a=p.parse_args()
platform=Path(__file__).resolve().parents[3];folder=platform/'art/island-world-r12'
unpack=platform/'scripts/art/journey/unpack.mjs'
subprocess.run([str(a.gltfpack),'-i',str(folder/'posn-train-raw.glb'),'-o',str(folder/'posn-train-stage.glb'),'-cc','-si','0.72','-se','0.003','-sp','-noq','-kn','-kv'],check=True)
subprocess.run(['node',str(unpack),str(folder/'posn-train-stage.glb'),str(folder/'posn-train-stage-decoded.glb')],check=True)
# The environment spans44m. Its error tolerance must never reshape the .36m
# dynamic cargo: restore both raw authored templates before lossless final packing.
sys.path.insert(0,str(platform/'scripts/art/journey'))
from runtime import read_glb,write_glb
doc,binary=read_glb(folder/'posn-train-stage-decoded.glb');raw,rb=read_glb(folder/'posn-train-raw.glb')
binary.extend(b'\0'*(-len(binary)%4));offset=len(binary);binary.extend(rb)
view_offset=len(doc['bufferViews']);accessor_offset=len(doc['accessors'])
for old in raw['bufferViews']:
    v=copy.deepcopy(old);v['buffer']=0;v['byteOffset']=offset+v.get('byteOffset',0);doc['bufferViews'].append(v)
for old in raw['accessors']:
    ac=copy.deepcopy(old);ac['bufferView']+=view_offset;doc['accessors'].append(ac)
for name in ['train-cargo','train-detector-lamp']:
    source=next(n for n in raw['nodes'] if n.get('name')==name)
    target=next(n for n in doc['nodes'] if n.get('name')==name)
    mesh=copy.deepcopy(raw['meshes'][source['mesh']])
    for p in mesh['primitives']:
        p['attributes']={k:v+accessor_offset for k,v in p['attributes'].items()};p['indices']+=accessor_offset;p['material']=0
    target.clear();target.update(name=name,mesh=len(doc['meshes']));doc['meshes'].append(mesh)
write_glb(folder/'posn-train-restored.glb',doc,binary)
subprocess.run([str(a.gltfpack),'-i',str(folder/'posn-train-restored.glb'),'-o',str(folder/'posn-train-packed.glb'),'-cc','-si','1','-vn','10','-kn','-kv','-r',str(folder/'posn-train-pack-report.json')],check=True)
subprocess.run(['node',str(unpack),str(folder/'posn-train-packed.glb'),str(folder/'posn-train-inspect.glb')],check=True)
