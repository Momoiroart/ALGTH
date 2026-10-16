"""Lossless topology packing; floats keep both named meshes at identity transforms."""
import argparse,subprocess
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--gltfpack',type=Path,required=True);a=p.parse_args()
platform=Path(__file__).resolve().parents[3];folder=platform/'art/island-world-r12'
subprocess.run([str(a.gltfpack),'-i',str(folder/'route-raw.glb'),'-o',str(folder/'route-packed.glb'),'-cc','-noq','-kn','-r',str(folder/'route-pack-report.json')],check=True)
subprocess.run(['node',str(platform/'scripts/art/journey/unpack.mjs'),str(folder/'route-packed.glb'),str(folder/'route-inspect.glb')],check=True)
