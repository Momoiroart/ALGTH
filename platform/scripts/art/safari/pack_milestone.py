"""Pack one Safari milestone folder with the delivery's gltfpack flags and check the GLBs.

  python pack_milestone.py --gltfpack <exe> --folder waterhole-cc0 --asset waterhole
  python pack_milestone.py --gltfpack <exe> --folder pong-hop --asset pong --clips idle wave pop-point hop
Actors: raw <asset>.glb -> <asset>-packed.glb, <asset>-low-raw.glb -> <asset>-low.glb.
Waterhole: sockets renamed in waterhole.glb, then packed full and Low (simplified to 55%, half-size atlas).
"""
import argparse, json, subprocess
from pathlib import Path
from pack_and_check import ROOT, canonical_socket_names, inspect

FLAGS=['-cc','-kn','-ke','-tw']

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--gltfpack',type=Path,required=True);parser.add_argument('--folder',required=True)
    parser.add_argument('--asset',required=True);parser.add_argument('--clips',nargs='*',default=[])
    args=parser.parse_args();folder=ROOT/'art'/args.folder;name=args.asset
    if args.clips:
        jobs=[(name+'.glb',name+'-packed.glb',[]),(name+'-low-raw.glb',name+'-low.glb',[])]
    else:
        canonical_socket_names(folder/(name+'.glb'))
        jobs=[(name+'.glb',name+'-packed.glb',[]),(name+'.glb',name+'-low.glb',['-si','0.55','-ts','0.5'])]
    reports=[]
    for source,output,extra in jobs:
        subprocess.run([str(args.gltfpack),'-i',str(folder/source),'-o',str(folder/output),*FLAGS,*extra],check=True)
        report=inspect(folder/output,args.clips);report['source']=source;reports.append(report)
    (folder/'delivery-manifest.json').write_text(json.dumps(reports,indent=2)+'\n')
    print(json.dumps(reports,indent=2))

if __name__=='__main__':main()
